/**
 * Taiwan Hospital Pharmacy — Stage 1, 2, 3 & 4 (Multi-Rx Visits) Core Game Engine
 * - Fatal Game Over on dispensing wrong medicine (all stages)
 * - Hold-and-release left mouse drag for medicine bags from left rack to bottom desk
 * - 3x widened left/right edge-panning zones
 * - All dialogue options trigger Giant Aggrieved Speech Bubble on false accusation
 * - 10% withheld continuous Rx on 2nd/3rd refill (requires「請出示連續處方箋」dialogue)
 * - Stage 4: 2–3 prescriptions per visit (90% same person / 10% family), mixed general/continuous/B-window,
 *   any uncalled Rx turns away for +5, 5% pixel-neat stacked trap stays with giant complaint bubble (0 penalty),
 *   incomplete dispensing deducts 5 points
 * - All dialogue strings loaded from dialogues.json via window.PharmacyDialogues
 */
(function (global) {
  'use strict';

  const AudioFX = global.PharmacyAudio;
  const Data = global.PharmacyData;
  const Dlg = global.PharmacyDialogues;

  const STAGE_TOTAL = 15;
  const POINTS_PER_CORRECT = 10;
  const EARLY_TURN_AWAY_BONUS = 5;
  const NO_STAMP_PENALTY = 5;
  const INCOMPLETE_RX_PENALTY = 5;
  const VOID_HOLD_MS = 1000;

  const config = Object.assign({}, Data.DEFAULT_CONFIG);
  const el = {};

  function cacheDom() {
    const ids = [
      'hud-pharm-badge', 'hud-test-badge', 'hud-stage-tag', 'hud-refill', 'hud-called', 'hud-queue', 'hud-progress', 'hud-score',
      'nav-left', 'nav-center', 'nav-right', 'btn-rules', 'btn-mute', 'btn-menu', 'btn-settings',
      'viewport', 'world', 'edge-left', 'edge-right',
      'rack-title-text', 'shelf-top', 'shelf-bottom', 'rack-stocked-count', 'rack-total-stocked',
      'window-num-sign', 'window-sub-text', 'window-led-num', 'patient-avatar-wrap', 'patient-portrait', 'patient-queue-badge',
      'window-status-line', 'dialogue-bar', 'dlg-ask-slip', 'dlg-ask-rx', 'dlg-wrong-window',
      'counter-surface', 'documents-layer', 'laser-beam',
      'bubble-patient', 'bubble-patient-speaker', 'bubble-patient-text', 'bubble-pharmacist', 'bubble-pharmacist-speaker', 'bubble-pharmacist-text',
      'next-patient-banner', 'next-patient-msg', 'btn-call-next-to-window',
      'desk-zone', 'desk-tray', 'desk-bags-container', 'tray-empty-placeholder', 'tray-hint',
      'led-scanned', 'led-bag', 'led-dob', 'led-stamp',
      'toggle-counsel', 'counsel-toggle-state', 'btn-finish-visit', 'btn-dispense-return', 'btn-dispense-keep',
      'monitor-sticky-note', 'monitor-stand-label', 'his-clock', 'his-duplicate-lock', 'his-lock-desc', 'his-lock-sub', 'btn-his-unlock',
      'his-standby', 'his-record', 'his-qnum-box',
      'his-qnum', 'his-name', 'his-dob', 'his-id', 'his-dept',
      'his-warning-box', 'his-warning-text', 'his-counsel-box', 'his-counsel-text',
      'his-meds-body',
      'caller-header-title', 'caller-led', 'caller-stocked', 'caller-next-range', 'caller-queue-len',
      'btn-caller-advance', 'caller-status-msg',
      'held-bag-layer', 'toast-container', 'citation-banner',
      'modal-login', 'input-pharm-name', 'input-pharm-license', 'login-error-msg',
      'btn-fill-sample', 'preview-pharm-name', 'preview-pharm-lic', 'btn-login-submit',
      'modal-start', 'briefing-pharm-greeting', 'pick-stage-1', 'pick-stage-2', 'pick-stage-3', 'pick-stage-4',
      'briefing-stage-1-info', 'briefing-stage-2-info', 'briefing-stage-3-info', 'briefing-stage-4-info', 'btn-back-login', 'btn-start-game',
      'modal-rules', 'rules-modal-title', 'rules-modal-list', 'btn-close-rules',
      'modal-settings', 'cfg-pharm-name', 'cfg-pharm-license',
      'cfg-stage-1', 'cfg-stage-2', 'cfg-stage-3', 'cfg-stage-4', 'cfg-test-mode', 'test-mode-controls',
      'cfg-refill', 'val-refill', 'cfg-messy', 'val-messy',
      'cfg-missing', 'val-missing', 'cfg-credit', 'val-credit', 'cfg-mismatch', 'val-mismatch',
      'cfg-clutter', 'val-clutter', 'cfg-clutter-max', 'val-clutter-max',
      'cfg-double', 'val-double', 'cfg-wrong-dob', 'val-wrong-dob',
      'cfg-immediate', 'val-immediate', 'cfg-early', 'val-early',
      'cfg-cont-rate', 'val-cont-rate', 'cfg-refill23', 'val-refill23',
      'cfg-missing-rx', 'val-missing-rx', 'cfg-ask-slip', 'val-ask-slip', 'cfg-hidden-slip', 'val-hidden-slip',
      'cfg-wrong-win', 'val-wrong-win', 'cfg-multi-rx', 'val-multi-rx', 'cfg-diff-person', 'val-diff-person', 'cfg-stacked-rx', 'val-stacked-rx',
      'cfg-card-sum-note',
      'btn-cfg-reset', 'btn-cfg-menu', 'btn-cfg-close', 'btn-cfg-apply', 'btn-cfg-apply-restart',
      'modal-gameover', 'gameover-subtitle', 'gameover-reason', 'btn-go-menu', 'btn-go-retry',
      'modal-summary', 'summary-title', 'summary-grade-line', 'sum-score', 'sum-perfect', 'sum-caught', 'sum-errors',
      'summary-log-list', 'btn-summary-menu', 'btn-restart', 'btn-next-stage'
    ];
    ids.forEach((id) => {
      el[id] = document.getElementById(id);
    });
  }

  const state = {
    pharmacist: { name: '', license: '' },
    currentStage: 1,
    selectedStartStage: 1,
    settingsStageChoice: 1,

    started: false,
    paused: true,
    finished: false,
    score: 0,
    elapsedSec: 0,
    refillCountdown: Data.DEFAULT_CONFIG.refillIntervalSec,

    aRxList: [],           // 15 A-window prescriptions (index 0..14 -> queueNum 1..15)
    rxMap: new Map(),      // patientKey ('A:1', 'B:1', ...) -> rx record
    visits: [],            // Main visits containing A-window Rx
    bOnlyVisits: [],       // Stage 3/4 pure B-window visits
    visitMap: new Map(),   // visitId -> visit object

    rackBags: [],          // Ordered compact list of A-window queueNums (1..15) in left baskets
    stockedCount: 0,
    calledMax: 0,

    waitingQueue: [],      // Array of visitIds
    latePool: [],          // Array of visitIds deferred on call
    earlySentBack: new Set(),

    currentVisit: null,
    session: null,
    tutorial: null,        // 教學關狀態（js/tutorial.js 管理）；一般時段為 null
    prankMode: 'off',          // 惡搞模式（js/prank.js 管理）：'off' | 'cost' | 'chaos'
    selectedPrankMode: 'off',  // 開始畫面選的模式；resetGame 時複製到 prankMode

    scannerLocked: false,
    heldBags: [],
    shakeCount: 0,
    lastShakeX: null,
    lastShakeDir: 0,
    lastShakeTime: 0,

    cameraPos: 0.5,
    cameraTarget: null,
    prankUpView: false, // 惡搞模式「往上看病人的臉」時為 true（js/prank.js 設定），左右自動轉視角暫停
    prankSnapNav: false, // 惡搞模式改為三段卡位切頁（js/prank.js 設定），停用 165px 邊緣連續滑動
    prankMaxShiftVw: 120, // 惡搞模式縮窄版面時為 80（正常版維持 120）
    mouseX: window.innerWidth * 0.5,
    mouseY: window.innerHeight * 0.5,
    keys: { left: false, right: false },
    centerDetentUntil: 0,
    draggingDoc: null,
    activeVoidOp: null,
    topZIndex: 20,

    secondTimer: null,
    trickleTimer: null,
    citationTimer: null,
    nextPatientTimer: null,

    logs: [],
    stats: {
      perfectCount: 0,
      errorCount: 0,
      caughtMissingCard: 0,
      caughtCreditCard: 0,
      caughtMismatchCard: 0,
      caughtMissingSlip: 0,
      caughtMissingRx: 0,
      caughtWrongWindow: 0,
      caughtDoubleBag: 0,
      caughtWrongDob: 0,
      caughtEarlyPatient: 0,
      earlyBonusPoints: 0
    }
  };

  function getARx(queueNum) { return state.aRxList[queueNum - 1] || null; }
  function getRxByKey(key) { return state.rxMap.get(key) || null; }
  function getVisitById(id) { return state.visitMap.get(id) || null; }
  function formatOwnNum(n) { return state.currentStage >= 3 ? `A-${Data.pad2(n)}` : Data.pad2(n); }
  function activeConfig() {
    const base = config.testMode ? config : Data.DEFAULT_CONFIG;
    return (state.tutorial && global.PharmacyTutorial) ? global.PharmacyTutorial.applyConfig(base) : base;
  }

  function formatLicenseDisplay(raw) {
    const clean = (raw || '').trim();
    if (!clean) return '藥字第------號';
    if (clean.includes('藥字') || clean.includes('號')) return clean;
    return `藥字第${clean}號`;
  }

  function insertIntoRackSorted(queueNum) {
    if (state.rackBags.includes(queueNum)) return;
    state.rackBags.push(queueNum);
    state.rackBags.sort((a, b) => a - b);
  }

  function removeFromRack(queueNum) {
    const idx = state.rackBags.indexOf(queueNum);
    if (idx !== -1) state.rackBags.splice(idx, 1);
  }

  function getActiveRxStates() {
    if (!state.session) return [];
    return Object.values(state.session.rxStates).filter((rs) => !rs.dispensed && !rs.bDismissed);
  }

  function getActiveARxStates() {
    return getActiveRxStates().filter((rs) => !rs.rx.isBVisitor);
  }

  function getActiveBRxStates() {
    return getActiveRxStates().filter((rs) => rs.rx.isBVisitor);
  }

  function getActiveOwnerStates() {
    const keys = new Set(getActiveRxStates().map(rs => rs.rx.ownerKey));
    return Object.values(state.session?.ownerStates || {}).filter(os => keys.has(os.owner.ownerKey));
  }

  // =========================== PHARMACIST LOGIN & IDENTITY ===========================
  function updateLoginStampPreview() {
    const name = el['input-pharm-name'].value.trim();
    const lic = el['input-pharm-license'].value.trim();
    el['preview-pharm-name'].textContent = name || '未填寫';
    el['preview-pharm-lic'].textContent = formatLicenseDisplay(lic);
    el['login-error-msg'].classList.add('hidden');
  }

  function applyPharmacistIdentity(name, license) {
    state.pharmacist.name = name.trim();
    state.pharmacist.license = formatLicenseDisplay(license);

    el['hud-pharm-badge'].textContent = `${state.pharmacist.name} 藥師`;
    el['hud-pharm-badge'].classList.remove('hidden');
    el['bubble-pharmacist-speaker'].textContent = `藥師（${state.pharmacist.name}）`;
    el['briefing-pharm-greeting'].textContent = `執業藥師：${state.pharmacist.name}（${state.pharmacist.license}）｜請選擇值班時段`;
  }

  function submitPharmacistLogin() {
    const name = el['input-pharm-name'].value.trim();
    const lic = el['input-pharm-license'].value.trim();
    if (!name || !lic) {
      el['login-error-msg'].classList.remove('hidden');
      AudioFX.playError();
      return;
    }

    AudioFX.playStamp();
    applyPharmacistIdentity(name, lic);
    el['modal-login'].classList.add('hidden');
    el['modal-start'].classList.remove('hidden');
  }

  // =========================== TOAST & CITATION HELPERS ===========================
  function showToast(msg, type = 'info') {
    const div = document.createElement('div');
    div.className = 'toast-item' + (type === 'warn' ? ' toast-warn' : type === 'err' ? ' toast-err' : '');
    div.textContent = msg;
    el['toast-container'].appendChild(div);
    setTimeout(() => {
      div.style.transition = 'opacity 0.25s, transform 0.25s';
      div.style.opacity = '0';
      div.style.transform = 'translateY(-8px)';
      setTimeout(() => div.remove(), 260);
    }, 2800);
  }

  function showCitation(isSuccess, title, rightBadge, detailHtml) {
    clearTimeout(state.citationTimer);
    const box = el['citation-banner'];
    box.className = 'citation-banner ' + (isSuccess ? 'is-success' : 'is-error');
    box.innerHTML = `
      <div class="citation-title">
        <span>${title}</span>
        <span>${rightBadge}</span>
      </div>
      <div class="citation-detail">${detailHtml}</div>
    `;
    box.classList.remove('hidden');
    state.citationTimer = setTimeout(() => {
      box.classList.add('hidden');
    }, isSuccess ? 2600 : 4800);
  }

  // =========================== FLOATING COUNTERTOP SPEECH BUBBLES ===========================
  function setPatientBubble(text, isGiant = false, speakerLabel = '領藥人') {
    if (!text) {
      el['bubble-patient'].classList.add('hidden');
      el['bubble-patient'].classList.remove('bubble-giant');
      el['bubble-patient-text'].textContent = '';
      el['bubble-patient-speaker'].textContent = '領藥人';
      return;
    }
    el['bubble-patient-speaker'].textContent = speakerLabel;
    el['bubble-patient-text'].textContent = text;
    el['bubble-patient'].classList.toggle('bubble-giant', !!isGiant);
    el['bubble-patient'].classList.remove('hidden');
    updateCounterBubbleHover(state.mouseX, state.mouseY);
  }

  function setPharmacistBubble(text) {
    if (!text) {
      el['bubble-pharmacist'].classList.add('hidden');
      el['bubble-pharmacist-text'].textContent = '';
      return;
    }
    el['bubble-pharmacist-text'].textContent = text;
    el['bubble-pharmacist'].classList.remove('hidden');
    updateCounterBubbleHover(state.mouseX, state.mouseY);
  }

  function triggerAggrievedBubble(actionId, vars) {
    if (!state.session) return;
    state.session.aggrieved = true;
    AudioFX.playError();
    const text = Dlg.getFailResponse(actionId, vars) || '「藥師你再看清楚一點啦！！這樣我真的很委屈耶！！」';
    setPatientBubble(text, true, '💢 委屈的領藥人');
    showToast('指正錯誤！領藥人覺得很委屈，超大對話框擋住了桌面！（仍可穿透操作）', 'err');
  }

  function updateCounterBubbleHover(clientX, clientY) {
    const pad = 6;
    [el['bubble-patient'], el['bubble-pharmacist']].forEach((bub) => {
      if (!bub || bub.classList.contains('hidden')) return;
      const r = bub.getBoundingClientRect();
      const inside = clientX >= r.left - pad && clientX <= r.right + pad &&
                     clientY >= r.top - pad && clientY <= r.bottom + pad;
      bub.classList.toggle('bubble-faded', inside);
    });
  }

  // =========================== STAGE UI LABELS & RULES ===========================
  function updateStageBranding() {
    const st = state.currentStage;
    const isAB = st >= 3;
    el['window-num-sign'].textContent = isAB ? 'A 領藥窗口' : '3 號領藥窗口';
    el['rack-title-text'].textContent = isAB ? 'A 窗口調劑完成藥籃層架（A-01～A-15）' : '處方調劑完成藥籃層架';
    el['caller-header-title'].textContent = isAB ? 'A 窗口電子叫號器' : '電子叫號器';
    el['monitor-stand-label'].textContent = isAB ? '臺大總院藥局工作站 A 窗' : '臺大總院藥局工作站 #03';

    if (st === 4) {
      el['hud-stage-tag'].textContent = '時段四（11:00–12:00）｜一次複數處方';
      el['window-sub-text'].textContent = '一次持多張處方箋請備妥全部健保卡（A 窗口僅受理 A 號）';
      el['monitor-sticky-note'].textContent = '時段四：留意 2～3 張複數處方與整齊疊藏！漏發處方倒扣 5 分，發錯藥即中止！';
    } else if (st === 3) {
      el['hud-stage-tag'].textContent = '時段三（10:00–11:00）｜A、B 雙窗口核對';
      el['window-sub-text'].textContent = '本窗口僅受理 A 號領藥（B 號請移駕隔壁 B 窗口）';
      el['monitor-sticky-note'].textContent = '時段三：留意本次領藥號為 A 或 B！誤發錯藥或收還連處錯誤將直接中止！';
    } else if (st === 2) {
      el['hud-stage-tag'].textContent = '時段二（09:00–10:00）｜門診連續處方箋';
      el['window-sub-text'].textContent = '連續處方箋第 2、3 次領藥請出示連續處方箋正本與本次領藥號碼單';
      el['monitor-sticky-note'].textContent = '時段二：防範 10% 只給號碼單沒給慢箋！1-2/1-3/2-3 歸還；一般/2-2/3-3 收下！';
    } else {
      el['hud-stage-tag'].textContent = '時段一（08:00–09:00）｜基本資料核對';
      el['window-sub-text'].textContent = '請備妥臺大醫院門診處方箋及健保卡';
      el['monitor-sticky-note'].textContent = '時段一：按住左鍵拖曳藥袋至下方桌面；發錯藥將直接中止時段！';
    }

    el['dlg-ask-slip'].classList.toggle('hidden', st < 2);
    el['dlg-ask-rx'].classList.toggle('hidden', st < 2);
    el['dlg-wrong-window'].classList.toggle('hidden', st < 3);
  }

  function populateRulesModal() {
    const st = state.currentStage;
    // 時段三、四的惡搞計分說明與開場共用，避免誤以為第一次指正就能退場。
    const prankRule = state.prankMode !== 'off' && !state.tutorial
      ? el[`briefing-stage-${st}-info`]?.querySelector('.prank-rule')?.innerHTML : '';
    if (st === 4) {
      el['rules-modal-title'].textContent = '時段四（關卡四）一次複數處方守則';
      el['rules-modal-list'].innerHTML = `
        <li><strong>一次 2～3 張處方箋</strong>：混雜一般箋與連續處方箋，90% 同一人、10% 不同家人（可能漏拿健保卡或放錯健保卡），窗口也不一定全為 A。</li>
        <li>${prankRule || '<strong>任一張號碼未到即可退走加分（+5 分）</strong>：只要組內任一張 A 窗口號碼尚未到號，點「您的號碼尚未到號，請稍候」即可加分退走。'}</li>
        <li><strong>5% 異常整齊疊放</strong>：第一張下方可能藏著第 2、3 張處方箋！只發第一包時不扣分，但領藥人會留在窗口用<strong>超大對話框</strong>瘋狂質問直到全數發完。</li>
        <li><strong>計分與中止</strong>：漏發組內處方<strong>倒扣 5 分</strong>；未蓋章倒扣 5 分；若同一病人<strong>同時有需收下與需歸還的處方箋</strong>，按任一顆發藥鈕皆視為正確！發錯藥、誤發 A 藥給 B 處方或單一方向收／還錯誤仍會立即遊戲結束。</li>
      `;
    } else if (st === 3) {
      el['rules-modal-title'].textContent = '時段三（關卡三）A、B 雙窗口核對守則';
      el['rules-modal-list'].innerHTML = `
        <li><strong>本窗口為 A 窗口</strong>：領藥號改為 <code>A-01</code>～<code>A-15</code>，連處跨次可能由 B 轉 A，請以本次領藥號為準。</li>
        <li>${prankRule || '<strong>攔截 B 窗口病人（+10 分）</strong>：持 <code>B-xx</code> 者點選請至 B 窗口領藥；發錯藥或發 A 藥給 B 病人皆直接遊戲結束！'}</li>
        <li><strong>誤指正懲罰</strong>：所有對話選項只要指正失敗，領藥人都會彈出超大委屈對話框擋住桌面。</li>
      `;
    } else if (st === 2) {
      el['rules-modal-title'].textContent = '時段二（關卡二）門診連續處方箋守則';
      el['rules-modal-list'].innerHTML = `
        <li><strong>10% 只給號碼單、沒主動給慢箋</strong>：第 2、3 次連處若只見號碼牌／收據不見慢箋，請點「請出示連續處方箋」索取後蓋章！</li>
        <li><strong>蓋藥師章與塗銷</strong>：刷取正確條碼後直接左鍵點當次領藥格蓋章（誤蓋長按右鍵 1 秒塗銷；未蓋倒扣 5 分）。</li>
        <li><strong>強制結束條件</strong>：發錯藥、或收下／歸還處方箋按錯（一般/2-2/3-3 收下；1-2/1-3/2-3 歸還）立即遊戲結束。</li>
      `;
    } else {
      el['rules-modal-title'].textContent = '時段一（關卡一）基本核對守則';
      el['rules-modal-list'].innerHTML = `
        <li><strong>按住左鍵拖曳藥袋</strong>：於左方藥籃按住左鍵拖曳藥袋，移至下方待領藥區放開。</li>
        <li><strong>發錯藥直接遊戲結束</strong>：請仔細核對同名／名字極像／同生日病人的號碼、姓名與生日！</li>
        <li><strong>所有對話誤指正皆觸發超大委屈對話框</strong>；刷條碼後可直接蓋章（未蓋倒扣 5 分），一般箋請按「收下處方箋並發藥」。</li>
      `;
    }
  }

  function updateStartStagePicker(stageNum) {
    state.selectedStartStage = Math.max(1, Math.min(4, stageNum || 1));
    [1, 2, 3, 4].forEach((n) => {
      el[`pick-stage-${n}`].classList.toggle('active', state.selectedStartStage === n);
      el[`briefing-stage-${n}-info`].classList.toggle('hidden', state.selectedStartStage !== n);
    });
    const labels = {
      1: '開始時段一值班',
      2: '開始時段二值班',
      3: '開始時段三（A 窗口）值班',
      4: '開始時段四（一次複數處方）值班'
    };
    el['btn-start-game'].textContent = labels[state.selectedStartStage];
    if (global.PharmacyTutorial) global.PharmacyTutorial.onStagePicked();
  }

  // =========================== SETTINGS & TEST MODE UI ===========================
  function syncSettingsModalFromConfig() {
    el['cfg-pharm-name'].value = state.pharmacist.name || '';
    el['cfg-pharm-license'].value = state.pharmacist.license || '';

    state.settingsStageChoice = state.currentStage;
    [1, 2, 3, 4].forEach((n) => {
      el[`cfg-stage-${n}`].classList.toggle('active', state.settingsStageChoice === n);
    });

    el['cfg-test-mode'].checked = !!config.testMode;
    el['cfg-refill'].value = String(Math.round(config.refillIntervalSec));
    el['cfg-messy'].value = String(Math.round(config.messyLayoutRate));
    el['cfg-missing'].value = String(Math.round(config.missingCardRate));
    el['cfg-credit'].value = String(Math.round(config.creditCardRate));
    el['cfg-mismatch'].value = String(Math.round(config.mismatchCardRate));
    el['cfg-clutter'].value = String(Math.round(config.clutterChance));
    el['cfg-clutter-max'].value = String(Math.round(config.clutterMaxCount));
    el['cfg-double'].value = String(Math.round(config.doubleBagRate));
    el['cfg-wrong-dob'].value = String(Math.round(config.wrongDobRate));
    el['cfg-immediate'].value = String(Math.round(config.immediateShowRate));
    el['cfg-early'].value = String(Math.round(config.earlyPatientRate));
    el['cfg-cont-rate'].value = String(Math.round(config.continuousRxRate));
    el['cfg-refill23'].value = String(Math.round(config.refill23Rate));
    el['cfg-missing-rx'].value = String(Math.round(config.missingRxRate));
    el['cfg-ask-slip'].value = String(Math.round(config.askSlipRate));
    el['cfg-hidden-slip'].value = String(Math.round(config.hiddenSlipRate));
    el['cfg-wrong-win'].value = String(Math.round(config.wrongWindowRate));
    el['cfg-multi-rx'].value = String(Math.round(config.multiRxRate));
    el['cfg-diff-person'].value = String(Math.round(config.diffPersonMultiRate));
    el['cfg-stacked-rx'].value = String(Math.round(config.stackedRxRate));

    updateSettingsModalReadouts();
  }

  function updateSettingsModalReadouts() {
    const isTest = el['cfg-test-mode'].checked;
    el['test-mode-controls'].classList.toggle('disabled-panel', !isTest);

    const pairs = [
      ['cfg-refill', 'val-refill'], ['cfg-messy', 'val-messy'], ['cfg-missing', 'val-missing'],
      ['cfg-credit', 'val-credit'], ['cfg-mismatch', 'val-mismatch'], ['cfg-clutter', 'val-clutter'],
      ['cfg-clutter-max', 'val-clutter-max'], ['cfg-double', 'val-double'], ['cfg-wrong-dob', 'val-wrong-dob'],
      ['cfg-immediate', 'val-immediate'], ['cfg-early', 'val-early'], ['cfg-cont-rate', 'val-cont-rate'],
      ['cfg-refill23', 'val-refill23'], ['cfg-missing-rx', 'val-missing-rx'], ['cfg-ask-slip', 'val-ask-slip'],
      ['cfg-hidden-slip', 'val-hidden-slip'], ['cfg-wrong-win', 'val-wrong-win'], ['cfg-multi-rx', 'val-multi-rx'],
      ['cfg-diff-person', 'val-diff-person'], ['cfg-stacked-rx', 'val-stacked-rx']
    ];
    pairs.forEach(([c, v]) => { el[v].textContent = el[c].value; });

    const miss = Number(el['cfg-missing'].value);
    const cred = Number(el['cfg-credit'].value);
    const mism = Number(el['cfg-mismatch'].value);
    const anomSum = miss + cred + mism;
    el['cfg-card-sum-note'].textContent = anomSum <= 100
      ? `健保卡正常機率：${100 - anomSum}%（三項異常合計 ${anomSum}%）`
      : `三項健保卡異常合計 ${anomSum}%（超過 100% 時將依比例自動正規化，正常機率 0%）`;
  }

  function readSettingsModalIntoConfig() {
    const pName = el['cfg-pharm-name'].value.trim();
    const pLic = el['cfg-pharm-license'].value.trim();
    if (pName && pLic) applyPharmacistIdentity(pName, pLic);

    config.testMode = el['cfg-test-mode'].checked;
    config.refillIntervalSec = Number(el['cfg-refill'].value);
    config.messyLayoutRate = Number(el['cfg-messy'].value);
    config.missingCardRate = Number(el['cfg-missing'].value);
    config.creditCardRate = Number(el['cfg-credit'].value);
    config.mismatchCardRate = Number(el['cfg-mismatch'].value);
    config.clutterChance = Number(el['cfg-clutter'].value);
    config.clutterMaxCount = Number(el['cfg-clutter-max'].value);
    config.doubleBagRate = Number(el['cfg-double'].value);
    config.wrongDobRate = Number(el['cfg-wrong-dob'].value);
    config.immediateShowRate = Number(el['cfg-immediate'].value);
    config.earlyPatientRate = Number(el['cfg-early'].value);
    config.continuousRxRate = Number(el['cfg-cont-rate'].value);
    config.refill23Rate = Number(el['cfg-refill23'].value);
    config.missingRxRate = Number(el['cfg-missing-rx'].value);
    config.askSlipRate = Number(el['cfg-ask-slip'].value);
    config.hiddenSlipRate = Number(el['cfg-hidden-slip'].value);
    config.wrongWindowRate = Number(el['cfg-wrong-win'].value);
    config.multiRxRate = Number(el['cfg-multi-rx'].value);
    config.diffPersonMultiRate = Number(el['cfg-diff-person'].value);
    config.stackedRxRate = Number(el['cfg-stacked-rx'].value);
  }

  function updateTestModeBadge() {
    el['hud-test-badge'].classList.toggle('hidden', !config.testMode);
    el['btn-settings'].classList.toggle('test-active', !!config.testMode);
  }

  function openSettingsModal() {
    state.paused = true;
    syncSettingsModalFromConfig();
    el['modal-settings'].classList.remove('hidden');
    const body = el['modal-settings'].querySelector('.settings-body');
    if (body) body.scrollTop = 0;
  }

  function closeSettingsModal() {
    el['modal-settings'].classList.add('hidden');
    if (state.started && !state.finished) state.paused = false;
  }

  // 結束本局並返回主畫面選單（可重新選擇時段、教學或正常／惡搞模式）
  function returnToMenu() {
    clearInterval(state.secondTimer);
    clearInterval(state.trickleTimer);
    clearTimeout(state.citationTimer);
    clearTimeout(state.nextPatientTimer);
    cancelActiveVoidOp();
    if (state.heldBags.length > 0) returnHeldBagsToRack();
    if (state.draggingDoc && state.draggingDoc.dom) state.draggingDoc.dom.classList.remove('dragging');
    state.draggingDoc = null;
    state.started = false;
    state.paused = true;
    state.finished = false;
    state.keys.left = false;
    state.keys.right = false;
    state.prankUpView = false;
    if (state.tutorial) {
      if (global.PharmacyTutorial && typeof global.PharmacyTutorial.stop === 'function') global.PharmacyTutorial.stop();
      state.tutorial = null;
    }
    if (global.PharmacyPrank && typeof global.PharmacyPrank.onReturnToMenu === 'function') {
      global.PharmacyPrank.onReturnToMenu();
    }
    ['modal-settings', 'modal-rules', 'modal-gameover', 'modal-summary'].forEach((id) => {
      if (el[id]) el[id].classList.add('hidden');
    });
    updateStartStagePicker(state.currentStage);
    el['modal-start'].classList.remove('hidden');
  }

  // =========================== INIT & RESET ===========================
  function resetGame(stageOverride, tutorialMode) {
    clearInterval(state.secondTimer);
    clearInterval(state.trickleTimer);
    clearTimeout(state.citationTimer);
    clearTimeout(state.nextPatientTimer);

    state.tutorial = (tutorialMode && global.PharmacyTutorial) ? global.PharmacyTutorial.newState() : null;
    state.prankMode = (tutorialMode || !global.PharmacyPrank) ? 'off' : state.selectedPrankMode;

    if (stageOverride >= 1 && stageOverride <= 4) {
      state.currentStage = stageOverride;
    }

    if (!state.pharmacist.name) applyPharmacistIdentity('林宜靜', '038412');

    const cfg = activeConfig();

    state.started = true;
    state.paused = false;
    state.finished = false;
    state.score = 0;
    state.elapsedSec = 0;
    state.refillCountdown = cfg.refillIntervalSec;

    const dataset = Data.generateStageDataset(state.currentStage, cfg);
    state.aRxList = dataset.aRxList;
    state.visits = dataset.visits;
    state.bOnlyVisits = dataset.bOnlyVisits;

    state.rxMap = new Map();
    state.visitMap = new Map();
    state.visits.concat(state.bOnlyVisits).forEach((v) => {
      state.visitMap.set(v.visitId, v);
      v.rxList.forEach((rx) => state.rxMap.set(rx.patientKey, rx));
    });

    state.rackBags = [];
    state.stockedCount = 0;
    state.calledMax = 0;
    state.waitingQueue = [];
    state.latePool = [];
    state.earlySentBack = new Set();

    state.currentVisit = null;
    state.session = null;
    state.scannerLocked = false;
    state.heldBags = [];
    state.shakeCount = 0;
    state.draggingDoc = null;
    state.topZIndex = 20;
    document.body.classList.remove('dragging-bag');

    state.cameraPos = 0.5;
    state.cameraTarget = null;
    state.prankUpView = false;
    state.logs = [];
    state.stats = {
      perfectCount: 0,
      errorCount: 0,
      caughtMissingCard: 0,
      caughtCreditCard: 0,
      caughtMismatchCard: 0,
      caughtMissingSlip: 0,
      caughtMissingRx: 0,
      caughtWrongWindow: 0,
      caughtDoubleBag: 0,
      caughtWrongDob: 0,
      caughtEarlyPatient: 0,
      earlyBonusPoints: 0
    };

    el['citation-banner'].classList.add('hidden');
    el['modal-summary'].classList.add('hidden');
    el['modal-gameover'].classList.add('hidden');
    el['modal-start'].classList.add('hidden');
    el['modal-login'].classList.add('hidden');
    el['modal-rules'].classList.add('hidden');
    el['modal-settings'].classList.add('hidden');
    el['his-duplicate-lock'].classList.add('hidden');
    el['documents-layer'].innerHTML = '';
    setPatientBubble('');
    setPharmacistBubble('');

    updateStageBranding();
    updateTestModeBadge();

    stockNextBatch(true);
    buildRackUI();
    renderAll();

    state.secondTimer = setInterval(onSecondTick, 1000);
    state.trickleTimer = setInterval(onQueueTrickle, 6500);

    const names = {
      1: '時段一（基本資料核對）',
      2: '時段二（門診連續處方箋）',
      3: '時段三（A、B 雙窗口）',
      4: '時段四（一次複數處方）'
    };
    showToast(
      (config.testMode ? '【測試模式】' : '') + `${names[state.currentStage]}開始！請右移視角按電子叫號器呼叫 ${formatOwnNum(1)}–${formatOwnNum(3)}。`
    );
    if (global.PharmacyPrank) global.PharmacyPrank.onReset();
  }

  function stockNextBatch(isInitial = false) {
    if (state.stockedCount >= STAGE_TOTAL) return;
    const cfg = activeConfig();
    const from = state.stockedCount + 1;
    const to = Math.min(STAGE_TOTAL, state.stockedCount + 3);
    for (let n = from; n <= to; n++) {
      state.aRxList[n - 1].bagReady = true;
      insertIntoRackSorted(n);
    }
    state.stockedCount = to;
    state.refillCountdown = cfg.refillIntervalSec;

    renderRackBags();
    renderCallerUI();
    renderHUD();

    if (!isInitial) {
      AudioFX.playRefill();
      showToast(`左方藥籃已補入新藥：${formatOwnNum(from)}–${formatOwnNum(to)}`);
    }
  }

  function onSecondTick() {
    if (!state.started || state.paused || state.finished) return;
    state.elapsedSec++;

    const baseHours = { 1: '08', 2: '09', 3: '10', 4: '11' };
    const mins = Math.floor(state.elapsedSec / 60);
    const secs = state.elapsedSec % 60;
    el['his-clock'].textContent = `${baseHours[state.currentStage]}:${Data.pad2(mins)}:${Data.pad2(secs)}`;

    if (state.tutorial) { renderHUD(); return; }  // 教學：不補藥、不處理遲到

    if (state.stockedCount < STAGE_TOTAL) {
      state.refillCountdown--;
      if (state.refillCountdown <= 0) stockNextBatch(false);
    }

    if (!state.currentVisit && state.waitingQueue.length === 0 && state.latePool.length > 0) {
      if (state.elapsedSec % 3 === 0) {
        const vid = state.latePool.shift();
        const v = vid ? getVisitById(vid) : null;
        if (v && !v.completed) enqueueVisit(vid);
      }
    }

    renderHUD();
  }

  // =========================== QUEUE CALLER, EARLY UNSTOCKED VISITORS & B-VISITS ===========================
  function visitHasCalledANum(visit, from, to) {
    return visit.rxList.some((rx) => !rx.isBVisitor && rx.queueNum >= from && rx.queueNum <= to);
  }

  function visitAllANumsCalled(visit) {
    return visit.rxList.filter((rx) => !rx.isBVisitor).every((rx) => rx.queueNum <= state.calledMax);
  }

  function maybeInjectBOnlyVisit(forceIfAvailable = false) {
    if (state.tutorial) return false;
    if (state.currentStage < 3 || state.bOnlyVisits.length === 0) return false;
    const cfg = activeConfig();
    const bProb = Math.max(0, Math.min(1, (cfg.wrongWindowRate ?? 40) / 100));
    if (!forceIfAvailable && Math.random() >= bProb) return false;

    const alreadyInQueue = state.waitingQueue.filter((id) => {
      const v = getVisitById(id);
      return v && v.allBOnly;
    }).length;
    if (alreadyInQueue >= 1 && !forceIfAvailable) return false;

    const available = state.bOnlyVisits.filter(
      (v) => !v.completed &&
             !state.waitingQueue.includes(v.visitId) &&
             !(state.currentVisit && state.currentVisit.visitId === v.visitId)
    );
    if (available.length === 0) return false;

    enqueueVisit(available[0].visitId);
    return true;
  }

  function advanceCaller() {
    if (!state.started || state.paused || state.finished) return;
    if (state.calledMax >= STAGE_TOTAL) {
      showToast('本時段所有號碼皆已叫號完畢！');
      return;
    }
    if (state.calledMax >= state.stockedCount) {
      AudioFX.playClick();
      showToast(`下一批藥品尚在調劑中（約 ${state.refillCountdown} 秒後入籃）`, 'warn');
      return;
    }

    const cfg = activeConfig();
    const immediateProb = Math.max(0, Math.min(1, cfg.immediateShowRate / 100));

    const from = state.calledMax + 1;
    const to = Math.min(state.stockedCount, state.calledMax + 3);
    state.calledMax = to;

    AudioFX.playDingDong();

    let appearedNow = 0;
    state.visits.forEach((v) => {
      if (v.completed) return;
      if (state.currentVisit && state.currentVisit.visitId === v.visitId) return;
      if (state.waitingQueue.includes(v.visitId)) return;

      // In Stage 4, a visit triggers when its A-numbers become fully called OR when any of its A-numbers is newly called
      const relevantNow = visitHasCalledANum(v, from, to);
      if (!relevantNow) return;

      // If this visit was sent back earlier because one of its Rx was uncalled, only re-queue once ALL its A-numbers are called!
      if (state.earlySentBack.has(v.visitId) && !visitAllANumsCalled(v)) return;

      state.latePool = state.latePool.filter((id) => id !== v.visitId);
      if (Math.random() < immediateProb) {
        state.waitingQueue.push(v.visitId);
        appearedNow++;
      } else {
        state.latePool.push(v.visitId);
      }
    });

    if (state.currentStage >= 3) {
      const bProb = (cfg.wrongWindowRate ?? 40) / 100;
      if (bProb >= 1 || Math.random() < bProb) {
        maybeInjectBOnlyVisit(bProb >= 1);
      }
    }

    if (Math.random() < Math.max(0.35, cfg.earlyPatientRate / 100)) {
      maybeInjectRandomQueueVisit();
    }

    if (state.tutorial) state.waitingQueue.sort();  // 教學：01 號一定先到窗口

    showToast(`叮咚！叫號 ${formatOwnNum(from)}–${formatOwnNum(to)}（現場立即前來 ${appearedNow} 組）`);
    renderCallerUI();
    renderHUD();
    tryInviteNextVisit();
  }

  function onQueueTrickle() {
    if (state.tutorial) return;
    if (!state.started || state.paused || state.finished) return;
    if (state.calledMax === 0) return;

    if (state.calledMax >= STAGE_TOTAL) {
      // Ensure every uncompleted main visit eventually arrives
      const remainingUnqueued = state.visits.filter(
        (v) => !v.completed &&
               !state.waitingQueue.includes(v.visitId) &&
               !(state.currentVisit && state.currentVisit.visitId === v.visitId)
      );
      if (state.latePool.length > 0) {
        enqueueVisit(state.latePool.shift());
      } else if (remainingUnqueued.length > 0) {
        enqueueVisit(remainingUnqueued[0].visitId);
      }
      return;
    }

    if (state.currentStage >= 3 && Math.random() < 0.35) {
      if (maybeInjectBOnlyVisit(false)) return;
    }

    maybeInjectRandomQueueVisit();
  }

  function maybeInjectRandomQueueVisit() {
    if (state.tutorial) return;
    const cfg = activeConfig();
    const earlyProb = Math.max(0, Math.min(1, cfg.earlyPatientRate / 100));

    if (state.latePool.length > 0 && Math.random() < 0.45) {
      const idx = Math.floor(Math.random() * state.latePool.length);
      enqueueVisit(state.latePool.splice(idx, 1)[0]);
      return;
    }

    const uncalledAlreadyInQueue = state.waitingQueue.filter((id) => {
      const v = getVisitById(id);
      return v && !v.allBOnly && !visitAllANumsCalled(v);
    }).length;

    if (uncalledAlreadyInQueue < 1 && state.calledMax < STAGE_TOTAL && Math.random() < earlyProb) {
      const candidates = state.visits.filter(
        (v) => !v.completed &&
               !visitAllANumsCalled(v) &&
               !state.waitingQueue.includes(v.visitId) &&
               !(state.currentVisit && state.currentVisit.visitId === v.visitId) &&
               !state.earlySentBack.has(v.visitId)
      );
      if (candidates.length > 0) {
        // Prefer visits that contain an unstocked number (> stockedCount) so pharmacist won't find it in baskets!
        const unstocked = candidates.filter((v) => v.rxList.some((rx) => !rx.isBVisitor && rx.queueNum > state.stockedCount));
        const pool = (unstocked.length > 0 && Math.random() < 0.75) ? unstocked : candidates;
        const chosen = pool[Math.floor(Math.random() * pool.length)];
        enqueueVisit(chosen.visitId);
      }
    }
  }

  function enqueueVisit(visitId) {
    const v = getVisitById(visitId);
    if (!v || v.completed) return;
    if (state.prankMode !== 'off' && state.earlySentBack.has(visitId) && !visitAllANumsCalled(v)) return;
    if (state.waitingQueue.includes(visitId)) return;
    if (state.currentVisit && state.currentVisit.visitId === visitId) return;

    state.waitingQueue.push(visitId);
    renderCallerUI();
    renderHUD();

    if (!state.currentVisit) tryInviteNextVisit();
  }

  function tryInviteNextVisit() {
    if (state.currentVisit || state.finished) {
      renderEmptyCounterPrompt();
      return;
    }
    if (state.waitingQueue.length === 0) {
      renderEmptyCounterPrompt();
      return;
    }

    clearTimeout(state.nextPatientTimer);
    state.nextPatientTimer = setTimeout(() => {
      if (!state.currentVisit && state.waitingQueue.length > 0 && !state.finished) {
        bringNextVisitToCounter();
      }
    }, 550);
  }

  function bringNextVisitToCounter() {
    if (state.currentVisit || state.waitingQueue.length === 0) return;
    const nextId = state.waitingQueue.shift();
    const visit = getVisitById(nextId);
    if (!visit || visit.completed || (state.prankMode !== 'off' && state.earlySentBack.has(nextId) && !visitAllANumsCalled(visit))) {
      tryInviteNextVisit();
      return;
    }

    state.currentVisit = visit;

    const rxStates = {};
    visit.rxList.forEach((rx) => {
      rxStates[rx.patientKey] = {
        rx,
        scanned: false,
        bagBarcodeScanned: false,
        scannedBagNum: null,
        dobAsked: false,
        dobWrongShown: false,
        dobReconfirmed: false,
        missingRx: !!rx.missingContinuousRx,
        refillSlipState: rx.refillSlip ? rx.refillSlip.delivery : 'none',
        stamps: [],
        dispensed: false,
        bDismissed: false
      };
    });

    const ownerStates = {};
    visit.owners.forEach((owner) => {
      ownerStates[owner.ownerKey] = {
        owner,
        cardState: owner.initialCardIssue
      };
    });

    state.session = {
      rxStates,
      ownerStates,
      hisPatientKey: null,
      deskBags: [],
      counselToggle: false,
      aggrieved: false,
      partialDispensedCount: 0
    };

    const waitingVisit = visit.prankWaitingVisit;
    if (state.prankMode !== 'off' && waitingVisit) {
      state.session = waitingVisit.session;
      delete visit.prankWaitingVisit;
    }

    AudioFX.playPaper(0.09);
    setPharmacistBubble('');
    renderVisitAtWindow();
    if (state.prankMode !== 'off') global.PharmacyPrank?.onWindowReady?.();
    if (state.prankMode !== 'off' && waitingVisit) {
      el['documents-layer'].replaceChildren(waitingVisit.documents);
      updateRxStampReadyClasses();
    } else {
      spawnCounterDocuments();
    }
    renderHISMonitor();
    renderDeskBags();
    renderDeskToggles();
    renderStepLEDs();
    renderCallerUI();
    renderHUD();
    renderEmptyCounterPrompt();
  }

  // =========================== LEFT RACK UI (HOLD-AND-DRAG PICKUP) ===========================
  function buildRackUI() {
    el['shelf-top'].innerHTML = '';
    el['shelf-bottom'].innerHTML = '';

    for (let b = 0; b < 6; b++) {
      const basketEl = document.createElement('div');
      basketEl.className = 'basket-box';
      basketEl.id = `basket-box-${b}`;
      basketEl.innerHTML = `
        <div class="basket-label-bar">
          <span>藥籃 ${b + 1}</span>
          <span class="mono" id="basket-count-${b}">0 / 6 袋</span>
        </div>
        <div class="basket-slots" id="basket-slots-${b}"></div>
      `;

      const slotsWrap = basketEl.querySelector('.basket-slots');
      for (let row = 0; row < 6; row++) {
        const slotIndex = b * 6 + row;
        const slot = document.createElement('div');
        slot.className = 'bag-slot';
        slot.id = `rack-pos-${slotIndex}`;
        slotsWrap.appendChild(slot);
      }

      if (b < 3) el['shelf-top'].appendChild(basketEl);
      else el['shelf-bottom'].appendChild(basketEl);
    }

    renderRackBags();
  }

  function renderRackBags() {
    el['rack-stocked-count'].textContent = String(state.rackBags.length);
    el['rack-total-stocked'].textContent = `${state.stockedCount} / ${STAGE_TOTAL}`;

    for (let b = 0; b < 6; b++) {
      let basketCount = 0;
      for (let row = 0; row < 6; row++) {
        const posIdx = b * 6 + row;
        const slot = document.getElementById(`rack-pos-${posIdx}`);
        if (!slot) continue;

        const queueNum = state.rackBags[posIdx];
        if (queueNum !== undefined) {
          basketCount++;
          const rx = getARx(queueNum);
          slot.className = 'bag-slot slot-ready';
          slot.innerHTML = `
            <button type="button" class="rack-bag-item" data-bag-num="${queueNum}" aria-label="按住拖曳藥籃 ${b + 1} 第 ${row + 1} 袋：${rx.queueLabel} ${rx.name}">
              <span class="rack-bag-peek">
                <span class="rack-bag-num">${rx.queueLabel}</span>
                <span class="rack-bag-name">${rx.name}</span>
              </span>
            </button>
          `;
          // Core Fix #2: Hold left mouse button to drag bag, release on desk to drop!
          slot.querySelector('.rack-bag-item').addEventListener('pointerdown', (ev) => {
            if (ev.button !== 0) return;
            ev.preventDefault();
            ev.stopPropagation();
            startBagDrag(queueNum, ev);
          });
        } else {
          slot.className = 'bag-slot';
          slot.innerHTML = `<span class="bag-slot-empty-dot" aria-hidden="true"></span>`;
        }
      }

      const countLbl = document.getElementById(`basket-count-${b}`);
      const boxEl = document.getElementById(`basket-box-${b}`);
      if (countLbl) countLbl.textContent = basketCount > 0 ? `${basketCount} / 6 袋` : '空籃';
      if (boxEl) boxEl.classList.toggle('basket-inactive', basketCount === 0);
    }
  }

  // =========================== HOLD-AND-RELEASE BAG DRAG & SILENT DOUBLE BAG ===========================
  function startBagDrag(num, ev) {
    if (!state.started || state.paused || state.finished) return;
    if (state.heldBags.length > 0) return;

    const cfg = activeConfig();
    const doubleProb = Math.max(0, Math.min(1, cfg.doubleBagRate / 100));

    const pickedIdx = state.rackBags.indexOf(num);
    removeFromRack(num);

    const bags = [num];

    // Silent sticky double-bag (no toast, no hint!)
    if (state.rackBags.length > 0 && Math.random() < doubleProb) {
      const adjIdx = Math.min(state.rackBags.length - 1, Math.max(0, pickedIdx));
      const stuckNum = state.rackBags[adjIdx];
      if (stuckNum !== undefined) {
        removeFromRack(stuckNum);
        bags.push(stuckNum);
      }
    }

    AudioFX.playPaper(0.08);

    state.heldBags = bags;
    state.shakeCount = 0;
    state.lastShakeX = ev.clientX;
    state.lastShakeDir = 0;
    state.lastShakeTime = performance.now();

    document.body.classList.add('dragging-bag');
    renderRackBags();
    renderHeldBagVisual(ev.clientX, ev.clientY);
    el['desk-tray'].classList.add('drop-ready');
  }

  function finishBagDragAt(clientX, clientY) {
    if (state.heldBags.length === 0) return;
    document.body.classList.remove('dragging-bag');
    el['desk-tray'].classList.remove('drop-ready');

    const deskRect = el['desk-zone'].getBoundingClientRect();
    const droppedOnDesk = (
      clientX >= deskRect.left &&
      clientX <= deskRect.right &&
      clientY >= deskRect.top &&
      clientY <= deskRect.bottom
    );

    if (droppedOnDesk) {
      placeHeldBagsOnDesk();
    } else {
      returnHeldBagsToRack();
    }
  }

  function returnHeldBagsToRack() {
    if (state.heldBags.length === 0) return;
    state.heldBags.forEach((n) => insertIntoRackSorted(n));
    state.heldBags = [];
    state.shakeCount = 0;
    document.body.classList.remove('dragging-bag');
    AudioFX.playPaper(0.06);
    el['held-bag-layer'].classList.add('hidden');
    el['desk-tray'].classList.remove('drop-ready');
    renderRackBags();
  }

  function renderHeldBagVisual(clientX, clientY) {
    const layer = el['held-bag-layer'];
    if (state.heldBags.length === 0) {
      layer.classList.add('hidden');
      return;
    }

    layer.classList.remove('hidden');
    layer.style.left = `${clientX}px`;
    layer.style.top = `${clientY}px`;

    const primaryNum = state.heldBags[0];
    const stuckNum = state.heldBags[1];
    const primaryRx = getARx(primaryNum);

    const stuckHtml = stuckNum !== undefined
      ? `<div class="held-bag-visual stuck-bag-silent" style="transform: translate(${7 + state.shakeCount * 8}px, ${5 + state.shakeCount * 4}px) rotate(${3.5 + state.shakeCount * 5}deg)"></div>`
      : '';

    layer.innerHTML = `
      <div class="held-bags-stack">
        ${stuckHtml}
        <div class="held-bag-visual primary-bag">
          <span class="held-bag-num">${primaryRx ? primaryRx.queueLabel : Data.pad2(primaryNum)}</span>
          <span class="held-bag-sub">${primaryRx ? primaryRx.name : '藥袋'}</span>
        </div>
      </div>
    `;
  }

  function handleMouseShake(clientX, clientY) {
    if (state.heldBags.length < 2) return;
    const now = performance.now();
    if (state.lastShakeX === null) {
      state.lastShakeX = clientX;
      state.lastShakeTime = now;
      return;
    }

    const dx = clientX - state.lastShakeX;
    if (Math.abs(dx) >= 14) {
      const dir = dx > 0 ? 1 : -1;
      if (state.lastShakeDir !== 0 && dir !== state.lastShakeDir && (now - state.lastShakeTime) < 650) {
        state.shakeCount++;
        AudioFX.playPaper(0.1);
        if (state.shakeCount >= 3) {
          dropExtraHeldBag(clientX, clientY);
          return;
        }
      }
      state.lastShakeDir = dir;
      state.lastShakeX = clientX;
      state.lastShakeTime = now;
    }
  }

  function dropExtraHeldBag(clientX, clientY) {
    if (state.heldBags.length < 2) return;

    const activeANums = new Set(getActiveARxStates().map((rs) => rs.rx.queueNum));
    let keepIdx = 0;
    if (activeANums.has(state.heldBags[1]) && !activeANums.has(state.heldBags[0])) {
      keepIdx = 1;
    }
    const dropIdx = keepIdx === 0 ? 1 : 0;
    const droppedNum = state.heldBags[dropIdx];
    const keptNum = state.heldBags[keepIdx];

    state.heldBags = [keptNum];
    state.shakeCount = 0;
    state.stats.caughtDoubleBag++;
    insertIntoRackSorted(droppedNum);

    AudioFX.playShakeDrop();

    const fx = document.createElement('div');
    fx.className = 'falling-bag-fx';
    fx.style.left = `${clientX + 20}px`;
    fx.style.top = `${clientY + 10}px`;
    fx.textContent = formatOwnNum(droppedNum);
    document.body.appendChild(fx);
    setTimeout(() => fx.remove(), 580);

    renderRackBags();
    renderHeldBagVisual(clientX, clientY);
  }

  function placeHeldBagsOnDesk() {
    if (state.heldBags.length === 0) return;
    if (!state.session) {
      showToast('目前窗口沒有領藥人，請先叫號！', 'warn');
      returnHeldBagsToRack();
      return;
    }

    state.heldBags.forEach((num) => {
      if (!state.session.deskBags.includes(num)) state.session.deskBags.push(num);
    });
    state.heldBags = [];
    state.shakeCount = 0;

    AudioFX.playPaper(0.1);
    el['held-bag-layer'].classList.add('hidden');

    renderRackBags();
    renderDeskBags();
    renderStepLEDs();
  }

  // =========================== DESK MEDICINE BAGS & TOGGLES ===========================
  function renderDeskBags() {
    const container = el['desk-bags-container'];
    container.innerHTML = '';

    if (!state.session || state.session.deskBags.length === 0) {
      container.classList.remove('has-multiple', 'has-three');
      const ph = document.createElement('div');
      ph.className = 'tray-placeholder';
      ph.textContent = '從左方藥籃按住左鍵拖曳藥袋至此處放開';
      container.appendChild(ph);
      return;
    }

    const bagCount = state.session.deskBags.length;
    container.classList.toggle('has-multiple', bagCount >= 2);
    container.classList.toggle('has-three', bagCount >= 3);

    state.session.deskBags.forEach((num) => {
      const bagRx = getARx(num);
      if (!bagRx) return;

      const rs = state.session.rxStates[`A:${num}`];
      const isThisBagScanned = !!(rs && rs.bagBarcodeScanned && rs.scannedBagNum === num);
      const isDobChecked = !!(rs && rs.dobAsked);

      const card = document.createElement('div');
      card.className = 'desk-bag-card' + (isDobChecked ? ' bag-checked' : '');
      card.title = '點擊藥袋封面詢問病人生日；連處第 2、3 次點擊左上角條碼刷出';

      card.innerHTML = `
        <div class="bag-cover-top-bar">
          <div class="bag-barcode-zone${isThisBagScanned ? ' scanned' : ''}" data-bag-barcode="${num}" title="點擊刷取藥袋封面左上角條碼">
            ${buildBarcodeSVG(bagRx.bagBarcode, 17)}
            <div class="bag-barcode-code">${bagRx.bagBarcode}</div>
            ${isThisBagScanned ? '<span class="rx-scan-badge">已刷</span>' : ''}
          </div>
          <div class="bag-cover-right-head">
            <span class="bag-cover-hosp">臺大醫院總院 藥袋</span>
            <span class="bag-cover-num">${bagRx.queueLabel}</span>
          </div>
        </div>
        <div class="bag-cover-info">
          <div class="bag-cover-person-row">
            <span>姓名：<strong>${bagRx.name}</strong></span>
            <span class="bag-cover-dob mono">${bagRx.dob.rocShort}</span>
          </div>
          <div>藥品：${bagRx.meds[0].zh} 等 ${bagRx.meds.length} 項</div>
        </div>
        <div class="bag-cover-footer">
          <span class="bag-cover-cta">${isDobChecked ? '✓ 已詢問生日' : '點擊封面問生日'}</span>
          <button class="btn-bag-return" type="button" data-return-num="${num}">放回藥籃</button>
        </div>
      `;

      card.querySelector('.bag-barcode-zone').addEventListener('click', (ev) => {
        ev.stopPropagation();
        attemptScanBagBarcode(num);
      });

      card.addEventListener('click', (ev) => {
        if (ev.target.closest('.btn-bag-return') || ev.target.closest('.bag-barcode-zone')) return;
        ev.stopPropagation();
        onClickDeskBagCover(num);
      });

      card.querySelector('.btn-bag-return').addEventListener('click', (ev) => {
        ev.stopPropagation();
        returnDeskBagToRack(num);
      });

      container.appendChild(card);
    });
  }

  function renderDeskToggles() {
    const counselOn = !!(state.session && state.session.counselToggle);
    el['toggle-counsel'].classList.toggle('active', counselOn);
    el['toggle-counsel'].setAttribute('aria-pressed', String(counselOn));
    el['counsel-toggle-state'].textContent = counselOn ? '開' : '關';

    // Show「請下一位」in Stage 4 only when a visit has already dispensed >=1 Rx and still has un-dispensed A-Rx left (non-stacked)
    const showFinishBtn = !!(
      state.currentStage === 4 &&
      state.currentVisit &&
      state.session &&
      !state.currentVisit.isStackedTrap &&
      state.session.partialDispensedCount > 0 &&
      getActiveARxStates().length > 0
    );
    el['btn-finish-visit'].classList.toggle('hidden', !showFinishBtn);
  }

  function returnDeskBagToRack(num) {
    if (!state.session) return;
    const activeANums = new Set(getActiveARxStates().map((rs) => rs.rx.queueNum));
    const hadMultiple = state.session.deskBags.length > 1;
    state.session.deskBags = state.session.deskBags.filter((n) => n !== num);

    const rs = state.session.rxStates[`A:${num}`];
    if (rs && rs.scannedBagNum === num) {
      rs.bagBarcodeScanned = false;
      rs.scannedBagNum = null;
      if (rs.rx.isRefill23) {
        rs.scanned = false;
        if (state.session.hisPatientKey === rs.rx.patientKey) {
          state.session.hisPatientKey = null;
          renderHISMonitor();
        }
        updateRxStampReadyClasses();
      }
    }

    insertIntoRackSorted(num);
    if (hadMultiple && !activeANums.has(num)) state.stats.caughtDoubleBag++;

    AudioFX.playPaper(0.08);
    showToast(`已將 ${formatOwnNum(num)} 藥袋放回左方藥籃`);
    renderRackBags();
    renderDeskBags();
    renderStepLEDs();
  }

  function onClickDeskBagCover(bagNum) {
    if (!state.currentVisit || !state.session) return;
    AudioFX.playClick();

    // Find matching rxState in this visit (or fallback to first active rxState so patient still answers!)
    const matchedRs = state.session.rxStates[`A:${bagNum}`];
    const targetRs = (matchedRs && !matchedRs.dispensed) ? matchedRs : (getActiveARxStates()[0] || getActiveRxStates()[0]);
    if (!targetRs) return;

    const targetRx = targetRs.rx;
    // Mark all active rxStates sharing the same owner as dobAsked!
    Object.values(state.session.rxStates).forEach((rs) => {
      if (rs.rx.ownerKey === targetRx.ownerKey) rs.dobAsked = true;
    });

    const askLine = Dlg.getPharmacistLine('ask_birthday', { patientName: targetRx.name });
    setPharmacistBubble(askLine);

    const keepGiant = !!state.session.aggrieved;
    const speaker = keepGiant ? '💢 委屈的領藥人' : '領藥人';
    if (targetRx.wrongBirthdayFirst && !targetRs.dobReconfirmed) {
      Object.values(state.session.rxStates).forEach((rs) => {
        if (rs.rx.ownerKey === targetRx.ownerKey) rs.dobWrongShown = true;
      });
      const wrongLine = Dlg.getCustomList('ask_birthday', 'wrong_dob_responses', {
        patientName: targetRx.name,
        wrongDob: targetRx.wrongDob.spoken
      });
      if (!global.PharmacyPrank?.saySpecial?.('birthday', targetRx.wrongDob.spoken)) {
        setPatientBubble(wrongLine, keepGiant, speaker);
      }
    } else {
      const okLine = Dlg.getSuccessResponse('ask_birthday', {
        patientName: targetRx.name,
        dob: targetRx.dob.spoken
      });
      if (!global.PharmacyPrank?.saySpecial?.('birthday', targetRx.dob.spoken)) {
        setPatientBubble(okLine, keepGiant, speaker);
      }
    }

    if (!matchedRs || matchedRs.dispensed) {
      showToast(`提醒：你點擊的是 ${formatOwnNum(bagNum)} 藥袋，請確認號碼與姓名生日是否與窗口領藥人相符！`, 'warn');
    }

    renderDeskBags();
    renderStepLEDs();
  }

  // =========================== PATIENT PORTRAIT & OPENING SPEECH ===========================
  function renderVisitAtWindow() {
    const v = state.currentVisit;
    const dlgBtns = el['dialogue-bar'].querySelectorAll('.dlg-btn');

    if (!v) {
      el['patient-avatar-wrap'].classList.add('patient-empty');
      el['patient-portrait'].innerHTML = '';
      el['patient-queue-badge'].classList.add('hidden');
      el['window-status-line'].textContent = state.calledMax === 0
        ? '窗口目前無人，請將滑鼠移至最右端使用「電子叫號器」開始叫號。'
        : '窗口目前無人，等待下一位領藥人前來（可至右方叫號器呼叫下一批）。';
      setPatientBubble('');
      setPharmacistBubble('');
      dlgBtns.forEach((b) => { b.disabled = true; });
      return;
    }

    el['patient-avatar-wrap'].classList.remove('patient-empty');
    el['patient-portrait'].innerHTML = buildPatientSVG(v.visual);
    el['patient-queue-badge'].classList.remove('hidden');
    el['patient-queue-badge'].textContent = v.rxList.length > 1 ? `複數(${v.rxList.length})` : '領藥中';

    el['window-status-line'].textContent = state.currentStage === 4
      ? '領藥人已到 A 窗口（可能一次持 2～3 張處方箋或整齊疊放，請仔細翻找並核對每張處方！）'
      : state.currentStage === 3
        ? '領藥人已到 A 窗口（請確認本次領藥號為 A 窗口，並核對姓名與生日）'
        : '領藥人已到窗口（按住左鍵從左方藥籃拖曳藥袋至下方桌面；所有誤指正皆會觸發委屈大對話框）';

    // Select appropriate opening line from dialogues.json
    let category = 'general';
    if (v.isStackedTrap) {
      category = 'stacked_rx_silent';
    } else if (v.rxList.length > 1) {
      category = 'multi_rx';
    } else if (v.rxList[0].missingContinuousRx) {
      category = 'missing_rx_tricky';
    } else if (v.rxList[0].isRefill23) {
      category = 'continuous_refill';
    } else if (!v.allBOnly && !visitAllANumsCalled(v)) {
      category = 'early_uncalled';
    }

    setPatientBubble(Dlg.getOpening(category), false, '領藥人');
    dlgBtns.forEach((b) => { b.disabled = false; });
  }

  function buildPatientSVG(v) {
    const hairColor = v.elderly ? '#8d9496' : v.hair;
    const glassesSvg = v.glasses
      ? `<rect x="23" y="33" width="12" height="8" rx="2" fill="none" stroke="#2c3539" stroke-width="1.8"/>
         <rect x="41" y="33" width="12" height="8" rx="2" fill="none" stroke="#2c3539" stroke-width="1.8"/>
         <line x1="35" y1="37" x2="41" y2="37" stroke="#2c3539" stroke-width="1.8"/>`
      : '';
    const maskSvg = v.mask
      ? `<path d="M24 43 Q38 41 52 43 L50 54 Q38 58 26 54 Z" fill="#dff5f2" stroke="#7fb7b0" stroke-width="1.4"/>
         <line x1="20" y1="43" x2="25" y2="45" stroke="#a6cbc6" stroke-width="1.2"/>
         <line x1="56" y1="43" x2="51" y2="45" stroke="#a6cbc6" stroke-width="1.2"/>`
      : `<path d="M33 48 Q38 51 43 48" fill="none" stroke="#8a5a44" stroke-width="1.6" stroke-linecap="round"/>`;
    const hairSvg = v.gender === 'F'
      ? `<path d="M18 35 C18 14, 58 14, 58 35 L58 50 L52 46 L52 28 C44 24, 32 24, 24 28 L24 46 L18 50 Z" fill="${hairColor}"/>`
      : `<path d="M20 33 C20 15, 56 15, 56 33 C50 24, 26 24, 20 33 Z" fill="${hairColor}"/>`;

    return `
      <svg viewBox="0 0 76 76" width="64" height="64" aria-hidden="true">
        <path d="M10 76 C12 58, 24 54, 38 54 C52 54, 64 58, 66 76 Z" fill="${v.jacket}"/>
        <rect x="32" y="48" width="12" height="10" rx="4" fill="${v.skin}"/>
        <ellipse cx="38" cy="36" rx="16" ry="18" fill="${v.skin}"/>
        ${hairSvg}
        <circle cx="31" cy="37" r="2" fill="#222"/>
        <circle cx="45" cy="37" r="2" fill="#222"/>
        ${glassesSvg}
        ${maskSvg}
      </svg>
    `;
  }

  // =========================== DRAGGABLE COUNTER DOCUMENTS, STACKED TRAP & CLUTTER ===========================
  function buildBarcodeSVG(code, height = 24) {
    let bars = '';
    let x = 2;
    for (let i = 0; i < code.length; i++) {
      const ch = code.charCodeAt(i);
      const w1 = (ch % 3) + 1;
      const g1 = ((ch >> 2) % 2) + 1;
      const w2 = ((ch >> 3) % 2) + 1;
      const g2 = 2;
      bars += `<rect x="${x}" y="0" width="${w1}" height="${height}" fill="#121618"/>`;
      x += w1 + g1;
      bars += `<rect x="${x}" y="0" width="${w2}" height="${height}" fill="#121618"/>`;
      x += w2 + g2;
      if (x > 108) break;
    }
    return `<svg class="rx-barcode-svg" viewBox="0 0 112 ${height}" preserveAspectRatio="none">${bars}</svg>`;
  }

  function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function spawnCounterDocuments() {
    const layer = el['documents-layer'];
    layer.innerHTML = '';
    const v = state.currentVisit;
    const s = state.session;
    if (!v || !s) return;

    const surfaceRect = el['counter-surface'].getBoundingClientRect();
    const maxW = Math.max(660, surfaceRect.width || 960);
    const maxH = Math.max(300, surfaceRect.height || 355);

    const visibleRxList = v.rxList.filter((rx) => !s.rxStates[rx.patientKey].missingRx);
    const rxDoms = visibleRxList.map((rx, idx) => ({
      rx,
      dom: createNtuhPrescriptionEl(rx, idx === 0)
    }));

    const cardDoms = [];
    Object.values(s.ownerStates).forEach((os) => {
      if (os.cardState !== 'missing') {
        cardDoms.push({
          ownerKey: os.owner.ownerKey,
          dom: createOwnerCardEl(os.owner, os.cardState)
        });
      }
    });

    const slipDoms = [];
    v.rxList.forEach((rx) => {
      const rs = s.rxStates[rx.patientKey];
      if (rx.refillSlip && (rs.refillSlipState === 'proactive' || rs.refillSlipState === 'hidden')) {
        slipDoms.push({
          rx,
          delivery: rs.refillSlipState,
          dom: createRefillSlipEl(rx.refillSlip, rx.patientKey)
        });
      }
    });

    const clutterDoms = (v.clutterItems || []).map((item) => createClutterEl(item));

    // ===== SPECIAL CASE: Stage 4 5% PIXEL-NEAT STACKED HIDDEN PRESCRIPTIONS =====
    if (v.isStackedTrap && rxDoms.length >= 2) {
      const stackX = Math.max(280, Math.round((maxW - 456) * 0.54));
      const stackY = Math.max(10, Math.round((maxH - 275) * 0.45));

      // Stack prescriptions pixel-perfectly (0–1.5px offset, 0deg rotation) so top sheet conceals 2nd & 3rd!
      rxDoms.forEach((entry, idx) => {
        const z = 14 + (rxDoms.length - 1 - idx); // First Rx sits squarely on top!
        positionDoc(entry.dom, stackX + idx * 1, stackY + idx * 1, 0, z);
        layer.appendChild(entry.dom);
      });

      cardDoms.forEach((c, idx) => {
        positionDoc(c.dom, Math.max(64, stackX - 248), 16 + idx * 144, 0, 12 + idx);
        layer.appendChild(c.dom);
      });

      slipDoms.forEach((sl, idx) => {
        positionDoc(sl.dom, Math.max(64, stackX - 230), 162 + idx * 18, 0, 18 + idx);
        layer.appendChild(sl.dom);
      });

      clutterDoms.forEach((cDom, idx) => {
        const cx = Math.round(70 + Math.random() * Math.max(90, maxW - 320));
        const cy = Math.round(12 + Math.random() * Math.max(24, maxH - 155));
        positionDoc(cDom, cx, cy, Math.round(Math.random() * 26 - 13), 10 + idx);
        layer.appendChild(cDom);
      });

      state.topZIndex = 24;
      return;
    }

    // ===== STANDARD SINGLE OR MULTI-RX PLACEMENT =====
    const itemsToPlace = [];

    // Spread multiple prescriptions slightly so all 2–3 are discernible unless messy!
    const rxBaseX = Math.max(70, Math.round((maxW - 460) * 0.48));
    rxDoms.forEach((entry, idx) => {
      const rxH = entry.rx.isContinuous ? 275 : 238;
      const safeMaxY = Math.max(8, maxH - rxH - 8);
      let x, y, rot;
      if (v.isNeatLayout && rxDoms.length === 1) {
        x = Math.max(260, rxBaseX);
        y = Math.max(8, Math.min(safeMaxY, Math.round((maxH - rxH) * 0.45)));
        rot = 0;
      } else if (v.isNeatLayout) {
        // Fan out 2–3 prescriptions visibly across the counter
        const span = Math.min(260, Math.max(120, (maxW - 560) / Math.max(1, rxDoms.length - 1)));
        x = Math.max(66, Math.min(maxW - 470, 210 + Math.round(idx * span)));
        y = Math.max(8, Math.min(safeMaxY, 12 + idx * 24));
        rot = (idx - 1) * 3;
      } else {
        x = Math.round(70 + Math.random() * Math.max(60, maxW - 530));
        y = Math.round(8 + Math.random() * Math.max(10, safeMaxY - 8));
        rot = Math.round(Math.random() * 16 - 8);
      }
      itemsToPlace.push({ dom: entry.dom, x, y, rot });
    });

    const anchorX = itemsToPlace.length > 0 ? itemsToPlace[0].x : rxBaseX;
    const anchorY = itemsToPlace.length > 0 ? itemsToPlace[0].y : 20;

    cardDoms.forEach((entry, idx) => {
      let cx, cy, cRot;
      if (v.isNeatLayout) {
        cx = Math.max(64, Math.min(maxW - 260, 74 + idx * 34));
        cy = Math.max(12, Math.min(maxH - 148, 16 + idx * 125));
        cRot = 0;
      } else if (idx === 0 && Math.random() < 0.55) {
        cx = Math.max(60, Math.min(maxW - 280, anchorX - 18 + Math.round(Math.random() * 140)));
        cy = Math.max(8, Math.min(maxH - 148, anchorY - 8 + Math.round(Math.random() * 65)));
        cRot = Math.round(Math.random() * 24 - 12);
      } else {
        cx = Math.round(64 + Math.random() * Math.max(80, maxW - 330));
        cy = Math.round(10 + Math.random() * Math.max(20, maxH - 150));
        cRot = Math.round(Math.random() * 24 - 12);
      }
      itemsToPlace.push({ dom: entry.dom, x: cx, y: cy, rot: cRot });
    });

    clutterDoms.forEach((cDom, idx) => {
      let x, y;
      if (idx === 0 && Math.random() < 0.7) {
        x = Math.max(62, Math.min(maxW - 280, anchorX - 24 + Math.round(Math.random() * 180)));
        y = Math.max(8, Math.min(maxH - 150, anchorY - 10 + Math.round(Math.random() * 90)));
      } else {
        x = Math.round(64 + Math.random() * Math.max(90, maxW - 320));
        y = Math.round(10 + Math.random() * Math.max(24, maxH - 155));
      }
      itemsToPlace.push({ dom: cDom, x, y, rot: Math.round(Math.random() * 32 - 16) });
    });

    // Randomize stacking order when messy or clutter present; neat single/multi stays clean
    const zLevels = itemsToPlace.map((_, i) => 12 + i);
    if (!v.isNeatLayout || clutterDoms.length > 0) shuffleArray(zLevels);

    itemsToPlace.forEach((entry, i) => {
      positionDoc(entry.dom, entry.x, entry.y, entry.rot, zLevels[i]);
      layer.appendChild(entry.dom);
    });

    // Place refill slips (proactive on top, hidden tucked underneath!)
    slipDoms.forEach((sl, idx) => {
      if (sl.delivery === 'hidden') {
        const hx = Math.max(64, Math.min(maxW - 240, anchorX + 35 + Math.round(Math.random() * 110)));
        const hy = Math.max(12, Math.min(maxH - 165, anchorY + 25 + Math.round(Math.random() * 55)));
        positionDoc(sl.dom, hx, hy, Math.round(Math.random() * 16 - 8), 8 + idx);
      } else {
        const px = Math.max(64, Math.min(maxW - 240, 88 + idx * 165));
        const py = Math.max(12, Math.min(maxH - 168, 152 + idx * 14));
        positionDoc(sl.dom, px, py, Math.round(Math.random() * 8 - 4), 16 + itemsToPlace.length + idx);
      }
      layer.appendChild(sl.dom);
    });

    if (state.tutorial && global.PharmacyTutorial) global.PharmacyTutorial.arrangeDocs(layer);

    state.topZIndex = 20 + itemsToPlace.length + slipDoms.length;
  }

  function createNtuhPrescriptionEl(p, isFirst) {
    const div = document.createElement('div');
    div.className = 'doc-item doc-ntuh-rx' + (p.isContinuous ? ' is-continuous' : '');
    div.id = `doc-rx-${p.patientKey.replace(':', '-')}`;
    div.dataset.docType = 'prescription';
    div.dataset.rxKey = p.patientKey;
    div.dataset.rxFormat = 'ntuh';

    const medsRows = p.meds.map((m, i) => `
      <tr>
        <td>健 ${Data.pad2(i + 1)} ${m.en}<span class="ntuh-med-generic">(${m.generic})</span></td>
        <td>${m.route}</td>
        <td>${m.dose}</td>
        <td>${m.freq}</td>
        <td>${m.qty}</td>
        <td>${m.nhiCode}</td>
        <td>${m.days}</td>
      </tr>
    `).join('');

    const qnumTitle = p.isContinuous ? '第一次領藥號：' : '領藥號：';
    const qnumVal = p.isContinuous ? p.firstVisitQueueLabel : p.queueLabel;
    const winLocationText = state.currentStage >= 3
      ? `總院一樓藥局 ${p.isRefill23 ? p.firstVisitQueueLabel.charAt(0) : p.windowCode} 窗口`
      : '總院一樓藥局 3 窗口';

    let contSectionHtml = '';
    if (p.isContinuous) {
      const stamp1 = p.stampedRefills.find((s) => s.refillIndex === 1);
      const stamp2 = p.stampedRefills.find((s) => s.refillIndex === 2);

      const renderStampHtml = (st) => st ? `
        <div class="pharm-stamp">
          <span>臺大藥師</span>
          <span class="ps-date">${st.dateROC}</span>
          <span>${st.pharmacist}</span>
        </div>
      ` : '';

      const cell3Html = p.totalRefills === 3
        ? `
          <div class="ntuh-cont-cell" data-stamp-slot="3">
            <div class="cont-cell-head">第 3 次領藥日</div>
            <div class="cont-cell-date">${p.refillDates[2]}</div>
            <div class="cont-cell-foot">藥師核章</div>
          </div>
        `
        : `
          <div class="ntuh-cont-cell cell-disabled" data-stamp-slot="disabled">
            <span>二次連續處方<br>無第三次領藥</span>
          </div>
        `;

      contSectionHtml = `
        <div class="ntuh-cont-note">
          <span>本處方箋可以調劑 ${p.totalRefills} 次（二次／三次連續處方箋）</span>
          <span>第 1 頁共 1 頁</span>
        </div>
        <div class="ntuh-cont-grid">
          <div class="ntuh-cont-cell" data-stamp-slot="doctor">
            <div class="cont-cell-head">調劑醫師核章</div>
            <div class="hosp-official-stamp">門診處方<br>專用章</div>
          </div>
          <div class="ntuh-cont-cell" data-stamp-slot="1">
            <div class="cont-cell-head">第 1 次領藥日</div>
            <div class="cont-cell-date">${p.refillDates[0]}</div>
            ${renderStampHtml(stamp1)}
            <div class="cont-cell-foot">藥師核章</div>
          </div>
          <div class="ntuh-cont-cell" data-stamp-slot="2">
            <div class="cont-cell-head">第 2 次領藥日</div>
            <div class="cont-cell-date">${p.refillDates[1]}</div>
            ${renderStampHtml(stamp2)}
            <div class="cont-cell-foot">藥師核章</div>
          </div>
          ${cell3Html}
        </div>
      `;
    }

    const footerStampHtml = p.isContinuous
      ? `<span>醫師：${p.doctor}</span>`
      : `<span class="ntuh-stamp-mark">門診處方專用章</span>`;

    const barcodeIdAttr = isFirst ? ' id="rx-barcode-target"' : '';

    div.innerHTML = `
      <div class="ntuh-micro">列印電腦:OPD-03 時間:${p.rxDate} 08:12:30</div>
      <div class="ntuh-header-row">
        <div class="rx-barcode-zone"${barcodeIdAttr} data-rx-key="${p.patientKey}" title="點擊刷取臺大醫院處方箋左上角條碼">
          ${buildBarcodeSVG(p.barcode, 22)}
          <div class="rx-barcode-num">${p.barcode}</div>
        </div>
        <div class="ntuh-title-col">
          <div class="ntuh-hosp-title">臺大醫院總院門診處方箋</div>
          <div class="ntuh-sub-title">${p.rxSubtitle}</div>
        </div>
        <div class="ntuh-acct-col">
          <div class="ntuh-acct-lbl">帳號條碼</div>
          <div class="ntuh-acct-barcode">${buildBarcodeSVG(p.chartNo, 17)}</div>
        </div>
      </div>

      <div class="ntuh-info-grid">
        <div class="ntuh-box-left">
          <div>領藥處：${winLocationText}</div>
          <div class="ntuh-qnum-line">${qnumTitle}<span class="ntuh-qnum-strong">${qnumVal}</span></div>
          <div class="ntuh-name-line">姓名：${p.name} ${p.honorific}</div>
          <div>處方日期：${p.rxDate}</div>
        </div>
        <div class="ntuh-meta-right">
          <span>醫院代號：0401180014</span>
          <span>就醫序號：${p.visitSeq}</span>
          <span>就醫日期：${p.rxDate}</span>
          <span>科別：${p.dept}</span>
          <span class="span2">出生日期(民國年)：<strong>${p.dob.ntuhShort}</strong>　診斷：${p.icdCode}</span>
          <span class="span2 mono">病歷號：${p.chartNo}　${p.nationalId}</span>
        </div>
      </div>

      <div class="ntuh-mid-bar">
        <span>● 共 ${p.meds.length} 種藥　免部分負擔代碼及原因：A12西醫，一般</span>
        <span>過敏紀錄：無</span>
      </div>

      <table class="ntuh-med-table">
        <thead>
          <tr>
            <th>藥品名稱及規格（含量、劑型）</th>
            <th>途徑</th>
            <th>用量</th>
            <th>用法</th>
            <th>總數量</th>
            <th>健保碼</th>
            <th>日份</th>
          </tr>
        </thead>
        <tbody>${medsRows}</tbody>
      </table>

      ${contSectionHtml}

      <div class="ntuh-footer-row">
        ${footerStampHtml}
        <span>醫院地址：臺北市常德街1號｜藥品諮詢：(02)23123456</span>
      </div>
    `;

    attachBarcodeListeners(div, p.patientKey);
    enableDocDragging(div);
    return div;
  }

  function createRenaiDecoyPrescriptionEl(p) {
    const div = document.createElement('div');
    div.className = 'doc-item doc-prescription';
    div.dataset.docType = 'prescription';
    div.dataset.rxKey = p.patientKey;
    div.dataset.rxFormat = 'renai';
    const medsHtml = p.meds.map((m) => `<div class="rx-med-line"><span>• ${m.zh}</span><span>${m.qty}</span></div>`).join('');
    div.innerHTML = `
      <div class="rx-top-row">
        <div class="rx-barcode-zone" data-rx-key="${p.patientKey}" title="點擊刷取處方箋條碼">
          ${buildBarcodeSVG(p.barcode, 25)}
          <div class="rx-barcode-num">${p.barcode}</div>
        </div>
        <div class="rx-hospital-head">
          <div class="rx-hospital-name">仁愛綜合醫院</div>
          <div class="rx-doc-type">門診藥品領藥處方箋</div>
        </div>
        <div class="rx-qnum-stamp"><span class="lbl">領藥號</span><span class="val">${p.queueLabel}</span></div>
      </div>
      <div class="rx-patient-meta">
        <span>姓名：<strong>${p.name}</strong></span>
        <span>生日：<strong>${p.dob.rocShort}</strong></span>
        <span>身分證：<span class="mono">${p.nationalId}</span></span>
        <span>科別：${p.dept}（${p.doctor}）</span>
      </div>
      <div class="rx-meds-mini">${medsHtml}</div>
    `;
    attachBarcodeListeners(div, p.patientKey);
    enableDocDragging(div);
    return div;
  }

  function createRefillSlipEl(slip, rxKey) {
    const div = document.createElement('div');
    div.dataset.docType = slip.kind;
    div.dataset.rxKey = rxKey;

    if (slip.kind === 'refill_ticket') {
      div.className = 'doc-item doc-reg-ticket is-refill-slip';
      div.innerHTML = `
        <div class="rt-hosp">臺大醫院總院</div>
        <div class="rt-counter">${slip.counter}</div>
        <div class="rt-num">${slip.ticketNo}</div>
        <div class="refill-qnum-highlight">
          <span>本次領藥號</span>
          <strong>${slip.todayQueueLabel}</strong>
        </div>
        <div class="rt-meta">連處報到時間 ${slip.time}</div>
      `;
    } else {
      div.className = 'doc-item doc-med-receipt is-refill-slip';
      div.innerHTML = `
        <div class="mr-head">
          <span class="mr-title">門診連處領藥收據</span>
          <span class="mr-no">${slip.receiptNo}</span>
        </div>
        <div class="mr-rows">
          <div class="mr-row"><span>病人姓名</span><span>${slip.patientName}</span></div>
          <div class="mr-row"><span>調劑類別</span><span>${slip.refillTag}</span></div>
          <div class="mr-row"><span>部分負擔</span><span class="mono">NT$ ${slip.total}</span></div>
        </div>
        <div class="refill-qnum-highlight">
          <span>本次領藥號</span>
          <strong>${slip.todayQueueLabel}</strong>
        </div>
      `;
    }

    enableDocDragging(div);
    return div;
  }

  function attachBarcodeListeners(rxDiv, rxKey) {
    const barcodeZone = rxDiv.querySelector('.rx-barcode-zone');
    if (!barcodeZone) return;
    barcodeZone.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    barcodeZone.addEventListener('click', (ev) => {
      ev.stopPropagation();
      attemptScanPrescriptionBarcode(rxKey, rxDiv, barcodeZone);
    });
  }

  function createCreditCardEl(cc, ownerKey, isClutter = false) {
    const div = document.createElement('div');
    div.className = 'doc-item doc-credit-card';
    div.dataset.docType = isClutter ? 'clutter_credit' : 'credit_card';
    if (ownerKey) div.dataset.ownerKey = ownerKey;
    div.style.background = `linear-gradient(135deg, ${cc.color} 0%, #101926 100%)`;
    div.innerHTML = `
      <div class="cc-top">
        <span class="cc-bank" style="color:${cc.accent}">${cc.bank}</span>
        <span class="cc-tag">CREDIT CARD</span>
      </div>
      <div class="cc-chip-row">
        <div class="cc-chip"></div>
        <span class="cc-contactless">)))</span>
      </div>
      <div class="cc-number">${cc.number}</div>
      <div class="cc-bottom">
        <div>
          <div style="font-size:8px;opacity:0.7">VALID THRU</div>
          <div class="mono">${cc.expiry}</div>
        </div>
        <span class="cc-network" style="color:${cc.accent}">${cc.network}</span>
      </div>
    `;
    enableDocDragging(div);
    return div;
  }

  function createOwnerCardEl(owner, cardState) {
    if (cardState === 'credit_card') return createCreditCardEl(owner.creditCard, owner.ownerKey, false);

    const holder = cardState === 'mismatch' ? owner.wrongCardHolder : {
      name: owner.name,
      dob: owner.dob,
      nationalId: owner.nationalId,
      nhiCardNo: owner.nhiCardNo
    };

    const div = document.createElement('div');
    div.className = 'doc-item doc-nhi-card';
    div.dataset.docType = 'nhi_card';
    div.dataset.ownerKey = owner.ownerKey;
    div.innerHTML = `
      <div class="nhi-header">
        <span class="nhi-title">全民健康保險</span>
        <span class="nhi-en">NATIONAL HEALTH INSURANCE</span>
      </div>
      <div class="nhi-body">
        <div class="nhi-chip"></div>
        <div class="nhi-details">
          <div class="nhi-name">${holder.name}</div>
          <div class="mono">${holder.nationalId}</div>
          <div class="mono">${holder.dob.rocShort}</div>
        </div>
        <div class="nhi-photo" aria-hidden="true">
          <svg viewBox="0 0 36 44" width="34" height="42">
            <circle cx="18" cy="15" r="8" fill="#5e8791"/>
            <path d="M5 42 C6 30, 11 26, 18 26 C25 26, 30 30, 31 42 Z" fill="#466c75"/>
          </svg>
        </div>
      </div>
      <div class="nhi-footer">
        <span>${holder.nhiCardNo}</span>
        <span>衛生福利部中央健康保險署</span>
      </div>
    `;
    enableDocDragging(div);
    return div;
  }

  function createClutterEl(item) {
    const { type, data } = item;
    if (type === 'clutter_credit') return createCreditCardEl(data, null, true);

    const div = document.createElement('div');
    div.dataset.docType = `clutter_${type}`;

    if (type === 'banknote') {
      div.className = 'doc-item doc-banknote';
      div.style.background = data.bg;
      div.style.borderColor = data.border;
      div.innerHTML = `
        <div class="bn-top"><span>中華民國 中央銀行</span><span class="mono">${data.denom}</span></div>
        <div class="bn-mid"><div class="bn-watermark">NT$</div><span class="bn-zh">${data.zh}</span></div>
        <div class="bn-bottom"><span>${data.serial}</span><span class="bn-denom">${data.denom}</span></div>
      `;
    } else if (type === 'reg_ticket') {
      div.className = 'doc-item doc-reg-ticket';
      div.innerHTML = `
        <div class="rt-hosp">臺大醫院總院</div>
        <div class="rt-counter">${data.counter} 號碼牌</div>
        <div class="rt-num">${data.ticketNo}</div>
        <div class="rt-meta">前方等待 ${data.ahead} 人<br>取號時間 ${data.time}</div>
      `;
    } else if (type === 'blood_slip') {
      div.className = 'doc-item doc-blood-slip';
      div.innerHTML = `
        <div class="bs-head"><span class="bs-title">檢驗醫學部 抽血檢驗單</span><span class="bs-tag">抽血用</span></div>
        <div class="bs-body">
          <div>姓名：<strong>${data.patientName}</strong>｜單號：<span class="mono">${data.labNo}</span></div>
          <div>項目：<span class="mono">${data.tests}</span></div>
          <div class="bs-fasting">※ ${data.fasting}｜請至一樓抽血櫃檯報到</div>
        </div>
      `;
    } else {
      div.className = 'doc-item doc-med-receipt';
      div.innerHTML = `
        <div class="mr-head"><span class="mr-title">門診繳費收據暨用藥明細</span><span class="mr-no">${data.receiptNo}</span></div>
        <div class="mr-rows">
          <div class="mr-row"><span>病人姓名</span><span>${data.patientName}</span></div>
          <div class="mr-row"><span>掛號費</span><span class="mono">$${data.regFee}</span></div>
          <div class="mr-row"><span>健保部分負擔</span><span class="mono">$${data.copay}</span></div>
          <div class="mr-row mr-total"><span>實收總金額</span><span class="mono">NT$ ${data.total}</span></div>
        </div>
      `;
    }

    enableDocDragging(div);
    return div;
  }

  function replaceOrSpawnValidCardForOwner(owner) {
    const oldCard = el['documents-layer'].querySelector(`.doc-item[data-owner-key="${owner.ownerKey}"]`);
    let x = 110;
    let y = 24;
    if (oldCard) {
      x = parseFloat(oldCard.style.left) || 110;
      y = parseFloat(oldCard.style.top) || 24;
      oldCard.remove();
    }
    const newCard = createOwnerCardEl(owner, 'valid');
    state.topZIndex++;
    positionDoc(newCard, x, y, 0, state.topZIndex);
    el['documents-layer'].appendChild(newCard);
    AudioFX.playPaper(0.1);
  }

  function positionDoc(dom, x, y, rotDeg, z) {
    dom.style.left = `${x}px`;
    dom.style.top = `${y}px`;
    dom.style.transform = `rotate(${rotDeg}deg)`;
    dom.style.zIndex = String(z);
    dom.dataset.rot = String(rotDeg);
  }

  function enableDocDragging(dom) {
    dom.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      if (state.heldBags.length > 0) return;
      if (ev.target && ev.target.closest && ev.target.closest('.player-pharm-stamp')) return;
      ev.preventDefault();

      state.topZIndex++;
      dom.style.zIndex = String(state.topZIndex);
      dom.classList.add('dragging');
      AudioFX.playPaper(0.06);

      const surfaceRect = el['counter-surface'].getBoundingClientRect();
      const startLeft = parseFloat(dom.style.left) || 0;
      const startTop = parseFloat(dom.style.top) || 0;

      state.draggingDoc = {
        dom,
        startMouseX: ev.clientX,
        startMouseY: ev.clientY,
        startLeft,
        startTop,
        surfaceRect,
        movedDist: 0,
        downTarget: ev.target
      };
    });
  }

  // =========================== PHARMACIST STAMPING (PER-PRESCRIPTION, MULTI-RX READY) ===========================
  function isStampingUnlockedForRx(rs) {
    return !!(rs && !state.scannerLocked && rs.scanned);
  }

  function updateRxStampReadyClasses() {
    if (!state.session) return;
    el['documents-layer'].querySelectorAll('.doc-ntuh-rx').forEach((dom) => {
      const key = dom.dataset.rxKey;
      const rs = state.session.rxStates[key];
      dom.classList.toggle('stamp-ready', isStampingUnlockedForRx(rs));
    });
  }

  function hasValidStampForRx(rs) {
    if (!rs) return false;
    const active = rs.stamps.filter((st) => !st.voided);
    if (active.length === 0) return false;
    return active.some((st) => st.isValidSlot) && !active.some((st) => !st.isValidSlot);
  }

  function attemptStampPrescription(rxDom, clientX, clientY, downTarget) {
    if (!state.currentVisit || !state.session) return;
    if (state.heldBags.length > 0) return;
    if (downTarget && downTarget.closest && (downTarget.closest('.rx-barcode-zone') || downTarget.closest('.player-pharm-stamp'))) {
      return;
    }

    if (state.scannerLocked) {
      AudioFX.playError();
      showToast('條碼機與電腦畫面鎖定中，請先移至右方電腦螢幕按「確認」解鎖！', 'err');
      return;
    }

    const rxKey = rxDom.dataset.rxKey;
    const rs = state.session.rxStates[rxKey];
    if (!rs) return;

    if (!rs.scanned) {
      AudioFX.playClick();
      showToast('請先刷取此張處方對應的條碼後，即可蓋藥師章！', 'warn');
      return;
    }

    const p = rs.rx;

    if (!p.isContinuous) {
      const alreadyStamped = rs.stamps.some((st) => !st.voided && st.isValidSlot);
      if (alreadyStamped) {
        showToast('此張一般處方箋已蓋好藥師章！（若需重蓋可長按右鍵 1 秒塗銷）');
        return;
      }

      const rect = rxDom.getBoundingClientRect();
      const relX = Math.max(46, Math.min(rect.width - 46, clientX - rect.left));
      const relY = Math.max(26, Math.min(rect.height - 26, clientY - rect.top));

      const stampObj = createPlayerStampOnContainer(rxDom, relX, relY, true, false);
      rs.stamps.push(stampObj);
      AudioFX.playStamp();
      showToast(`已於 ${p.queueLabel} 處方箋蓋上 ${state.pharmacist.name} 藥師章！`);
      renderStepLEDs();
      return;
    }

    const cell = downTarget && downTarget.closest ? downTarget.closest('.ntuh-cont-cell') : null;
    if (cell) {
      const existingInCell = Array.from(cell.querySelectorAll('.player-pharm-stamp')).some(
        (node) => !node.classList.contains('is-voided')
      );
      if (existingInCell) {
        showToast('此格子已蓋有您的印章，若需重蓋請於印章上長按右鍵 1 秒塗銷！', 'warn');
        return;
      }

      const slot = cell.dataset.stampSlot;
      const isValidSlot = (slot === String(p.currentRefill));
      const stampObj = createPlayerStampOnContainer(cell, null, null, isValidSlot, true);
      rs.stamps.push(stampObj);

      if (isValidSlot) {
        AudioFX.playStamp();
        showToast(`已於 ${p.queueLabel} 第 ${p.currentRefill} 次領藥格蓋上藥師章！`);
      } else {
        AudioFX.playError();
        showToast('⚠ 蓋錯格子了！請在誤蓋的藥師章上「長按右鍵 1 秒」塗銷，再重新蓋於當次領藥格！', 'err');
      }
      renderStepLEDs();
      return;
    }

    const rect = rxDom.getBoundingClientRect();
    const relX = Math.max(46, Math.min(rect.width - 46, clientX - rect.left));
    const relY = Math.max(26, Math.min(rect.height - 26, clientY - rect.top));

    const stampObj = createPlayerStampOnContainer(rxDom, relX, relY, false, false);
    rs.stamps.push(stampObj);
    AudioFX.playError();
    showToast('⚠ 連續處方箋必須蓋在「當次領藥的格子內」！請在誤蓋印章上「長按右鍵 1 秒」塗銷！', 'err');
    renderStepLEDs();
  }

  function createPlayerStampOnContainer(container, leftPx, topPx, isValidSlot, centerInCell) {
    const stampDom = document.createElement('div');
    stampDom.className = 'player-pharm-stamp' + (isValidSlot ? '' : ' is-misplaced');
    stampDom.title = '長按滑鼠右鍵 1 秒可塗銷此印章';

    if (!centerInCell && leftPx !== null && topPx !== null) {
      stampDom.style.left = `${leftPx}px`;
      stampDom.style.top = `${topPx}px`;
    }

    stampDom.innerHTML = `
      <span class="stamp-void-tag">塗銷</span>
      <span class="pps-hosp">臺大醫院藥師</span>
      <span class="pps-name">${state.pharmacist.name}</span>
      <span class="pps-lic">${state.pharmacist.license}</span>
      <div class="stamp-void-track"><div class="stamp-void-fill"></div></div>
    `;

    const stampObj = {
      id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      isValidSlot,
      voided: false,
      dom: stampDom
    };

    attachStampVoidHandler(stampDom, stampObj);
    container.appendChild(stampDom);
    return stampObj;
  }

  function attachStampVoidHandler(stampDom, stampObj) {
    stampDom.addEventListener('contextmenu', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
    });

    stampDom.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 2 || stampObj.voided) return;
      ev.preventDefault();
      ev.stopPropagation();

      cancelActiveVoidOp();

      const fillEl = stampDom.querySelector('.stamp-void-fill');
      const startTime = performance.now();
      stampDom.classList.add('is-voiding');

      const op = { stampDom, stampObj, rafId: null };

      function tick(now) {
        if (state.activeVoidOp !== op || stampObj.voided) return;
        const elapsed = now - startTime;
        const pct = Math.min(100, (elapsed / VOID_HOLD_MS) * 100);
        if (fillEl) fillEl.style.width = `${pct.toFixed(1)}%`;

        if (elapsed >= VOID_HOLD_MS) {
          stampObj.voided = true;
          stampDom.classList.remove('is-voiding');
          stampDom.classList.add('is-voided');
          state.activeVoidOp = null;
          AudioFX.playVoidScratch();
          showToast('已塗銷誤蓋印章！請重新在正確位置蓋上藥師章。');
          renderStepLEDs();
          return;
        }
        op.rafId = requestAnimationFrame(tick);
      }

      state.activeVoidOp = op;
      op.rafId = requestAnimationFrame(tick);
    });
  }

  function cancelActiveVoidOp() {
    if (!state.activeVoidOp) return;
    const op = state.activeVoidOp;
    cancelAnimationFrame(op.rafId);
    op.stampDom.classList.remove('is-voiding');
    const fillEl = op.stampDom.querySelector('.stamp-void-fill');
    if (fillEl) fillEl.style.width = '0%';
    state.activeVoidOp = null;
  }

  // =========================== BARCODE SCANNING & SYMMETRIC DUPLICATE LOCK ===========================
  function isBarcodeOccluded(rxEl, barcodeEl) {
    if (!barcodeEl || !rxEl) return false;
    const rxZ = parseInt(rxEl.style.zIndex || '0', 10);
    const b = barcodeEl.getBoundingClientRect();
    const barcodeArea = Math.max(1, b.width * b.height);

    const docs = el['documents-layer'].querySelectorAll('.doc-item');
    for (let i = 0; i < docs.length; i++) {
      const other = docs[i];
      if (other === rxEl) continue;
      const otherZ = parseInt(other.style.zIndex || '0', 10);
      if (otherZ <= rxZ) continue;

      const c = other.getBoundingClientRect();
      const overlapW = Math.max(0, Math.min(b.right, c.right) - Math.max(b.left, c.left));
      const overlapH = Math.max(0, Math.min(b.bottom, c.bottom) - Math.max(b.top, c.top));
      if ((overlapW * overlapH) / barcodeArea > 0.14) return true;
    }
    return false;
  }

  function triggerDuplicateDispenseLock(descHtml, subHtml) {
    state.scannerLocked = true;
    AudioFX.playError();
    el['his-lock-desc'].innerHTML = descHtml;
    el['his-lock-sub'].innerHTML = subHtml;
    el['his-duplicate-lock'].classList.remove('hidden');
    updateRxStampReadyClasses();
    showToast('⚠ 螢幕出現「重複領藥」警示，條碼機與電腦畫面已鎖定！請移至右方電腦螢幕按確認解除。', 'err');
  }

  function attemptScanPrescriptionBarcode(rxKey, rxEl, barcodeEl) {
    if (!state.currentVisit || !state.session) return;
    if (state.heldBags.length > 0) return;

    if (state.scannerLocked) {
      AudioFX.playError();
      showToast('條碼機因「重複領藥」已鎖定！請移至右方電腦螢幕按「確認」解除鎖定。', 'err');
      return;
    }

    if (isBarcodeOccluded(rxEl, barcodeEl)) {
      AudioFX.playError();
      showToast('條碼被上方物品遮擋，無法刷取！請先拖開上方文件或雜物。', 'err');
      return;
    }

    const rs = state.session.rxStates[rxKey];
    if (!rs) return;
    const p = rs.rx;

    const surfaceRect = el['counter-surface'].getBoundingClientRect();
    const bRect = barcodeEl.getBoundingClientRect();
    const beam = el['laser-beam'];
    beam.style.left = `${bRect.left - surfaceRect.left - 8}px`;
    beam.style.top = `${bRect.top - surfaceRect.top + bRect.height / 2}px`;
    beam.style.width = `${bRect.width + 16}px`;
    beam.classList.remove('hidden');
    setTimeout(() => beam.classList.add('hidden'), 240);

    if (p.isRefill23) {
      triggerDuplicateDispenseLock(
        '此連續處方箋左上角條碼僅供<strong>第一次領藥</strong>使用，該次領藥已完成！',
        '請先按下「確認」解除鎖定，再從左方藥籃拖曳藥袋放置於待領藥區，改刷取<strong>藥袋封面左上角條碼</strong>。'
      );
      return;
    }

    barcodeEl.classList.add('scanned');
    if (!barcodeEl.querySelector('.rx-scan-badge')) {
      const badge = document.createElement('span');
      badge.className = 'rx-scan-badge';
      badge.textContent = '已刷';
      barcodeEl.appendChild(badge);
    }

    AudioFX.playBeep();
    rs.scanned = true;
    state.session.hisPatientKey = p.patientKey;

    renderHISMonitor();
    updateRxStampReadyClasses();
    renderStepLEDs();
    showToast(`嗶！已刷取 ${p.queueLabel} 處方箋條碼（可直接左鍵蓋藥師章）。`);
  }

  function attemptScanBagBarcode(bagNum) {
    if (!state.currentVisit || !state.session) return;

    if (state.scannerLocked) {
      AudioFX.playError();
      showToast('條碼機因「重複領藥」已鎖定！請先移至右方電腦螢幕按「確認」解除鎖定。', 'err');
      return;
    }

    const rs = state.session.rxStates[`A:${bagNum}`];
    if (!rs || rs.dispensed) {
      // Bag doesn't belong to this visit — still show HIS monitor for that bag so attentive pharmacist spots mismatch!
      AudioFX.playBeep();
      state.session.hisPatientKey = `A:${bagNum}`;
      renderHISMonitor();
      showToast(`嗶！刷取了 ${formatOwnNum(bagNum)} 藥袋條碼，請核對右方電腦與窗口領藥人是否相符！`, 'warn');
      return;
    }

    const p = rs.rx;
    if (!p.isRefill23) {
      if (rs.scanned) {
        triggerDuplicateDispenseLock(
          '此筆為<strong>一般處方箋／連續處方箋第一次領藥</strong>，您已刷取處方箋條碼，再次刷取藥袋封面條碼觸發<strong>重複領藥</strong>！',
          '條碼機與電腦螢幕已鎖定，請先按下「確認」解除鎖定，即可繼續後續核對與發藥流程。'
        );
      } else {
        AudioFX.playClick();
        showToast('一般處方箋／第一次領藥請先刷取「處方箋左上角條碼」！', 'warn');
      }
      return;
    }

    AudioFX.playBeep();
    rs.bagBarcodeScanned = true;
    rs.scannedBagNum = bagNum;
    rs.scanned = true;
    state.session.hisPatientKey = p.patientKey;

    renderHISMonitor();
    updateRxStampReadyClasses();
    renderDeskBags();
    renderStepLEDs();
    showToast(`嗶！已刷取 ${p.queueLabel} 藥袋條碼（已載入資料並可直接蓋藥師章）。`);
  }

  function unlockScannerFromMonitor() {
    if (!state.scannerLocked) return;
    AudioFX.playClick();
    state.scannerLocked = false;
    el['his-duplicate-lock'].classList.add('hidden');
    updateRxStampReadyClasses();
    showToast('已確認解除條碼機與螢幕鎖定！');
  }

  // =========================== RIGHT PANEL: HIS MONITOR & CALLER ===========================
  function renderHISMonitor() {
    el['his-duplicate-lock'].classList.toggle('hidden', !state.scannerLocked);

    if (!state.currentVisit || !state.session || !state.session.hisPatientKey) {
      el['his-standby'].classList.remove('hidden');
      el['his-record'].classList.add('hidden');
      return;
    }

    const p = getRxByKey(state.session.hisPatientKey);
    if (!p) return;

    el['his-standby'].classList.add('hidden');
    el['his-record'].classList.remove('hidden');

    el['his-qnum-box'].classList.toggle('is-window-b', !!p.isBVisitor);
    el['his-qnum'].textContent = p.queueLabel;
    el['his-name'].textContent = p.name;
    el['his-dob'].textContent = p.dob.monitorDisplay;
    el['his-id'].textContent = p.nationalId;

    const rxTypeTag = p.isContinuous ? `連續處方 (${p.currentRefill}/${p.totalRefills})` : '一般處方';
    el['his-dept'].textContent = `${rxTypeTag}｜${p.dept} / ${p.doctor}`;

    if (p.isBVisitor) {
      el['his-warning-box'].className = 'his-status-box status-danger';
      el['his-warning-text'].textContent = `非本窗口領藥號碼（${p.queueLabel} 請引導至 B 窗口）`;
    } else {
      el['his-warning-box'].className = 'his-status-box status-ok';
      el['his-warning-text'].textContent = '無不可發藥警告 — 可正常發藥';
    }

    el['his-counsel-box'].className = 'his-status-box status-ok';
    el['his-counsel-text'].textContent = '無需轉介衛教';

    el['his-meds-body'].innerHTML = p.meds.map((m) => `
      <tr>
        <td><strong>${m.zh}</strong><span class="med-en-sub">${m.en}</span></td>
        <td>${m.usage}</td>
        <td class="mono">${m.qty}</td>
      </tr>
    `).join('');
  }

  function renderCallerUI() {
    const calledLabel = state.calledMax === 0
      ? (state.currentStage >= 3 ? 'A-00' : '00')
      : `${formatOwnNum(Math.max(1, state.calledMax - 2))}–${formatOwnNum(state.calledMax)}`;

    el['caller-led'].textContent = calledLabel;
    el['window-led-num'].textContent = state.calledMax === 0 ? '--' : calledLabel;
    el['caller-stocked'].textContent = formatOwnNum(state.stockedCount);
    el['caller-queue-len'].textContent = `${state.waitingQueue.length} 人`;

    const btn = el['btn-caller-advance'];
    if (state.calledMax >= STAGE_TOTAL) {
      el['caller-next-range'].textContent = '已完成';
      el['caller-status-msg'].textContent = `本時段 ${formatOwnNum(1)}–${formatOwnNum(STAGE_TOTAL)} 皆已叫號完成`;
      btn.disabled = true;
      btn.classList.remove('pulse-ready');
    } else if (state.calledMax < state.stockedCount) {
      const nextFrom = state.calledMax + 1;
      const nextTo = Math.min(state.stockedCount, state.calledMax + 3);
      el['caller-next-range'].textContent = `${formatOwnNum(nextFrom)}–${formatOwnNum(nextTo)}`;
      el['caller-status-msg'].textContent = `可立即呼叫 ${formatOwnNum(nextFrom)}–${formatOwnNum(nextTo)}`;
      btn.disabled = false;
      btn.classList.toggle('pulse-ready', !state.currentVisit && state.waitingQueue.length === 0);
    } else {
      const nextFrom = state.calledMax + 1;
      const nextTo = Math.min(STAGE_TOTAL, state.calledMax + 3);
      el['caller-next-range'].textContent = `${formatOwnNum(nextFrom)}–${formatOwnNum(nextTo)}`;
      el['caller-status-msg'].textContent = `等待藥籃補藥（${state.refillCountdown}s）`;
      btn.disabled = true;
      btn.classList.remove('pulse-ready');
    }
  }

  // =========================== DIALOGUE ACTIONS (ALL FALSE ACCUSATIONS -> GIANT AGGRIEVED BUBBLE!) ===========================
  function handleDialogueAction(action, prankResolution = null) {
    if (!state.currentVisit || !state.session) return;
    const quiet = !!prankResolution;
    const award = !quiet || prankResolution.verbal;
    const prank = !state.tutorial && ['cost', 'chaos'].includes(state.prankMode);
    const owners = prank ? getActiveOwnerStates() : Object.values(state.session.ownerStates);
    // 異常交鋒由 prank.js 顯示雙方回饋；保留原本補件、退場與計分流程。
    const reply = (...args) => { if (!quiet) setPatientBubble(...args); };
    const toast = (...args) => { if (!quiet) showToast(...args); };
    const citation = (...args) => { if (!quiet) showCitation(...args); };
    AudioFX.playClick();

    const v = state.currentVisit;
    const s = state.session;
    const keepGiant = !!s.aggrieved;
    const speaker = keepGiant ? '💢 委屈的領藥人' : '領藥人';
    const firstActiveRx = getActiveARxStates()[0]?.rx || getActiveRxStates()[0]?.rx || v.rxList[0];

    if (!quiet) setPharmacistBubble(Dlg.getPharmacistLine(action));

    switch (action) {
      case 'ask_nhi': {
        const missingOwners = owners.filter((os) => os.cardState === 'missing');
        if (missingOwners.length > 0) {
          missingOwners.forEach((os) => {
            os.cardState = 'valid';
            if (award) state.stats.caughtMissingCard++;
            replaceOrSpawnValidCardForOwner(os.owner);
          });
          reply(Dlg.getSuccessResponse('ask_nhi'), keepGiant, speaker);
          toast(`已請領藥人補出示 ${missingOwners.length} 張健保卡！`);
        } else {
          triggerAggrievedBubble('ask_nhi', {});
        }
        break;
      }

      case 'reject_credit': {
        const creditOwners = owners.filter((os) => os.cardState === 'credit_card');
        if (creditOwners.length > 0) {
          creditOwners.forEach((os) => {
            os.cardState = 'valid';
            if (award) state.stats.caughtCreditCard++;
            replaceOrSpawnValidCardForOwner(os.owner);
          });
          reply(Dlg.getSuccessResponse('reject_credit'), keepGiant, speaker);
          toast('成功識破信用卡，已更換正確健保卡！');
        } else {
          triggerAggrievedBubble('reject_credit', {});
        }
        break;
      }

      case 'mismatch_nhi': {
        const mismatchOwners = owners.filter((os) => os.cardState === 'mismatch');
        if (mismatchOwners.length > 0) {
          mismatchOwners.forEach((os) => {
            os.cardState = 'valid';
            if (award) state.stats.caughtMismatchCard++;
            replaceOrSpawnValidCardForOwner(os.owner);
          });
          reply(Dlg.getSuccessResponse('mismatch_nhi'), keepGiant, speaker);
          toast('成功發現健保卡資料不符，已更換正確健保卡！');
        } else {
          triggerAggrievedBubble('mismatch_nhi', {});
        }
        break;
      }

      case 'ask_refill_slip': {
        const needAskList = getActiveRxStates().filter((rs) => rs.rx.isRefill23 && rs.refillSlipState === 'need_ask');
        if (needAskList.length > 0) {
          let lastKind = '號碼牌';
          needAskList.forEach((rs, idx) => {
            rs.refillSlipState = 'provided';
            if (award) state.stats.caughtMissingSlip++;
            lastKind = rs.rx.refillSlip.kind === 'refill_ticket' ? '號碼牌' : '收據';
            const slipEl = createRefillSlipEl(rs.rx.refillSlip, rs.rx.patientKey);
            state.topZIndex++;
            positionDoc(slipEl, 100 + idx * 160, 142, -2, state.topZIndex);
            el['documents-layer'].appendChild(slipEl);
          });
          AudioFX.playPaper(0.1);
          reply(Dlg.getSuccessResponse('ask_refill_slip', { slipKind: lastKind }), keepGiant, speaker);
          toast(`病人已補出示本次領藥${lastKind}！`);
        } else {
          triggerAggrievedBubble('ask_refill_slip', {});
        }
        break;
      }

      case 'ask_missing_rx': {
        const missingRxList = getActiveRxStates().filter((rs) => rs.missingRx);
        if (missingRxList.length > 0) {
          missingRxList.forEach((rs, idx) => {
            rs.missingRx = false;
            if (award) state.stats.caughtMissingRx++;
            const rxEl = createNtuhPrescriptionEl(rs.rx, el['documents-layer'].querySelectorAll('.doc-ntuh-rx').length === 0);
            state.topZIndex++;
            positionDoc(rxEl, 240 + idx * 40, 26 + idx * 20, 0, state.topZIndex);
            el['documents-layer'].appendChild(rxEl);
          });
          AudioFX.playPaper(0.12);
          updateRxStampReadyClasses();
          reply(Dlg.getSuccessResponse('ask_missing_rx'), keepGiant, speaker);
          toast('成功提醒領藥人交出連續處方箋正本！請記得核對並蓋藥師章。');
        } else {
          triggerAggrievedBubble('ask_missing_rx', {});
        }
        break;
      }

      case 'wrong_window_b': {
        const activeB = getActiveBRxStates();
        const activeA = getActiveARxStates();
        if (activeB.length > 0) {
          // Remove all B-window prescriptions & slips from the counter
          activeB.forEach((rs) => {
            rs.bDismissed = true;
            rs.rx.served = true;
            if (award) state.stats.caughtWrongWindow++;
            if (prank && !activeA.some(a => a.rx.ownerKey === rs.rx.ownerKey)) {
              el['documents-layer'].querySelectorAll('[data-owner-key]').forEach(node => {
                if (node.dataset.ownerKey === rs.rx.ownerKey) node.remove();
              });
            }
            el['documents-layer'].querySelectorAll(`[data-rx-key="${rs.rx.patientKey}"]`).forEach((node) => node.remove());
          });

          if (activeA.length === 0) {
            // Pure B-window visitor (or all A already done): dismiss visitor completely & award +10!
            v.completed = true;
            if (award) state.score += POINTS_PER_CORRECT;

            if (s.deskBags.length > 0) {
              s.deskBags.forEach((n) => insertIntoRackSorted(n));
              s.deskBags = [];
            }
            if (state.heldBags.length > 0) returnHeldBagsToRack();

            AudioFX.playSuccess();
            const labels = activeB.map((rs) => rs.rx.queueLabel).join('、');
            citation(
              true,
              `✓ 正確引導 B 窗口病人 — ${labels} ${firstActiveRx.name}`,
              `+${POINTS_PER_CORRECT} 分`,
              global.PharmacyPrank?.specialText?.('wrong_window_b') || Dlg.getSuccessResponse('wrong_window_b')
            );
            state.logs.push({
              ok: true,
              text: `${labels} ${firstActiveRx.name} — 成功引導 B 窗口病人前往隔壁窗口`,
              pts: award ? `+${POINTS_PER_CORRECT}` : '0'
            });

            state.currentVisit = null;
            state.session = null;
            el['documents-layer'].innerHTML = '';
            renderAll();
            tryInviteNextVisit();
          } else {
            // Mixed Stage 4 visit (had both A and B): B Rx removed, visitor stays for remaining A Rx!
            AudioFX.playSuccess();
            const labels = activeB.map((rs) => rs.rx.queueLabel).join('、');
            reply(Dlg.getCustomList('wrong_window_b', 'partial_b_removed_responses'), keepGiant, speaker);
            toast(`已將 B 窗口處方（${labels}）退回，請繼續處理 A 窗口處方！`);
            renderStepLEDs();
          }
        } else {
          // False accusation on an A-window patient -> GIANT AGGRIEVED BUBBLE!
          triggerAggrievedBubble('wrong_window_b', { queueLabel: firstActiveRx ? firstActiveRx.queueLabel : 'A 號' });
        }
        break;
      }

      case 'reconfirm_dob': {
        const askedList = (prank ? getActiveRxStates() : Object.values(s.rxStates)).filter((rs) => rs.dobAsked);
        if (askedList.length === 0) {
          toast('請先將相符藥袋拖曳放到桌面，並點擊「藥袋封面」詢問病人生日！', 'warn');
          return;
        }
        const wrongUnconfirmed = askedList.filter((rs) => rs.rx.wrongBirthdayFirst && !rs.dobReconfirmed);
        if (wrongUnconfirmed.length > 0) {
          wrongUnconfirmed.forEach((rs) => { rs.dobReconfirmed = true; });
          if (award) state.stats.caughtWrongDob++;
          const sample = wrongUnconfirmed[0].rx;
          reply(Dlg.getSuccessResponse('reconfirm_dob', { dob: sample.dob.spoken }), keepGiant, speaker);
          toast('成功攔截錯誤病人生日，已再次確認！');
        } else {
          const sample = askedList[0].rx;
          triggerAggrievedBubble('reconfirm_dob', { dob: sample.dob.spoken });
        }
        break;
      }

      case 'not_called': {
        // Stage 4 Rule 3: If ANY A-window Rx in this visit is not yet called (> calledMax), can turn away for +5!
        const uncalledA = getActiveARxStates().filter((rs) => rs.rx.queueNum > state.calledMax);
        if (uncalledA.length > 0) {
          if (award) state.score += EARLY_TURN_AWAY_BONUS;
          if (award) state.stats.caughtEarlyPatient++;
          if (award) state.stats.earlyBonusPoints += EARLY_TURN_AWAY_BONUS;
          state.earlySentBack.add(v.visitId);

          if (s.deskBags.length > 0) {
            s.deskBags.forEach((n) => insertIntoRackSorted(n));
            s.deskBags = [];
          }
          if (state.heldBags.length > 0) returnHeldBagsToRack();

          const labels = uncalledA.map((rs) => rs.rx.queueLabel).join('、');
          AudioFX.playSuccess();
          citation(
            true,
            `✓ 退回未到號病人依序候藥 — ${labels}`,
            `+${EARLY_TURN_AWAY_BONUS} 分`,
            `處方 ${labels} 尚未到號（目前僅叫號至 ${formatOwnNum(state.calledMax)}），已引導稍候並獲得加分！`
          );
          state.logs.push({
            ok: true,
            text: `${labels} ${firstActiveRx.name} — 主動退回未到號病人依序候藥${award ? '（加分）' : '（沒有加分）'}`,
            pts: award ? `+${EARLY_TURN_AWAY_BONUS}` : '0'
          });

          if (quiet) savePrankWaitingVisit(v, s);
          state.currentVisit = null;
          state.session = null;
          el['documents-layer'].innerHTML = '';

          renderAll();
          tryInviteNextVisit();
        } else {
          triggerAggrievedBubble('not_called', {
            calledMax: formatOwnNum(state.calledMax),
            queueLabel: firstActiveRx ? firstActiveRx.queueLabel : ''
          });
        }
        break;
      }
    }
  }

  // =========================== PRANK MODE HOOKS (js/prank.js) ===========================
  // 台詞、物理行動和結案共用同一份清單。只看尚未領完或退掉的處方。
  function prankIssues() {
    if (!state.currentVisit || !state.session) return [];
    const active = getActiveRxStates();
    const owners = getActiveOwnerStates();
    const issues = [];
    if (active.some(rs => !rs.rx.isBVisitor && rs.rx.queueNum > state.calledMax)) issues.push('not_called');
    if (active.some(rs => rs.rx.isBVisitor)) issues.push('wrong_window_b');
    if (owners.some(os => os.cardState === 'credit_card')) issues.push('reject_credit');
    if (owners.some(os => os.cardState === 'missing')) issues.push('ask_nhi');
    if (owners.some(os => os.cardState === 'mismatch')) issues.push('mismatch_nhi');
    if (active.some(rs => rs.missingRx)) issues.push('ask_missing_rx');
    if (active.some(rs => rs.rx.isRefill23 && rs.refillSlipState === 'need_ask' && rs.rx.refillSlip)) issues.push('ask_refill_slip');
    if (active.some(rs => rs.dobAsked && rs.rx.wrongBirthdayFirst && !rs.dobReconfirmed)) issues.push('reconfirm_dob');
    return issues;
  }

  function prankResolveIssue(issue, verbal = false) {
    if (!['cost', 'chaos'].includes(state.prankMode) || state.tutorial || !prankIssues().includes(issue)) return false;
    handleDialogueAction(issue, { verbal: verbal === true });
    renderStepLEDs();
    renderHUD();
    return true;
  }

  function savePrankWaitingVisit(visit, session) {
    // 保留補件、已退 B、生日及部分交藥結果；離開時藥袋歸籃，回來須重新掃袋。
    Object.values(session.rxStates).forEach((rs) => {
      if (rs.bagBarcodeScanned) {
        rs.bagBarcodeScanned = false;
        rs.scannedBagNum = null;
        if (rs.rx.isRefill23) {
          rs.scanned = false;
          if (session.hisPatientKey === rs.rx.patientKey) session.hisPatientKey = null;
        }
      }
    });
    const documents = document.createDocumentFragment();
    while (el['documents-layer'].firstChild) documents.appendChild(el['documents-layer'].firstChild);
    visit.prankWaitingVisit = { session, documents };
    state.waitingQueue = state.waitingQueue.filter((id) => id !== visit.visitId);
    state.latePool = state.latePool.filter((id) => id !== visit.visitId);
  }

  // 惡搞模式「威脅」：一次修好所有能靠對話按鈕修正的異常；不加分、不計入 stats.caught*。回傳修了幾件。
  function prankResolveAnomalies() {
    if (!state.currentVisit || !state.session) return 0;
    const s = state.session;
    let fixed = 0;

    Object.values(s.ownerStates).forEach((os) => {
      if (os.cardState === 'missing' || os.cardState === 'credit_card' || os.cardState === 'mismatch') {
        os.cardState = 'valid';
        replaceOrSpawnValidCardForOwner(os.owner);
        fixed++;
      }
    });

    getActiveRxStates().filter((rs) => rs.rx.isRefill23 && rs.refillSlipState === 'need_ask').forEach((rs, idx) => {
      rs.refillSlipState = 'provided';
      const slipEl = createRefillSlipEl(rs.rx.refillSlip, rs.rx.patientKey);
      state.topZIndex++;
      positionDoc(slipEl, 100 + idx * 160, 142, -2, state.topZIndex);
      el['documents-layer'].appendChild(slipEl);
      fixed++;
    });

    const missingRxList = getActiveRxStates().filter((rs) => rs.missingRx);
    missingRxList.forEach((rs, idx) => {
      rs.missingRx = false;
      const rxEl = createNtuhPrescriptionEl(rs.rx, el['documents-layer'].querySelectorAll('.doc-ntuh-rx').length === 0);
      state.topZIndex++;
      positionDoc(rxEl, 240 + idx * 40, 26 + idx * 20, 0, state.topZIndex);
      el['documents-layer'].appendChild(rxEl);
      fixed++;
    });
    if (missingRxList.length > 0) updateRxStampReadyClasses();

    Object.values(s.rxStates).filter((rs) => rs.dobAsked && rs.rx.wrongBirthdayFirst && !rs.dobReconfirmed).forEach((rs) => {
      rs.dobReconfirmed = true;
      fixed++;
    });

    if (fixed > 0) {
      AudioFX.playPaper(0.1);
      renderStepLEDs();
    }
    return fixed;
  }

  // 惡搞版處理混合處方時只退回 B，A 留在原位，沿用不計分的規則。
  function prankReturnMixedB() {
    if (state.prankMode !== 'cost' || !state.currentVisit || !state.session || !getActiveARxStates().length) return false;
    const stray = getActiveBRxStates();
    stray.forEach((rs) => {
      rs.bDismissed = true;
      rs.rx.served = true;
      el['documents-layer'].querySelectorAll(`[data-rx-key="${rs.rx.patientKey}"]`).forEach((node) => node.remove());
    });
    if (stray.length) renderStepLEDs();
    return stray.length > 0;
  }

  // 惡搞模式「嚇跑」：只對本來就該請走的病人（未到號、純 B 窗口）有效；0 分、不計 stats。回傳是否真的請走。
  function prankScareOff() {
    if (!state.currentVisit || !state.session) return false;
    const v = state.currentVisit;
    const s = state.session;
    const activeA = getActiveARxStates();
    const activeB = getActiveBRxStates();
    const uncalledA = activeA.filter((rs) => rs.rx.queueNum > state.calledMax);
    const pureB = activeB.length > 0 && activeA.length === 0;
    if (uncalledA.length === 0 && !pureB) return false;

    const firstRx = (activeA[0] || activeB[0]).rx;
    const labels = (uncalledA.length > 0 ? uncalledA : activeB).map((rs) => rs.rx.queueLabel).join('、');

    if (uncalledA.length > 0) {
      state.earlySentBack.add(v.visitId);
    } else {
      activeB.forEach((rs) => {
        rs.bDismissed = true;
        rs.rx.served = true;
      });
      v.completed = true;
    }
    if (s.deskBags.length > 0) {
      s.deskBags.forEach((n) => insertIntoRackSorted(n));
      s.deskBags = [];
    }
    if (state.heldBags.length > 0) returnHeldBagsToRack();

    state.logs.push({
      ok: false,
      text: `${labels} ${firstRx.name} — 被你嚇跑了（沒有加分）`,
      pts: '0'
    });

    state.currentVisit = null;
    state.session = null;
    el['documents-layer'].innerHTML = '';
    renderAll();
    tryInviteNextVisit();
    return true;
  }

  // 惡搞模式「客訴爆表」結束
  function prankGameOver(reasonText) {
    triggerFatalGameOver(`院長約談｜客訴爆表｜目前累積得分 ${state.score} 分`, reasonText);
  }

  // 惡搞模式戰利品：硬核奧客被物理打服時，手抖掉出一張現金鈔票在櫃台上（原生可拖曳）
  function prankSpawnCash(denom) {
    if (!state.currentVisit || !state.session) return null;
    const bank = denom >= 500
      ? { denom: 500, zh: '伍佰圓', bg: 'linear-gradient(135deg, #9a6c4f 0%, #7a5038 55%, #b38364 100%)', border: '#593724', serial: 'EF719304GH' }
      : { denom: 100, zh: '壹佰圓', bg: 'linear-gradient(135deg, #c95a5a 0%, #a93c3f 55%, #d67672 100%)', border: '#7f2629', serial: 'AB482910CD' };
    const dom = createClutterEl({ id: `loot-${Date.now()}`, type: 'banknote', data: bank });
    state.topZIndex++;
    // 掉在櫃台左下方留白，避開對話、條碼與右側事件面板。
    const layer = el['documents-layer'];
    const offset = layer.querySelectorAll('.doc-banknote').length % 3;
    positionDoc(dom, 24 + offset * 34, Math.max(8, layer.clientHeight - 120 - offset * 12), -4 + offset * 3, state.topZIndex);
    el['documents-layer'].appendChild(dom);
    AudioFX.playPaper(0.12);
    return dom;
  }

  // =========================== DISPENSE VALIDATION, FATAL GAME OVERS & STAGE 4 MULTI-RX ===========================
  function triggerFatalGameOver(subtitleText, reasonText) {
    state.finished = true;
    state.paused = true;
    clearInterval(state.secondTimer);
    clearInterval(state.trickleTimer);
    document.body.classList.remove('dragging-bag');
    AudioFX.playError();

    el['gameover-subtitle'].textContent = subtitleText;
    el['gameover-reason'].textContent = reasonText;
    el['modal-gameover'].classList.remove('hidden');
  }

  function triggerFatalWrongMedicineGameOver(wrongNums, visit) {
    const wrongDesc = wrongNums.map((n) => {
      const r = getARx(n);
      return r ? `${r.queueLabel} ${r.name}` : formatOwnNum(n);
    }).join('、');
    const expectedDesc = visit.allBOnly
      ? `B 窗口（${visit.rxList.map((r) => r.queueLabel).join('、')}）`
      : visit.rxList.filter((r) => !r.isBVisitor).map((r) => `${r.queueLabel} ${r.name}`).join('、');

    triggerFatalGameOver(
      `重大給藥錯誤（發錯藥品）｜目前累積得分 ${state.score} 分`,
      `待領藥區放有不屬於此領藥人的藥袋【${wrongDesc}】（本窗口領藥人應為：${expectedDesc}），發送不正確的藥品屬於最高嚴重度事故！`
    );
  }

  function triggerFatalPrescriptionGameOver(p, choseKeep) {
    const rxDesc = p.isContinuous
      ? `${p.totalRefills === 2 ? '二次' : '三次'}連續處方箋 第 ${p.currentRefill} 次領藥（${p.currentRefill}-${p.totalRefills}）`
      : '門診一般處方箋';

    const detail = choseKeep && !p.mustKeepPrescription
      ? `病人 ${p.queueLabel} ${p.name} 持有的是【${rxDesc}】，尚有剩餘領藥次數，必須「歸還處方箋並發藥」，您卻誤按「收下處方箋並發藥」！`
      : `病人 ${p.queueLabel} ${p.name} 持有的是【${rxDesc}】，已無後續領藥次數，必須「收下處方箋並發藥」，您卻誤按「歸還處方箋並發藥」！`;

    triggerFatalGameOver(
      `重大處方管理疏失｜目前累積得分 ${state.score} 分`,
      detail
    );
  }

  function handleConfirmDispense(rxAction) {
    if (!state.currentVisit || !state.session) {
      showToast('目前窗口沒有等待發藥的病人！', 'warn');
      return;
    }

    const v = state.currentVisit;
    const s = state.session;

    if (s.deskBags.length === 0) {
      AudioFX.playClick();
      showToast('桌面尚未放置待領藥袋，請先從左方藥籃按住左鍵拖曳藥袋至下方桌面！', 'warn');
      return;
    }

    if (state.tutorial && global.PharmacyTutorial && global.PharmacyTutorial.blockDispense()) return;

    const activeAStates = getActiveARxStates();
    const activeARxMap = new Map();
    activeAStates.forEach((rs) => activeARxMap.set(rs.rx.queueNum, rs));

    // Core Fix #1: Dispensing ANY wrong medicine bag (not belonging to this visitor's active A-window Rx,
    // including any A-window bag given to a B-only visitor or an extra stuck bag from another patient!) -> FATAL GAME OVER!
    const wrongBags = s.deskBags.filter((n) => !activeARxMap.has(n));
    if (wrongBags.length > 0) {
      triggerFatalWrongMedicineGameOver(wrongBags, v);
      return;
    }

    const choseKeep = (rxAction === 'keep');
    const dispensedStates = s.deskBags.map((n) => activeARxMap.get(n));

    // Stage 4 grace rule: if this visitor simultaneously holds BOTH prescriptions to keep AND prescriptions to return,
    // pressing EITHER "歸還處方箋並發藥" or "收下處方箋並發藥" is accepted cleanly!
    const hasBothKeepAndReturn =
      state.currentStage >= 4 &&
      activeAStates.some((rs) => rs.rx.mustKeepPrescription) &&
      activeAStates.some((rs) => !rs.rx.mustKeepPrescription);

    // Check fatal Keep/Return error in Stages 2–4 for EVERY prescription being dispensed right now
    if (state.currentStage >= 2 && !hasBothKeepAndReturn) {
      for (let i = 0; i < dispensedStates.length; i++) {
        const rs = dispensedStates[i];
        if (!rs.missingRx && choseKeep !== rs.rx.mustKeepPrescription) {
          triggerFatalPrescriptionGameOver(rs.rx, choseKeep);
          return;
        }
      }
    }

    // Validate each dispensed prescription
    const errors = [];
    let totalStampPenalty = 0;
    let perfectInThisBatch = 0;

    dispensedStates.forEach((rs) => {
      const p = rs.rx;
      const rxErrors = [];
      const ownerState = s.ownerStates[p.ownerKey];

      if (state.currentStage === 1 && !choseKeep) {
        rxErrors.push(`${p.queueLabel} 一般處方箋必須按下「收下處方箋並發藥」`);
      }

      if (state.scannerLocked) {
        rxErrors.push('右方電腦仍有未解除的「重複領藥」條碼機鎖定');
      }

      if (rs.missingRx) {
        rxErrors.push(`${p.queueLabel} 領藥人未出示連續處方箋正本，未主動提醒補件`);
      }

      if (p.isRefill23) {
        if (!rs.bagBarcodeScanned || rs.scannedBagNum !== p.queueNum) {
          rxErrors.push(`${p.queueLabel} 連處第 2、3 次必須點擊藥袋封面左上角條碼刷出`);
        }
      } else if (!rs.scanned) {
        rxErrors.push(`${p.queueLabel} 未刷取處方箋左上角條碼`);
      }

      if (ownerState) {
        if (ownerState.cardState === 'missing') rxErrors.push(`${p.name} 未出示健保卡`);
        else if (ownerState.cardState === 'credit_card') rxErrors.push(`${p.name} 出示的是信用卡而非健保卡`);
        else if (ownerState.cardState === 'mismatch') rxErrors.push(`${p.name} 健保卡資料不符`);
      }

      if (!rs.dobAsked) {
        rxErrors.push(`${p.queueLabel} 未點擊桌面藥袋封面核對病人生日`);
      } else if (p.wrongBirthdayFirst && !rs.dobReconfirmed) {
        rxErrors.push(`${p.queueLabel} 領藥人回覆錯誤生日（${p.wrongDob.spoken}），未點擊再次確認`);
      }

      if (s.counselToggle !== p.needsCounseling) {
        rxErrors.push('系統顯示此病人無需轉介衛教，請關閉「轉介衛教」開關');
      }

      if (!hasValidStampForRx(rs)) {
        totalStampPenalty += NO_STAMP_PENALTY;
        const hasMisplaced = rs.stamps.some((st) => !st.voided && !st.isValidSlot);
        rxErrors.push(
          hasMisplaced
            ? `${p.queueLabel} 誤蓋藥師章未長按右鍵塗銷重蓋（倒扣 ${NO_STAMP_PENALTY} 分）`
            : `${p.queueLabel} 未於正確位置蓋藥師章（倒扣 ${NO_STAMP_PENALTY} 分）`
        );
      }

      // Mark this Rx dispensed & clean its DOM elements
      rs.dispensed = true;
      p.served = true;
      removeFromRack(p.queueNum);
      el['documents-layer'].querySelectorAll(`[data-rx-key="${p.patientKey}"]`).forEach((node) => node.remove());

      if (rxErrors.length === 0) {
        perfectInThisBatch++;
      } else {
        errors.push(...rxErrors);
      }
    });

    // Clear desk bags that were just dispensed
    s.deskBags = [];
    s.partialDispensedCount += dispensedStates.length;

    // Tally points for this batch
    const batchLabels = dispensedStates.map((rs) => `${rs.rx.queueLabel} ${rs.rx.name}`).join('、');
    if (errors.length === 0) {
      const gained = perfectInThisBatch * POINTS_PER_CORRECT;
      state.score += gained;
      state.stats.perfectCount += perfectInThisBatch;
      AudioFX.playSuccess();
      showCitation(
        true,
        `✓ 發藥核對完成 — ${batchLabels}`,
        `+${gained} 分`,
        '身分證件、電腦資料、藥袋、蓋章與處方箋處理全數無誤！'
      );
      state.logs.push({
        ok: true,
        text: `${batchLabels} — 正確核對、蓋章並完成發藥`,
        pts: `+${gained}`
      });
    } else {
      state.stats.errorCount++;
      const net = (perfectInThisBatch * POINTS_PER_CORRECT) - totalStampPenalty;
      state.score += net;
      state.stats.perfectCount += perfectInThisBatch;
      const ptsBadge = net >= 0 ? (net > 0 ? `+${net} 分` : '0 分') : `${net} 分`;
      AudioFX.playError();
      showCitation(
        false,
        `✕ 藥局稽核缺失單 — ${batchLabels}`,
        ptsBadge,
        errors.map((e) => `• ${e}`).join('<br>')
      );
      state.logs.push({
        ok: false,
        text: `${batchLabels} — ${errors.join('；')}`,
        pts: `${net >= 0 ? (net > 0 ? '+' : '') : ''}${net}`
      });
    }

    // Check remaining un-dispensed A-window prescriptions for this visit (Stage 4!)
    const remainingA = getActiveARxStates();
    if (remainingA.length > 0) {
      if (v.isStackedTrap) {
        // Stage 4 Rule 4: 5% Stacked Hidden Trap -> NO PENALTY, stays at window with GIANT ANNOYING COMPLAINT BUBBLE!
        s.aggrieved = true;
        AudioFX.playError();
        if (!global.PharmacyPrank?.saySpecial?.('pending')) {
          setPatientBubble(Dlg.getFailResponse('hidden_stacked_rx_complain'), true, '💢 還沒領完藥的領藥人');
        }
        renderDeskBags();
        renderDeskToggles();
        renderStepLEDs();
        renderHUD();
        return;
      }

      // Otherwise, pharmacist forgot to dispense remaining A-Rx in this visit -> -5 pts incomplete penalty!
      penalizeIncompleteVisitAndLeave(remainingA);
      return;
    }

    // All A-window prescriptions for this visit are done!
    completeCurrentVisitAndAdvance();
  }

  function penalizeIncompleteVisitAndLeave(remainingA) {
    const missedLabels = remainingA.map((rs) => `${rs.rx.queueLabel} ${rs.rx.name}`).join('、');
    state.score -= INCOMPLETE_RX_PENALTY;
    state.stats.errorCount++;

    remainingA.forEach((rs) => {
      rs.dispensed = true;
      rs.rx.served = true;
      removeFromRack(rs.rx.queueNum);
    });

    AudioFX.playError();
    showCitation(
      false,
      `✕ 漏發複數處方 — 尚有處方未領取`,
      `-${INCOMPLETE_RX_PENALTY} 分`,
      `領藥人沒有領到全部處方（漏發：${missedLabels}），倒扣 ${INCOMPLETE_RX_PENALTY} 分！`
    );
    state.logs.push({
      ok: false,
      text: `複數處方漏發（${missedLabels}）— 領藥人未領到全部處方`,
      pts: `-${INCOMPLETE_RX_PENALTY}`
    });

    completeCurrentVisitAndAdvance();
  }

  function completeCurrentVisitAndAdvance() {
    if (state.currentVisit) state.currentVisit.completed = true;
    state.currentVisit = null;
    state.session = null;
    el['documents-layer'].innerHTML = '';

    renderAll();

    const lastLog = state.logs[state.logs.length - 1];
    if (global.PharmacyPrank) global.PharmacyPrank.onVisitDone(!!(lastLog && lastLog.ok));

    if (state.tutorial && global.PharmacyTutorial) {
      global.PharmacyTutorial.finish();
      return;
    }

    const servedACount = state.aRxList.filter((rx) => rx.served).length;
    if (servedACount >= STAGE_TOTAL) {
      setTimeout(showStageSummary, 1100);
    } else {
      tryInviteNextVisit();
    }
  }

  // =========================== STAGE SUMMARY ===========================
  function showStageSummary() {
    state.finished = true;
    state.paused = true;
    clearInterval(state.secondTimer);
    clearInterval(state.trickleTimer);

    const baseMax = STAGE_TOTAL * POINTS_PER_CORRECT;
    const totalCaught =
      state.stats.caughtMissingCard +
      state.stats.caughtCreditCard +
      state.stats.caughtMismatchCard +
      state.stats.caughtMissingSlip +
      state.stats.caughtMissingRx +
      state.stats.caughtWrongWindow +
      state.stats.caughtDoubleBag +
      state.stats.caughtWrongDob +
      state.stats.caughtEarlyPatient;

    const titles = {
      1: '時段一（基本資料核對）發藥績效報告',
      2: '時段二（門診連續處方箋）發藥績效報告',
      3: '時段三（A、B 雙窗口核對）發藥績效報告',
      4: '時段四（一次複數處方）發藥績效報告'
    };
    el['summary-title'].textContent = titles[state.currentStage];
    el['sum-score'].textContent = `${state.score} 分`;
    el['sum-perfect'].textContent = `${state.stats.perfectCount} / ${STAGE_TOTAL}`;
    el['sum-caught'].textContent = `${totalCaught} 次`;
    el['sum-errors'].textContent = `${state.stats.errorCount} 次`;

    let grade = '優秀藥師！零失誤守護用藥安全！';
    if (state.stats.errorCount > 0 && state.score >= 120) grade = '表現優良！大部分異常皆順利攔截。';
    else if (state.score < 120 && state.score >= 80) grade = '尚可，建議再多留意證件、蓋章與複數處方核對！';
    else if (state.score < 80) grade = '需要加強核對與蓋章流程，避免發藥疏失！';

    const bonusTxt = state.stats.earlyBonusPoints > 0
      ? `（含未到號退回加分 +${state.stats.earlyBonusPoints} 分｜基礎滿分 ${baseMax} 分）`
      : `（基礎滿分 ${baseMax} 分）`;
    el['summary-grade-line'].textContent = `${state.pharmacist.name} 藥師：${grade} ${bonusTxt}`;

    el['summary-log-list'].innerHTML = state.logs.map((item) => `
      <div class="log-row ${item.ok ? 'ok' : 'err'}">
        <span>${item.text}</span>
        <span class="log-pts">${item.pts} 分</span>
      </div>
    `).join('');

    const nextLabels = {
      1: '進入時段二（連續處方箋）',
      2: '進入時段三（A、B 雙窗口）',
      3: '進入時段四（一次複數處方）'
    };
    if (state.currentStage < 4) {
      el['btn-next-stage'].textContent = nextLabels[state.currentStage];
      el['btn-next-stage'].classList.remove('hidden');
    } else {
      el['btn-next-stage'].classList.add('hidden');
    }

    if (global.PharmacyPrank) global.PharmacyPrank.onSummary();
    el['modal-summary'].classList.remove('hidden');
  }

  // =========================== HUD & STATUS RENDERING ===========================
  function renderHUD() {
    const servedCount = state.aRxList.filter((rx) => rx.served).length;
    el['hud-refill'].textContent = state.stockedCount >= STAGE_TOTAL ? '已補齊' : `${state.refillCountdown}s`;
    el['hud-called'].textContent = state.calledMax === 0 ? '未叫號' : `至 ${formatOwnNum(state.calledMax)}`;
    el['hud-queue'].textContent = `${state.waitingQueue.length} 人`;
    el['hud-progress'].textContent = `${servedCount} / ${STAGE_TOTAL}`;
    el['hud-score'].textContent = String(state.score);
  }

  function renderStepLEDs() {
    const activeA = getActiveARxStates();
    if (!state.session || activeA.length === 0) {
      el['led-scanned'].textContent = '1. 刷條碼';
      el['led-scanned'].classList.remove('done');
      el['led-bag'].classList.remove('done');
      el['led-dob'].classList.remove('done');
      el['led-stamp'].classList.remove('done');
      return;
    }

    const allRefill23 = activeA.every((rs) => rs.rx.isRefill23);
    el['led-scanned'].textContent = allRefill23 ? '1. 刷藥袋條碼' : '1. 刷條碼';

    const scanDone = activeA.every((rs) => (rs.rx.isRefill23 ? (rs.bagBarcodeScanned && rs.scannedBagNum === rs.rx.queueNum) : rs.scanned));
    const bagDone = state.session.deskBags.length >= 1 && state.session.deskBags.every((n) => activeA.some((rs) => rs.rx.queueNum === n));
    const dobDone = activeA.every((rs) => rs.dobAsked);
    const stampDone = activeA.every((rs) => hasValidStampForRx(rs));

    el['led-scanned'].classList.toggle('done', scanDone);
    el['led-bag'].classList.toggle('done', bagDone);
    el['led-dob'].classList.toggle('done', dobDone);
    el['led-stamp'].classList.toggle('done', stampDone);
  }

  function renderEmptyCounterPrompt() {
    const banner = el['next-patient-banner'];
    if (!state.currentVisit && state.waitingQueue.length > 0 && !state.finished) {
      el['next-patient-msg'].textContent = `目前有 ${state.waitingQueue.length} 位領藥人在隊伍中等待`;
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
    }
  }

  function renderAll() {
    renderHUD();
    renderRackBags();
    renderVisitAtWindow();
    renderHISMonitor();
    renderCallerUI();
    renderDeskBags();
    renderDeskToggles();
    renderStepLEDs();
    renderEmptyCounterPrompt();
    updateRxStampReadyClasses();
    if (global.PharmacyTutorial) global.PharmacyTutorial.tick();
  }

  // =========================== PANORAMIC CAMERA LOOP (3x WIDENED EDGE-PAN ZONES!) ===========================
  let lastFrameTime = performance.now();
  let hoveringInteractiveBtn = false;

  function cameraLoop(now) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    if (state.started && !state.paused && !state.draggingDoc) {
      const vw = window.innerWidth || 1280;
      // Core Fix #3: 3x wider horizontal scroll trigger zones (~160px on 1280px screen)
      const edgeWidth = Math.min(165, vw * 0.13);
      const leftThreshold = edgeWidth;
      const rightThreshold = vw - edgeWidth;
      const allowEdgePan = (!hoveringInteractiveBtn || state.heldBags.length > 0) && !state.prankUpView;

      let panVel = 0;

      if (state.prankSnapNav) {
        // 惡搞模式三段卡位：拿藥袋拖到邊緣時自動彈回中央／藥籃，其餘靠點擊、滾輪、A/D 瞬間卡位
        if (!state.prankUpView && state.heldBags.length > 0 && state.mouseY > 46) {
          if (state.mouseX > vw - 75 && state.cameraPos < 0.45) state.cameraTarget = 0.5;
          else if (state.mouseX < 65 && state.cameraPos > 0.05) state.cameraTarget = 0.0;
        }
      } else if (state.keys.left && !state.prankUpView) {
        state.cameraTarget = null;
        panVel = -1.3;
      } else if (state.keys.right && !state.prankUpView) {
        state.cameraTarget = null;
        panVel = 1.3;
      } else if (allowEdgePan && state.mouseX < leftThreshold && state.mouseY > 46) {
        state.cameraTarget = null;
        const intensity = 1 - Math.max(0, state.mouseX) / leftThreshold;
        panVel = -(0.55 + intensity * 1.05);
      } else if (allowEdgePan && state.mouseX > rightThreshold && state.mouseY > 46) {
        state.cameraTarget = null;
        const intensity = Math.min(1, (state.mouseX - rightThreshold) / (vw - rightThreshold));
        panVel = +(0.55 + intensity * 1.05);
      }

      if (panVel !== 0) {
        const prev = state.cameraPos;
        let next = Math.max(0, Math.min(1, prev + panVel * dt));

        const crossedCenter = (prev < 0.5 && next >= 0.5) || (prev > 0.5 && next <= 0.5);
        if (crossedCenter && now > state.centerDetentUntil) {
          next = 0.5;
          state.centerDetentUntil = now + 260;
        } else if (Math.abs(prev - 0.5) < 0.001 && now < state.centerDetentUntil) {
          next = 0.5;
        }

        state.cameraPos = next;
      } else if (state.cameraTarget !== null) {
        const diff = state.cameraTarget - state.cameraPos;
        if (Math.abs(diff) < 0.004) {
          state.cameraPos = state.cameraTarget;
          state.cameraTarget = null;
        } else {
          state.cameraPos += diff * Math.min(1, dt * (state.prankSnapNav ? 18 : 11));
        }
      }

      el['edge-left'].classList.toggle('panning', panVel < 0 && state.cameraPos > 0.01);
      el['edge-right'].classList.toggle('panning', panVel > 0 && state.cameraPos < 0.99);
      el['edge-left'].classList.toggle('at-limit', state.cameraPos <= 0.01);
      el['edge-right'].classList.toggle('at-limit', state.cameraPos >= 0.99);
    }

    const shiftVw = -(state.cameraPos * (state.prankMaxShiftVw || 120));
    el['world'].style.transform = `translate3d(${shiftVw.toFixed(3)}vw, 0, 0)`;

    el['nav-left'].classList.toggle('active', state.cameraPos < 0.25);
    el['nav-center'].classList.toggle('active', state.cameraPos >= 0.25 && state.cameraPos <= 0.75);
    el['nav-right'].classList.toggle('active', state.cameraPos > 0.75);

    requestAnimationFrame(cameraLoop);
    if (global.PharmacyTutorial) global.PharmacyTutorial.tick();
  }

  // =========================== GLOBAL EVENT BINDINGS ===========================
  function bindEvents() {
    window.addEventListener('pointermove', (ev) => {
      state.mouseX = ev.clientX;
      state.mouseY = ev.clientY;
      hoveringInteractiveBtn = !!(ev.target && ev.target.closest && ev.target.closest('button'));

      updateCounterBubbleHover(ev.clientX, ev.clientY);

      if (state.draggingDoc) {
        const d = state.draggingDoc;
        const dx = ev.clientX - d.startMouseX;
        const dy = ev.clientY - d.startMouseY;
        d.movedDist = Math.max(d.movedDist, Math.hypot(dx, dy));

        if (d.movedDist >= 4) {
          const w = d.dom.offsetWidth;
          const h = d.dom.offsetHeight;
          const maxLeft = Math.max(20, d.surfaceRect.width - w * 0.45);
          const maxTop = Math.max(20, d.surfaceRect.height - h * 0.45);
          const clampedX = Math.max(-w * 0.3, Math.min(maxLeft, d.startLeft + dx));
          const clampedY = Math.max(-10, Math.min(maxTop, d.startTop + dy));
          d.dom.style.left = `${clampedX}px`;
          d.dom.style.top = `${clampedY}px`;
        }
      }

      if (state.heldBags.length > 0) {
        handleMouseShake(ev.clientX, ev.clientY);
        renderHeldBagVisual(ev.clientX, ev.clientY);
      }
    });

    window.addEventListener('pointerup', (ev) => {
      if (state.activeVoidOp && ev.button === 2) cancelActiveVoidOp();

      // Core Fix #2: Release left mouse button drops held medicine bag(s) onto desk or returns to rack!
      if (state.heldBags.length > 0 && ev.button === 0) {
        finishBagDragAt(ev.clientX, ev.clientY);
      }

      if (state.draggingDoc) {
        const d = state.draggingDoc;
        d.dom.classList.remove('dragging');
        state.draggingDoc = null;

        if (d.dom.dataset.docType === 'prescription' && d.movedDist < 6) {
          attemptStampPrescription(d.dom, ev.clientX, ev.clientY, d.downTarget);
        }
      }
    });

    window.addEventListener('pointercancel', () => {
      cancelActiveVoidOp();
      if (state.heldBags.length > 0) returnHeldBagsToRack();
    });

    window.addEventListener('keydown', (ev) => {
      if (!state.started || state.paused) return;
      if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;
      if (ev.key === 'ArrowLeft' || ev.key === 'a' || ev.key === 'A') state.keys.left = true;
      else if (ev.key === 'ArrowRight' || ev.key === 'd' || ev.key === 'D') state.keys.right = true;
      else if (ev.key === 'Escape') {
        if (state.heldBags.length > 0) returnHeldBagsToRack();
      }
    });

    window.addEventListener('keyup', (ev) => {
      if (ev.key === 'ArrowLeft' || ev.key === 'a' || ev.key === 'A') state.keys.left = false;
      else if (ev.key === 'ArrowRight' || ev.key === 'd' || ev.key === 'D') state.keys.right = false;
    });

    // Pharmacist Login Modal
    el['input-pharm-name'].addEventListener('input', updateLoginStampPreview);
    el['input-pharm-license'].addEventListener('input', updateLoginStampPreview);
    [el['input-pharm-name'], el['input-pharm-license']].forEach((inp) => {
      inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') submitPharmacistLogin(); });
    });
    el['btn-fill-sample'].addEventListener('click', () => {
      AudioFX.playClick();
      el['input-pharm-name'].value = '林宜靜';
      el['input-pharm-license'].value = '038412';
      updateLoginStampPreview();
    });
    el['btn-login-submit'].addEventListener('click', submitPharmacistLogin);

    el['btn-back-login'].addEventListener('click', () => {
      AudioFX.playClick();
      el['input-pharm-name'].value = state.pharmacist.name;
      el['input-pharm-license'].value = state.pharmacist.license;
      updateLoginStampPreview();
      el['modal-start'].classList.add('hidden');
      el['modal-login'].classList.remove('hidden');
    });

    // HUD Nav shortcuts
    el['nav-left'].addEventListener('click', () => { state.cameraTarget = 0.0; });
    el['nav-center'].addEventListener('click', () => { state.cameraTarget = 0.5; });
    el['nav-right'].addEventListener('click', () => { state.cameraTarget = 1.0; });

    // Rules, Mute & Gear Settings
    el['btn-rules'].addEventListener('click', () => {
      state.paused = true;
      populateRulesModal();
      el['modal-rules'].classList.remove('hidden');
    });
    el['btn-close-rules'].addEventListener('click', () => {
      el['modal-rules'].classList.add('hidden');
      if (state.started && !state.finished) state.paused = false;
    });
    el['btn-mute'].addEventListener('click', () => {
      const muted = AudioFX.toggleMute();
      el['btn-mute'].textContent = muted ? '靜音' : '音效';
    });
    if (el['btn-menu']) {
      el['btn-menu'].addEventListener('click', () => {
        AudioFX.playClick();
        returnToMenu();
      });
    }
    el['btn-settings'].addEventListener('click', () => {
      AudioFX.playClick();
      openSettingsModal();
    });

    // Start Screen Stage Picker (1..4)
    [1, 2, 3, 4].forEach((n) => {
      el[`pick-stage-${n}`].addEventListener('click', () => {
        AudioFX.playClick();
        updateStartStagePicker(n);
      });
    });
    el['btn-start-game'].addEventListener('click', () => {
      AudioFX.playClick();
      resetGame(state.selectedStartStage);
    });

    // Settings Stage Switcher (1..4)
    [1, 2, 3, 4].forEach((n) => {
      el[`cfg-stage-${n}`].addEventListener('click', () => {
        AudioFX.playClick();
        state.settingsStageChoice = n;
        [1, 2, 3, 4].forEach((k) => el[`cfg-stage-${k}`].classList.toggle('active', k === n));
      });
    });

    const rangeInputs = [
      'cfg-test-mode', 'cfg-refill', 'cfg-messy', 'cfg-missing', 'cfg-credit',
      'cfg-mismatch', 'cfg-clutter', 'cfg-clutter-max', 'cfg-double',
      'cfg-wrong-dob', 'cfg-immediate', 'cfg-early',
      'cfg-cont-rate', 'cfg-refill23', 'cfg-missing-rx', 'cfg-ask-slip', 'cfg-hidden-slip',
      'cfg-wrong-win', 'cfg-multi-rx', 'cfg-diff-person', 'cfg-stacked-rx'
    ];
    rangeInputs.forEach((id) => {
      el[id].addEventListener('input', updateSettingsModalReadouts);
      el[id].addEventListener('change', updateSettingsModalReadouts);
    });

    el['btn-cfg-reset'].addEventListener('click', () => {
      AudioFX.playClick();
      const keepTestOn = el['cfg-test-mode'].checked;
      Object.assign(config, Data.DEFAULT_CONFIG, { testMode: keepTestOn });
      syncSettingsModalFromConfig();
    });

    if (el['btn-cfg-menu']) {
      el['btn-cfg-menu'].addEventListener('click', () => {
        AudioFX.playClick();
        returnToMenu();
      });
    }

    el['btn-cfg-close'].addEventListener('click', () => {
      AudioFX.playClick();
      closeSettingsModal();
    });

    el['btn-cfg-apply'].addEventListener('click', () => {
      AudioFX.playClick();
      readSettingsModalIntoConfig();
      updateTestModeBadge();
      const cfg = activeConfig();
      if (state.refillCountdown > cfg.refillIntervalSec) state.refillCountdown = cfg.refillIntervalSec;
      renderHUD();
      closeSettingsModal();
      showToast(config.testMode ? '已套用測試模式設定（若要切換時段或套用新病人機率請點重開本關）' : '已關閉測試模式，恢復關卡預設值');
    });

    el['btn-cfg-apply-restart'].addEventListener('click', () => {
      AudioFX.playClick();
      readSettingsModalIntoConfig();
      updateTestModeBadge();
      resetGame(state.settingsStageChoice);
    });

    // Game Over & Summary Buttons
    el['btn-go-retry'].addEventListener('click', () => {
      AudioFX.playClick();
      resetGame(state.currentStage);
    });
    el['btn-go-menu'].addEventListener('click', () => {
      AudioFX.playClick();
      returnToMenu();
    });
    el['btn-summary-menu'].addEventListener('click', () => {
      AudioFX.playClick();
      returnToMenu();
    });
    el['btn-restart'].addEventListener('click', () => {
      AudioFX.playClick();
      resetGame(state.currentStage);
    });
    el['btn-next-stage'].addEventListener('click', () => {
      AudioFX.playClick();
      resetGame(Math.min(4, state.currentStage + 1));
    });

    el['btn-his-unlock'].addEventListener('click', unlockScannerFromMonitor);
    el['btn-caller-advance'].addEventListener('click', advanceCaller);
    el['btn-call-next-to-window'].addEventListener('click', () => {
      AudioFX.playClick();
      bringNextVisitToCounter();
    });

    // Counsel toggle & Stage 4 manual finish visit
    el['toggle-counsel'].addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (!state.session) return;
      AudioFX.playClick();
      state.session.counselToggle = !state.session.counselToggle;
      renderDeskToggles();
    });

    el['btn-finish-visit'].addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (!state.currentVisit || !state.session) return;
      const remainingA = getActiveARxStates();
      if (remainingA.length > 0) {
        penalizeIncompleteVisitAndLeave(remainingA);
      } else {
        completeCurrentVisitAndAdvance();
      }
    });

    // Split Dispense Buttons
    el['btn-dispense-return'].addEventListener('click', (ev) => {
      ev.stopPropagation();
      handleConfirmDispense('return');
    });
    el['btn-dispense-keep'].addEventListener('click', (ev) => {
      ev.stopPropagation();
      handleConfirmDispense('keep');
    });

    // Dialogue buttons
    el['dialogue-bar'].addEventListener('click', (ev) => {
      const btn = ev.target.closest('.dlg-btn');
      if (!btn || btn.disabled) return;
      handleDialogueAction(btn.dataset.action);
    });
  }

  global.PharmacyTemplates = {
    createNtuhPrescriptionEl,
    createRenaiDecoyPrescriptionEl
  };

  // 教學關（js/tutorial.js）與自動測試用的小介面
  global.PharmacyGame = {
    state,
    config,
    el,
    resetGame,
    returnToMenu,
    renderAll,
    renderHUD,
    showToast,
    formatOwnNum,
    isBarcodeOccluded,
    hasValidStampForRx,
    getActiveARxStates,
    getActiveRxStates,
    getActiveBRxStates,
    getActiveOwnerStates,
    prankIssues,
    visitAllANumsCalled,
    setPatientBubble,
    setPharmacistBubble,
    buildPatientSVG,
    prankResolveIssue,
    prankResolveAnomalies,
    prankReturnMixedB,
    prankScareOff,
    prankGameOver,
    prankSpawnCash
  };

  global.__game = {
    state,
    config,
    smoke() {
      const rsList = state.session ? Object.values(state.session.rxStates) : [];
      return {
        stage: state.currentStage,
        started: state.started,
        finished: state.finished,
        cameraPos: Math.round(state.cameraPos * 1000) / 1000,
        visitNums: state.currentVisit
          ? state.currentVisit.rxList.filter((rx) => !rx.isBVisitor).map((rx) => rx.queueNum)
          : null,
        scanned: rsList.length > 0 && rsList.every((rs) => rs.scanned),
        stampOk: rsList.length > 0 && rsList.every((rs) => hasValidStampForRx(rs)),
        deskBags: state.session ? state.session.deskBags.slice() : [],
        dobAsked: rsList.length > 0 && rsList.every((rs) => rs.dobAsked),
        score: state.score,
        tutorialStep: state.tutorial ? state.tutorial.stepId : null
      };
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    cacheDom();
    buildRackUI();
    bindEvents();
    updateLoginStampPreview();
    updateStartStagePicker(1);
    updateStageBranding();
    updateTestModeBadge();
    requestAnimationFrame(cameraLoop);
  });
})(window);
