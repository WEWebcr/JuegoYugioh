/**
 * Módulo de Correcciones e Incidentes con IA (Solo Administrador)
 * Yu-Gi-Oh! Forbidden Memories Reborn
 *
 * Funcionalidades:
 *  - Almacenamiento de reportes de incidentes con imagen + snapshot del duelo (data/admin_incidents.json)
 *  - Diagnóstico y generación de Hotfix JS mediante Google Gemini Vision API (con contexto real del código fuente)
 *  - Validación sintáctica de cada parche JS con Acorn antes de guardarlo o aplicarlo
 *  - Activación / reversión en vivo de Hotfixes servidos vía GET /api/hotfixes/active.js
 *  - Todos los endpoints de gestión protegidos estrictamente por requireAdmin
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
let acorn = null;
try { acorn = require('acorn'); } catch (_) {}

module.exports = function registerAdminAiFixes(app, deps) {
  const { ROOT, requireAdmin, GITHUB_REPO, GITHUB_TOKEN, db } = deps;
  const DATA_DIR = path.join(ROOT, 'data');
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

  const INCIDENTS_FILE = path.join(DATA_DIR, 'admin_incidents.json');
  const HOTFIXES_FILE = path.join(DATA_DIR, 'admin_hotfixes.json');
  const AI_CONFIG_FILE = path.join(DATA_DIR, 'admin_ai_config.json');

  const FILE_TO_DB_KEY = {
    [AI_CONFIG_FILE]: 'admin_ai_config',
    [INCIDENTS_FILE]: 'admin_incidents',
    [HOTFIXES_FILE]: 'admin_hotfixes'
  };

  let _hydratedOnce = false;
  let _hydratingPromise = null;

  function readJsonSafe(filePath, fallback) {
    try {
      if (fs.existsSync(filePath)) {
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
      }
    } catch (e) {
      console.warn('[AdminFixes] Error leyendo ' + path.basename(filePath) + ':', e.message);
    }
    return fallback;
  }

  async function writeJsonSafe(filePath, data) {
    try {
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    } catch (e) {
      console.warn('[AdminFixes] Error escribiendo disco local:', e.message);
    }
    const dbKey = FILE_TO_DB_KEY[filePath];
    if (dbKey && db && typeof db.setAdminDoc === 'function') {
      try {
        await db.setAdminDoc(dbKey, data);
      } catch (err) {
        console.warn('[AdminFixes] Error guardando en MongoDB (' + dbKey + '):', err.message);
      }
    }
  }

  async function hydrateFromDb() {
    if (!db || typeof db.getAdminDoc !== 'function' || (typeof db.isMongoConnected === 'function' && !db.isMongoConnected())) {
      return;
    }
    if (_hydratingPromise) return _hydratingPromise;
    _hydratingPromise = (async () => {
      try {
        for (const [filePath, dbKey] of Object.entries(FILE_TO_DB_KEY)) {
          const cloudVal = await db.getAdminDoc(dbKey, null);
          if (cloudVal !== null && cloudVal !== undefined) {
            fs.writeFileSync(filePath, JSON.stringify(cloudVal, null, 2), 'utf8');
            console.log('[AdminFixes] Hidratado desde MongoDB Atlas:', dbKey);
          } else if (fs.existsSync(filePath)) {
            const localVal = readJsonSafe(filePath, null);
            if (localVal !== null) await db.setAdminDoc(dbKey, localVal);
          }
        }
        _hydratedOnce = true;
      } catch (err) {
        console.warn('[AdminFixes] Error hidratando desde MongoDB:', err.message);
      } finally {
        _hydratingPromise = null;
      }
    })();
    return _hydratingPromise;
  }

  async function ensureHydrated() {
    if (!_hydratedOnce) {
      await hydrateFromDb();
    }
  }

  async function readStoreAsync(filePath, fallback) {
    await ensureHydrated();
    const local = readJsonSafe(filePath, null);
    if (local !== null && local !== undefined) return local;
    const dbKey = FILE_TO_DB_KEY[filePath];
    if (dbKey && db && typeof db.getAdminDoc === 'function') {
      const cloud = await db.getAdminDoc(dbKey, null);
      if (cloud !== null && cloud !== undefined) {
        try { fs.writeFileSync(filePath, JSON.stringify(cloud, null, 2), 'utf8'); } catch (_) {}
        return cloud;
      }
    }
    return fallback;
  }

  async function syncFileToGitHub(relPath, contentStr, commitMsg) {
    if (!GITHUB_TOKEN || !GITHUB_REPO) return;
    try {
      const url = `https://api.github.com/repos/${GITHUB_REPO}/contents/${relPath}`;
      let sha = null;
      try {
        const gRes = await fetch(url, {
          headers: {
            'Authorization': `token ${GITHUB_TOKEN}`,
            'Accept': 'application/vnd.github.v3+json',
            'User-Agent': 'YuGiOh-FMR-AdminFixes'
          }
        });
        if (gRes.ok) {
          const info = await gRes.json();
          sha = info.sha;
        }
      } catch (_) {}

      await fetch(url, {
        method: 'PUT',
        headers: {
          'Authorization': `token ${GITHUB_TOKEN}`,
          'Accept': 'application/vnd.github.v3+json',
          'User-Agent': 'YuGiOh-FMR-AdminFixes',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: commitMsg || `chore(admin-hotfix): update ${relPath} [skip ci]`,
          content: Buffer.from(contentStr, 'utf8').toString('base64'),
          sha: sha || undefined
        })
      });
    } catch (err) {
      console.warn('[AdminFixes] GitHub sync warning:', err.message);
    }
  }

  function getAiConfig() {
    const stored = readJsonSafe(AI_CONFIG_FILE, {});
    const apiKey = (process.env.GEMINI_API_KEY || stored.geminiApiKey || '').trim();
    const rawModel = (stored.model || process.env.GEMINI_MODEL || 'auto').trim();
    const model = (rawModel === 'gemini-2.0-flash') ? 'auto' : rawModel;
    const mongoOn = db && typeof db.isMongoConnected === 'function' && db.isMongoConnected();
    return {
      apiKey,
      model,
      source: process.env.GEMINI_API_KEY ? 'env' : (stored.geminiApiKey ? (mongoOn ? 'mongodb_persistent' : 'admin_config') : 'none')
    };
  }

  let _cachedModels = { keyHash: '', list: [], ts: 0 };
  async function discoverAvailableGeminiModels(apiKey) {
    if (!apiKey) return [];
    const kh = crypto.createHash('sha256').update(apiKey).digest('hex').slice(0, 12);
    if (_cachedModels.keyHash === kh && (Date.now() - _cachedModels.ts) < 10 * 60 * 1000 && _cachedModels.list.length) {
      return _cachedModels.list;
    }
    try {
      const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
      if (!resp.ok) return [];
      const data = await resp.json();
      const rawModels = Array.isArray(data && data.models) ? data.models : [];
      const usable = rawModels
        .filter(m => {
          if (!m || !m.name) return false;
          const methods = Array.isArray(m.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
          if (!methods.includes('generateContent')) return false;
          const id = String(m.name).replace(/^models\//, '').toLowerCase();
          if (!id.startsWith('gemini-')) return false;
          if (/embed|imagen|image|veo|tts|audio|live|aqa|robotics|computer-use|transcribe|omni|customtools|nano-banana|gemma|1\.0|1\.5|2\.0/.test(id)) return false;
          return true;
        })
        .map(m => String(m.name).replace(/^models\//, ''));

      // Priorizar modelos flash/pro más recientes y estables (ej. gemini-3.8-flash, gemini-3.7-flash, gemini-3.5-flash, gemini-flash-latest)
      const scoreModel = (id) => {
        const l = id.toLowerCase();
        let s = 0;
        if (l.includes('flash')) s += 60;
        if (l.includes('pro')) s += 30;
        if (l.includes('lite')) s -= 15;
        if (l.includes('exp') || l.includes('preview')) s -= 12;
        if (l.includes('latest')) s += 40;
        const vm = l.match(/gemini-(\d+)(?:\.(\d+))?/);
        if (vm) s += (parseInt(vm[1], 10) * 100) + (parseInt(vm[2] || '0', 10) * 10);
        return s;
      };
      usable.sort((a, b) => scoreModel(b) - scoreModel(a));
      _cachedModels = { keyHash: kh, list: usable, ts: Date.now() };
      return usable;
    } catch (_) {
      return [];
    }
  }

  function validateHotfixSyntax(code) {
    if (!code || typeof code !== 'string' || !code.trim()) {
      return { ok: false, error: 'El código del parche está vacío.' };
    }
    const trimmed = code.trim();
    // Bloquear patrones obviamente destructivos
    const dangerous = /\b(localStorage\.clear|indexedDB\.deleteDatabase|document\.write\s*\()\b/i;
    if (dangerous.test(trimmed)) {
      return { ok: false, error: 'El código contiene una operación bloqueada por seguridad.' };
    }
    try {
      if (acorn) {
        acorn.parse(trimmed, { ecmaVersion: 2022, sourceType: 'script' });
      } else {
        new Function(trimmed);
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: 'Error de sintaxis JS: ' + err.message };
    }
  }

  // Extrae fragmentos reales del código del juego relacionados con el reporte para dar contexto preciso a Gemini
  function extractRelevantCodeContext(description, gameState) {
    const text = (String(description || '') + ' ' + JSON.stringify(gameState || {})).toLowerCase();
    const snippets = [];

    const sourceFiles = [
      { rel: 'ForbiddenMemoriesReborn/modern_duel_board.js', abs: path.join(ROOT, 'ForbiddenMemoriesReborn', 'modern_duel_board.js') },
      { rel: 'ForbiddenMemoriesReborn/clean_map_patch.js', abs: path.join(ROOT, 'ForbiddenMemoriesReborn', 'clean_map_patch.js') }
    ];

    const keywordAnchors = [
      { match: /activar|set|trampa|trap|back|lista/i, patterns: ['window.updateActionButtonsState =', 'window.isTrapReady =', 'window.activateSetCard =', 'activateSetBtn'] },
      { match: /xyz|sincron|synchro|extra|fusion|fusión/i, patterns: ['window.extraClick =', 'window.openXyzExtraDeckSelector =', 'window.aiExtraSummon ='] },
      { match: /ataque|batalla|battle|daño|trampa|mirror|cylinder|torrential|torrencial/i, patterns: ['window.aiBattle =', 'window.checkSummonTraps =', 'window.promptPlayerTorrentialTribute ='] },
      { match: /ia|rival|jefe|boss|invoca|mano|robo|vector|mizar|zane/i, patterns: ['window.aiHandSummonOrSet =', 'window.startTurnDraw67 ='] },
      { match: /info|cuadro|imagen|dibujo|carta|tablero|zona|cementerio|deck/i, patterns: ['window.updateMdbLiveCardInfo =', 'function resolveModernCardImg(', 'window.cardHTML ='] }
    ];

    const selectedPatterns = new Set();
    keywordAnchors.forEach(group => {
      if (group.match.test(text)) {
        group.patterns.forEach(p => selectedPatterns.add(p));
      }
    });
    if (selectedPatterns.size === 0) {
      selectedPatterns.add('window.updateActionButtonsState =');
      selectedPatterns.add('function syncModernBoardVisuals()');
    }

    for (const sf of sourceFiles) {
      if (!fs.existsSync(sf.abs)) continue;
      let content = '';
      try { content = fs.readFileSync(sf.abs, 'utf8'); } catch (_) { continue; }
      for (const pat of selectedPatterns) {
        const idx = content.indexOf(pat);
        if (idx >= 0) {
          const start = Math.max(0, idx - 120);
          const end = Math.min(content.length, idx + 2400);
          snippets.push(`// --- ${sf.rel} (alrededor de "${pat}") ---\n${content.slice(start, end)}`);
          if (snippets.join('\n').length > 14000) break;
        }
      }
      if (snippets.join('\n').length > 14000) break;
    }

    return snippets.join('\n\n');
  }

  async function callGeminiVisionForFix(incident) {
    const cfg = getAiConfig();
    if (!cfg.apiKey) {
      throw new Error('NO_API_KEY: Configura tu GEMINI_API_KEY en el panel de Admin (o en las variables de entorno de Render) para activar las correcciones automáticas con IA.');
    }

    const codeContext = extractRelevantCodeContext(incident.description, incident.gameState);

    const systemPrompt = `Eres un ingeniero senior experto en JavaScript/HTML5 manteniendo el juego "Yu-Gi-Oh! Forbidden Memories Reborn" (un juego web + APK WebView).

FUNCIONES REALES DEL MOTOR GLOBAL (usa ÚNICAMENTE estos nombres reales, NO inventes startDuel/initDuel/startGame):
- Estado global del duelo: window.game (campos: turn 'player'|'enemy', first 'player'|'enemy', firstTurn, turnNo, plp, elp, hand, field, playerBack, enemyHand, enemy, enemyBack, extra, enemyExtra, selected, _turnStarts67, duelOver)
- Inicio de duelos de campaña: window.installStoryDecks(opp) y window.beginStoryDuel(opp)
- Inicio de duelo libre: window.customNewGame()
- Iniciar turno de la IA si el rival va primero: window.aiStart() o window.ai()
- Motor de turnos/robos/IA: window.startTurnDraw67(side), window.aiHandSummonOrSet(), window.aiExtraSummon(), window.aiBattle(), window.endTurn()
- Acciones del jugador: window.normalSummon(), window.setST(i), window.activateSTFromHand(i), window.activateSetCard(i), window.extraClick(i), window.select(zone, idx), window.attack()
- Render y UI: window.render(), window.updateActionButtonsState(), window.duelToast(msg), window.log(msg), window.isTrapReady(card)
- Selector de posición ATK/DEF: window.promptSummonPosition(card, label, cb)
- Panel de duelo moderno: #modernDuelBoard, #duelBoardWrapper, #mdbLiveCardInfo

El ADMINISTRADOR del juego te reporta un incidente o solicitud de mejora (posiblemente con captura de pantalla y snapshot del estado del duelo).
Tu trabajo es:
1. Analizar la imagen (si fue adjuntada), la descripción del problema/solicitud, el estado del juego y el código fuente relevante.
2. Diagnosticar con precisión la causa raíz o plan de integración.
3. Generar un parche HOTFIX en JavaScript puro que se ejecutará al cargar la página (después de clean_map_patch.js y modern_duel_board.js) para aplicarlo EN VIVO para todos los jugadores.

REGLAS ESTRICTAS PARA EL HOTFIX:
- Envuelve todo en una IIFE: (function(){ try { ... } catch(e){ console.warn('[Hotfix]', e); } })();
- NO uses imports/exports ni sintaxis incompatible. Usa JavaScript estándar compatible con navegadores y Android WebView.
- Preserva la funcionalidad existente envolviendo funciones REALES del juego (ej: const prev = window.installStoryDecks; window.installStoryDecks = function(){ ... };) o inyectando CSS/listeners defensivos.
- Si el hotfix engancha el inicio de duelo, engancha window.installStoryDecks (y/o window.customNewGame).
- Si es un problema puramente visual/CSS, inyecta un <style id="hotfix-...">.
- Si el problema NO se puede resolver de forma segura con un hotfix JS (por ejemplo falta un archivo de imagen binario en el servidor), explica claramente qué hacer y devuelve hotfixCode como cadena vacía "".

Responde ÚNICAMENTE con un objeto JSON válido (sin texto fuera del JSON, sin bloques markdown) con esta estructura exacta:
{
  "diagnosis": "Explicación clara en español de lo que ocurre o lo que se implementa",
  "rootCause": "Archivo/función real y causa técnica exacta",
  "hotfixTitle": "Título breve del parche (máx 60 chars)",
  "hotfixCode": "(function(){ ... })();",
  "confidence": "alta | media | baja",
  "notes": "Consejo o verificación recomendada para el admin"
}`;

    const userText = [
      `TÍTULO: ${incident.title || 'Incidente reportado por Admin'}`,
      `DESCRIPCIÓN DEL ADMIN: ${incident.description || '(Sin descripción)'}`,
      `MUNDO: ${incident.world || 'Desconocido'} | RIVAL: ${incident.opponent || 'N/A'}`,
      `ESTADO DEL DUELO (SNAPSHOT):`,
      JSON.stringify(incident.gameState || {}, null, 2).slice(0, 6000),
      incident.consoleLogs && incident.consoleLogs.length
        ? `ÚLTIMOS LOGS/ERRORES:\n${incident.consoleLogs.slice(-20).join('\n')}`
        : '',
      `FRAGMENTOS RELEVANTES DEL CÓDIGO ACTUAL:`,
      codeContext
    ].filter(Boolean).join('\n\n');

    const parts = [{ text: systemPrompt + '\n\n' + userText }];

    // Adjuntar imagen si viene en base64 (data:image/...;base64,...)
    if (incident.imageBase64 && typeof incident.imageBase64 === 'string') {
      const m = incident.imageBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (m) {
        parts.push({
          inline_data: {
            mime_type: m[1],
            data: m[2]
          }
        });
      }
    }

    // Descubrir dinámicamente los modelos activos en la cuenta del admin (evita fallos por modelos obsoletos)
    const discovered = await discoverAvailableGeminiModels(cfg.apiKey);
    const preferredOrder = [];
    if (cfg.model && cfg.model !== 'auto') preferredOrder.push(cfg.model);
    discovered.forEach(m => preferredOrder.push(m));
    ['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-2.5-pro', 'gemini-3-flash-preview'].forEach(m => preferredOrder.push(m));
    const modelsToTry = preferredOrder.filter((v, i, a) => v && v !== 'gemini-2.0-flash' && a.indexOf(v) === i).slice(0, 6);

    const attemptErrors = [];

    for (const modelName of modelsToTry) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
      try {
        const resp = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json'
            }
          })
        });

        const json = await resp.json();
        if (!resp.ok) {
          const msg = (json && json.error && json.error.message) ? json.error.message : `HTTP ${resp.status}`;
          attemptErrors.push(`${modelName}: ${msg}`);
          continue;
        }

        const rawText = json && json.candidates && json.candidates[0] && json.candidates[0].content && json.candidates[0].content.parts
          ? json.candidates[0].content.parts.map(p => p.text || '').join('\n').trim()
          : '';
        if (!rawText) {
          attemptErrors.push(`${modelName}: respuesta vacía`);
          continue;
        }

        // Limpiar posibles cercas ```json ... ``` y extraer el bloque JSON
        let cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
        const firstBrace = cleaned.indexOf('{');
        const lastBrace = cleaned.lastIndexOf('}');
        if (firstBrace >= 0 && lastBrace > firstBrace) {
          cleaned = cleaned.slice(firstBrace, lastBrace + 1);
        }
        const parsed = JSON.parse(cleaned);
        return {
          modelUsed: modelName,
          diagnosis: String(parsed.diagnosis || 'Sin diagnóstico'),
          rootCause: String(parsed.rootCause || ''),
          hotfixTitle: String(parsed.hotfixTitle || incident.title || 'Corrección IA'),
          hotfixCode: String(parsed.hotfixCode || ''),
          confidence: String(parsed.confidence || 'media'),
          notes: String(parsed.notes || ''),
          analyzedAt: Date.now()
        };
      } catch (e) {
        attemptErrors.push(`${modelName}: ${e.message}`);
      }
    }

    throw new Error('No se pudo analizar con Gemini (' + attemptErrors.slice(0, 3).join(' | ') + ')');
  }

  // ══════════════════════════════════════════════════════════════
  //  ENDPOINTS SOLO ADMIN
  // ══════════════════════════════════════════════════════════════

  // 1. Configuración de IA (estado, modelos disponibles en vivo y actualización de GEMINI_API_KEY)
  app.get('/api/admin/ai-config', requireAdmin, async (req, res) => {
    await ensureHydrated();
    const cfg = getAiConfig();
    const availableModels = cfg.apiKey ? await discoverAvailableGeminiModels(cfg.apiKey) : [];
    res.json({
      ok: true,
      configured: !!cfg.apiKey,
      maskedKey: cfg.apiKey ? ('••••' + cfg.apiKey.slice(-4)) : '',
      model: cfg.model,
      source: cfg.source,
      availableModels: availableModels.slice(0, 12)
    });
  });

  app.post('/api/admin/ai-config', requireAdmin, async (req, res) => {
    const { geminiApiKey, model } = req.body || {};
    const current = await readStoreAsync(AI_CONFIG_FILE, {});
    if (typeof geminiApiKey === 'string' && geminiApiKey.trim()) {
      current.geminiApiKey = geminiApiKey.trim();
    }
    if (typeof model === 'string' && model.trim()) {
      current.model = model.trim();
    }
    current.updatedAt = Date.now();
    await writeJsonSafe(AI_CONFIG_FILE, current);
    const cfg = getAiConfig();
    const availableModels = cfg.apiKey ? await discoverAvailableGeminiModels(cfg.apiKey) : [];
    res.json({
      ok: true,
      configured: !!cfg.apiKey,
      maskedKey: cfg.apiKey ? ('••••' + cfg.apiKey.slice(-4)) : '',
      model: cfg.model,
      source: cfg.source,
      availableModels: availableModels.slice(0, 12)
    });
  });

  // 2. Listar incidentes + hotfixes (siempre sincronizado con MongoDB Atlas)
  app.get('/api/admin/incidents', requireAdmin, async (req, res) => {
    const incidents = await readStoreAsync(INCIDENTS_FILE, []);
    const hotfixes = await readStoreAsync(HOTFIXES_FILE, []);
    res.json({ ok: true, incidents, hotfixes });
  });

  // 3. Reportar nuevo incidente (guarda INMEDIATAMENTE en MongoDB Atlas antes de llamar a la IA por si Render se reinicia!)
  app.post('/api/admin/incidents', requireAdmin, async (req, res) => {
    try {
      const body = req.body || {};
      const description = String(body.description || '').trim();
      if (!description) {
        return res.status(400).json({ ok: false, error: 'Debes describir el incidente.' });
      }

      // Limitar imagen a ~6MB base64 para proteger rendimiento y límite de documento MongoDB
      let imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64 : '';
      if (imageBase64.length > 6 * 1024 * 1024) {
        return res.status(400).json({ ok: false, error: 'La imagen es demasiado grande (máx ~4.5MB).' });
      }

      const id = 'INC-' + Date.now().toString(36).toUpperCase() + '-' + crypto.randomBytes(2).toString('hex').toUpperCase();
      const incident = {
        id,
        title: String(body.title || description.slice(0, 65)).trim(),
        description,
        imageBase64,
        world: body.world || null,
        opponent: body.opponent || null,
        gameState: body.gameState || null,
        consoleLogs: Array.isArray(body.consoleLogs) ? body.consoleLogs.slice(-30) : [],
        status: 'open',
        createdAt: Date.now(),
        aiAnalysis: null,
        hotfixId: null
      };

      const incidents = await readStoreAsync(INCIDENTS_FILE, []);
      incidents.unshift(incident);
      if (incidents.length > 40) incidents.length = 40;
      await writeJsonSafe(INCIDENTS_FILE, incidents);

      // Si el admin solicitó análisis IA inmediato y hay clave configurada:
      let aiError = null;
      if (body.autoAnalyze !== false) {
        const cfg = getAiConfig();
        if (cfg.apiKey) {
          try {
            const analysis = await callGeminiVisionForFix(incident);
            const syntaxCheck = analysis.hotfixCode ? validateHotfixSyntax(analysis.hotfixCode) : { ok: true };
            analysis.syntaxOk = syntaxCheck.ok;
            analysis.syntaxError = syntaxCheck.ok ? null : syntaxCheck.error;
            incident.aiAnalysis = analysis;
            incident.status = 'analyzed';
            await writeJsonSafe(INCIDENTS_FILE, incidents);
          } catch (err) {
            aiError = err.message;
          }
        } else {
          aiError = 'NO_API_KEY';
        }
      }

      res.json({ ok: true, incident, aiError });
    } catch (err) {
      console.error('[AdminFixes] Error creando incidente:', err);
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  // 4. Analizar / Re-analizar un incidente con Gemini Vision IA
  app.post('/api/admin/incidents/:id/analyze', requireAdmin, async (req, res) => {
    try {
      const incidents = await readStoreAsync(INCIDENTS_FILE, []);
      const incident = incidents.find(x => x.id === req.params.id);
      if (!incident) return res.status(404).json({ ok: false, error: 'Incidente no encontrado.' });

      const analysis = await callGeminiVisionForFix(incident);
      const syntaxCheck = analysis.hotfixCode ? validateHotfixSyntax(analysis.hotfixCode) : { ok: true };
      analysis.syntaxOk = syntaxCheck.ok;
      analysis.syntaxError = syntaxCheck.ok ? null : syntaxCheck.error;

      incident.aiAnalysis = analysis;
      if (incident.status === 'open') incident.status = 'analyzed';
      await writeJsonSafe(INCIDENTS_FILE, incidents);

      res.json({ ok: true, incident });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  // 5. Aprobar y aplicar corrección como Hotfix en Vivo
  app.post('/api/admin/incidents/:id/apply', requireAdmin, async (req, res) => {
    try {
      const incidents = await readStoreAsync(INCIDENTS_FILE, []);
      const incident = incidents.find(x => x.id === req.params.id);
      if (!incident) return res.status(404).json({ ok: false, error: 'Incidente no encontrado.' });

      const code = typeof (req.body && req.body.hotfixCode) === 'string'
        ? req.body.hotfixCode.trim()
        : (incident.aiAnalysis && incident.aiAnalysis.hotfixCode ? incident.aiAnalysis.hotfixCode.trim() : '');

      const title = String((req.body && req.body.hotfixTitle) || (incident.aiAnalysis && incident.aiAnalysis.hotfixTitle) || incident.title || 'Hotfix Admin').trim();

      const check = validateHotfixSyntax(code);
      if (!check.ok) {
        return res.status(400).json({ ok: false, error: check.error });
      }

      const hotfixes = await readStoreAsync(HOTFIXES_FILE, []);
      let existing = incident.hotfixId ? hotfixes.find(h => h.id === incident.hotfixId) : null;
      if (existing) {
        existing.title = title;
        existing.code = code;
        existing.enabled = true;
        existing.updatedAt = Date.now();
      } else {
        existing = {
          id: 'HF-' + Date.now().toString(36).toUpperCase(),
          incidentId: incident.id,
          title,
          diagnosis: (incident.aiAnalysis && incident.aiAnalysis.diagnosis) || incident.description,
          code,
          enabled: true,
          createdAt: Date.now(),
          updatedAt: Date.now()
        };
        hotfixes.unshift(existing);
      }

      incident.hotfixId = existing.id;
      incident.status = 'resolved';
      if (incident.aiAnalysis) incident.aiAnalysis.hotfixCode = code;

      await writeJsonSafe(HOTFIXES_FILE, hotfixes);
      await writeJsonSafe(INCIDENTS_FILE, incidents);

      // Sincronizar hotfixes activos a GitHub si está configurado
      syncFileToGitHub('data/admin_hotfixes.json', JSON.stringify(hotfixes, null, 2), `fix(admin-hotfix): apply ${existing.id} - ${title} [skip ci]`);

      res.json({ ok: true, hotfix: existing, incident });
    } catch (err) {
      res.status(500).json({ ok: false, error: err.message });
    }
  });

  // 6. Eliminar incidente
  app.delete('/api/admin/incidents/:id', requireAdmin, async (req, res) => {
    const incidents = await readStoreAsync(INCIDENTS_FILE, []);
    const next = incidents.filter(x => x.id !== req.params.id);
    await writeJsonSafe(INCIDENTS_FILE, next);
    res.json({ ok: true });
  });

  // 7. Activar / Desactivar (Revertir) un Hotfix en Vivo
  app.post('/api/admin/hotfixes/:id/toggle', requireAdmin, async (req, res) => {
    const hotfixes = await readStoreAsync(HOTFIXES_FILE, []);
    const hf = hotfixes.find(h => h.id === req.params.id);
    if (!hf) return res.status(404).json({ ok: false, error: 'Hotfix no encontrado.' });
    hf.enabled = !hf.enabled;
    hf.updatedAt = Date.now();
    await writeJsonSafe(HOTFIXES_FILE, hotfixes);
    syncFileToGitHub('data/admin_hotfixes.json', JSON.stringify(hotfixes, null, 2), `chore(admin-hotfix): toggle ${hf.id} (${hf.enabled ? 'on' : 'off'}) [skip ci]`);
    res.json({ ok: true, hotfix: hf });
  });

  app.delete('/api/admin/hotfixes/:id', requireAdmin, async (req, res) => {
    const hotfixes = await readStoreAsync(HOTFIXES_FILE, []);
    const next = hotfixes.filter(h => h.id !== req.params.id);
    await writeJsonSafe(HOTFIXES_FILE, next);
    syncFileToGitHub('data/admin_hotfixes.json', JSON.stringify(next, null, 2), `chore(admin-hotfix): delete ${req.params.id} [skip ci]`);
    res.json({ ok: true });
  });

  // ══════════════════════════════════════════════════════════════
  //  ENDPOINT PÚBLICO DE SOLO LECTURA: HOTFIXES ACTIVOS EN VIVO
  // ══════════════════════════════════════════════════════════════
  app.get('/api/hotfixes/active.js', async (req, res) => {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    const allHotfixes = await readStoreAsync(HOTFIXES_FILE, []);
    const hotfixes = (allHotfixes || []).filter(h => h && h.enabled && h.code);
    if (!hotfixes.length) {
      return res.send('/* FMR Live Hotfixes: 0 activos */\nwindow.__FMR_ACTIVE_HOTFIXES = [];');
    }
    const chunks = [
      '/* FMR Live Hotfixes (Aprobados por Admin) */',
      'window.__FMR_ACTIVE_HOTFIXES = window.__FMR_ACTIVE_HOTFIXES || [];'
    ];
    for (const hf of hotfixes) {
      chunks.push(
        `\n// Hotfix ${hf.id}: ${String(hf.title || '').replace(/[\r\n]/g, ' ')}\n` +
        `if (!window.__FMR_ACTIVE_HOTFIXES.includes(${JSON.stringify(hf.id)})) {\n` +
        `  try {\n${hf.code}\n    window.__FMR_ACTIVE_HOTFIXES.push(${JSON.stringify(hf.id)});\n` +
        `    console.log('[FMR Hotfix Applied]', ${JSON.stringify(hf.id)}, ${JSON.stringify(hf.title)});\n` +
        `  } catch (hfErr) { console.warn('[FMR Hotfix Error]', ${JSON.stringify(hf.id)}, hfErr); }\n` +
        `}`
      );
    }
    res.send(chunks.join('\n'));
  });

  return { hydrateFromDb };
};
