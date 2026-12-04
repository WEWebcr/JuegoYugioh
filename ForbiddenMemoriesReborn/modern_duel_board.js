/* ============================================================================
   MODERN 2D DUEL BOARD ENGINE (YGO OMEGA / NEXUS INSPIRED)
   Replaces the legacy 3-column layout with a unified 7x5 dark cyber grid,
   authentic card backs, crisp full-artwork cards, and sleek integrated HUD.
   ============================================================================ */
(function initModernDuelBoard() {
  if (window.__modernDuelBoardLoaded) return;
  window.__modernDuelBoardLoaded = true;

  var CARD_BACK_SRC = 'assets/card_back.jpg';

  // 1. INJECT AUTHORITATIVE MODERN BOARD CSS (high-specificity overrides over all legacy rules)
  var style = document.createElement('style');
  style.id = 'fmr-modern-duel-board-css';
  style.textContent = `
    /* Neutralize legacy clutter, portrait nag, and artificial zoom (ONLY hide APK HUD when actually inside an active duel!) */
    body #duelTopHeader,
    body #campaignDuelHud3000,
    body .viewNav,
    body #fmr-mobile-action-bar,
    body #fmr-mobile-portrait-prompt,
    body #cardInfoPanel,
    body .cardInfoPanel,
    body .rowTitle,
    body .boardCenter > .section,
    body.mdb-active-duel #fmr-mobile-floating-hud,
    body.mdb-active-duel .versionBadge {
      display: none !important;
      visibility: hidden !important;
      pointer-events: none !important;
    }

    /* Dock floating music button cleanly under top-left icons ONLY during an active duel */
    body.mdb-active-duel #musicToggle302 {
      width: 30px !important;
      height: 30px !important;
      font-size: 13px !important;
      top: calc(max(6px, env(safe-area-inset-top)) + 38px) !important;
      left: 6px !important;
      bottom: auto !important;
      right: auto !important;
      border-radius: 8px !important;
      opacity: 0.78 !important;
      background: rgba(16, 18, 32, 0.72) !important;
      border: 1px solid rgba(255, 255, 255, 0.14) !important;
      box-shadow: none !important;
      z-index: 30 !important;
    }

    /* Fullscreen clean viewport when duel board is visible */
    body.in-duel,
    body.view-field,
    body.view-hand {
      margin: 0 !important;
      padding: 0 !important;
      background: #0d131f !important;
      overflow: hidden !important;
      width: 100vw !important;
      height: 100dvh !important;
      min-height: 100dvh !important;
      max-height: 100dvh !important;
      display: block !important;
      font-family: 'Segoe UI', system-ui, -apple-system, Roboto, Arial, sans-serif !important;
      -webkit-tap-highlight-color: transparent;
      user-select: none;
    }

    body.in-duel .wrap,
    body.view-field .wrap,
    body.view-hand .wrap {
      width: 100vw !important;
      max-width: 100vw !important;
      height: 100dvh !important;
      margin: 0 !important;
      padding: 0 !important;
      zoom: 1 !important;
      display: block !important;
    }

    body #duelBoardWrapper {
      position: fixed !important;
      inset: 0 !important;
      width: 100vw !important;
      height: 100dvh !important;
      margin: 0 !important;
      padding: 0 !important;
      overflow: hidden !important;
      box-sizing: border-box !important;
      background:
        radial-gradient(ellipse 85% 48% at 50% 0%, rgba(76, 44, 124, 0.32) 0%, transparent 72%),
        radial-gradient(ellipse 85% 48% at 50% 100%, rgba(16, 108, 118, 0.34) 0%, transparent 72%),
        linear-gradient(180deg, #161124 0%, #171326 38%, #131626 50%, #0d1d24 66%, #09181f 100%) !important;
      z-index: 10;
    }

    /* Subtle cyber mat grid overlay */
    body #duelBoardWrapper::before {
      content: '';
      position: absolute;
      inset: 0;
      pointer-events: none;
      background-image:
        linear-gradient(rgba(120, 195, 225, 0.042) 1px, transparent 1px),
        linear-gradient(90deg, rgba(120, 195, 225, 0.042) 1px, transparent 1px);
      background-size: 28px 28px;
      z-index: 0;
    }

    /* Field Spell ambient tint */
    body #duelBoardWrapper.field-theme-yami {
      background:
        radial-gradient(ellipse 80% 50% at 50% 50%, rgba(88, 28, 135, 0.28) 0%, transparent 72%),
        linear-gradient(180deg, #140c24 0%, #180f2c 50%, #101022 100%) !important;
    }
    body #duelBoardWrapper.field-theme-mountain {
      background:
        radial-gradient(ellipse 80% 50% at 50% 50%, rgba(154, 86, 32, 0.24) 0%, transparent 72%),
        linear-gradient(180deg, #1b1420 0%, #1d161b 50%, #121c20 100%) !important;
    }
    body #duelBoardWrapper.field-theme-village {
      background:
        radial-gradient(ellipse 80% 50% at 50% 50%, rgba(30, 115, 165, 0.26) 0%, transparent 72%),
        linear-gradient(180deg, #12142b 0%, #101d32 50%, #0a1f28 100%) !important;
    }

    /* Responsive Slot Dimensions (exact 59:86 Yu-Gi-Oh! card proportion, zero scroll on all screens) */
    body #modernDuelBoard.board {
      --mdb-gap: clamp(3px, 0.8vw, 6px);
      --mdb-slot-w: min(calc((96vw - 6 * var(--mdb-gap) - 8px) / 7), calc((100dvh - 98px) / 7.30 * 0.686), 86px);
      --mdb-slot-h: calc(var(--mdb-slot-w) / 0.686);
      --mdb-board-w: calc(7 * var(--mdb-slot-w) + 6 * var(--mdb-gap));
      position: relative !important;
      z-index: 1 !important;
      width: 100vw !important;
      height: 100dvh !important;
      max-width: 100vw !important;
      margin: 0 auto !important;
      padding: max(4px, env(safe-area-inset-top)) 4px max(8px, env(safe-area-inset-bottom)) 4px !important;
      box-sizing: border-box !important;
      background: transparent !important;
      border: none !important;
      box-shadow: none !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: space-between !important;
      align-items: center !important;
      gap: 3px !important;
      grid-template-columns: none !important;
      overflow: hidden !important;
    }

    /* ================= TOP ROW: Controls + Opponent Hand + Opponent LP ================= */
    body #modernDuelBoard .mdb-top-row {
      width: min(98vw, calc(var(--mdb-board-w) + 12px));
      display: grid;
      grid-template-columns: minmax(68px, 1fr) auto minmax(74px, 1fr);
      align-items: center;
      gap: 4px;
      padding: 2px 2px 0;
      box-sizing: border-box;
      flex-shrink: 0;
      z-index: 15;
    }

    body #modernDuelBoard .mdb-top-left {
      display: flex;
      align-items: center;
      gap: 5px;
      justify-self: start;
    }

    body #modernDuelBoard .mdb-icon-btn {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: rgba(16, 18, 32, 0.72);
      color: #d8e2f0;
      font-size: 14px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      backdrop-filter: blur(6px);
      transition: all 0.16s ease;
      padding: 0;
    }
    body #modernDuelBoard .mdb-icon-btn:hover,
    body #modernDuelBoard .mdb-icon-btn:active {
      border-color: rgba(120, 200, 255, 0.65);
      background: rgba(30, 38, 62, 0.92);
      transform: scale(0.95);
    }
    body #modernDuelBoard .mdb-surrender-icon {
      border-color: rgba(255, 92, 114, 0.35);
      background: rgba(54, 16, 26, 0.68);
    }
    body #modernDuelBoard .mdb-surrender-icon:hover,
    body #modernDuelBoard .mdb-surrender-icon:active {
      border-color: rgba(255, 92, 114, 0.85);
      background: rgba(95, 22, 36, 0.92);
    }

    body #modernDuelBoard .mdb-enemy-hand {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 3px;
      min-height: calc(var(--mdb-slot-h) * 0.84);
      max-width: calc(5.2 * var(--mdb-slot-w));
      overflow: visible;
    }

    body #modernDuelBoard .mdb-opp-hand-card {
      width: calc(var(--mdb-slot-w) * 0.84);
      height: calc(var(--mdb-slot-h) * 0.84);
      border-radius: 4px;
      overflow: hidden;
      border: 1px solid rgba(196, 134, 86, 0.58);
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.65);
      flex-shrink: 0;
      transition: transform 0.22s ease, box-shadow 0.22s ease;
      background: #1a0f0a;
    }
    body #modernDuelBoard .mdb-opp-hand-card img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    body #modernDuelBoard .mdb-enemy-hand.crowded .mdb-opp-hand-card {
      margin-left: calc(var(--mdb-slot-w) * -0.26);
    }
    body #modernDuelBoard .mdb-enemy-hand.crowded .mdb-opp-hand-card:first-child {
      margin-left: 0;
    }
    body #modernDuelBoard .mdb-opp-hand-card.chosen {
      transform: translateY(10px) scale(1.08);
      border-color: #ff5c72;
      box-shadow: 0 0 16px rgba(255, 92, 114, 0.9);
      z-index: 4;
    }

    /* LP Counters (exact match: coral-red top-right, warm orange bottom-left) */
    body #modernDuelBoard .mdb-lp-box {
      display: flex;
      flex-direction: column;
      line-height: 1.02;
      pointer-events: none;
    }
    body #modernDuelBoard .mdb-lp-enemy {
      align-items: flex-end;
      justify-self: end;
      padding-right: 4px;
    }
    body #modernDuelBoard .mdb-lp-player {
      align-items: flex-start;
      justify-self: start;
      padding-left: 4px;
      flex-shrink: 0;
    }
    body #modernDuelBoard .mdb-lp-val {
      font-size: clamp(18px, 4.4vw, 25px) !important;
      font-weight: 900 !important;
      font-variant-numeric: tabular-nums;
      letter-spacing: 0.4px;
    }
    body #modernDuelBoard #elp.mdb-lp-val {
      color: #ff5a6e !important;
      text-shadow: 0 0 14px rgba(255, 90, 110, 0.45), 0 2px 4px rgba(0, 0, 0, 0.8) !important;
    }
    body #modernDuelBoard #plp.mdb-lp-val {
      color: #ff9234 !important;
      text-shadow: 0 0 14px rgba(255, 146, 52, 0.45), 0 2px 4px rgba(0, 0, 0, 0.8) !important;
    }
    body #modernDuelBoard .mdb-lp-name {
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: rgba(210, 222, 238, 0.58);
      max-width: 78px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      margin-top: 2px;
    }

    /* ================= MAIN 7x5 BOARD STAGE ================= */
    body #modernDuelBoard .mdb-grid-stage {
      position: relative;
      width: var(--mdb-board-w);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      z-index: 5;
    }

    body #modernDuelBoard .mdb-turn-watermark {
      position: absolute;
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
      width: 100%;
      text-align: center;
      font-size: clamp(22px, 6.2vw, 44px);
      font-weight: 900;
      font-style: italic;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: rgba(220, 232, 248, 0.068);
      pointer-events: none;
      white-space: nowrap;
      z-index: 1;
      padding: 10px 0;
      background: linear-gradient(90deg, transparent 0%, rgba(45, 185, 205, 0.08) 30%, rgba(45, 185, 205, 0.08) 70%, transparent 100%);
      transition: all 0.35s ease;
    }
    body #modernDuelBoard .mdb-turn-watermark.opp-turn {
      color: rgba(255, 190, 205, 0.078);
      background: linear-gradient(90deg, transparent 0%, rgba(215, 55, 90, 0.10) 30%, rgba(215, 55, 90, 0.10) 70%, transparent 100%);
    }

    /* Exact 7-Column x 5-Row Grid with Explicit Placement (nothing can ever shift!) */
    body #modernDuelBoard .mdb-grid {
      position: relative;
      z-index: 2;
      width: var(--mdb-board-w);
      display: grid;
      grid-template-columns: repeat(7, var(--mdb-slot-w));
      grid-template-rows: repeat(5, var(--mdb-slot-h));
      gap: var(--mdb-gap);
      align-items: stretch;
      justify-items: stretch;
    }

    body #modernDuelBoard #enemyDeckPile { grid-column: 1 !important; grid-row: 1 !important; }
    body #modernDuelBoard #enemyBack { grid-column: 2 / 7 !important; grid-row: 1 !important; }
    body #modernDuelBoard #enemyExtraPile,
    body:not(.world-3):not(.world-4) #modernDuelBoard #enemyExtraPile {
      grid-column: 7 !important;
      grid-row: 1 !important;
      display: flex !important;
    }

    body #modernDuelBoard #enemyGravePile { grid-column: 1 !important; grid-row: 2 !important; }
    body #modernDuelBoard #enemy { grid-column: 2 / 7 !important; grid-row: 2 !important; }
    body #modernDuelBoard #enemyFieldSlot { grid-column: 7 !important; grid-row: 2 !important; }

    body #modernDuelBoard #enemyBanishedPile { grid-column: 1 !important; grid-row: 3 !important; }
    body #modernDuelBoard .mdb-center-lane { grid-column: 2 / 7 !important; grid-row: 3 !important; }
    body #modernDuelBoard #playerBanishedPile { grid-column: 7 !important; grid-row: 3 !important; }

    body #modernDuelBoard #playerFieldSlot { grid-column: 1 !important; grid-row: 4 !important; }
    body #modernDuelBoard #player { grid-column: 2 / 7 !important; grid-row: 4 !important; }
    body #modernDuelBoard #playerGravePile { grid-column: 7 !important; grid-row: 4 !important; }

    body #modernDuelBoard #extraPile,
    body:not(.world-3):not(.world-4) #modernDuelBoard #extraPile {
      grid-column: 1 !important;
      grid-row: 5 !important;
      display: flex !important;
    }
    body #modernDuelBoard #playerBack { grid-column: 2 / 7 !important; grid-row: 5 !important; }
    body #modernDuelBoard #playerDeckPile { grid-column: 7 !important; grid-row: 5 !important; }

    /* 5-Slot Horizontal Rows spanning Cols 2..6 */
    body.view-field #modernDuelBoard #enemyBack.mdb-row-5,
    body.view-field #modernDuelBoard #enemy.mdb-row-5,
    body.view-field #modernDuelBoard #player.mdb-row-5,
    body.view-field #modernDuelBoard #playerBack.mdb-row-5,
    body #modernDuelBoard .mdb-row-5 {
      display: grid !important;
      grid-template-columns: repeat(5, var(--mdb-slot-w)) !important;
      grid-template-rows: var(--mdb-slot-h) !important;
      gap: var(--mdb-gap) !important;
      width: 100% !important;
      height: var(--mdb-slot-h) !important;
      margin: 0 !important;
      padding: 0 !important;
    }

    /* Center Lane (Row 3, Cols 2..6) holding Extra Monster Zones (Col 3 & 5) + Turn Pill (Col 4) */
    body #modernDuelBoard .mdb-center-lane {
      position: relative;
      display: grid;
      grid-template-columns: repeat(5, var(--mdb-slot-w));
      grid-template-rows: var(--mdb-slot-h);
      gap: var(--mdb-gap);
      align-items: stretch;
      justify-items: stretch;
    }

    body #modernDuelBoard #sharedLink.mdb-emz-wrap,
    body:not(.world-3):not(.world-4) #modernDuelBoard #sharedLink.mdb-emz-wrap {
      grid-column: 1 / 6 !important;
      grid-row: 1 !important;
      display: grid !important;
      grid-template-columns: repeat(5, var(--mdb-slot-w)) !important;
      grid-template-rows: var(--mdb-slot-h) !important;
      gap: var(--mdb-gap) !important;
      width: 100% !important;
      height: var(--mdb-slot-h) !important;
      margin: 0 !important;
      padding: 0 !important;
      background: transparent !important;
      border: none !important;
    }

    body #modernDuelBoard #sharedLink.mdb-emz-wrap > .extraLinkZone:nth-child(1) {
      grid-column: 2 !important;
      grid-row: 1 !important;
    }
    body #modernDuelBoard #sharedLink.mdb-emz-wrap > .extraLinkZone:nth-child(2) {
      grid-column: 4 !important;
      grid-row: 1 !important;
    }

    body #modernDuelBoard .mdb-turn-center {
      grid-column: 3;
      grid-row: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: none;
      z-index: 8;
    }

    body #modernDuelBoard .mdb-turn-pill {
      padding: 4px 10px;
      border-radius: 999px;
      font-size: clamp(9.5px, 2.5vw, 12px);
      font-weight: 800;
      white-space: nowrap;
      letter-spacing: 0.03em;
      background: rgba(14, 46, 56, 0.92);
      border: 1px solid rgba(72, 220, 235, 0.5);
      color: #d6fbff;
      box-shadow: 0 3px 12px rgba(0, 0, 0, 0.65), 0 0 12px rgba(50, 210, 230, 0.22);
      backdrop-filter: blur(6px);
      transition: all 0.25s ease;
    }
    body #modernDuelBoard .mdb-turn-pill.opp-turn {
      background: rgba(58, 22, 34, 0.92);
      border-color: rgba(255, 92, 114, 0.5);
      color: #ffd5dc;
      box-shadow: 0 3px 12px rgba(0, 0, 0, 0.65), 0 0 12px rgba(255, 90, 110, 0.25);
    }

    /* ================= INDIVIDUAL SLOTS & ZONES ================= */
    body.view-field #modernDuelBoard .zone,
    body #modernDuelBoard .zone,
    body #modernDuelBoard .mdb-slot,
    body #modernDuelBoard .pile {
      position: relative !important;
      width: var(--mdb-slot-w) !important;
      height: var(--mdb-slot-h) !important;
      min-width: 0 !important;
      min-height: 0 !important;
      max-width: var(--mdb-slot-w) !important;
      max-height: var(--mdb-slot-h) !important;
      aspect-ratio: auto !important;
      border-radius: 5px !important;
      padding: 0 !important;
      margin: 0 !important;
      box-sizing: border-box !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      overflow: hidden !important;
      transition: border-color 0.16s ease, box-shadow 0.16s ease !important;
    }

    body #modernDuelBoard .zone > small {
      display: none !important;
    }

    /* High-specificity cool modern tints (overrides legacy gold/brown borders from mobile_patch.js) */
    body #modernDuelBoard #enemyBack .zone,
    body.view-field #modernDuelBoard #enemyBack .zone {
      background: rgba(62, 48, 92, 0.26) !important;
      border: 1px solid rgba(136, 116, 184, 0.24) !important;
      box-shadow: inset 0 0 10px rgba(0, 0, 0, 0.32) !important;
    }
    body #modernDuelBoard #enemy .zone,
    body.view-field #modernDuelBoard #enemy .zone {
      background: rgba(54, 46, 84, 0.28) !important;
      border: 1px solid rgba(130, 116, 178, 0.26) !important;
      box-shadow: inset 0 0 10px rgba(0, 0, 0, 0.32) !important;
    }
    body #modernDuelBoard #sharedLink .extraLinkZone,
    body.view-field #modernDuelBoard #sharedLink .extraLinkZone {
      background: rgba(44, 88, 168, 0.34) !important;
      border: 1.5px solid rgba(94, 156, 255, 0.48) !important;
      box-shadow: inset 0 0 14px rgba(70, 130, 240, 0.24), 0 0 8px rgba(70, 130, 240, 0.14) !important;
    }
    body #modernDuelBoard #player .zone,
    body.view-field #modernDuelBoard #player .zone {
      background: rgba(34, 64, 76, 0.28) !important;
      border: 1px solid rgba(92, 154, 174, 0.26) !important;
      box-shadow: inset 0 0 10px rgba(0, 0, 0, 0.32) !important;
    }
    body #modernDuelBoard #playerBack .zone,
    body.view-field #modernDuelBoard #playerBack .zone {
      background: rgba(20, 88, 92, 0.36) !important;
      border: 1px solid rgba(72, 178, 182, 0.34) !important;
      box-shadow: inset 0 0 10px rgba(0, 0, 0, 0.32) !important;
    }

    /* Side Slots: Field Spell, Graveyard, Banished */
    body #modernDuelBoard .mdb-opp-field-slot {
      background: rgba(36, 70, 92, 0.32) !important;
      border: 1px solid rgba(82, 142, 170, 0.30) !important;
    }
    body #modernDuelBoard .mdb-player-field-slot {
      background: rgba(20, 68, 70, 0.34) !important;
      border: 1px solid rgba(68, 154, 156, 0.28) !important;
    }
    body #modernDuelBoard .mdb-gy-slot,
    body #modernDuelBoard .mdb-zone-gy {
      background: linear-gradient(180deg, rgba(168, 56, 12, 0.42) 0%, rgba(74, 24, 8, 0.52) 100%) !important;
      border: 2px solid #ff7a18 !important;
      box-shadow: inset 0 0 14px rgba(255, 122, 24, 0.36), 0 0 10px rgba(255, 110, 20, 0.42) !important;
      cursor: pointer !important;
    }
    body #modernDuelBoard .mdb-banish-slot,
    body #modernDuelBoard .mdb-zone-banish {
      background: linear-gradient(180deg, rgba(0, 148, 96, 0.38) 0%, rgba(6, 56, 44, 0.52) 100%) !important;
      border: 2px solid #00f59b !important;
      box-shadow: inset 0 0 14px rgba(0, 245, 155, 0.32), 0 0 10px rgba(0, 245, 155, 0.40) !important;
      cursor: pointer !important;
    }

    body #modernDuelBoard .mdb-gy-slot:hover {
      border-color: #ffb347 !important;
      box-shadow: inset 0 0 16px rgba(255, 150, 40, 0.5), 0 0 16px rgba(255, 130, 30, 0.75) !important;
    }
    body #modernDuelBoard .mdb-banish-slot:hover {
      border-color: #6effc8 !important;
      box-shadow: inset 0 0 16px rgba(0, 255, 170, 0.5), 0 0 16px rgba(0, 255, 170, 0.75) !important;
    }

    body #modernDuelBoard .mdb-slot-hint {
      position: relative;
      z-index: 2;
      font-size: clamp(8.5px, 2.3vw, 11px);
      font-weight: 900;
      letter-spacing: 0.08em;
      color: rgba(255, 255, 255, 0.78);
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.9);
      pointer-events: none;
    }
    body #modernDuelBoard .mdb-gy-slot .mdb-slot-hint {
      color: #ffbe76 !important;
      text-shadow: 0 0 8px rgba(255, 122, 24, 0.85) !important;
    }
    body #modernDuelBoard .mdb-banish-slot .mdb-slot-hint {
      color: #6effc8 !important;
      text-shadow: 0 0 8px rgba(0, 245, 155, 0.85) !important;
    }
    body #modernDuelBoard .mdb-pile-slot.has-cards .mdb-slot-hint {
      display: none !important;
    }

    /* Vivid top identification pill on Deck, Extra Deck, Cementerio, Removidas */
    body #modernDuelBoard .mdb-zone-tag {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      padding: 1.5px 2px;
      font-size: clamp(6.5px, 1.85vw, 8.5px);
      font-weight: 900;
      letter-spacing: 0.06em;
      text-align: center;
      text-transform: uppercase;
      line-height: 1.1;
      z-index: 5;
      pointer-events: none;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.95);
    }
    body #modernDuelBoard .mdb-tag-deck {
      background: linear-gradient(90deg, rgba(0, 122, 215, 0.94), rgba(0, 180, 255, 0.94));
      color: #ffffff;
      border-bottom: 1px solid rgba(150, 235, 255, 0.85);
    }
    body #modernDuelBoard .mdb-tag-extra {
      background: linear-gradient(90deg, rgba(156, 28, 198, 0.95), rgba(224, 64, 251, 0.95));
      color: #ffffff;
      border-bottom: 1px solid rgba(248, 175, 255, 0.85);
    }
    body #modernDuelBoard .mdb-tag-gy {
      background: linear-gradient(90deg, rgba(208, 72, 12, 0.94), rgba(255, 128, 24, 0.94));
      color: #ffffff;
      border-bottom: 1px solid rgba(255, 210, 145, 0.85);
    }
    body #modernDuelBoard .mdb-tag-banish {
      background: linear-gradient(90deg, rgba(0, 148, 92, 0.94), rgba(0, 224, 144, 0.94));
      color: #031d14;
      text-shadow: none;
      border-bottom: 1px solid rgba(160, 255, 220, 0.9);
    }

    body #modernDuelBoard .mdb-pile-art {
      position: absolute;
      inset: 0;
      z-index: 1;
    }
    body #modernDuelBoard .mdb-pile-art img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      opacity: 0.94;
    }

    /* Card Back Piles (Deck = Electric Blue, Extra Deck = Vivid Neon Magenta) */
    body #modernDuelBoard .mdb-cardback-slot {
      background: rgba(30, 32, 50, 0.34) !important;
      border: 2px solid rgba(196, 134, 86, 0.65) !important;
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.55) !important;
      cursor: pointer !important;
      display: flex !important;
      opacity: 1 !important;
    }
    body #modernDuelBoard .mdb-zone-deck,
    body #modernDuelBoard #playerDeckPile,
    body #modernDuelBoard #enemyDeckPile {
      background: linear-gradient(180deg, rgba(0, 125, 220, 0.34) 0%, rgba(6, 36, 78, 0.50) 100%) !important;
      border: 2px solid #00d0ff !important;
      box-shadow: inset 0 0 12px rgba(0, 208, 255, 0.34), 0 0 11px rgba(0, 190, 255, 0.45) !important;
    }
    body #modernDuelBoard .mdb-zone-extra,
    body #modernDuelBoard #extraPile,
    body #modernDuelBoard #enemyExtraPile {
      background: linear-gradient(180deg, rgba(168, 32, 214, 0.36) 0%, rgba(46, 12, 68, 0.52) 100%) !important;
      border: 2px solid #e040fb !important;
      box-shadow: inset 0 0 12px rgba(224, 64, 251, 0.36), 0 0 11px rgba(210, 50, 245, 0.48) !important;
    }
    body #modernDuelBoard .mdb-zone-deck .mdb-count-badge {
      border-color: #00d0ff !important;
      color: #8eeeff !important;
    }
    body #modernDuelBoard .mdb-zone-extra .mdb-count-badge {
      border-color: #e040fb !important;
      color: #f7b2ff !important;
    }
    body #modernDuelBoard .mdb-zone-gy .mdb-count-badge {
      border-color: #ff7a18 !important;
      color: #ffd099 !important;
    }
    body #modernDuelBoard .mdb-zone-banish .mdb-count-badge {
      border-color: #00f59b !important;
      color: #8affd4 !important;
    }
    body #modernDuelBoard .mdb-cardback-slot.mdb-empty-pile {
      opacity: 0.72 !important;
    }
    body #modernDuelBoard .mdb-cardback-slot.mdb-empty-pile .mdb-cardback-img,
    body #modernDuelBoard .mdb-cardback-slot.mdb-empty-pile .mdb-count-badge {
      display: none !important;
    }
    body #modernDuelBoard .mdb-cardback-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      pointer-events: none;
    }

    /* Automatic glowing Extra Deck & Extra Monster Zones when Synchro / Xyz is ready! */
    body #modernDuelBoard #extraPile.extraReady,
    body.world-3 #modernDuelBoard #extraPile.extraReady,
    body.world-4 #modernDuelBoard #extraPile.extraReady {
      border: 2px solid #00ff9d !important;
      box-shadow: 0 0 18px rgba(0, 255, 157, 0.95), inset 0 0 12px rgba(0, 255, 157, 0.45) !important;
      animation: mdbExtraPulse 1.1s ease-in-out infinite alternate !important;
      z-index: 6 !important;
    }
    body.world-4 #modernDuelBoard #extraPile.extraReady {
      border: 2px solid #ffd700 !important;
      box-shadow: 0 0 20px rgba(255, 215, 0, 1), inset 0 0 12px rgba(255, 215, 0, 0.45) !important;
      animation: mdbExtraPulseGold 1.1s ease-in-out infinite alternate !important;
    }
    body #modernDuelBoard #extraPile.extraReady::after {
      content: '⚡ EXTRA';
      position: absolute;
      left: 1px;
      right: 1px;
      top: 50%;
      transform: translateY(-50%);
      background: rgba(5, 22, 18, 0.92);
      border-top: 1px solid #00ff9d;
      border-bottom: 1px solid #00ff9d;
      color: #7dffcc;
      font-size: clamp(7px, 2vw, 9.5px);
      font-weight: 900;
      letter-spacing: 0.04em;
      text-align: center;
      padding: 2px 0;
      z-index: 5;
      pointer-events: none;
      text-shadow: 0 0 6px rgba(0, 255, 157, 0.85);
    }
    body.world-4 #modernDuelBoard #extraPile.extraReady::after {
      content: '⚡ XYZ';
      background: rgba(26, 18, 4, 0.92);
      border-color: #ffd700;
      color: #ffe566;
      text-shadow: 0 0 6px rgba(255, 215, 0, 0.9);
    }
    body #modernDuelBoard #sharedLink .extraLinkZone.mdb-emz-ready {
      border: 2px solid #4dffcc !important;
      background: rgba(28, 128, 168, 0.46) !important;
      box-shadow: 0 0 18px rgba(77, 255, 204, 0.85), inset 0 0 16px rgba(77, 255, 204, 0.35) !important;
      cursor: pointer !important;
      animation: mdbEmzPulse 1.15s ease-in-out infinite alternate !important;
    }
    body.world-4 #modernDuelBoard #sharedLink .extraLinkZone.mdb-emz-ready {
      border: 2px solid #ffd700 !important;
      background: rgba(110, 88, 22, 0.42) !important;
      box-shadow: 0 0 18px rgba(255, 215, 0, 0.85), inset 0 0 16px rgba(255, 215, 0, 0.32) !important;
    }
    @keyframes mdbExtraPulse {
      from { transform: scale(1); box-shadow: 0 0 10px rgba(0, 255, 157, 0.65); }
      to { transform: scale(1.05); box-shadow: 0 0 24px rgba(0, 255, 157, 1); }
    }
    @keyframes mdbExtraPulseGold {
      from { transform: scale(1); box-shadow: 0 0 10px rgba(255, 215, 0, 0.7); }
      to { transform: scale(1.05); box-shadow: 0 0 24px rgba(255, 215, 0, 1); }
    }
    @keyframes mdbEmzPulse {
      from { filter: brightness(1); }
      to { filter: brightness(1.3); }
    }

    /* Circular Dark Count Badge (matches 35, 15, 15, 36) */
    body #modernDuelBoard .mdb-count-badge {
      position: absolute;
      right: 2px;
      bottom: 2px;
      min-width: 18px;
      height: 18px;
      padding: 0 4px;
      border-radius: 999px;
      background: rgba(8, 10, 16, 0.92);
      border: 1.5px solid rgba(255, 255, 255, 0.32);
      color: #ffffff;
      font-size: 10px;
      font-weight: 800;
      line-height: 15px;
      text-align: center;
      box-sizing: border-box;
      z-index: 4;
      pointer-events: none;
      box-shadow: 0 2px 5px rgba(0, 0, 0, 0.75);
      font-variant-numeric: tabular-nums;
    }
    body #modernDuelBoard .mdb-badge-zero-hide.is-zero {
      display: none !important;
    }

    /* ================= CARDS INSIDE FIELD ZONES (100% FULL SLOT WIDTH — TWO-ID SPECIFICITY) ================= */
    body.view-field #modernDuelBoard #player .fieldMonster:not(.defense),
    body.view-field #modernDuelBoard #enemy .fieldMonster:not(.defense),
    body.view-field #modernDuelBoard #player .fieldMonster.defense,
    body.view-field #modernDuelBoard #enemy .fieldMonster.defense,
    body.view-field #modernDuelBoard #player .fieldMonster.defense.selected,
    body.view-field #modernDuelBoard #enemy .fieldMonster.defense.selected,
    body.view-field #modernDuelBoard #sharedLink .fieldMonster,
    body.view-field #modernDuelBoard #playerBack .mdb-field-card,
    body.view-field #modernDuelBoard #enemyBack .mdb-field-card,
    body.view-field #modernDuelBoard .fieldMonster.mdb-field-card,
    body.in-duel #modernDuelBoard .fieldMonster.mdb-field-card,
    body #modernDuelBoard .mdb-field-card {
      position: relative !important;
      width: 100% !important;
      height: 100% !important;
      max-width: 100% !important;
      max-height: 100% !important;
      min-width: 0 !important;
      min-height: 0 !important;
      aspect-ratio: auto !important;
      transform: none !important;
      margin: 0 !important;
      padding: 0 !important;
      border-radius: 4px !important;
      overflow: hidden !important;
      cursor: pointer !important;
      display: flex !important;
      grid-template-columns: none !important;
      grid-template-rows: none !important;
      align-items: center !important;
      justify-content: center !important;
      background: #0a0c14 !important;
      box-sizing: border-box !important;
      border: 1.5px solid rgba(255, 255, 255, 0.24) !important;
      transition: box-shadow 0.16s ease, border-color 0.16s ease !important;
    }
    body #modernDuelBoard .mdb-field-card.defense::after {
      display: none !important;
      content: none !important;
    }
    body #modernDuelBoard .mdb-field-card.selected {
      border: 2px solid #00f0ff !important;
      box-shadow: 0 0 14px rgba(0, 240, 255, 0.9), inset 0 0 8px rgba(0, 240, 255, 0.35) !important;
      z-index: 5;
    }
    body #modernDuelBoard .mdb-field-card.enemy-card.selected {
      border-color: #ff5268 !important;
      box-shadow: 0 0 14px rgba(255, 82, 104, 0.9) !important;
    }
    body #modernDuelBoard .mdb-field-card.attack-ready-bp {
      border-color: #ff5c5c !important;
      box-shadow: 0 0 12px rgba(255, 76, 76, 0.78) !important;
    }

    body #modernDuelBoard .mdb-field-art {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      overflow: hidden;
    }
    body #modernDuelBoard .mdb-field-art img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    /* Defense Position: cleanly rotated 90deg inside the slot */
    body #modernDuelBoard .mdb-field-card.defense .mdb-field-art img {
      width: 100%;
      height: auto;
      max-height: 100%;
      aspect-ratio: 59 / 86;
      transform: rotate(90deg) scale(0.95);
      border-radius: 3px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.75);
    }

    /* Live ATK/DEF overlay pill on field monsters (fits cleanly even at 46px mobile width!) */
    body #modernDuelBoard .mdb-field-stat-pill {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(6, 10, 18, 0.90);
      border-top: 1px solid rgba(255, 255, 255, 0.16);
      padding: 1px 1px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 1.5px;
      font-size: clamp(7px, 2.05vw, 10px);
      font-weight: 900;
      line-height: 1.15;
      z-index: 4;
      pointer-events: none;
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.04em;
      white-space: nowrap;
      overflow: hidden;
    }
    body #modernDuelBoard .mdb-field-stat-pill .s-atk { color: #ffd966; }
    body #modernDuelBoard .mdb-field-stat-pill .s-atk.boosted { color: #4dffb8; text-shadow: 0 0 6px rgba(77,255,184,0.7); }
    body #modernDuelBoard .mdb-field-stat-pill .s-atk.nerfed { color: #ff6b6b; }
    body #modernDuelBoard .mdb-field-stat-pill .s-sep { color: rgba(255,255,255,0.38); font-weight: 600; }
    body #modernDuelBoard .mdb-field-stat-pill .s-def { color: #6cd4ff; }
    body #modernDuelBoard .mdb-field-stat-pill .s-def.boosted { color: #4dffb8; }

    /* Guardian Star Signs completely hidden */
    body #sign101Modal,
    body .sign101badge,
    body .signBadge101,
    body .handSign102,
    body .handSigns102,
    body .guardianSignBattleBadge,
    body .fusion102signs,
    body .fusion104signs,
    body #modernDuelBoard .mdb-field-card .signBadge101,
    body #modernDuelBoard .mdb-field-card [class*="signBadge"] {
      display: none !important;
      visibility: hidden !important;
      pointer-events: none !important;
    }

    body #modernDuelBoard .mdb-set-tag {
      position: absolute;
      top: 2px;
      left: 2px;
      background: rgba(8, 12, 22, 0.88);
      border: 1px solid rgba(110, 210, 255, 0.45);
      color: #9be8ff;
      font-size: 7px;
      font-weight: 800;
      padding: 1px 3px;
      border-radius: 3px;
      z-index: 4;
      pointer-events: none;
    }
    body #modernDuelBoard .mdb-set-tag.ready {
      border-color: #4dffb8;
      color: #4dffb8;
    }

    body #modernDuelBoard .mdb-xyz-orb {
      position: absolute;
      top: 2px;
      right: 2px;
      background: rgba(12, 10, 24, 0.9);
      border: 1px solid #ffd700;
      color: #ffd700;
      font-size: 8px;
      font-weight: 900;
      padding: 0 3px;
      border-radius: 4px;
      z-index: 5;
      pointer-events: none;
    }
    body #modernDuelBoard .mdb-tuner-badge {
      position: absolute;
      top: 2px;
      right: 2px;
      background: rgba(0, 120, 180, 0.92);
      border: 1px solid #66f0ff;
      color: #ffffff;
      font-size: 7.5px;
      font-weight: 900;
      padding: 0 3px;
      border-radius: 3px;
      z-index: 5;
      pointer-events: none;
    }

    body #modernDuelBoard .mdb-fallback-card {
      width: 100%;
      height: 100%;
      padding: 3px;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: center;
      text-align: center;
      background: linear-gradient(160deg, #27324a 0%, #111624 100%);
      color: #e8f0ff;
    }
    body #modernDuelBoard .mdb-fallback-card.spell { background: linear-gradient(160deg, #134a3c 0%, #09241e 100%); }
    body #modernDuelBoard .mdb-fallback-card.trap { background: linear-gradient(160deg, #541840 0%, #260a1d 100%); }
    body #modernDuelBoard .mdb-fallback-name {
      font-size: 8px;
      font-weight: 800;
      line-height: 1.1;
      overflow: hidden;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
    }
    body #modernDuelBoard .mdb-fallback-kind {
      font-size: 7px;
      color: #9bb4d0;
      text-transform: uppercase;
    }

    /* ================= SLIM CONTROLS STRIP (Phases + Contextual Actions) ================= */
    body #modernDuelBoard .mdb-controls-strip {
      width: min(98vw, calc(var(--mdb-board-w) + 40px));
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      flex-shrink: 0;
      z-index: 20;
    }

    body.view-field #modernDuelBoard .phaseBar.mdb-phase-bar,
    body #modernDuelBoard .phaseBar.mdb-phase-bar {
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 4px !important;
      padding: 2px 6px !important;
      margin: 0 auto !important;
      background: rgba(12, 16, 28, 0.88) !important;
      border: 1px solid rgba(110, 165, 200, 0.28) !important;
      border-radius: 999px !important;
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.48) !important;
      backdrop-filter: blur(8px) !important;
    }
    body #modernDuelBoard .phaseBar.mdb-phase-bar .phaseBtn {
      min-width: 40px !important;
      height: 22px !important;
      padding: 0 8px !important;
      border-radius: 999px !important;
      border: 1px solid rgba(120, 160, 195, 0.24) !important;
      background: rgba(24, 32, 50, 0.84) !important;
      color: #a6bdd6 !important;
      font-size: 10px !important;
      font-weight: 800 !important;
      letter-spacing: 0.04em !important;
      cursor: pointer !important;
      box-shadow: none !important;
      transition: all 0.16s ease !important;
    }
    body #modernDuelBoard .phaseBar.mdb-phase-bar .phaseBtn::after {
      display: none !important;
      content: '' !important;
    }
    body #modernDuelBoard .phaseBar.mdb-phase-bar .phaseBtn.phaseActive95,
    body #modernDuelBoard .phaseBar.mdb-phase-bar .phaseBtn.phaseActive96,
    body #modernDuelBoard .phaseBar.mdb-phase-bar .phaseBtn.phaseActive97,
    body #modernDuelBoard .phaseBar.mdb-phase-bar .phaseBtn[aria-current="step"],
    body[data-player-phase114="DP"] #modernDuelBoard #dfBtn,
    body[data-player-phase114="M1"] #modernDuelBoard #m1Btn,
    body[data-player-phase114="BP"] #modernDuelBoard #bpBtn,
    body[data-player-phase114="EP"] #modernDuelBoard #epBtn {
      background: linear-gradient(135deg, #1b8aa8, #0f5d78) !important;
      border-color: #5eeeff !important;
      color: #ffffff !important;
      box-shadow: 0 0 12px rgba(72, 232, 255, 0.55) !important;
    }
    body #modernDuelBoard .phaseBar.mdb-phase-bar #epBtn {
      background: rgba(74, 32, 34, 0.8) !important;
      border-color: rgba(255, 110, 110, 0.38) !important;
      color: #ffc2c2 !important;
    }

    /* Action Bar: ALL key buttons visible (high-specificity overrides over body.view-field hiding!) */
    body.view-field #modernDuelBoard .btns.actionBtns.mdb-action-bar,
    body #modernDuelBoard .btns.actionBtns.mdb-action-bar {
      display: flex !important;
      flex-wrap: nowrap !important;
      overflow-x: auto !important;
      scrollbar-width: none !important;
      justify-content: center !important;
      align-items: center !important;
      gap: 4px !important;
      width: auto !important;
      max-width: 98vw !important;
      margin: 0 auto !important;
      padding: 3px 6px !important;
      background: rgba(10, 15, 25, 0.82) !important;
      border: 1px solid rgba(100, 165, 195, 0.26) !important;
      border-radius: 10px !important;
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.45) !important;
      backdrop-filter: blur(6px) !important;
    }
    body #modernDuelBoard .btns.actionBtns.mdb-action-bar::-webkit-scrollbar { display: none; }

    /* Force Invocar, SET, Activar, Posición, Info to ALWAYS be displayed in action bar */
    body.view-field #modernDuelBoard #summonBtn103,
    body.in-duel #modernDuelBoard #summonBtn103,
    body.view-field #modernDuelBoard #setMonsterBtn103,
    body.in-duel #modernDuelBoard #setMonsterBtn103,
    body.view-field #modernDuelBoard #activateSetBtn,
    body.in-duel #modernDuelBoard #activateSetBtn,
    body.view-field #modernDuelBoard #mdbCardInfoBtn,
    body.in-duel #modernDuelBoard #mdbCardInfoBtn {
      display: inline-flex !important;
      visibility: visible !important;
    }

    body #modernDuelBoard .btns.actionBtns.mdb-action-bar .btn {
      height: 26px !important;
      min-height: 26px !important;
      padding: 0 9px !important;
      border-radius: 7px !important;
      font-size: 9.5px !important;
      font-weight: 800 !important;
      letter-spacing: 0.04em !important;
      white-space: nowrap !important;
      flex-shrink: 0 !important;
    }

    /* Readable muted disabled state (dimmed when off, bright neon when on!) */
    body #modernDuelBoard .btns.actionBtns.mdb-action-bar .btn:disabled,
    body #modernDuelBoard .btns.actionBtns.mdb-action-bar .btn.disabled {
      opacity: 0.52 !important;
      filter: saturate(0.2) brightness(0.88) !important;
      background: rgba(24, 34, 52, 0.78) !important;
      border: 1px solid rgba(125, 155, 190, 0.28) !important;
      color: #a6bdd6 !important;
      box-shadow: none !important;
      animation: none !important;
      pointer-events: none !important;
    }

    body #modernDuelBoard #mdbCardInfoBtn:not(:disabled):not(.disabled) {
      background: linear-gradient(135deg, #1d5c8c, #113a5e) !important;
      border: 1.5px solid #66d9ff !important;
      color: #ffffff !important;
      box-shadow: 0 0 12px rgba(102, 217, 255, 0.55) !important;
    }

    /* ================= BOTTOM ROW: Player LP + Player Hand (ALWAYS VISIBLE!) ================= */
    body #modernDuelBoard .mdb-bottom-row {
      width: min(98vw, calc(var(--mdb-board-w) + 16px));
      display: flex;
      align-items: flex-end;
      justify-content: center;
      gap: 6px;
      padding: 0 2px 2px;
      box-sizing: border-box;
      flex-shrink: 0;
      position: relative;
      z-index: 25;
    }

    body #modernDuelBoard .mdb-bottom-row .mdb-lp-player {
      position: absolute;
      left: 4px;
      bottom: 4px;
      z-index: 30;
    }

    /* High-specificity override so legacy body.view-field #hand { display:none } NEVER hides the hand! */
    body.view-field #modernDuelBoard #hand.mdb-player-hand,
    body.in-duel #modernDuelBoard #hand.mdb-player-hand,
    body.mobile-portrait.view-field #modernDuelBoard #hand.mdb-player-hand,
    body.mobile-landscape.view-field #modernDuelBoard #hand.mdb-player-hand,
    body #modernDuelBoard #hand.mdb-player-hand {
      display: flex !important;
      visibility: visible !important;
      opacity: 1 !important;
      flex-wrap: nowrap !important;
      align-items: flex-end !important;
      justify-content: center !important;
      gap: 5px !important;
      padding: 12px 10px 2px 72px !important;
      margin: 0 !important;
      width: 100% !important;
      max-width: 100% !important;
      overflow-x: auto !important;
      overflow-y: visible !important;
      -webkit-overflow-scrolling: touch !important;
      scrollbar-width: none !important;
      box-sizing: border-box !important;
      min-height: calc(var(--mdb-slot-h) * 1.12 + 14px) !important;
      height: auto !important;
    }
    body #modernDuelBoard #hand.mdb-player-hand::-webkit-scrollbar { display: none; }

    body.view-field #modernDuelBoard #hand.mdb-player-hand .zone,
    body.in-duel #modernDuelBoard #hand.mdb-player-hand .zone,
    body #modernDuelBoard #hand.mdb-player-hand .zone {
      width: calc(var(--mdb-slot-w) * 1.10) !important;
      height: calc(var(--mdb-slot-h) * 1.10) !important;
      max-width: calc(var(--mdb-slot-w) * 1.10) !important;
      max-height: calc(var(--mdb-slot-h) * 1.10) !important;
      min-width: calc(var(--mdb-slot-w) * 1.10) !important;
      min-height: calc(var(--mdb-slot-h) * 1.10) !important;
      flex: 0 0 auto !important;
      background: transparent !important;
      border: none !important;
      box-shadow: none !important;
      overflow: visible !important;
      padding: 0 !important;
      display: flex !important;
    }

    body #modernDuelBoard .mdb-hand-card {
      position: relative !important;
      width: 100% !important;
      height: 100% !important;
      min-height: 0 !important;
      padding: 0 !important;
      border-radius: 5px !important;
      overflow: hidden !important;
      cursor: pointer !important;
      border: 1.5px solid rgba(255, 255, 255, 0.24) !important;
      box-shadow: 0 5px 14px rgba(0, 0, 0, 0.72) !important;
      background: #0d111a !important;
      display: block !important;
      transition: transform 0.18s cubic-bezier(0.2, 0.85, 0.3, 1), border-color 0.16s ease, box-shadow 0.16s ease !important;
      box-sizing: border-box !important;
    }
    body #modernDuelBoard .mdb-hand-card:hover {
      transform: translateY(-6px) scale(1.03);
      border-color: rgba(130, 225, 255, 0.75) !important;
    }
    body #modernDuelBoard .mdb-hand-card.selected {
      transform: translateY(-11px) scale(1.07) !important;
      border: 2px solid #00f0ff !important;
      box-shadow: 0 10px 22px rgba(0, 0, 0, 0.85), 0 0 18px rgba(0, 240, 255, 0.92) !important;
      z-index: 15 !important;
    }
    body #modernDuelBoard .mdb-hand-card.fusionHint:not(.selected) {
      border-color: #b97cff !important;
      box-shadow: 0 4px 14px rgba(170, 90, 255, 0.55) !important;
    }
    body #modernDuelBoard .mdb-hand-card img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    /* ================= SLIDE-OUT DUEL LOG DRAWER ================= */
    body #modernDuelBoard .mdb-log-drawer {
      position: fixed;
      top: 46px;
      left: 10px;
      width: min(320px, 86vw);
      max-height: 62dvh;
      background: rgba(11, 15, 26, 0.96);
      border: 1px solid rgba(110, 180, 220, 0.35);
      border-radius: 12px;
      box-shadow: 0 12px 36px rgba(0, 0, 0, 0.85);
      backdrop-filter: blur(10px);
      display: flex;
      flex-direction: column;
      z-index: 99999;
      overflow: hidden;
    }
    body #modernDuelBoard .mdb-log-drawer.hidden {
      display: none !important;
    }
    body #modernDuelBoard .mdb-log-drawer-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 9px 12px;
      background: rgba(20, 28, 46, 0.9);
      border-bottom: 1px solid rgba(110, 180, 220, 0.2);
      color: #8ee5ff;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.08em;
    }
    body #modernDuelBoard .mdb-log-drawer-head button {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.16);
      color: #fff;
      width: 24px;
      height: 24px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 12px;
    }
    body #modernDuelBoard #log.mdb-log-body {
      padding: 10px 12px !important;
      overflow-y: auto !important;
      height: auto !important;
      max-height: calc(62dvh - 42px) !important;
      font-size: 11.5px !important;
      line-height: 1.45 !important;
      color: #d6e4f2 !important;
      background: transparent !important;
      border: none !important;
    }

    /* ================= CARD INSPECTOR MODAL ================= */
    #mdbCardInspectorModal {
      position: fixed;
      inset: 0;
      z-index: 1000000;
      background: rgba(6, 9, 18, 0.82);
      backdrop-filter: blur(6px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      box-sizing: border-box;
    }
    .mdb-inspector-box {
      width: min(370px, 94vw);
      max-height: 88dvh;
      overflow-y: auto;
      background: linear-gradient(180deg, #161d2e 0%, #0d121d 100%);
      border: 1.5px solid rgba(90, 200, 240, 0.45);
      border-radius: 14px;
      padding: 16px;
      box-shadow: 0 16px 48px rgba(0, 0, 0, 0.9);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      color: #eef5ff;
    }
    .mdb-inspector-head {
      width: 100%;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }
    .mdb-inspector-title {
      font-size: 16px;
      font-weight: 900;
      color: #ffd966;
    }
    .mdb-inspector-close {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, 0.2);
      background: rgba(255, 255, 255, 0.08);
      color: #fff;
      cursor: pointer;
      font-weight: bold;
    }
    .mdb-inspector-art {
      width: 195px;
      aspect-ratio: 59 / 86;
      border-radius: 8px;
      overflow: hidden;
      border: 2px solid rgba(255, 217, 102, 0.5);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.75);
      background: #05070c;
    }
    .mdb-inspector-art img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .mdb-inspector-meta {
      font-size: 12px;
      color: #9ec0dc;
      text-align: center;
    }
    .mdb-inspector-stats {
      font-size: 15px;
      font-weight: 900;
      display: flex;
      gap: 14px;
    }
    .mdb-inspector-desc {
      width: 100%;
      background: rgba(7, 11, 20, 0.8);
      border: 1px solid rgba(110, 170, 210, 0.2);
      border-radius: 8px;
      padding: 10px;
      font-size: 12.5px;
      line-height: 1.45;
      color: #dce8f5;
      box-sizing: border-box;
    }

    /* ================= LIVE CARD INFO PANEL (Desktop side box + Mobile/Compact top card bar) ================= */
    #mdbLiveCardInfo {
      position: fixed;
      left: 12px;
      top: 50%;
      transform: translateY(-50%);
      width: clamp(205px, 20vw, 260px);
      max-height: 80dvh;
      z-index: 65;
      background: linear-gradient(180deg, rgba(16, 22, 38, 0.96) 0%, rgba(9, 13, 24, 0.97) 100%);
      border: 1.5px solid rgba(0, 212, 255, 0.52);
      border-radius: 13px;
      padding: 11px;
      box-sizing: border-box;
      box-shadow: 0 12px 34px rgba(0, 0, 0, 0.85), 0 0 18px rgba(0, 200, 255, 0.18);
      backdrop-filter: blur(8px);
      display: none;
      flex-direction: column;
      gap: 8px;
      color: #eef5ff;
      overflow-y: auto;
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    }
    body.mdb-active-duel #mdbLiveCardInfo {
      display: flex;
    }
    body.mdb-active-duel #mdbLiveCardInfo.mdb-info-closed {
      display: none !important;
    }
    #mdbLiveCardInfo .mdb-lci-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      border-bottom: 1px solid rgba(100, 185, 225, 0.22);
      padding-bottom: 5px;
    }
    #mdbLiveCardInfo .mdb-lci-label {
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 0.08em;
      color: #66e8ff;
      text-transform: uppercase;
    }
    #mdbLiveCardInfo .mdb-lci-actions {
      display: flex;
      gap: 4px;
    }
    #mdbLiveCardInfo .mdb-lci-btn {
      background: rgba(255, 255, 255, 0.09);
      border: 1px solid rgba(120, 200, 240, 0.35);
      color: #e6f4ff;
      border-radius: 6px;
      padding: 2px 6px;
      font-size: 10px;
      font-weight: 800;
      cursor: pointer;
      line-height: 1.25;
    }
    #mdbLiveCardInfo .mdb-lci-btn:hover {
      background: rgba(0, 200, 255, 0.25);
      border-color: #66e8ff;
    }
    #mdbLiveCardInfo .mdb-lci-body {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 7px;
      text-align: center;
    }
    #mdbLiveCardInfo .mdb-lci-art {
      width: 132px;
      aspect-ratio: 59 / 86;
      border-radius: 7px;
      overflow: hidden;
      border: 1.5px solid rgba(255, 217, 102, 0.55);
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.78);
      background: #060912;
      flex-shrink: 0;
      cursor: pointer;
    }
    #mdbLiveCardInfo .mdb-lci-art img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    #mdbLiveCardInfo .mdb-lci-info {
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      min-width: 0;
    }
    #mdbLiveCardInfo .mdb-lci-name {
      font-size: 13.5px;
      font-weight: 900;
      color: #ffd966;
      line-height: 1.2;
      word-break: break-word;
    }
    #mdbLiveCardInfo .mdb-lci-meta {
      font-size: 10.5px;
      color: #9ec4e2;
      font-weight: 700;
    }
    #mdbLiveCardInfo .mdb-lci-stats {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      background: rgba(5, 9, 18, 0.72);
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 7px;
      padding: 3px 10px;
      font-size: 12px;
      font-weight: 900;
    }
    #mdbLiveCardInfo .mdb-lci-desc {
      width: 100%;
      background: rgba(6, 10, 18, 0.78);
      border: 1px solid rgba(100, 175, 215, 0.22);
      border-radius: 7px;
      padding: 7px 8px;
      font-size: 11px;
      line-height: 1.38;
      color: #d8e7f7;
      text-align: left;
      max-height: 145px;
      overflow-y: auto;
      box-sizing: border-box;
    }
    #mdbLiveCardInfo .mdb-lci-empty {
      padding: 20px 8px;
      font-size: 11.5px;
      color: #8aa5c2;
      text-align: center;
      line-height: 1.45;
    }

    /* Compact floating banner mode on narrower viewports (< 1020px: phones, tablets, narrow windows) */
    @media (max-width: 1020px) {
      #mdbLiveCardInfo {
        left: 50%;
        top: calc(max(6px, env(safe-area-inset-top)) + 42px);
        transform: translateX(-50%);
        width: min(94vw, 450px);
        max-height: 132px;
        padding: 7px 9px;
        gap: 4px;
        border-radius: 11px;
        overflow: hidden;
      }
      body.mdb-active-duel #mdbLiveCardInfo.mdb-info-empty {
        display: none !important;
      }
      #mdbLiveCardInfo .mdb-lci-head {
        padding-bottom: 3px;
      }
      #mdbLiveCardInfo .mdb-lci-body {
        flex-direction: row;
        align-items: flex-start;
        text-align: left;
        gap: 9px;
      }
      #mdbLiveCardInfo .mdb-lci-art {
        width: 54px;
      }
      #mdbLiveCardInfo .mdb-lci-info {
        align-items: flex-start;
        gap: 2px;
      }
      #mdbLiveCardInfo .mdb-lci-name {
        font-size: 12.5px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 100%;
      }
      #mdbLiveCardInfo .mdb-lci-meta {
        font-size: 10px;
      }
      #mdbLiveCardInfo .mdb-lci-stats {
        padding: 1.5px 7px;
        font-size: 11px;
      }
      #mdbLiveCardInfo .mdb-lci-desc {
        padding: 4px 6px;
        font-size: 10.5px;
        line-height: 1.3;
        max-height: 44px;
      }
    }

    /* ================= SHORT LANDSCAPE MOBILE OPTIMIZATION ================= */
    @media (orientation: landscape) and (max-height: 540px) {
      body #modernDuelBoard.board {
        --mdb-gap: 3px;
        --mdb-slot-w: min(calc((58vw - 18px) / 7), calc((100dvh - 30px) / 6.95 * 0.686));
        --mdb-slot-h: calc(var(--mdb-slot-w) / 0.686);
        padding: 2px 6px !important;
        gap: 2px !important;
      }
      body #modernDuelBoard .mdb-top-row {
        width: 98vw;
      }
      body #modernDuelBoard .mdb-opp-hand-card {
        width: calc(var(--mdb-slot-w) * 0.72);
        height: calc(var(--mdb-slot-h) * 0.72);
      }
      body #modernDuelBoard .mdb-enemy-hand {
        min-height: calc(var(--mdb-slot-h) * 0.72);
      }
      body #modernDuelBoard .mdb-controls-strip {
        position: fixed;
        right: 8px;
        top: 50%;
        transform: translateY(-50%);
        width: auto;
        max-width: 150px;
        gap: 6px;
        z-index: 40;
      }
      body #modernDuelBoard .phaseBar.mdb-phase-bar {
        flex-wrap: wrap !important;
        max-width: 140px !important;
        border-radius: 12px !important;
      }
      body #modernDuelBoard .btns.actionBtns.mdb-action-bar {
        flex-direction: column !important;
        align-items: stretch !important;
        max-width: 140px !important;
        padding: 5px !important;
      }
      body.view-field #modernDuelBoard #hand.mdb-player-hand,
      body #modernDuelBoard #hand.mdb-player-hand {
        min-height: calc(var(--mdb-slot-h) * 1.02 + 8px) !important;
        padding: 6px 10px 0 72px !important;
      }
      body.view-field #modernDuelBoard #hand.mdb-player-hand .zone,
      body #modernDuelBoard #hand.mdb-player-hand .zone {
        width: calc(var(--mdb-slot-w) * 1.02) !important;
        height: calc(var(--mdb-slot-h) * 1.02) !important;
        max-width: calc(var(--mdb-slot-w) * 1.02) !important;
        max-height: calc(var(--mdb-slot-h) * 1.02) !important;
        min-width: calc(var(--mdb-slot-w) * 1.02) !important;
        min-height: calc(var(--mdb-slot-h) * 1.02) !important;
      }
    }
  `;
  document.head.appendChild(style);

  // 2. RESOLVE CARD IMAGE URL RELIABLY
  function resolveModernCardImg(c) {
    if (!c) return '';
    if (c.image) return c.image;
    var name = c.name || c[0] || '';
    if (!name) return '';
    if (window.CUSTOM_LOCAL_IMAGES && window.CUSTOM_LOCAL_IMAGES[name]) {
      return window.CUSTOM_LOCAL_IMAGES[name];
    }
    var num = (typeof window.getCardNumber === 'function' ? window.getCardNumber(name) : null) ||
              (window.CARD_MAPPINGS && window.CARD_MAPPINGS[name]) ||
              c.id;
    if (num && window.CUSTOM_LOCAL_IMAGES && window.CUSTOM_LOCAL_IMAGES[num]) {
      return window.CUSTOM_LOCAL_IMAGES[num];
    }
    if (Array.isArray(window.CARDS_DATA)) {
      var low = String(name).toLowerCase().trim();
      var found = window.CARDS_DATA.find(function(x) {
        return x && x.name && (x.name === name || x.name.toLowerCase().trim() === low);
      });
      if (found) {
        if (found.image) return found.image;
        if (found.id && window.CUSTOM_LOCAL_IMAGES && window.CUSTOM_LOCAL_IMAGES[found.id]) {
          return window.CUSTOM_LOCAL_IMAGES[found.id];
        }
      }
    }
    if (window.BANDAI_ART_FILES && window.BANDAI_ART_FILES[name]) {
      return window.BANDAI_ART_FILES[name];
    }
    return '';
  }
  window.resolveModernCardImg = resolveModernCardImg;

  function getBaseCardStats(c) {
    var name = c && (c.name || c[0]) || '';
    var baseAtk = Number(c && (c.baseAtk !== undefined ? c.baseAtk : (c.atk !== undefined ? c.atk : c[4])) || 0);
    var baseDef = Number(c && (c.baseDef !== undefined ? c.baseDef : (c.def !== undefined ? c.def : c[5])) || 0);
    if (Array.isArray(window.CARDS_DATA) && name) {
      var found = window.CARDS_DATA.find(function(x) { return x && x.name === name; });
      if (found && found.atk !== undefined && found.atk !== '-') {
        baseAtk = Number(found.atk);
        baseDef = Number(found.def || 0);
      }
    }
    return { baseAtk: baseAtk, baseDef: baseDef };
  }

  // 3. OVERRIDE CARD RENDERERS FOR CRISP FULL-ARTWORK CARDS
  window.hiddenSetHTML = function() {
    return '<div class="mdb-field-card enemy-card face-down" aria-label="Carta colocada boca abajo">' +
           '<div class="mdb-field-art"><img src="' + CARD_BACK_SRC + '" alt="SET" /></div></div>';
  };
  try { hiddenSetHTML = window.hiddenSetHTML; } catch(_) {}

  window.cardHTML = function(c, zone, i) {
    if (!c) return '';
    var g = (typeof game !== 'undefined' && game) ? game : window.game;
    var sel = !!(g && Array.isArray(g.selected) && g.selected.some(function(x) {
      return x && x[0] === zone && Number(x[1]) === Number(i);
    }));
    var name = c.name || c[0] || 'Carta';
    var imgSrc = resolveModernCardImg(c);
    var isFieldZone = (zone === 'f' || zone === 'e' || zone === 'l' || zone === 'el');

    // Hand monster card (crisp full artwork)
    if (zone === 'h') {
      var hint = (typeof fusionHintIndexes === 'function' && fusionHintIndexes().has(i)) ? ' fusionHint' : '';
      var isTuner = (typeof window.isTunerMonster === 'function' && window.isTunerMonster(c));
      var atkH = Number(c.atk !== undefined ? c.atk : (c[4] !== undefined ? c[4] : 0));
      var defH = Number(c.def !== undefined ? c.def : (c[5] !== undefined ? c[5] : 0));
      var innerH = imgSrc
        ? '<img src="' + imgSrc + '" alt="' + name.replace(/"/g, '&quot;') + '" />'
        : '<div class="mdb-fallback-card"><div class="mdb-fallback-name">' + name + '</div><div class="mdb-fallback-kind">' + atkH + '/' + defH + '</div></div>';
      return '<div data-zone="h" data-index="' + i + '" class="card monster mdb-hand-card' + hint + (sel ? ' selected' : '') + '" onclick="select(\'h\',' + i + ')" ondblclick="window.openCardInspectorModal && window.openCardInspectorModal(game.hand[' + i + '])">' +
        innerH +
        (isTuner ? '<span class="mdb-tuner-badge">T</span>' : '') +
      '</div>';
    }

    // Field monster card (Player or Enemy or EMZ)
    if (isFieldZone) {
      var isEnemy = (zone === 'e' || zone === 'el');
      var isFaceDown = !!(c.faceDown || c.faceDownSet103);
      var pos = (c.kind === 'LINK') ? 'ATK' : (c.pos || 'ATK');
      var defCls = (pos === 'DEF' || isFaceDown) ? ' defense' : '';
      var enemyCls = isEnemy ? ' enemy-card' : '';

      if (isFaceDown) {
        return '<div data-zone="' + zone + '" data-index="' + i + '" class="fieldMonster mdb-field-card defense faceDownSet103' + enemyCls + (sel ? ' selected' : '') + '" onclick="select(\'' + zone + '\',' + i + ')">' +
          '<div class="mdb-field-art"><img src="' + CARD_BACK_SRC + '" alt="SET" /></div>' +
          (!isEnemy ? '<span class="mdb-set-tag">SET</span>' : '') +
        '</div>';
      }

      var effAtk = (typeof window.effectiveAtk === 'function')
        ? window.effectiveAtk(c)
        : (Number(c.atk !== undefined ? c.atk : (c[4] || 0)) + Number(c.equip || 0) + Number(c.tempBoost || 0));
      if (effAtk == null || isNaN(effAtk)) effAtk = Number(c.atk !== undefined ? c.atk : (c[4] || 0));
      var effDef = (c.kind === 'LINK') ? null : (Number(c.def !== undefined ? c.def : (c[5] || 0)) + Number(c.tempDefense || 0) + Number(c.tempBoostDef || 0));
      if (effDef != null && isNaN(effDef)) effDef = Number(c.def !== undefined ? c.def : (c[5] || 0));

      var baseStats = getBaseCardStats(c);
      var atkState = effAtk > baseStats.baseAtk ? ' boosted' : (effAtk < baseStats.baseAtk ? ' nerfed' : '');
      var defState = (effDef != null && effDef > baseStats.baseDef) ? ' boosted' : '';

      var inBP = document.body && document.body.getAttribute('data-player-phase114') === 'BP';
      var canAtkNow = !isEnemy && inBP && pos === 'ATK' && g && g.turn === 'player' && c.attackedTurn !== g.turnNo;
      var xyzBadge = (c.kind === 'XYZ' || c.overlayUnits != null || (window.isXyzCard && window.isXyzCard(name)))
        ? '<span class="mdb-xyz-orb">●' + (c.overlayUnits != null ? c.overlayUnits : 2) + '</span>'
        : '';
      var isTunerF = (typeof window.isTunerMonster === 'function' && window.isTunerMonster(c));

      var artHtml = imgSrc
        ? '<img src="' + imgSrc + '" alt="' + name.replace(/"/g, '&quot;') + '" />'
        : '<div class="mdb-fallback-card"><div class="mdb-fallback-name">' + name + '</div></div>';

      var statHtml = (c.kind === 'LINK')
        ? '<div class="mdb-field-stat-pill"><span class="s-atk' + atkState + '">' + effAtk + '</span><span class="s-sep">/</span><span class="s-def">L' + (c.level || 1) + '</span></div>'
        : '<div class="mdb-field-stat-pill"><span class="s-atk' + atkState + '">' + effAtk + '</span><span class="s-sep">/</span><span class="s-def' + defState + '">' + effDef + '</span></div>';

      return '<div data-zone="' + zone + '" data-index="' + i + '" class="fieldMonster mdb-field-card' + defCls + enemyCls + (sel ? ' selected' : '') + (canAtkNow ? ' attack-ready-bp' : '') + '" onclick="select(\'' + zone + '\',' + i + ')" ondblclick="window.openFieldCardInspector && window.openFieldCardInspector(\'' + zone + '\',' + i + ')">' +
        '<div class="mdb-field-art">' + artHtml + '</div>' +
        xyzBadge +
        (isTunerF && !xyzBadge ? '<span class="mdb-tuner-badge">T</span>' : '') +
        statHtml +
      '</div>';
    }

    // Pile Modal / Graveyard / Banished card view
    var atkP = Number(c.atk !== undefined ? c.atk : (c[4] !== undefined ? c[4] : 0));
    var defP = Number(c.def !== undefined ? c.def : (c[5] !== undefined ? c[5] : 0));
    var isSTCard = (typeof isST === 'function' && isST(c)) || c.kind === 'SPELL' || c.kind === 'TRAP' || c.kind === 'EQUIP' || c.kind === 'FIELD';
    return '<div data-zone="' + zone + '" data-index="' + i + '" class="card ' + (isSTCard ? (c.kind === 'TRAP' ? 'trap' : 'spell') : 'monster') + (sel ? ' selected' : '') + '" onclick="select(\'' + zone + '\',' + i + ')" style="padding:4px;background:#121826;border:1px solid rgba(110,180,220,0.35);border-radius:8px;cursor:pointer;">' +
      (imgSrc ? '<img src="' + imgSrc + '" style="width:100%;aspect-ratio:59/86;object-fit:cover;border-radius:5px;display:block;" />' : '') +
      '<div style="font-size:10px;font-weight:800;color:#eef6ff;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + name + '</div>' +
      (!isSTCard ? '<div style="font-size:9.5px;font-weight:800;color:#ffd966;">' + atkP + ' / ' + defP + '</div>' : '<div style="font-size:9px;color:#7de8d8;">' + (c.kind || 'MAGIA') + '</div>') +
    '</div>';
  };
  try { cardHTML = window.cardHTML; } catch(_) {}

  window.stHTML = function(c, zone, i) {
    if (!c) return '';
    var g = (typeof game !== 'undefined' && game) ? game : window.game;
    var sel = !!(g && Array.isArray(g.selected) && g.selected.some(function(x) {
      return x && (x[0] === zone || (zone === 'b' && x[0] === 'pb')) && Number(x[1]) === Number(i);
    }));
    var name = c.name || 'Carta';
    var imgSrc = resolveModernCardImg(c);
    var isTrap = (c.kind === 'TRAP');

    if (zone === 'h') {
      var inner = imgSrc
        ? '<img src="' + imgSrc + '" alt="' + name.replace(/"/g, '&quot;') + '" />'
        : '<div class="mdb-fallback-card ' + (isTrap ? 'trap' : 'spell') + '"><div class="mdb-fallback-name">' + name + '</div><div class="mdb-fallback-kind">' + (c.kind || 'MAGIA') + '</div></div>';
      return '<div data-zone="h" data-index="' + i + '" class="card ' + (isTrap ? 'trap' : 'spell') + ' mdb-hand-card' + (sel ? ' selected' : '') + '" onclick="select(\'h\',' + i + ')" ondblclick="window.openCardInspectorModal && window.openCardInspectorModal(game.hand[' + i + '])">' +
        inner +
      '</div>';
    }

    var isEnemy = (zone === 'eb');
    var ready = !isTrap || (typeof window.isTrapReady === 'function' ? window.isTrapReady(c) : (g && ((c.setSide !== g.turn) || g.turnNo > (c.setTurn || 0))));
    if (c.set) {
      return '<div data-zone="' + zone + '" data-index="' + i + '" class="card ' + (isTrap ? 'trap' : 'spell') + ' mdb-field-card' + (isEnemy ? ' enemy-card' : '') + (sel ? ' selected' : '') + '" onclick="select(\'' + zone + '\',' + i + ')" ondblclick="window.openFieldCardInspector && window.openFieldCardInspector(\'' + zone + '\',' + i + ')">' +
        '<div class="mdb-field-art"><img src="' + CARD_BACK_SRC + '" alt="SET" /></div>' +
        (!isEnemy ? '<span class="mdb-set-tag' + (ready ? ' ready' : '') + '">' + (ready ? 'LISTA' : 'SET') + '</span>' : '') +
      '</div>';
    }

    var artFaceUp = imgSrc
      ? '<img src="' + imgSrc + '" alt="' + name.replace(/"/g, '&quot;') + '" />'
      : '<div class="mdb-fallback-card ' + (isTrap ? 'trap' : 'spell') + '"><div class="mdb-fallback-name">' + name + '</div></div>';
    return '<div data-zone="' + zone + '" data-index="' + i + '" class="card ' + (isTrap ? 'trap' : 'spell') + ' mdb-field-card' + (isEnemy ? ' enemy-card' : '') + (sel ? ' selected' : '') + '" onclick="select(\'' + zone + '\',' + i + ')" ondblclick="window.openFieldCardInspector && window.openFieldCardInspector(\'' + zone + '\',' + i + ')">' +
      '<div class="mdb-field-art">' + artFaceUp + '</div>' +
    '</div>';
  };
  try { stHTML = window.stHTML; } catch(_) {}

  // 4. UNIFIED BOARD VIEW
  window.setDuelView = function() {
    document.body.classList.add('view-field');
    document.body.classList.remove('view-hand', 'enemy-hand-preview', 'enemy-hand-50');
  };
  try { setDuelView = window.setDuelView; } catch(_) {}

  var _highlightedOppIdx = -1;
  function renderEnemyHandTop(chosenIdx) {
    if (typeof chosenIdx === 'number') _highlightedOppIdx = chosenIdx;
    var row = document.getElementById('enemyHandRow');
    var g = (typeof game !== 'undefined' && game) ? game : window.game;
    if (!row || !g) return;
    var count = Array.isArray(g.enemyHand) ? g.enemyHand.length : 0;
    row.classList.toggle('crowded', count > 5);
    var html = '';
    for (var idx = 0; idx < count; idx++) {
      var cls = 'mdb-opp-hand-card' + (idx === _highlightedOppIdx ? ' chosen' : '');
      html += '<div class="' + cls + '"><img src="' + CARD_BACK_SRC + '" alt="Rival" /></div>';
    }
    row.innerHTML = html;
  }

  window.onEnemyHand = function(chosen) { renderEnemyHandTop(typeof chosen === 'number' ? chosen : -1); };
  window.enemyHand58 = function(chosen) { renderEnemyHandTop(typeof chosen === 'number' ? chosen : -1); };
  window.enemyHand50 = function(chosen) { renderEnemyHandTop(typeof chosen === 'number' ? chosen : -1); };
  window.enemyHand49 = function(chosen) { renderEnemyHandTop(typeof chosen === 'number' ? chosen : -1); };
  try { enemyHand58 = window.enemyHand58; } catch(_) {}
  try { enemyHand50 = window.enemyHand50; } catch(_) {}
  try { enemyHand49 = window.enemyHand49; } catch(_) {}

  // 5. SYNC BOARD VISUALS ON EVERY RENDER
  function updatePileVisual(pileElId, artElId, countElId, arr, isCardBackPile) {
    var pileEl = document.getElementById(pileElId);
    var artEl = artElId ? document.getElementById(artElId) : null;
    var countEl = document.getElementById(countElId);
    var len = Array.isArray(arr) ? arr.length : 0;
    if (countEl) {
      countEl.textContent = len;
      countEl.classList.toggle('is-zero', len === 0);
    }
    if (pileEl) {
      pileEl.classList.toggle('has-cards', len > 0);
      if (isCardBackPile) {
        pileEl.classList.toggle('mdb-empty-pile', len === 0);
      }
    }
    if (artEl) {
      if (len > 0) {
        var topCard = arr[len - 1];
        var src = resolveModernCardImg(topCard);
        artEl.innerHTML = src ? '<img src="' + src + '" alt="" />' : '';
      } else {
        artEl.innerHTML = '';
      }
    }
  }

  function syncModernBoardVisuals() {
    var g = (typeof game !== 'undefined' && game) ? game : window.game;
    if (!g) return;

    document.body.classList.remove('enemy-hand-preview', 'enemy-hand-50', 'view-hand');
    document.body.classList.add('view-field');

    if (g.turn === 'player') _highlightedOppIdx = -1;
    renderEnemyHandTop(_highlightedOppIdx);

    var enemyNameEl = document.getElementById('mdbEnemyName');
    var playerNameEl = document.getElementById('mdbPlayerName');
    var oppName = 'RIVAL';
    if (typeof storyOpponent !== 'undefined' && storyOpponent) {
      var dObj = (typeof DUELISTS !== 'undefined' && Array.isArray(DUELISTS))
        ? DUELISTS.find(function(x) { return x && x.id === storyOpponent; })
        : null;
      oppName = dObj ? dObj.name : String(storyOpponent).toUpperCase();
    } else if (window.lastDuelOpponent) {
      oppName = String(window.lastDuelOpponent).toUpperCase();
    }
    if (enemyNameEl) enemyNameEl.textContent = oppName;
    if (playerNameEl) {
      var pName = window.activeAccount || 'TÚ';
      playerNameEl.textContent = String(pName).toUpperCase();
    }

    var isOppTurn = (g.turn === 'enemy');
    var turnNo = g.turnNo || 1;
    var wm = document.getElementById('mdbTurnWatermark');
    var pill = document.getElementById('mdbTurnPill');
    if (wm) {
      wm.textContent = isOppTurn ? 'TURNO RIVAL' : 'TU TURNO';
      wm.classList.toggle('opp-turn', isOppTurn);
    }
    if (pill) {
      var shortOpp = oppName.split(' ')[0] || 'Rival';
      pill.textContent = 'Turno ' + turnNo + ' · ' + (isOppTurn ? shortOpp : 'Tú');
      pill.classList.toggle('opp-turn', isOppTurn);
    }

    var isWorld3 = (g._currentWorld === 3 || window.currentWorld === 3);
    var isWorld4 = (g._currentWorld === 4 || window.currentWorld === 4);
    var isExtraWorld = isWorld3 || isWorld4;

    // Auto-hydrate Extra Deck in World 3 / World 4 so Extra Zone lights up immediately without needing to tap it first!
    if (isExtraWorld && (!Array.isArray(g.extra) || g.extra.length === 0)) {
      try {
        var curKey = window.activeAccount ? ('FMR_SAVE_' + window.activeAccount) : 'FMR_REBORN_STORY_V3000';
        var rawSave = localStorage.getItem(curKey) || localStorage.getItem('FMR_REBORN_STORY_V3000');
        var sUser = rawSave ? JSON.parse(rawSave) : (window.memorySave || null);
        var savedEx = null;
        if (isWorld4) {
          savedEx = (sUser && sUser.decksMundo4 && Array.isArray(sUser.decksMundo4['Extra']) && sUser.decksMundo4['Extra'].length > 0)
            ? sUser.decksMundo4['Extra']
            : (typeof window.generateZexalExtraDeck === 'function' ? window.generateZexalExtraDeck() : []);
        } else if (isWorld3) {
          savedEx = (sUser && sUser.decksMundo3 && Array.isArray(sUser.decksMundo3['Extra']) && sUser.decksMundo3['Extra'].length > 0)
            ? sUser.decksMundo3['Extra']
            : (typeof window.generate5DExtraDeck === 'function' ? window.generate5DExtraDeck() : []);
        }
        if (Array.isArray(savedEx) && savedEx.length > 0 && typeof window.resolveGameCard === 'function') {
          g.extra = savedEx.map(window.resolveGameCard).filter(Boolean);
        }
      } catch(_) {}
    }

    var plyExtra = isExtraWorld ? (g.extra || []) : [];
    var oppExtra = isExtraWorld ? (g.enemyExtra || g.extra || []) : [];

    updatePileVisual('enemyDeckPile', null, 'enemyDeckCount', g.enemyDeck, true);
    updatePileVisual('playerDeckPile', null, 'deckCount', g.deck, true);
    updatePileVisual('enemyExtraPile', null, 'enemyExtraCount', oppExtra, true);
    updatePileVisual('extraPile', null, 'extraCount', plyExtra, true);
    updatePileVisual('enemyGravePile', 'enemyGraveTopArt', 'enemyGraveCount', g.enemyGrave, false);
    updatePileVisual('playerGravePile', 'playerGraveTopArt', 'graveCount', g.grave, false);
    updatePileVisual('enemyBanishedPile', 'enemyBanishedTopArt', 'enemyBanishedCount', g.enemyBanished, false);
    updatePileVisual('playerBanishedPile', 'playerBanishedTopArt', 'banishedCount', g.banished, false);

    // Automatically light up Extra Deck AND Extra Monster Zones whenever Synchro / Xyz summon is available!
    var extraReadyNow = false;
    if (isExtraWorld && g.turn === 'player' && !g.duelOver && Array.isArray(g.extra) && g.extra.length > 0) {
      try {
        var canSyn = (typeof window.canPlayerSynchroSummonAny === 'function' && window.canPlayerSynchroSummonAny());
        var canXyz = (typeof window.canPlayerXyzSummonAny === 'function' && window.canPlayerXyzSummonAny());
        var canAny = (typeof window.extraEligible === 'function' && g.extra.some(function(ec) { return ec && window.extraEligible(ec); }));
        extraReadyNow = !!(canSyn || canXyz || canAny);
      } catch(_) {}
    }
    var extraPileEl = document.getElementById('extraPile');
    if (extraPileEl) extraPileEl.classList.toggle('extraReady', extraReadyNow);
    var enemyExtraPileEl = document.getElementById('enemyExtraPile');
    if (enemyExtraPileEl) enemyExtraPileEl.classList.remove('extraReady');

    var emzSlots = document.querySelectorAll('#sharedLink .extraLinkZone');
    emzSlots.forEach(function(slot) {
      slot.classList.toggle('mdb-emz-ready', extraReadyNow);
      if (extraReadyNow && !slot.querySelector('.mdb-field-card')) {
        slot.onclick = function() {
          if (typeof window.openPile === 'function') window.openPile('extra');
        };
      } else if (!slot.querySelector('.mdb-field-card')) {
        slot.onclick = null;
      }
    });

    var xyzBtnEl = document.getElementById('xyzSummonBtn');
    if (xyzBtnEl && isWorld4) {
      var canXyzNow = (g.turn === 'player' && !g.duelOver && typeof window.canPlayerXyzSummonAny === 'function' && window.canPlayerXyzSummonAny());
      xyzBtnEl.disabled = !canXyzNow;
      xyzBtnEl.classList.toggle('disabled', !canXyzNow);
      xyzBtnEl.classList.toggle('xyzReady', canXyzNow);
    }

    var pFieldArt = document.getElementById('playerFieldArt');
    if (pFieldArt) {
      if (g.activeField) {
        var fImg = resolveModernCardImg({ name: g.activeField });
        pFieldArt.innerHTML = fImg
          ? '<img src="' + fImg + '" alt="' + g.activeField + '" title="' + g.activeField + '" />'
          : '<div class="mdb-fallback-card spell"><div class="mdb-fallback-name">' + g.activeField + '</div></div>';
      } else {
        pFieldArt.innerHTML = '';
      }
    }

    var infoBtn = document.getElementById('mdbCardInfoBtn');
    if (infoBtn) {
      var hasSel = (Array.isArray(g.selected) && g.selected.length > 0) || !!window._mdbLastInspectedCard;
      infoBtn.disabled = !hasSel;
      infoBtn.classList.toggle('disabled', !hasSel);
    }
    if (typeof window.syncLiveCardInfoFromSelection === 'function') {
      try { window.syncLiveCardInfoFromSelection(); } catch(_) {}
    }

    var actionBar = document.querySelector('#modernDuelBoard .btns.actionBtns');
    if (actionBar) {
      var actBtn = document.getElementById('activateSetBtn');
      if (actBtn) {
        actBtn.style.setProperty('display', 'inline-flex', 'important');
        var sel = Array.isArray(g.selected) ? g.selected : [];
        var canAct = false;
        if (g.turn === 'player' && !g.duelOver && sel.length === 1) {
          var sZone = sel[0][0], sIdx = sel[0][1];
          if (sZone === 'h' && g.hand && g.hand[sIdx]) {
            var hc = g.hand[sIdx];
            if (typeof isST === 'function' && isST(hc) && hc.kind !== 'TRAP') {
              var inBP = document.body && document.body.getAttribute('data-player-phase114') === 'BP';
              if (!inBP) canAct = true;
            }
          } else if ((sZone === 'b' || sZone === 'pb') && g.playerBack && g.playerBack[sIdx]) {
            var bc = g.playerBack[sIdx];
            if (bc.set) {
              var isReady = bc.kind !== 'TRAP' || (typeof window.isTrapReady === 'function' ? window.isTrapReady(bc) : (g.turnNo >= (bc.readyTurn || 0)));
              if (isReady) canAct = true;
            }
          }
        }
        actBtn.disabled = !canAct;
        actBtn.classList.toggle('disabled', !canAct);
        actBtn.classList.toggle('ready59', canAct);
      }

      var setBtn = document.getElementById('setMonsterBtn103');
      if (setBtn) {
        setBtn.style.setProperty('display', 'inline-flex', 'important');
        if (g.turn === 'player' && !g.duelOver) {
          var selS = Array.isArray(g.selected) ? g.selected : [];
          if (selS.length === 1 && selS[0][0] === 'h' && g.hand && g.hand[selS[0][1]]) {
            var shc = g.hand[selS[0][1]];
            if (typeof isST === 'function' && isST(shc)) {
              var hasBackSlot = Array.isArray(g.playerBack) && g.playerBack.some(function(x) { return !x; });
              setBtn.disabled = !hasBackSlot;
              setBtn.classList.toggle('disabled', !hasBackSlot);
              setBtn.classList.toggle('setReady103', hasBackSlot);
            }
          }
        }
      }
    }
  }

  // Intercept SET & ACTIVAR clicks in capture phase for Spells/Traps selected in hand
  document.addEventListener('click', function(ev) {
    var g = (typeof game !== 'undefined' && game) ? game : window.game;
    if (!g || g.turn !== 'player' || g.duelOver) return;
    var sel = Array.isArray(g.selected) ? g.selected : [];
    if (sel.length !== 1) return;
    var sZone = sel[0][0], sIdx = sel[0][1];

    var setBtn = ev.target && ev.target.closest ? ev.target.closest('#setMonsterBtn103') : null;
    if (setBtn && sZone === 'h' && g.hand && g.hand[sIdx] && typeof isST === 'function' && isST(g.hand[sIdx])) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      g.selected = [];
      if (typeof window.setST === 'function') window.setST(sIdx);
      else if (typeof setST === 'function') setST(sIdx);
      return;
    }

    var actBtn = ev.target && ev.target.closest ? ev.target.closest('#activateSetBtn') : null;
    if (actBtn) {
      if (sZone === 'h' && g.hand && g.hand[sIdx] && typeof isST === 'function' && isST(g.hand[sIdx]) && g.hand[sIdx].kind !== 'TRAP') {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        g.selected = [];
        if (typeof window.activateSTFromHand === 'function') window.activateSTFromHand(sIdx);
        else if (typeof activateSTFromHand === 'function') activateSTFromHand(sIdx);
        return;
      }
      if ((sZone === 'b' || sZone === 'pb') && g.playerBack && g.playerBack[sIdx] && g.playerBack[sIdx].set) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        g.selected = [];
        if (typeof window.activateSetCard === 'function') window.activateSetCard(sIdx);
        else if (typeof activateSetCard === 'function') activateSetCard(sIdx);
        return;
      }
    }
  }, true);

  // 6. LOG DRAWER & CARD INSPECTOR MODAL
  window.toggleDuelLogDrawer = function() {
    var d = document.getElementById('mdbLogDrawer');
    if (d) d.classList.toggle('hidden');
  };

  window.openCardInspectorModal = function(card) {
    if (!card) return;
    var existing = document.getElementById('mdbCardInspectorModal');
    if (existing) existing.remove();

    var name = card.name || card[0] || 'Carta';
    var meta = (typeof window.getCardMetadata === 'function') ? window.getCardMetadata(name) : null;
    var cd = Array.isArray(window.CARDS_DATA) ? window.CARDS_DATA.find(function(x) { return x && x.name === name; }) : null;
    var imgSrc = resolveModernCardImg(card);
    var isSTCard = (typeof isST === 'function' && isST(card)) || (card.kind === 'SPELL' || card.kind === 'TRAP' || card.kind === 'EQUIP' || card.kind === 'FIELD');
    var kind = card.kind || (cd && cd.kind) || (isSTCard ? 'MAGIA' : 'MONSTRUO');
    var type = card.type || card[2] || (cd && cd.type) || (meta && meta.type) || '';
    var attr = card.attr || card[3] || (cd && cd.attr) || (meta && meta.attr) || '';
    var level = card.rank || card.level || card[1] || (cd && (cd.rank || cd.level)) || 0;
    var atk = (typeof window.effectiveAtk === 'function' && !isSTCard) ? window.effectiveAtk(card) : (card.atk !== undefined ? card.atk : (card[4] !== undefined ? card[4] : (cd && cd.atk)));
    var def = card.kind === 'LINK' ? 'LINK' : (Number(card.def !== undefined ? card.def : (card[5] !== undefined ? card[5] : (cd && cd.def || 0))) + Number(card.tempDefense || 0) + Number(card.tempBoostDef || 0));
    var desc = card.text || card.desc || (cd && (cd.text || cd.desc)) || (meta && meta.desc) || 'Carta clásica de Yu-Gi-Oh! Forbidden Memories Reborn.';

    var modal = document.createElement('div');
    modal.id = 'mdbCardInspectorModal';
    modal.innerHTML =
      '<div class="mdb-inspector-box">' +
        '<div class="mdb-inspector-head">' +
          '<div class="mdb-inspector-title">' + name + '</div>' +
          '<button type="button" class="mdb-inspector-close" id="mdbInspectorClose">✕</button>' +
        '</div>' +
        (imgSrc ? '<div class="mdb-inspector-art"><img src="' + imgSrc + '" alt="' + name.replace(/"/g, '&quot;') + '" /></div>' : '') +
        '<div class="mdb-inspector-meta">' +
          (isSTCard ? kind : ('[' + (type || 'Monstruo') + (attr ? ' · ' + attr : '') + ']' + (level ? ' · ' + (card.kind === 'XYZ' ? 'Rango ' : 'Nv. ') + level : ''))) +
        '</div>' +
        (!isSTCard ? '<div class="mdb-inspector-stats"><span style="color:#ffd966;">⚔ ATK ' + atk + '</span><span style="color:#6cd4ff;">🛡 DEF ' + def + '</span></div>' : '') +
        '<div class="mdb-inspector-desc">' + desc + '</div>' +
      '</div>';

    document.body.appendChild(modal);
    modal.onclick = function(e) {
      if (e.target === modal || (e.target && e.target.id === 'mdbInspectorClose')) {
        modal.remove();
      }
    };
  };

  window.openFieldCardInspector = function(zone, i) {
    var g = (typeof game !== 'undefined' && game) ? game : window.game;
    if (!g) return;
    var c = null;
    if (zone === 'f') c = g.field && g.field[i];
    else if (zone === 'e') c = g.enemy && g.enemy[i];
    else if (zone === 'l') c = g.linkZones && g.linkZones[i];
    else if (zone === 'el') c = g.enemyLinkZones && g.enemyLinkZones[i];
    else if (zone === 'b' || zone === 'pb') c = g.playerBack && g.playerBack[i];
    else if (zone === 'eb') c = g.enemyBack && g.enemyBack[i];
    if (!c) return;
    if ((zone === 'e' || zone === 'el' || zone === 'eb') && (c.faceDown || c.faceDownSet103 || c.set)) return;
    window.openCardInspectorModal(c);
  };

  window.openSelectedCardInspector = function() {
    var g = (typeof game !== 'undefined' && game) ? game : window.game;
    if (g && Array.isArray(g.selected) && g.selected.length > 0) {
      var pick = g.selected[g.selected.length - 1];
      if (pick) {
        var z = pick[0], idx = pick[1];
        if (z === 'h' && g.hand && g.hand[idx]) {
          window.openCardInspectorModal(g.hand[idx]);
          return;
        } else {
          window.openFieldCardInspector(z, idx);
          return;
        }
      }
    }
    if (window._mdbLastInspectedCard) {
      window.openCardInspectorModal(window._mdbLastInspectedCard);
    }
  };

  // 6B. LIVE CARD INFO PANEL (Always-ready side box on desktop + compact floating box on tap in narrow screens)
  function ensureLiveCardInfoPanel() {
    var panel = document.getElementById('mdbLiveCardInfo');
    if (panel) return panel;
    panel = document.createElement('div');
    panel.id = 'mdbLiveCardInfo';
    panel.className = 'mdb-info-empty';
    panel.innerHTML =
      '<div class="mdb-lci-head">' +
        '<span class="mdb-lci-label">📋 INFO DE CARTA</span>' +
        '<div class="mdb-lci-actions">' +
          '<button type="button" class="mdb-lci-btn" id="mdbLciExpandBtn" title="Ver en grande">🔍 VER</button>' +
          '<button type="button" class="mdb-lci-btn" id="mdbLciCloseBtn" title="Ocultar">✕</button>' +
        '</div>' +
      '</div>' +
      '<div class="mdb-lci-body" id="mdbLciBody">' +
        '<div class="mdb-lci-empty">Toca o pasa el cursor sobre cualquier carta del campo o tu mano para ver su imagen, ATK/DEF y efecto.</div>' +
      '</div>';
    document.body.appendChild(panel);
    var closeBtn = document.getElementById('mdbLciCloseBtn');
    if (closeBtn) {
      closeBtn.onclick = function(ev) {
        ev.stopPropagation();
        panel.classList.add('mdb-info-closed');
      };
    }
    var expBtn = document.getElementById('mdbLciExpandBtn');
    if (expBtn) {
      expBtn.onclick = function(ev) {
        ev.stopPropagation();
        if (window._mdbLastInspectedCard) {
          window.openCardInspectorModal(window._mdbLastInspectedCard);
        }
      };
    }
    return panel;
  }

  function resolveCardByZoneIndex(zone, idx) {
    var g = (typeof game !== 'undefined' && game) ? game : window.game;
    if (!g) return null;
    var i = Number(idx);
    if (zone === 'h') return g.hand && g.hand[i];
    if (zone === 'f') return g.field && g.field[i];
    if (zone === 'e') return g.enemy && g.enemy[i];
    if (zone === 'l') return g.linkZones && g.linkZones[i];
    if (zone === 'el') return g.enemyLinkZones && g.enemyLinkZones[i];
    if (zone === 'b' || zone === 'pb') return g.playerBack && g.playerBack[i];
    if (zone === 'eb') return g.enemyBack && g.enemyBack[i];
    return null;
  }

  window.updateMdbLiveCardInfo = function(card, zone, forceOpen) {
    var panel = ensureLiveCardInfoPanel();
    var body = document.getElementById('mdbLciBody');
    if (!panel || !body) return;

    if (!card) {
      panel.classList.add('mdb-info-empty');
      body.innerHTML = '<div class="mdb-lci-empty">Toca o pasa el cursor sobre cualquier carta del campo o tu mano para ver su imagen, ATK/DEF y efecto.</div>';
      return;
    }

    var isHiddenEnemy = (zone === 'e' || zone === 'el' || zone === 'eb') && (card.faceDown || card.faceDownSet103 || card.set);
    if (forceOpen) panel.classList.remove('mdb-info-closed');
    panel.classList.remove('mdb-info-empty');

    if (isHiddenEnemy) {
      window._mdbLastInspectedCard = null;
      body.innerHTML =
        '<div class="mdb-lci-art"><img src="' + CARD_BACK_SRC + '" alt="Carta oculta" /></div>' +
        '<div class="mdb-lci-info">' +
          '<div class="mdb-lci-name">Carta Boca Abajo</div>' +
          '<div class="mdb-lci-meta">Carta oculta del rival</div>' +
          '<div class="mdb-lci-desc">Su información se revelará cuando sea volteada o activada.</div>' +
        '</div>';
      return;
    }

    window._mdbLastInspectedCard = card;
    var infoBtn = document.getElementById('mdbCardInfoBtn');
    if (infoBtn) {
      infoBtn.disabled = false;
      infoBtn.classList.remove('disabled');
    }

    var name = card.name || card[0] || 'Carta';
    var meta = (typeof window.getCardMetadata === 'function') ? window.getCardMetadata(name) : null;
    var cd = Array.isArray(window.CARDS_DATA) ? window.CARDS_DATA.find(function(x) { return x && x.name === name; }) : null;
    var imgSrc = resolveModernCardImg(card);
    var isSTCard = (typeof isST === 'function' && isST(card)) || (card.kind === 'SPELL' || card.kind === 'TRAP' || card.kind === 'EQUIP' || card.kind === 'FIELD');
    var kind = card.kind || (cd && cd.kind) || (isSTCard ? 'MAGIA' : 'MONSTRUO');
    var type = card.type || card[2] || (cd && cd.type) || (meta && meta.type) || '';
    var attr = card.attr || card[3] || (cd && cd.attr) || (meta && meta.attr) || '';
    var level = card.rank || card.level || card[1] || (cd && (cd.rank || cd.level)) || 0;
    var atk = (typeof window.effectiveAtk === 'function' && !isSTCard) ? window.effectiveAtk(card) : (card.atk !== undefined ? card.atk : (card[4] !== undefined ? card[4] : (cd && cd.atk || 0)));
    var def = card.kind === 'LINK' ? 'LINK' : (Number(card.def !== undefined ? card.def : (card[5] !== undefined ? card[5] : (cd && cd.def || 0))) + Number(card.tempDefense || 0) + Number(card.tempBoostDef || 0));
    var desc = card.text || card.desc || (cd && (cd.text || cd.desc)) || (meta && meta.desc) || 'Carta clásica de Yu-Gi-Oh! Forbidden Memories Reborn.';
    var metaLine = isSTCard
      ? kind
      : ('[' + (type || 'Monstruo') + (attr ? ' · ' + attr : '') + ']' + (level ? ' · ' + (card.kind === 'XYZ' ? '★ Rango ' : '★ Nv. ') + level : ''));

    body.innerHTML =
      '<div class="mdb-lci-art" id="mdbLciArtClick" title="Toca para ampliar">' +
        (imgSrc ? '<img src="' + imgSrc + '" alt="' + name.replace(/"/g, '&quot;') + '" />' : '<div class="mdb-fallback-card"><div class="mdb-fallback-name">' + name + '</div></div>') +
      '</div>' +
      '<div class="mdb-lci-info">' +
        '<div class="mdb-lci-name">' + name + '</div>' +
        '<div class="mdb-lci-meta">' + metaLine + '</div>' +
        (!isSTCard ? '<div class="mdb-lci-stats"><span style="color:#ffd966;">⚔ ' + atk + '</span><span style="color:#6cd4ff;">🛡 ' + def + '</span></div>' : '') +
        '<div class="mdb-lci-desc">' + desc + '</div>' +
      '</div>';

    var artClick = document.getElementById('mdbLciArtClick');
    if (artClick) {
      artClick.onclick = function() {
        window.openCardInspectorModal(card);
      };
    }
  };

  window.syncLiveCardInfoFromSelection = function() {
    var g = (typeof game !== 'undefined' && game) ? game : window.game;
    if (!g) return;
    if (Array.isArray(g.selected) && g.selected.length > 0) {
      var pick = g.selected[g.selected.length - 1];
      if (pick) {
        var c = resolveCardByZoneIndex(pick[0], pick[1]);
        if (c) {
          window.updateMdbLiveCardInfo(c, pick[0], false);
          return;
        }
      }
    }
    ensureLiveCardInfoPanel();
  };

  // Show card info immediately on ANY click (including enemy monsters in M1!) or desktop hover
  document.addEventListener('click', function(ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest('#modernDuelBoard [data-zone][data-index]') : null;
    if (!el) return;
    var z = el.getAttribute('data-zone');
    var idx = el.getAttribute('data-index');
    var card = resolveCardByZoneIndex(z, idx);
    if (card) {
      window.updateMdbLiveCardInfo(card, z, true);
    }
  }, true);

  document.addEventListener('mouseover', function(ev) {
    if (window.innerWidth <= 1020) return;
    var el = ev.target && ev.target.closest ? ev.target.closest('#modernDuelBoard [data-zone][data-index]') : null;
    if (!el) return;
    var z = el.getAttribute('data-zone');
    var idx = el.getAttribute('data-index');
    var card = resolveCardByZoneIndex(z, idx);
    if (card) {
      window.updateMdbLiveCardInfo(card, z, false);
    }
  }, true);

  // 7. HOOK RENDER LOOP TO KEEP MODERN BOARD ALWAYS SYNCED
  function syncExtraReadyLive() {
    var g = (typeof game !== 'undefined' && game) ? game : window.game;
    if (!g) return;
    var isWorld3 = (g._currentWorld === 3 || window.currentWorld === 3);
    var isWorld4 = (g._currentWorld === 4 || window.currentWorld === 4);
    var isExtraWorld = isWorld3 || isWorld4;
    var extraReadyNow = false;
    if (isExtraWorld && g.turn === 'player' && !g.duelOver && Array.isArray(g.extra) && g.extra.length > 0) {
      try {
        var canSyn = (typeof window.canPlayerSynchroSummonAny === 'function' && window.canPlayerSynchroSummonAny());
        var canXyz = (typeof window.canPlayerXyzSummonAny === 'function' && window.canPlayerXyzSummonAny());
        var canAny = (typeof window.extraEligible === 'function' && g.extra.some(function(ec) { return ec && window.extraEligible(ec); }));
        extraReadyNow = !!(canSyn || canXyz || canAny);
      } catch(_) {}
    }
    var extraPileEl = document.getElementById('extraPile');
    if (extraPileEl) extraPileEl.classList.toggle('extraReady', extraReadyNow);
    var enemyExtraPileEl = document.getElementById('enemyExtraPile');
    if (enemyExtraPileEl) enemyExtraPileEl.classList.remove('extraReady');
    document.querySelectorAll('#sharedLink .extraLinkZone').forEach(function(slot) {
      slot.classList.toggle('mdb-emz-ready', extraReadyNow);
      if (extraReadyNow && !slot.querySelector('.mdb-field-card')) {
        slot.onclick = function() { if (typeof window.openPile === 'function') window.openPile('extra'); };
      } else if (!slot.querySelector('.mdb-field-card')) {
        slot.onclick = null;
      }
    });
    var xyzBtnEl = document.getElementById('xyzSummonBtn');
    if (xyzBtnEl && isWorld4) {
      var canXyzNow = (g.turn === 'player' && !g.duelOver && typeof window.canPlayerXyzSummonAny === 'function' && window.canPlayerXyzSummonAny());
      xyzBtnEl.disabled = !canXyzNow;
      xyzBtnEl.classList.toggle('disabled', !canXyzNow);
      xyzBtnEl.classList.toggle('xyzReady', canXyzNow);
    }
  }
  window.updateExtraReady = syncExtraReadyLive;
  try { updateExtraReady = syncExtraReadyLive; } catch(_) {}

  function syncActiveDuelClass() {
    var w = document.getElementById('duelBoardWrapper');
    var inMenu = !!(document.getElementById('custom-main-menu') || document.getElementById('map-container-overlay') || document.getElementById('custom-shop-menu'));
    var isVisible = !!(w && w.style.display !== 'none' && window.getComputedStyle(w).display !== 'none' && !inMenu);
    if (document.body) {
      document.body.classList.toggle('mdb-active-duel', isVisible);
    }
    if (isVisible) {
      try { syncExtraReadyLive(); } catch(_) {}
    }
  }

  function attachModernRenderHook() {
    if (typeof window.render === 'function' && !window.__modernBoardRenderHooked) {
      window.__modernBoardRenderHooked = true;
      var prevRender = window.render;
      window.render = function() {
        var r = prevRender.apply(this, arguments);
        try { syncActiveDuelClass(); syncModernBoardVisuals(); } catch(_) {}
        return r;
      };
      try { render = window.render; } catch(_) {}
    }
  }

  attachModernRenderHook();
  setInterval(syncActiveDuelClass, 400);
  document.addEventListener('DOMContentLoaded', function() {
    attachModernRenderHook();
    try { syncActiveDuelClass(); syncModernBoardVisuals(); } catch(_) {}
  });
  setTimeout(function() {
    attachModernRenderHook();
    try { syncActiveDuelClass(); syncModernBoardVisuals(); } catch(_) {}
  }, 300);
})();
