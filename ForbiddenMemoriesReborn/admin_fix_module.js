/* ============================================================================
   MÓDULO DE CORRECCIONES CON IA (SOLO ADMIN) + CARGADOR DE HOTFIXES EN VIVO
   - Carga automáticamente hotfixes aprobados por el Admin (/api/hotfixes/active.js)
   - Botón flotante discreto (🛠️) visible SOLO para cuentas de Administrador
   - Permite adjuntar captura/imagen + snapshot automático del duelo y solicitar
     diagnóstico + corrección en vivo mediante Gemini Vision API.
   ============================================================================ */
(function initAdminFixModule() {
  if (window.__fmrAdminFixModuleLoaded) return;
  window.__fmrAdminFixModuleLoaded = true;

  var TOKEN_KEY = 'fmr_admin_token';
  var _recentErrors = [];

  // Capturar errores JS silenciosamente para adjuntarlos a los reportes del Admin
  window.addEventListener('error', function(ev) {
    try {
      _recentErrors.push('[ERR] ' + (ev.message || 'Error') + (ev.lineno ? ' (L' + ev.lineno + ')' : ''));
      if (_recentErrors.length > 25) _recentErrors.shift();
    } catch (_) {}
  });
  window.addEventListener('unhandledrejection', function(ev) {
    try {
      var msg = ev.reason && ev.reason.message ? ev.reason.message : String(ev.reason || 'Promise rejected');
      _recentErrors.push('[PROMISE] ' + msg);
      if (_recentErrors.length > 25) _recentErrors.shift();
    } catch (_) {}
  });

  // 1. CARGADOR AUTOMÁTICO DE HOTFIXES EN VIVO (Web + APK con internet)
  window.loadFmrLiveHotfixes = function() {
    try {
      fetch('/api/hotfixes/active.js?t=' + Date.now(), { cache: 'no-store' })
        .then(function(r) { return r.ok ? r.text() : ''; })
        .then(function(jsCode) {
          if (!jsCode || jsCode.indexOf('0 activos') >= 0) return;
          try {
            var fn = new Function(jsCode);
            fn();
          } catch (execErr) {
            console.warn('[FMR Live Hotfix Exec Error]', execErr);
          }
        })
        .catch(function() { /* Modo offline: continuar normalmente */ });
    } catch (_) {}
  };
  setTimeout(window.loadFmrLiveHotfixes, 900);

  // 2. DETECTAR SI EL USUARIO ACTUAL ES ADMIN
  function isAdminAccountActive() {
    try {
      if (localStorage.getItem(TOKEN_KEY)) return true;
      var acc = String(window.activeAccount || localStorage.getItem('fmr_active_account') || '').trim().toLowerCase();
      if (acc === 'admin' || acc === 'josue') return true;
      var raw = localStorage.getItem('FMR_REBORN_STORY_V3000');
      if (raw) {
        var parsed = JSON.parse(raw);
        var nm = String((parsed && parsed.name) || '').trim().toLowerCase();
        if (nm === 'admin' || nm === 'josue') return true;
      }
    } catch (_) {}
    return false;
  }

  // 3. CAPTURAR SNAPSHOT TÉCNICO DEL ESTADO ACTUAL DEL DUELO
  function captureGameSnapshot() {
    var g = (typeof game !== 'undefined' && game) ? game : window.game;
    var simplifyCard = function(c) {
      if (!c) return null;
      return {
        name: c.name || c[0] || '',
        kind: c.kind || c.type || '',
        atk: c.atk,
        def: c.def,
        pos: c.pos,
        set: !!c.set,
        faceDown: !!(c.faceDown || c.faceDownSet103),
        readyTurn: c.readyTurn,
        setSide: c.setSide,
        setTurn: c.setTurn,
        value: c.value
      };
    };
    var logEl = document.getElementById('log');
    var recentLogLines = [];
    if (logEl) {
      recentLogLines = (logEl.innerText || '').split('\n').map(function(s) { return s.trim(); }).filter(Boolean).slice(-12);
    }
    if (!g) {
      return {
        inDuel: false,
        world: window.currentWorld || null,
        account: window.activeAccount || null,
        viewport: window.innerWidth + 'x' + window.innerHeight,
        recentLog: recentLogLines
      };
    }
    return {
      inDuel: true,
      world: g._currentWorld || window.currentWorld || null,
      opponent: window.storyOpponent || window.lastDuelOpponent || null,
      turn: g.turn,
      turnNo: g.turnNo,
      phase: document.body ? document.body.getAttribute('data-player-phase114') : null,
      plp: g.plp,
      elp: g.elp,
      selected: g.selected || [],
      handCount: (g.hand || []).length,
      hand: (g.hand || []).map(simplifyCard),
      field: (g.field || []).map(simplifyCard),
      playerBack: (g.playerBack || []).map(simplifyCard),
      enemy: (g.enemy || []).map(simplifyCard),
      enemyBackCount: (g.enemyBack || []).filter(Boolean).length,
      extraCount: (g.extra || []).length,
      viewport: window.innerWidth + 'x' + window.innerHeight,
      recentLog: recentLogLines
    };
  }

  // 4. ESTILOS DEL BOTÓN Y MODAL ADMIN
  var st = document.createElement('style');
  st.id = 'fmr-admin-fix-css';
  st.textContent = `
    #fmrAdminFixFab {
      position: fixed;
      top: calc(max(6px, env(safe-area-inset-top)) + 4px);
      right: 88px;
      z-index: 999990;
      display: none;
      align-items: center;
      gap: 4px;
      padding: 5px 9px;
      border-radius: 999px;
      border: 1.5px solid rgba(255, 215, 0, 0.72);
      background: linear-gradient(135deg, rgba(42, 26, 8, 0.92), rgba(20, 14, 34, 0.94));
      color: #ffe382;
      font-family: 'Segoe UI', system-ui, sans-serif;
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 0.04em;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.65), 0 0 10px rgba(255, 215, 0, 0.28);
      backdrop-filter: blur(6px);
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }
    #fmrAdminFixFab:hover {
      transform: scale(1.05);
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.8), 0 0 16px rgba(255, 215, 0, 0.6);
    }
    #fmrAdminFixModal {
      position: fixed;
      inset: 0;
      z-index: 1000050;
      background: rgba(5, 8, 18, 0.88);
      backdrop-filter: blur(6px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 14px;
      box-sizing: border-box;
      font-family: 'Segoe UI', system-ui, sans-serif;
    }
    .fmr-af-box {
      width: min(540px, 96vw);
      max-height: 90dvh;
      overflow-y: auto;
      background: linear-gradient(180deg, #141a2e 0%, #0b0f1c 100%);
      border: 2px solid #ffd700;
      border-radius: 14px;
      padding: 16px;
      box-shadow: 0 18px 50px rgba(0, 0, 0, 0.92), 0 0 28px rgba(255, 215, 0, 0.22);
      color: #eef4ff;
      display: flex;
      flex-direction: column;
      gap: 10px;
      box-sizing: border-box;
    }
    .fmr-af-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid rgba(255, 215, 0, 0.25);
      padding-bottom: 8px;
    }
    .fmr-af-title {
      font-size: 15px;
      font-weight: 900;
      color: #ffd700;
      letter-spacing: 0.04em;
    }
    .fmr-af-close {
      background: rgba(255, 255, 255, 0.1);
      border: 1px solid rgba(255, 255, 255, 0.2);
      color: #fff;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      cursor: pointer;
      font-weight: 900;
    }
    .fmr-af-label {
      font-size: 11px;
      font-weight: 800;
      color: #9ec0e0;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .fmr-af-input, .fmr-af-textarea {
      width: 100%;
      background: #070b15;
      border: 1px solid rgba(110, 175, 220, 0.35);
      border-radius: 8px;
      padding: 9px 10px;
      color: #f0f6ff;
      font-size: 13px;
      box-sizing: border-box;
      font-family: inherit;
    }
    .fmr-af-textarea {
      min-height: 76px;
      resize: vertical;
    }
    .fmr-af-code {
      width: 100%;
      min-height: 110px;
      background: #050811;
      border: 1px solid rgba(0, 220, 255, 0.38);
      border-radius: 8px;
      padding: 8px;
      color: #88f7c0;
      font-family: Consolas, monospace;
      font-size: 11.5px;
      box-sizing: border-box;
      resize: vertical;
    }
    .fmr-af-preview {
      max-height: 170px;
      max-width: 100%;
      border-radius: 8px;
      border: 1px solid rgba(255, 215, 0, 0.4);
      display: none;
      object-fit: contain;
      background: #04060d;
      align-self: center;
    }
    .fmr-af-row {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .fmr-af-btn {
      flex: 1;
      min-width: 120px;
      padding: 10px 12px;
      border-radius: 9px;
      border: 1.5px solid transparent;
      font-size: 12.5px;
      font-weight: 900;
      cursor: pointer;
      color: #fff;
      text-align: center;
      text-decoration: none;
    }
    .fmr-af-btn-gold { background: linear-gradient(135deg, #c68d14, #8c5c08); border-color: #ffe27a; }
    .fmr-af-btn-green { background: linear-gradient(135deg, #1b8a48, #0f5d30); border-color: #5ef59b; }
    .fmr-af-btn-blue { background: linear-gradient(135deg, #1b5fa8, #103b6b); border-color: #66d9ff; }
    .fmr-af-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .fmr-af-status {
      padding: 9px 11px;
      border-radius: 8px;
      font-size: 12px;
      line-height: 1.4;
      display: none;
    }
    .fmr-af-status.ok { display: block; background: rgba(20, 95, 48, 0.4); border: 1px solid #45e080; color: #b7ffd0; }
    .fmr-af-status.err { display: block; background: rgba(120, 20, 32, 0.45); border: 1px solid #ff6b7b; color: #ffd0d6; }
    .fmr-af-status.info { display: block; background: rgba(18, 62, 110, 0.45); border: 1px solid #59c8ff; color: #d1f1ff; }
    .fmr-af-result {
      background: rgba(8, 14, 26, 0.9);
      border: 1px solid rgba(102, 217, 255, 0.45);
      border-radius: 10px;
      padding: 10px;
      display: none;
      flex-direction: column;
      gap: 7px;
      font-size: 12px;
    }
  `;
  document.head.appendChild(st);

  // 5. BOTÓN FLOTANTE SOLO PARA ADMIN
  function ensureAdminFab() {
    var fab = document.getElementById('fmrAdminFixFab');
    if (!fab) {
      fab = document.createElement('button');
      fab.id = 'fmrAdminFixFab';
      fab.type = 'button';
      fab.title = 'Módulo de Correcciones con IA (Solo Admin)';
      fab.textContent = '🛠️ FIX IA';
      fab.onclick = function() { window.openAdminFixModal(); };
      document.body.appendChild(fab);
    }
    fab.style.display = isAdminAccountActive() ? 'inline-flex' : 'none';
  }

  // 6. MODAL INTERACTIVO IN-GAME DE CORRECCIONES (SOLO ADMIN)
  window.openAdminFixModal = function() {
    var old = document.getElementById('fmrAdminFixModal');
    if (old) old.remove();

    var token = localStorage.getItem(TOKEN_KEY) || '';
    var snapshot = captureGameSnapshot();
    var imageBase64 = '';
    var currentIncident = null;

    var overlay = document.createElement('div');
    overlay.id = 'fmrAdminFixModal';
    overlay.innerHTML =
      '<div class="fmr-af-box">' +
        '<div class="fmr-af-head">' +
          '<div class="fmr-af-title">🛠️ MÓDULO DE CORRECCIONES IA · ADMIN</div>' +
          '<button type="button" class="fmr-af-close" id="fmrAfCloseBtn">✕</button>' +
        '</div>' +
        '<div id="fmrAfAuthSection" style="display:' + (token ? 'none' : 'flex') + ';flex-direction:column;gap:8px;">' +
          '<div style="font-size:12px;color:#cde0f5;">Inicia sesión con tus credenciales de Administrador para reportar y aplicar correcciones con IA.</div>' +
          '<label class="fmr-af-label">Usuario Admin</label>' +
          '<input id="fmrAfUser" class="fmr-af-input" value="admin" autocomplete="username" />' +
          '<label class="fmr-af-label">Contraseña Admin</label>' +
          '<input id="fmrAfPass" type="password" class="fmr-af-input" placeholder="Contraseña de administrador" autocomplete="current-password" />' +
          '<button type="button" class="fmr-af-btn fmr-af-btn-gold" id="fmrAfLoginBtn">🔐 VERIFICAR ADMIN</button>' +
        '</div>' +
        '<div id="fmrAfMainSection" style="display:' + (token ? 'flex' : 'none') + ';flex-direction:column;gap:9px;">' +
          '<div style="font-size:11.5px;color:#9ec4e2;background:rgba(0,0,0,0.35);padding:6px 9px;border-radius:7px;border:1px solid rgba(255,255,255,0.1);">' +
            '📡 Contexto capturado: <b>Mundo ' + (snapshot.world || '-') + '</b> · Rival: <b>' + (snapshot.opponent || 'Menú/Mapa') + '</b>' +
            (snapshot.inDuel ? (' · Turno ' + snapshot.turnNo + ' (' + (snapshot.phase || snapshot.turn) + ')') : '') +
          '</div>' +
          '<label class="fmr-af-label">📸 Imagen / Captura del incidente (archivo o Ctrl+V)</label>' +
          '<input type="file" id="fmrAfFile" accept="image/*" class="fmr-af-input" />' +
          '<img id="fmrAfPreview" class="fmr-af-preview" alt="Vista previa" />' +
          '<label class="fmr-af-label">📝 Describe qué está fallando *</label>' +
          '<textarea id="fmrAfDesc" class="fmr-af-textarea" placeholder="Ej: Estoy en Mundo GX y las cartas SET dicen LISTA pero el botón ACTIVAR aparece deshabilitado..."></textarea>' +
          '<div class="fmr-af-row">' +
            '<button type="button" class="fmr-af-btn fmr-af-btn-gold" id="fmrAfSendBtn">🤖 REPORTAR Y CORREGIR CON IA</button>' +
            '<a class="fmr-af-btn fmr-af-btn-blue" href="https://yugiohreborn.onrender.com/admin" target="_blank" rel="noopener">⚙️ PANEL ADMIN</a>' +
          '</div>' +
          '<div id="fmrAfResult" class="fmr-af-result">' +
            '<div style="font-weight:900;color:#66e8ff;">🤖 DIAGNÓSTICO DE LA IA</div>' +
            '<div id="fmrAfDiagText" style="color:#eaf4ff;"></div>' +
            '<div id="fmrAfRootText" style="color:#ffd966;font-size:11px;"></div>' +
            '<label class="fmr-af-label" style="margin-top:4px;">Código Hotfix generado (editable antes de aplicar)</label>' +
            '<textarea id="fmrAfHotfixCode" class="fmr-af-code"></textarea>' +
            '<button type="button" class="fmr-af-btn fmr-af-btn-green" id="fmrAfApplyBtn">✅ APLICAR CORRECCIÓN EN VIVO AHORA</button>' +
          '</div>' +
        '</div>' +
        '<div id="fmrAfStatus" class="fmr-af-status"></div>' +
      '</div>';

    document.body.appendChild(overlay);

    var statusEl = document.getElementById('fmrAfStatus');
    function setStatus(type, msg) {
      statusEl.className = 'fmr-af-status ' + type;
      statusEl.textContent = msg;
    }

    document.getElementById('fmrAfCloseBtn').onclick = function() { overlay.remove(); };
    overlay.onclick = function(e) { if (e.target === overlay) overlay.remove(); };

    function loadImageFile(file) {
      if (!file || !file.type || file.type.indexOf('image/') !== 0) return;
      var reader = new FileReader();
      reader.onload = function(ev) {
        // Comprimir suavemente si la imagen es muy grande
        var img = new Image();
        img.onload = function() {
          var maxDim = 1280;
          var w = img.width, h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) { h = Math.round(h * maxDim / w); w = maxDim; }
            else { w = Math.round(w * maxDim / h); h = maxDim; }
          }
          var cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          cv.getContext('2d').drawImage(img, 0, 0, w, h);
          imageBase64 = cv.toDataURL('image/jpeg', 0.82);
          var prev = document.getElementById('fmrAfPreview');
          if (prev) { prev.src = imageBase64; prev.style.display = 'block'; }
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    }

    var fileInput = document.getElementById('fmrAfFile');
    if (fileInput) {
      fileInput.onchange = function() {
        if (fileInput.files && fileInput.files[0]) loadImageFile(fileInput.files[0]);
      };
    }

    // Permitir pegar captura con Ctrl+V dentro del modal
    overlay.addEventListener('paste', function(ev) {
      var items = ev.clipboardData && ev.clipboardData.items;
      if (!items) return;
      for (var k = 0; k < items.length; k++) {
        if (items[k].type && items[k].type.indexOf('image/') === 0) {
          loadImageFile(items[k].getAsFile());
          setStatus('info', '📸 Imagen pegada desde el portapapeles.');
          break;
        }
      }
    });

    // Login Admin
    var loginBtn = document.getElementById('fmrAfLoginBtn');
    if (loginBtn) {
      loginBtn.onclick = async function() {
        var u = (document.getElementById('fmrAfUser').value || '').trim();
        var p = document.getElementById('fmrAfPass').value || '';
        loginBtn.disabled = true;
        setStatus('info', 'Verificando credenciales de administrador...');
        try {
          var r = await fetch('/api/admin/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: u, password: p })
          });
          var d = await r.json();
          if (d && d.ok && d.token) {
            token = d.token;
            localStorage.setItem(TOKEN_KEY, token);
            document.getElementById('fmrAfAuthSection').style.display = 'none';
            document.getElementById('fmrAfMainSection').style.display = 'flex';
            setStatus('ok', '✅ Sesión de administrador verificada.');
          } else {
            setStatus('err', '❌ ' + ((d && d.error) || 'Credenciales incorrectas.'));
          }
        } catch (err) {
          setStatus('err', '❌ Error de conexión: ' + err.message);
        } finally {
          loginBtn.disabled = false;
        }
      };
    }

    // Enviar reporte + análisis IA
    var sendBtn = document.getElementById('fmrAfSendBtn');
    if (sendBtn) {
      sendBtn.onclick = async function() {
        var desc = (document.getElementById('fmrAfDesc').value || '').trim();
        if (!desc) {
          setStatus('err', 'Describe brevemente el incidente antes de enviarlo.');
          return;
        }
        sendBtn.disabled = true;
        setStatus('info', '🤖 Enviando imagen y estado del juego a la IA para diagnóstico y corrección...');
        try {
          var r = await fetch('/api/admin/incidents', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + token
            },
            body: JSON.stringify({
              description: desc,
              imageBase64: imageBase64,
              world: snapshot.world,
              opponent: snapshot.opponent,
              gameState: snapshot,
              consoleLogs: _recentErrors.slice(),
              autoAnalyze: true
            })
          });
          if (r.status === 401) {
            localStorage.removeItem(TOKEN_KEY);
            token = '';
            document.getElementById('fmrAfAuthSection').style.display = 'flex';
            document.getElementById('fmrAfMainSection').style.display = 'none';
            setStatus('err', 'Tu sesión admin expiró. Vuelve a iniciar sesión.');
            return;
          }
          var d = await r.json();
          if (!d || !d.ok) {
            setStatus('err', '❌ ' + ((d && d.error) || 'No se pudo registrar el incidente.'));
            return;
          }
          currentIncident = d.incident;
          if (d.incident && d.incident.aiAnalysis) {
            var ai = d.incident.aiAnalysis;
            document.getElementById('fmrAfDiagText').textContent = ai.diagnosis || '';
            document.getElementById('fmrAfRootText').textContent = 'Causa raíz: ' + (ai.rootCause || 'N/A') + ' · Confianza: ' + (ai.confidence || 'media');
            document.getElementById('fmrAfHotfixCode').value = ai.hotfixCode || '';
            document.getElementById('fmrAfResult').style.display = 'flex';
            if (ai.syntaxOk === false) {
              setStatus('err', '⚠️ Incidente guardado, pero el código generado tuvo advertencia de sintaxis: ' + ai.syntaxError);
            } else {
              setStatus('ok', '✅ Incidente ' + d.incident.id + ' analizado por IA (' + ai.modelUsed + '). Revisa y presiona "Aplicar Corrección en Vivo".');
            }
          } else if (d.aiError === 'NO_API_KEY') {
            setStatus('info', '✅ Incidente ' + d.incident.id + ' guardado en /admin. Para correcciones automáticas con IA, configura tu GEMINI_API_KEY en el Panel Admin → pestaña "🛠️ Correcciones IA".');
          } else if (d.aiError) {
            setStatus('err', '✅ Incidente guardado (' + d.incident.id + '), pero la IA reportó: ' + d.aiError);
          } else {
            setStatus('ok', '✅ Incidente ' + d.incident.id + ' guardado correctamente.');
          }
        } catch (err) {
          setStatus('err', '❌ Error de red: ' + err.message);
        } finally {
          sendBtn.disabled = false;
        }
      };
    }

    // Aplicar Hotfix en Vivo
    var applyBtn = document.getElementById('fmrAfApplyBtn');
    if (applyBtn) {
      applyBtn.onclick = async function() {
        if (!currentIncident) return;
        var code = (document.getElementById('fmrAfHotfixCode').value || '').trim();
        if (!code) {
          setStatus('err', 'No hay código de corrección para aplicar.');
          return;
        }
        applyBtn.disabled = true;
        setStatus('info', 'Aplicando corrección en vivo al servidor y a tu partida actual...');
        try {
          var r = await fetch('/api/admin/incidents/' + encodeURIComponent(currentIncident.id) + '/apply', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + token
            },
            body: JSON.stringify({ hotfixCode: code })
          });
          var d = await r.json();
          if (!d || !d.ok) {
            setStatus('err', '❌ ' + ((d && d.error) || 'No se pudo aplicar el parche.'));
            return;
          }
          // Aplicar también inmediatamente en la ventana actual
          try {
            (new Function(code))();
            if (typeof window.render === 'function') window.render();
          } catch (localErr) {
            console.warn('[AdminFix Local Apply]', localErr);
          }
          setStatus('ok', '🚀 ¡Corrección ' + d.hotfix.id + ' aplicada EN VIVO para todos los jugadores y en esta partida!');
        } catch (err) {
          setStatus('err', '❌ Error aplicando hotfix: ' + err.message);
        } finally {
          applyBtn.disabled = false;
        }
      };
    }
  };

  setInterval(ensureAdminFab, 1000);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureAdminFab);
  } else {
    ensureAdminFab();
  }
})();
