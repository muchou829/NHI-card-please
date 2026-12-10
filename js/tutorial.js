/**
 * 教學關（引導式）：選單裡的「教學」選項，一步步帶玩家發一位病人。
 * - 只依賴 game.js 對外的 window.PharmacyGame；game.js 只加了少量掛勾呼叫這裡：
 *   newState / applyConfig / arrangeDocs / blockDispense / finish / tick / onStagePicked
 * - 不阻擋玩家的其他操作：教學框與亮框都不攔截滑鼠事件，只有「好」與「跳過教學」可點。
 */
(function (global) {
  'use strict';

  const DONE_KEY = 'pharmacyTutorialDone';

  let ui = null;              // 動態建立的教學框、亮框、完成視窗
  let pickedTutorial = false; // 開始畫面是否選了教學
  let coachSpot = -1;         // 教學框目前用哪個候選位置
  let lastPlaceAt = 0;
  const mouse = { x: -1, y: -1, onButton: false };

  const G = () => global.PharmacyGame;
  const S = () => (G() ? G().state : null);
  const $ = (id) => document.getElementById(id);

  // ---------------------------------------------------------------- 完成記錄
  function isDone() {
    try { return global.localStorage.getItem(DONE_KEY) === '1'; } catch (e) { return false; }
  }
  function markDone() {
    try { global.localStorage.setItem(DONE_KEY, '1'); } catch (e) { /* 雙擊開啟時有些瀏覽器不給存，略過 */ }
  }

  // ---------------------------------------------------------------- 教學用的病人設定
  // 在 activeConfig() 的結果上覆寫，不動 DEFAULT_CONFIG 本身
  function applyConfig(base) {
    return Object.assign({}, base, {
      missingCardRate: 0,
      creditCardRate: 0,
      mismatchCardRate: 0,
      clutterChance: 0,
      doubleBagRate: 0,
      wrongDobRate: 0,
      earlyPatientRate: 0,
      missingRxRate: 0,
      wrongWindowRate: 0,
      multiRxRate: 0,
      diffPersonMultiRate: 0,
      stackedRxRate: 0,
      immediateShowRate: 100,
      messyLayoutRate: 0
    });
  }

  function newState() {
    return { stepIndex: 0, stepId: STEPS[0].id, checkAck: false, finished: false };
  }

  // ---------------------------------------------------------------- 目前來訪的資料
  function curNum() {
    const s = S();
    const v = s && s.currentVisit;
    const rx = v && v.rxList.find((r) => !r.isBVisitor);
    return rx ? rx.queueNum : 1;
  }
  function numLabel() { return G().formatOwnNum(curNum()); }
  function curRs() {
    const s = S();
    return s && s.session ? s.session.rxStates[`A:${curNum()}`] || null : null;
  }
  function rxEl() { return document.querySelector('#documents-layer .doc-ntuh-rx'); }
  function cardEl() { return document.querySelector('#documents-layer .doc-nhi-card'); }
  function barcodeEl() { return document.querySelector('#documents-layer .doc-ntuh-rx .rx-barcode-zone'); }
  function deskCard(num) {
    return Array.from(document.querySelectorAll('#desk-bags-container .desk-bag-card')).find((c) => {
      const z = c.querySelector('[data-bag-barcode]');
      return z && z.dataset.bagBarcode === String(num);
    }) || null;
  }
  function wrongBags() {
    const s = S();
    if (!s || !s.session) return [];
    return s.session.deskBags.filter((n) => n !== curNum());
  }

  // ---------------------------------------------------------------- 視角
  function cam() { return S().cameraPos; }
  function atCenter() { return Math.abs(cam() - 0.5) <= 0.12; }
  function atLeft() { return cam() < 0.12; }
  function atRight() { return cam() > 0.88; }

  // ---------------------------------------------------------------- 步驟
  // text 內的 {N} 會換成目前來訪的領藥號
  // view：這一步要在哪個視角做；不在時改亮對應的導覽鈕
  const STEPS = [
    {
      id: 'call',
      view: 'right',
      textAway: '去右邊電腦，按「叫號」呼叫 01–03 號',
      textHere: '按「叫號」呼叫 01–03 號',
      navId: 'nav-right',
      targets: () => [$('btn-caller-advance')],
      done: () => S().calledMax > 0
    },
    {
      id: 'arrive',
      view: 'center',
      textAway: '回到發藥窗口，等領藥人把文件放上櫃台',
      textHere: '回到發藥窗口，等領藥人把文件放上櫃台',
      navId: 'nav-center',
      targets: () => [$('patient-avatar-wrap')],
      done: () => !!(S().currentVisit && rxEl() && atCenter())
    },
    {
      id: 'uncover',
      view: 'center',
      textHere: '健保卡蓋住了條碼，把它拖開',
      targets: () => [cardEl()],
      done: () => {
        const rx = rxEl();
        const bar = barcodeEl();
        return !!(S().currentVisit && rx && bar && !G().isBarcodeOccluded(rx, bar));
      }
    },
    {
      id: 'scan',
      view: 'center',
      textHere: '點處方箋左上角的條碼刷入',
      targets: () => [barcodeEl()],
      done: () => !!(curRs() && curRs().scanned)
    },
    {
      id: 'check',
      view: 'center',
      textHere: '核對處方箋和健保卡：姓名、生日一樣',
      needsOk: true,
      targets: () => [rxEl(), cardEl()],
      done: () => !!(S().tutorial && S().tutorial.checkAck)
    },
    {
      id: 'stamp',
      view: 'center',
      textHere: '點一下處方箋，蓋上你的藥師章',
      targets: () => [rxEl()],
      done: () => !!(curRs() && G().hasValidStampForRx(curRs()))
    },
    {
      id: 'fetch',
      view: 'left',
      textAway: '去左邊藥籃，找 {N} 號藥袋',
      textHere: '按住 {N} 號藥袋，拖到右下方待領藥區再放開',
      navId: 'nav-left',
      targets: () => [document.querySelector(`.rack-bag-item[data-bag-num="${curNum()}"]`), $('desk-tray')],
      done: () => !!(S().session && S().session.deskBags.includes(curNum()))
    },
    {
      id: 'dob',
      view: 'center',
      textAway: '回到窗口，點藥袋封面問領藥人生日',
      textHere: '點藥袋封面，問領藥人生日',
      navId: 'nav-center',
      targets: () => [deskCard(curNum())],
      done: () => !!(curRs() && curRs().dobAsked)
    },
    {
      id: 'keep',
      view: 'center',
      textHere: '一般處方箋要收下：按「收下處方箋並發藥」',
      targets: () => [$('btn-dispense-keep')],
      done: () => false   // 發藥完成時由 game.js 呼叫 finish()
    }
  ];
  const FETCH_INDEX = STEPS.findIndex((s) => s.id === 'fetch');

  function advance(t) {
    while (t.stepIndex < STEPS.length && STEPS[t.stepIndex].done()) t.stepIndex++;
    // 藥袋被放回藥籃：退回「拿藥袋」重教
    const s = S();
    if (t.stepIndex > FETCH_INDEX && s.currentVisit && s.session && !s.session.deskBags.includes(curNum())) {
      t.stepIndex = FETCH_INDEX;
      while (t.stepIndex < STEPS.length && STEPS[t.stepIndex].done()) t.stepIndex++;
    }
    if (t.stepIndex >= STEPS.length) t.stepIndex = STEPS.length - 1;
    t.stepId = STEPS[t.stepIndex].id;
  }

  // ---------------------------------------------------------------- 畫面元件
  function buildUI() {
    const spot = document.createElement('div');
    spot.id = 'tutorial-spotlight';
    spot.className = 'tutorial-spotlight';
    spot.setAttribute('aria-hidden', 'true');

    const coach = document.createElement('div');
    coach.id = 'tutorial-coach';
    coach.className = 'tutorial-coach hidden';
    coach.setAttribute('role', 'status');
    coach.setAttribute('aria-live', 'polite');
    coach.innerHTML = `
      <div class="tc-top">
        <span id="tutorial-step-no" class="tc-step"></span>
        <button id="btn-tutorial-skip" class="tc-skip" type="button">跳過教學</button>
      </div>
      <div id="tutorial-text" class="tc-text"></div>
      <button id="btn-tutorial-ok" class="tc-ok hidden" type="button">好</button>
    `;

    const done = document.createElement('div');
    done.id = 'modal-tutorial-done';
    done.className = 'modal-backdrop hidden';
    done.innerHTML = `
      <div class="briefing-card modal-compact">
        <div class="briefing-header">
          <div class="briefing-stamp">教學</div>
          <h2>教學完成</h2>
        </div>
        <div class="briefing-body">
          <div id="tutorial-done-result" class="tutorial-done-result"></div>
        </div>
        <div class="briefing-footer settings-footer">
          <button id="btn-tutorial-retry" class="btn-secondary" type="button">再練一次</button>
          <button id="btn-tutorial-start-s1" class="btn-start" type="button">開始時段一</button>
        </div>
      </div>
    `;

    document.body.appendChild(spot);
    document.body.appendChild(coach);
    document.body.appendChild(done);

    ui = {
      spot,
      coach,
      stepNo: $('tutorial-step-no'),
      text: $('tutorial-text'),
      ok: $('btn-tutorial-ok'),
      skip: $('btn-tutorial-skip'),
      done,
      result: $('tutorial-done-result'),
      key: ''
    };

    ui.ok.addEventListener('click', () => {
      const s = S();
      if (s && s.tutorial) s.tutorial.checkAck = true;
      tick();
    });
    ui.skip.addEventListener('click', () => {
      markDone();
      hideUI();
      G().resetGame(1);
    });
    $('btn-tutorial-start-s1').addEventListener('click', () => {
      ui.done.classList.add('hidden');
      G().resetGame(1);
    });
    $('btn-tutorial-retry').addEventListener('click', () => {
      ui.done.classList.add('hidden');
      G().resetGame(1, true);
    });

    global.addEventListener('pointermove', (ev) => {
      mouse.x = ev.clientX;
      mouse.y = ev.clientY;
      mouse.onButton = !!(ev.target && ev.target.closest && ev.target.closest('.tc-ok, .tc-skip'));
      updateHover();
    });
  }

  // 游標在教學框上（不在按鈕上）時框變半透明，方便看後面的東西
  function updateHover() {
    if (ui.coach.classList.contains('hidden')) return;
    const r = ui.coach.getBoundingClientRect();
    const inside = mouse.x >= r.left && mouse.x <= r.right && mouse.y >= r.top && mouse.y <= r.bottom;
    ui.coach.classList.toggle('see-through', inside && !mouse.onButton);
  }

  function hideUI() {
    if (!ui) return;
    ui.coach.classList.add('hidden');
    ui.coach.classList.remove('see-through');
    ui.spot.innerHTML = '';
    ui.key = '';
    coachSpot = -1;
  }

  // 目標的矩形：裁到視窗內，看不到就回 null
  function visibleRect(node) {
    if (!node || !node.getClientRects || node.getClientRects().length === 0) return null;
    const r = node.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return null;
    const vw = global.innerWidth;
    const vh = global.innerHeight;
    const l = Math.max(0, r.left);
    const t = Math.max(0, r.top);
    const rr = Math.min(vw, r.right);
    const b = Math.min(vh, r.bottom);
    if (rr - l < 8 || b - t < 8) return null;
    if ((rr - l) * (b - t) < r.width * r.height * 0.25) return null;
    return { left: l, top: t, right: rr, bottom: b, width: rr - l, height: b - t };
  }

  function placeCoach(targetRects) {
    const coach = ui.coach;
    const w = coach.offsetWidth || 340;
    const h = coach.offsetHeight || 90;
    const vw = global.innerWidth;
    const vh = global.innerHeight;
    const m = 12;
    const top = 46 + m;
    const deskTop = $('desk-zone').getBoundingClientRect().top;
    const counterBottom = Math.round(Math.min(vh - h - m, deskTop - h - 10));
    const cands = [
      { l: m + 60, t: counterBottom },
      { l: vw - w - m - 60, t: counterBottom },
      { l: m, t: top },
      { l: vw - w - m, t: top },
      { l: Math.round((vw - w) / 2), t: counterBottom },
      { l: Math.round((vw - w) / 2), t: top }
    ];
    const pad = 12;
    // 櫃台文件、桌上藥袋比對話泡泡更不能擋
    const avoid = [];
    document.querySelectorAll('#documents-layer > *, #desk-bags-container > *, .counter-bubble:not(.hidden)').forEach((n) => {
      const r = n.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.right > 0 && r.left < vw) {
        avoid.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom, wt: n.classList.contains('counter-bubble') ? 0.25 : 0.7 });
      }
    });

    const scores = cands.map((c, i) => {
      let overlap = 0;
      targetRects.forEach((r) => {
        const ow = Math.max(0, Math.min(c.l + w, r.right + pad) - Math.max(c.l, r.left - pad));
        const oh = Math.max(0, Math.min(c.t + h, r.bottom + pad) - Math.max(c.t, r.top - pad));
        overlap += ow * oh;
      });
      avoid.forEach((r) => {
        const ow = Math.max(0, Math.min(c.l + w, r.right) - Math.max(c.l, r.left));
        const oh = Math.max(0, Math.min(c.t + h, r.bottom) - Math.max(c.t, r.top));
        overlap += ow * oh * r.wt;
      });
      return overlap + i * 0.001;
    });
    let best = 0;
    scores.forEach((sc, i) => { if (sc < scores[best]) best = i; });
    // 目前的位置只要沒明顯比較差就不換，避免框跳來跳去
    if (coachSpot >= 0 && scores[coachSpot] <= scores[best] + 1500) best = coachSpot;
    coachSpot = best;
    coach.style.left = `${cands[best].l}px`;
    coach.style.top = `${cands[best].t}px`;
  }

  // ---------------------------------------------------------------- 每格更新
  function modalOpen() {
    return !!document.querySelector('.modal-backdrop:not(.hidden)');
  }

  function drawSpots(rects) {
    const layer = ui.spot;
    while (layer.children.length < rects.length) {
      const d = document.createElement('div');
      d.className = 'tut-spot';
      layer.appendChild(d);
    }
    for (let i = 0; i < layer.children.length; i++) {
      const d = layer.children[i];
      if (i < rects.length) {
        const r = rects[i];
        d.style.display = 'block';
        d.style.left = `${Math.round(r.left - 4)}px`;
        d.style.top = `${Math.round(r.top - 4)}px`;
        d.style.width = `${Math.round(r.width + 8)}px`;
        d.style.height = `${Math.round(r.height + 8)}px`;
      } else {
        d.style.display = 'none';
      }
    }
  }

  const TUTORIAL_STAGE_TAG = '教學｜時段一流程';

  function tick() {
    if (!ui) return;
    const g = G();
    const s = g && g.state;
    const t = s && s.tutorial;
    // 教學進行中：標題改成「教學」，並藏起教學中不會動的補藥倒數（tutorial.css）
    const active = !!(t && !t.finished && s.started && !s.finished);
    document.body.classList.toggle('tutorial-active', active);
    if (active) {
      const tag = $('hud-stage-tag');
      if (tag && tag.textContent !== TUTORIAL_STAGE_TAG) tag.textContent = TUTORIAL_STAGE_TAG;
    }
    if (!t || t.finished || !s.started || s.paused || s.finished || modalOpen()) {
      if (!ui.coach.classList.contains('hidden')) hideUI();
      return;
    }

    advance(t);
    const step = STEPS[t.stepIndex];
    const dragging = document.body.classList.contains('dragging-bag');

    // 決定要顯示的文字與亮的目標
    let text;
    let nodes;
    const wrong = wrongBags();
    const viewOk = step.view === 'right' ? atRight() : step.view === 'left' ? atLeft() : atCenter();

    if (wrong.length > 0 && !dragging) {
      text = `這不是 ${numLabel()} 號的藥，點藥袋上的「放回藥籃」`;
      if (atCenter()) {
        nodes = wrong.map((n) => { const c = deskCard(n); return c && c.querySelector('.btn-bag-return'); });
      } else {
        text = `這不是 ${numLabel()} 號的藥，回到窗口把它放回藥籃`;
        nodes = [$('nav-center')];
      }
    } else if (viewOk) {
      text = step.textHere || step.textAway;
      nodes = step.targets();
    } else if (step.textAway) {
      text = step.textAway;
      nodes = [$(step.navId)];
    } else {
      text = '回到發藥窗口';
      nodes = [$('nav-center')];
    }
    text = text.replace(/\{N\}/g, numLabel());
    // 拖藥袋時只留待領藥區的亮框
    if (dragging) nodes = [$('desk-tray')];

    const showOk = !!(step.needsOk && viewOk && wrong.length === 0);
    const key = `${t.stepIndex}|${text}|${showOk}`;
    if (key !== ui.key) {
      ui.key = key;
      ui.stepNo.textContent = `第 ${t.stepIndex + 1} 步／共 ${STEPS.length} 步`;
      ui.text.textContent = text;
      ui.ok.classList.toggle('hidden', !showOk);
      ui.coach.classList.remove('hidden');
      lastPlaceAt = 0;   // 文字變了、框的高度也變，馬上重新挑位置
    }

    const rects = [];
    nodes.forEach((n) => { const r = visibleRect(n); if (r) rects.push(r); });
    drawSpots(rects);

    const now = performance.now();
    if (coachSpot < 0 || now - lastPlaceAt > 120) {
      lastPlaceAt = now;
      placeCoach(rects);
    }
    updateHover();
  }

  // ---------------------------------------------------------------- 掛勾：game.js 呼叫
  // 櫃台文件：把健保卡壓在處方條碼上（教怎麼拖開）
  function arrangeDocs(layer) {
    const rx = layer.querySelector('.doc-ntuh-rx');
    const card = layer.querySelector('.doc-nhi-card');
    const bar = rx && rx.querySelector('.rx-barcode-zone');
    if (!rx || !card || !bar) return;
    const rr = rx.getBoundingClientRect();
    const br = bar.getBoundingClientRect();
    const cw = card.offsetWidth || 250;
    const rxLeft = parseFloat(rx.style.left) || 0;
    const rxTop = parseFloat(rx.style.top) || 0;
    const x = Math.max(8, Math.round(rxLeft + (br.left - rr.left) + br.width * 0.55 - cw));
    const y = Math.max(4, Math.round(rxTop + (br.top - rr.top) - 14));
    const z = (parseInt(rx.style.zIndex || '20', 10) || 20) + 1;
    card.style.left = `${x}px`;
    card.style.top = `${y}px`;
    card.style.transform = 'rotate(0deg)';
    card.style.zIndex = String(z);
    card.dataset.rot = '0';
  }

  // 桌上有別人的藥袋時不讓發藥（教學中不走「發錯藥就結束」）
  function blockDispense() {
    if (wrongBags().length === 0) return false;
    G().showToast(`桌上有不是 ${numLabel()} 號的藥袋，請先點藥袋上的「放回藥籃」`, 'warn');
    return true;
  }

  function finish() {
    const s = S();
    const t = s && s.tutorial;
    if (!t || t.finished) return;
    t.finished = true;

    const last = s.logs[s.logs.length - 1];
    let html;
    if (last && last.ok) {
      html = '<div class="tdr-ok">發藥正確！</div><div>核對、蓋章、收下處方箋都做對了。</div>';
    } else {
      const raw = last ? String(last.text).split(' — ').slice(1).join(' — ') : '';
      const lines = raw.split('；').filter(Boolean)
        .map((e) => `<div>• ${e.replace(/（倒扣 \d+ 分）/g, '')}</div>`).join('');
      html = `<div class="tdr-err">這次有疏失：</div>${lines}`;
    }

    markDone();
    s.score = 0;
    G().renderHUD();
    s.tutorial = null;
    s.finished = true;
    s.paused = true;
    const banner = $('citation-banner');
    if (banner) banner.classList.add('hidden');
    hideUI();
    ui.result.innerHTML = html;
    ui.done.classList.remove('hidden');
  }

  // ---------------------------------------------------------------- 開始畫面的「教學」選項
  function selectTutorial() {
    pickedTutorial = true;
    [1, 2, 3, 4].forEach((n) => {
      const b = $(`pick-stage-${n}`);
      if (b) b.classList.remove('active');
      const info = $(`briefing-stage-${n}-info`);
      if (info) info.classList.add('hidden');
    });
    $('pick-tutorial').classList.add('active');
    $('briefing-tutorial-info').classList.remove('hidden');
    $('btn-start-game').textContent = '開始教學';
  }

  // game.js 的 updateStartStagePicker 每次選時段後呼叫：選了一般時段就取消教學
  function onStagePicked() {
    pickedTutorial = false;
    const b = $('pick-tutorial');
    if (b) b.classList.remove('active');
    const info = $('briefing-tutorial-info');
    if (info) info.classList.add('hidden');
  }

  function init() {
    buildUI();
    $('pick-tutorial').addEventListener('click', () => {
      if (global.PharmacyAudio) global.PharmacyAudio.playClick();
      selectTutorial();
    });
    // 在最外層先攔「開始」鍵：選了教學就開教學，不走原本的開始時段
    $('modal-start').addEventListener('click', (ev) => {
      if (!pickedTutorial) return;
      const btn = ev.target.closest && ev.target.closest('#btn-start-game');
      if (!btn) return;
      ev.stopImmediatePropagation();
      if (global.PharmacyAudio) global.PharmacyAudio.playClick();
      G().resetGame(1, true);
    }, true);
    if (!isDone()) selectTutorial();
  }

  // 教學出錯時只停教學本身，不讓錯誤中斷遊戲主迴圈與畫面更新（錯誤只記一次）
  let tickFailed = false;
  function safeTick() {
    if (tickFailed) return;
    try {
      tick();
    } catch (err) {
      tickFailed = true;
      document.body.classList.remove('tutorial-active');
      hideUI();
      console.error('[教學] 發生錯誤，教學提示已停止：', err);
    }
  }

  global.PharmacyTutorial = {
    applyConfig,
    newState,
    arrangeDocs,
    blockDispense,
    finish,
    tick: safeTick,
    onStagePicked
  };

  document.addEventListener('DOMContentLoaded', init);
})(window);
