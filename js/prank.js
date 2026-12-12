/**
 * 惡搞模式：開始畫面選「惡搞（有代價）」或「惡搞（純搞笑）」才會啟用；正常版與教學關完全不碰。
 * - 只依賴 game.js 對外的 window.PharmacyGame；game.js 只加了少量掛勾呼叫這裡：
 *   onReset / onVisitDone / onSummary（另有 prankResolveAnomalies / prankScareOff / prankGameOver 三個動作函式）
 * - 惡搞的畫面（道具盤、惡搞按鈕、血花、橫幅）全部在這裡動態建立，模式切回正常版時整個移除。
 * - 台詞與數字都放在本檔開頭的資料區（PRANK_CONFIG、LINES），不動 dialogues.json／js/dialogues.js。
 * - 內容尺度：卡通鬧劇；血花是平塗的卡通圖形，不畫傷口與寫實血腥。
 */
(function (global) {
  'use strict';

  // ================================================================ 數值（初版，試玩再調）
  const PRANK_CONFIG = {
    complaintMax: 100,       // 客訴值上限，到了就結束（只有 cost）
    throwHit: 15,            // 砸中加的客訴
    threat: 10,              // 威脅加的客訴
    taunt: 8,                // 嗆聲或拍桌加的客訴
    threatNothingToFix: 15,  // 威脅時其實沒有異常可修，再多加的客訴
    dispute: 25,             // 糾紛事件加的客訴
    angerPerAction: 1,       // 每次惡搞加的怒氣
    angerDisputeAt: 3,       // 怒氣到這個數字觸發糾紛
    perfectServeRelief: 5,   // 完美發完一位病人，客訴值減少多少（不低於 0）
    punch: 20,               // 毆打加的客訴
    bloodAfterHits: 3,       // 同一位病人命中（砸中＋毆打）幾次開始濺血
    bloodMaxSplats: 8,       // 血花最多幾片
    bloodSpill: 20,          // 第一次濺血加的客訴
    bloodEnabled: true,      // 濺血總開關
    stealCatchBase: 0.1,     // 偷信用卡：病人平靜時被抓的機率
    stealCatchPerAnger: 0.25,// 怒氣每 1 點多加的被抓機率
    stealCatchMax: 0.9,      // 被抓機率上限
    stealAmountMin: 300,     // 一張卡最少偷到多少私房錢（虛構）
    stealAmountMax: 3000,    // 一張卡最多偷到多少私房錢（虛構）
    stealCaught: 30,         // 被抓加的客訴（只有 cost）
    // 惡搞模式換成虛構院名（長的先換）
    branding: [
      ['臺大醫院總院', '嘴砲醫院總院'],
      ['臺大醫院', '嘴砲醫院'],
      ['臺大總院', '嘴砲總院'],
      ['臺大藥師', '嘴砲藥師'],
      ['NTUH', 'ZPMH'],
      ['仁愛綜合醫院', '隔壁綜合醫院']
    ]
  };

  // ================================================================ 台詞（可用 {patientName}、{queueLabel}）
  const LINES = {
    pharm: {
      threat: [
        '再鬧我就叫保全喔！',
        '你再這樣我真的要按警鈴囉！',
        '欸，信不信我把你的藥袋收回去？',
        '我數到三，把東西拿出來！',
        '保全大哥就在隔壁，要不要請他過來？',
        '我已經很客氣了，你不要逼我不客氣。',
        '再不配合，我就請你回去重新排隊。',
        '東西交出來，不然今天沒有藥。'
      ],
      taunt: [
        '你很閒喔？後面還有人在排。',
        '要聊天請去咖啡廳，這裡是藥局。',
        '你的時間很寶貴，後面的人時間就不是時間喔？',
        '請問你是來領藥，還是來領號碼牌的？',
        '你再慢慢滑手機，我就先叫下一位了喔。',
        '你在窗口前面站成雕像了喔？',
        '這裡不是菜市場，不用殺價。',
        '你不趕時間，我們可是很趕的。'
      ],
      slam: [
        '（拍桌）注意一下，這裡是藥局窗口！',
        '（砰！）安靜一點好不好！',
        '（拍桌）我再說一次，請出示證件！',
        '（砰！）不好意思，手滑。',
        '（拍桌）桌上有蚊子，真的。',
        '（砰！）現在是誰在管這個窗口？',
        '（拍桌）請注意用詞喔！',
        '（砰砰！）我的耐心也是有限的！'
      ]
    },
    patient: {
      throw: [
        '欸！你丟我？！我是病人耶！',
        '痛痛痛！紙團也是會痛的好不好！',
        '你有沒有禮貌啊？！我要投訴你！',
        '喂！{queueLabel} 號的在這裡，不是靶子！',
        '你丟到我的眼鏡了啦！',
        '我只是來領藥而已，到底做錯什麼？！',
        '你剛剛是不是丟我？我有看到喔！',
        '這是什麼服務態度啦！'
      ],
      punch: [
        '哎唷！你、你竟然動手？！',
        '我的臉！我這張臉很貴的欸！',
        '打人是犯法的你知不知道！',
        '你這個藥師怎麼這麼粗魯！',
        '我要告訴你們主任！',
        '好痛！我只是問一下副作用而已耶！',
        '剛剛那一拳，我有錄到喔！',
        '你以為你是拳擊手嗎？！'
      ],
      threat: [
        '你、你威脅我？！我要叫你們主管來！',
        '你嚇我喔？我可是這裡的常客欸！',
        '叫保全就叫保全，我才不怕！……我有點怕。',
        '我什麼都沒做耶，你幹嘛這麼兇？',
        '小聲一點啦，大家都在看。',
        '你這種態度，我要寫信給院長信箱喔！',
        '好啦好啦，不要這麼兇嘛。',
        '威脅病人是不對的喔！'
      ],
      taunt: [
        '你說什麼？！我有繳健保費欸！',
        '後面的人都不急，你急什麼啦！',
        '你的服務態度我會記住的！',
        '我只是想確認一下而已，哪有很閒！',
        '你這樣講話，我真的很委屈耶！',
        '我排了兩個鐘頭，現在換你嗆我？',
        '好啦好啦，我動作快一點就是了。',
        '欸，你有沒有同理心啊？'
      ],
      slam: [
        '嚇我一跳！桌子壞了你要賠喔！',
        '拍桌是要嚇誰啦！',
        '你桌子很硬耶，手不痛嗎？',
        '哇！嚇死我了！心臟差點跳出來！',
        '你這樣大聲，我才不會怕！……好啦有一點。',
        '我要把這件事貼到評價網站上！'
      ],
      blood: [
        '你、你打出血了啦！！我要驗傷！！',
        '血！有血！我流血了啦！！',
        '這是鼻血還是我的人生啊！！',
        '你完了，我要去急診開驗傷單！',
        '我的衣服！這件很貴的欸！',
        '流血了啦！有沒有護理師！'
      ],
      comply: [
        '好啦好啦！我拿出來就是了，不要兇嘛！',
        '我、我找找看喔……啊，在這裡在這裡！',
        '欸你不要這樣，我拿給你就是了。',
        '我剛剛只是在找而已，你急什麼啦。',
        '拿去拿去！下次我一定記得帶！',
        '好可怕……我都放上來了，可以了嗎？',
        '你早說嘛，我手腳很快的啦！',
        '我拿了我拿了，保全就不用了喔！'
      ],
      flee: [
        '我、我下次再來啦！',
        '太可怕了，我去隔壁排隊！',
        '你們這家藥局我不來了！……明天再來。',
        '救命啊！藥師發飆了！',
        '我我我先回去了，你們慢慢忙！',
        '我去上個廁所，等一下再來！',
        '不領了不領了，我要回家睡覺！',
        '保全！呃……算了，我自己跑。'
      ]
    },
    // 偷信用卡：藥師偷到時的內心話、被抓時病人的反應
    steal: [
      '（嘿嘿，這張就當作我的辛苦費。）',
      '（口袋滿了，今天晚餐加菜。）',
      '（神不知鬼不覺，我是專業的。）',
      '（反正他也不會發現……應該。）',
      '（這個月的手搖飲有著落了。）',
      '（噓，大家都沒看到。）',
      '（這是私房錢，不是贓款，要分清楚。）',
      '（我只是替它找個新家而已。）'
    ],
    caught: [
      '欸！那是我的卡！你放口袋是什麼意思？！',
      '你剛剛是不是把我的卡放進口袋？我有看到喔！',
      '把卡還給我！我是來領藥，不是來捐款的！',
      '你的手在幹嘛？！那張卡是我的欸！',
      '抓到了吧！我的卡怎麼會在你口袋旁邊？！',
      '喂！你收我的卡幹嘛？我又沒有說要送你！',
      '藥師你不要亂來喔，我要報警囉！',
      '我的卡！我的卡！你不要跑！'
    ],
    // 糾紛事件：title 是橫幅標題，lines 是病人說的話
    dispute: [
      {
        kind: 'phone',
        title: '📱 領藥人掏出手機開始錄影',
        lines: [
          '我要上傳網路爆料社團！',
          '我已經開直播了喔，大家來看看這家藥局！',
          '這段影片會讓你上新聞喔！',
          '我要把影片傳到每一個群組！',
          '各位鄉親，來看看這位藥師的服務態度！',
          '我先錄起來，等一下剪給你們院長看！'
        ]
      },
      {
        kind: 'family',
        title: '📞 領藥人打電話叫家屬',
        lines: [
          '你給我等著，我叫我兒子來！',
          '喂？阿嬤，你快來藥局，有人欺負我！',
          '我女婿在市政府上班喔，你等著！',
          '喂，老公，你馬上過來，我在藥局被欺負了！',
          '我叫我姪子來，他是練過的！',
          '我先打給我媽，叫她來幫我講道理！'
        ]
      },
      {
        kind: 'security',
        title: '🛡️ 保全走了過來：「發生什麼事？」',
        lines: [
          '保全大哥你來得正好，他一直欺負我！',
          '就是他！他又丟我又打我！',
          '我只是來領藥，他一直對我兇！',
          '你快把他帶走，我要換一個藥師！',
          '大哥你看，我整個人都紅了啦！',
          '你要幫我主持公道喔，我是良民！'
        ]
      }
    ],
    gameOver: [
      '院長聽說你把窗口變成格鬥場，請你到辦公室喝茶。',
      '客訴信像雪片一樣飛來，院長親自打電話約談。',
      '今天的客訴量創下藥局紀錄，你被請去院長室。',
      '民意代表打來關切，院長請你立刻到院長室報到。',
      '網路上的爆料留言破萬，院長請你過去說明。',
      '病人的家屬已經在院長室外面排隊了。'
    ],
    grade: {
      stash: '口袋裡多了一筆私房錢，記得別讓財務室看到。',
      costHigh: '客訴值逼近爆表，院長已經在準備茶水了。',
      costMid: '惡搞得很盡興，但客訴也不少，記得寫悔過書。',
      costLow: '相當克制的惡搞，病人還能笑著離開。',
      chaosHigh: '這個窗口今天是演藝廳，觀眾都看得很開心。',
      chaosMid: '鬧得剛剛好，病人和藥師都還能回家吃飯。',
      chaosLow: '今天很乖，下次可以再放肆一點。'
    }
  };

  // ================================================================ 臉部素材清單（往上看病人的臉）
  // 每種長相一筆；images 的 key 是表情：calm／angry／hit／bleeding／aggrieved／scared，value 是圖片路徑（放 img/faces/，
  // 一般 <img src>，雙擊 file:// 也能載入）。長相條件 gender('M'|'F')、elderly、glasses、mask 沒寫就是「不限」，
  // 符合條件最多的那一筆優先。清單是空的、或該表情沒有圖片（或圖片載入失敗）時，退回用 SVG 畫。
  // 格式與檔名規則見 docs/臉部素材規格.md。範例（有圖時照這個格式加進來）：
  //   { code: 'f-adult', gender: 'F', elderly: false, images: { calm: 'img/faces/f-adult-calm.png', angry: 'img/faces/f-adult-angry.png' } }
  const PRANK_FACES = [];
  const FACE_EXPRS = ['calm', 'angry', 'hit', 'bleeding', 'aggrieved', 'scared'];
  const HIT_FACE_MS = 400; // 剛被揍或砸中的表情維持多久

  const C = PRANK_CONFIG;
  const STORAGE_KEY = 'pharmacyPrankMode';

  // ================================================================ 小工具
  const G = () => global.PharmacyGame;
  const S = () => (G() ? G().state : null);
  const $ = (id) => document.getElementById(id);
  const lastPick = new WeakMap();
  function pick(arr) {
    let i = Math.floor(Math.random() * arr.length);
    if (arr.length > 1 && lastPick.get(arr) === i) i = (i + 1) % arr.length;
    lastPick.set(arr, i);
    return arr[i];
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function sfx(name, arg) {
    const a = global.PharmacyAudio;
    if (a && typeof a[name] === 'function') { try { a[name](arg); } catch (e) { /* 音效失敗不影響遊戲 */ } }
  }
  function anim(node, keyframes, options) {
    if (node && node.animate) return node.animate(keyframes, options);
    return null;
  }
  function mode() { const s = S(); return s ? s.prankMode : 'off'; }
  function isCost() { return mode() === 'cost'; }

  // ================================================================ 本輪統計與目前病人
  let R = freshRun();
  let cur = freshPatient(null);
  function freshRun() {
    return { throws: 0, punches: 0, threats: 0, taunts: 0, slams: 0, disputes: 0, bloodPatients: 0, fled: 0, steals: 0, caught: 0, stash: 0, complaint: 0, over: false };
  }
  function freshPatient(key) {
    return { key, hits: 0, anger: 0, disputed: false, blooded: false, splats: 0, upSplats: 0 };
  }

  function visitKey() {
    const s = S();
    return s && s.currentVisit ? s.currentVisit.visitId : null;
  }
  function playable() {
    const s = S();
    return !!(s && s.prankMode !== 'off' && s.started && !s.paused && !s.finished && s.currentVisit && s.session);
  }
  // 病人換人就清掉怒氣、命中數與血花
  function sync() {
    if (mode() === 'off') return;
    const st = S();
    if (st && st.finished) hideBanner(); // 結算或結束畫面出現時收掉橫幅（橫幅層級比對話框高）
    const key = visitKey();
    if (key !== cur.key) {
      cur = freshPatient(key);
      hitUntil = 0;
      clearPatientUI();
    }
    const row = $('prank-row');
    if (row) {
      const s = S();
      const ok = !!(s && s.started && !s.finished && s.currentVisit && s.session);
      row.querySelectorAll('button').forEach((b) => { b.disabled = !ok; });
      const upBar = $('prank-up-bar');
      if (upBar) {
        upBar.querySelectorAll('.prank-up-btn').forEach((b) => { b.disabled = !ok; });
        upBar.querySelectorAll('.prank-item').forEach((n) => n.classList.toggle('prank-item-off', !ok));
      }
      // 開了對話框、暫停、結束時自動回到櫃台
      if (upOpen && (!s || !s.started || s.paused || s.finished || modalOpen())) exitUp();
    }
    refreshFace();
  }
  function vars() {
    const s = S();
    const rx = s && s.currentVisit ? s.currentVisit.rxList[0] : null;
    return { patientName: rx ? rx.name : '', queueLabel: rx ? rx.queueLabel : '' };
  }
  function fill(text) {
    const v = vars();
    return text.replace(/\{patientName\}/g, v.patientName).replace(/\{queueLabel\}/g, v.queueLabel);
  }
  function patientSay(text) {
    const s = S();
    // 委屈大對話框還在（沒被 cost 模式的命中收掉）時維持大框，惡搞台詞不能順便解除遮擋
    if (s && s.session && s.session.aggrieved) {
      G().setPatientBubble(fill(text), true, '💢 委屈的領藥人');
      return;
    }
    const label = cur.hits > 0 || cur.anger > 0 ? '💢 氣炸的領藥人' : '領藥人';
    G().setPatientBubble(fill(text), false, label);
  }
  function pharmSay(text) { G().setPharmacistBubble(text); }

  // ================================================================ 畫面：建立與移除
  let built = false;
  let builtMode = 'off';
  let syncTimer = null;
  let ghost = null;
  let bannerTimer = null;

  const ITEMS = [
    { id: 'paper', name: '紙團', svg: '<svg viewBox="0 0 32 32"><path d="M16 4l5 2 6 5-1 7 3 5-5 5-7 1-6-3-5-5 1-7 4-6z" fill="#f3f0e6" stroke="#8c8672" stroke-width="1.6" stroke-linejoin="round"/><path d="M11 12l6 3-3 5M20 10l-2 6 6 2" fill="none" stroke="#a9a38c" stroke-width="1.2"/></svg>' },
    { id: 'eraser', name: '橡皮擦', svg: '<svg viewBox="0 0 32 32"><rect x="3" y="10" width="26" height="13" rx="3" fill="#f4a7b2" stroke="#9c4b58" stroke-width="1.6"/><rect x="3" y="10" width="11" height="13" rx="3" fill="#6fa8dc" stroke="#3c6e9f" stroke-width="1.6"/></svg>' },
    { id: 'box', name: '空藥盒', svg: '<svg viewBox="0 0 32 32"><path d="M4 11l12-6 12 6v14l-12 5-12-5z" fill="#e8f5ee" stroke="#2c7a5a" stroke-width="1.6" stroke-linejoin="round"/><path d="M4 11l12 5 12-5M16 16v14" fill="none" stroke="#2c7a5a" stroke-width="1.4"/><rect x="18" y="19" width="7" height="3" fill="#2c7a5a"/></svg>' },
    { id: 'cap', name: '筆蓋', svg: '<svg viewBox="0 0 32 32"><g transform="rotate(-35 16 16)"><rect x="12" y="3" width="8" height="26" rx="4" fill="#3f6fb5" stroke="#233f6b" stroke-width="1.6"/><rect x="12" y="20" width="8" height="4" fill="#233f6b"/></g></svg>' }
  ];

  function build() {
    document.body.classList.add('prank-on');
    if (built) return;
    built = true;
    builtMode = mode();

    // 道具盤：放在「待領藥核對區」標題列中間，避開處方箋、健保卡與左右邊緣轉向區
    const tray = document.createElement('div');
    tray.id = 'prank-tray';
    tray.className = 'prank-tray';
    tray.setAttribute('aria-label', '惡搞道具盤');
    ITEMS.forEach((it) => {
      const b = document.createElement('div');
      b.className = 'prank-item';
      b.dataset.item = it.id;
      b.title = it.name;
      b.innerHTML = it.svg;
      b.addEventListener('pointerdown', (ev) => startThrow(it, b, ev));
      tray.appendChild(b);
    });
    // 口袋：同一列、緊接在道具之後；信用卡拖到這裡放開就是偷
    const pocket = document.createElement('div');
    pocket.id = 'prank-pocket';
    pocket.className = 'prank-pocket';
    pocket.title = '口袋（把信用卡拖到這裡）';
    pocket.innerHTML = '<svg viewBox="0 0 34 28" aria-hidden="true"><path d="M5 10 Q5 5 10 5 L24 5 Q29 5 29 10 L29 22 Q29 25 26 25 L8 25 Q5 25 5 22 Z" fill="#c98a4b" stroke="#6b4420" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M5 11 L29 11" stroke="#6b4420" stroke-width="1.4"/><circle cx="17" cy="11" r="3" fill="#f2d16b" stroke="#6b4420" stroke-width="1.2"/></svg>';
    tray.appendChild(pocket);
    $('desk-tray').appendChild(tray);
    window.addEventListener('pointermove', onDocMove);
    window.addEventListener('pointerup', onDocUp, true);

    // 惡搞按鈕（不用 .dlg-btn，避免被原本對話按鈕的處理攔到）
    const row = document.createElement('div');
    row.id = 'prank-row';
    row.className = 'prank-row';
    [['threat', '再鬧我就叫保全喔'], ['taunt', '你很閒喔？後面還有人在排'], ['slam', '拍桌']].forEach(([act, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'prank-btn';
      b.dataset.prankAct = act;
      b.textContent = label;
      b.disabled = true;
      b.addEventListener('mousedown', (ev) => ev.preventDefault()); // 不留鍵盤焦點，免得按空白鍵連發
      b.addEventListener('click', () => doVerbal(act));
      row.appendChild(b);
    });
    $('dialogue-bar').appendChild(row);

    // 頭像疊層（生氣表情、鼻血、星星）與窗口血花層
    const fx = document.createElement('div');
    fx.id = 'prank-avatar-fx';
    fx.className = 'prank-avatar-fx';
    fx.innerHTML =
      '<svg class="prank-face" viewBox="0 0 76 76" aria-hidden="true">' +
      '<path d="M23 29 L35 35 M53 29 L41 35" stroke="#3a1d16" stroke-width="3.2" stroke-linecap="round" fill="none"/>' +
      '<path class="prank-nose" d="M35 42 C34 48 34 54 35.5 58 C37 54 37 48 36 42 Z M41 42 C40 48 40 54 41.5 58 C43 54 43 48 42 42 Z" fill="#c8141c"/>' +
      '<circle class="prank-nose-drop" cx="35.5" cy="60" r="2.4" fill="#c8141c"/>' +
      '</svg><span class="prank-vein" aria-hidden="true">💢</span><div class="prank-stars"></div>';
    $('patient-avatar-wrap').appendChild(fx);
    // 頭像上蓋一顆透明按鈕當「揍一拳」的點擊區：頭像在畫面左緣的轉向區內，
    // 滑鼠停在 button 上時 game.js 不會轉動視角，這樣才點得到、也拖得到
    const hit = document.createElement('button');
    hit.id = 'prank-hit';
    hit.type = 'button';
    hit.className = 'prank-hit';
    hit.setAttribute('aria-label', '揍一拳');
    hit.addEventListener('mousedown', (ev) => ev.preventDefault()); // 不留焦點，免得按空白鍵連揍
    hit.addEventListener('click', onAvatarClick);
    $('patient-avatar-wrap').appendChild(hit);

    const blood = document.createElement('div');
    blood.id = 'prank-blood-layer';
    blood.className = 'prank-blood-layer';
    blood.setAttribute('aria-hidden', 'true');
    $('window-glass').appendChild(blood);

    // 標題列小標記
    const badge = document.createElement('span');
    badge.id = 'hud-prank-badge';
    badge.className = 'test-mode-badge prank-mode-badge';
    badge.textContent = '惡搞';
    const testBadge = $('hud-test-badge');
    testBadge.parentNode.insertBefore(badge, testBadge.nextSibling);

    // 私房錢（兩個惡搞模式都有）與客訴值（只有 cost 才建立；純搞笑不顯示）
    const scoreChip0 = document.querySelector('.hud-stats .stat-score');
    const stash = document.createElement('div');
    stash.id = 'hud-stash';
    stash.className = 'stat-chip prank-stash';
    stash.innerHTML = '<span class="stat-label">私房錢</span><span id="hud-stash-val" class="stat-val">NT$ 0</span>';
    scoreChip0.parentNode.insertBefore(stash, scoreChip0);
    if (builtMode === 'cost') {
      const chip = document.createElement('div');
      chip.id = 'hud-complaint';
      chip.className = 'stat-chip prank-complaint';
      chip.innerHTML = '<span class="stat-label">客訴</span><span id="hud-complaint-val" class="stat-val">0/100</span>';
      const scoreChip = document.querySelector('.hud-stats .stat-score');
      scoreChip.parentNode.insertBefore(chip, scoreChip);
    }

    buildUpView();
    syncTimer = setInterval(sync, 250);
  }

  function teardown() {
    document.body.classList.remove('prank-on');
    if (!built) return;
    built = false;
    clearInterval(syncTimer);
    syncTimer = null;
    removeGhost();
    removeUpView();
    window.removeEventListener('pointermove', onDocMove);
    window.removeEventListener('pointerup', onDocUp, true);
    ['prank-tray', 'prank-row', 'prank-avatar-fx', 'prank-hit', 'prank-blood-layer', 'hud-prank-badge', 'hud-complaint', 'hud-stash', 'prank-banner'].forEach((id) => {
      const n = $(id);
      if (n) n.remove();
    });
    const av = $('patient-avatar-wrap');
    if (av) av.classList.remove('prank-angry', 'prank-bleeding');
  }

  function clearPatientUI() {
    const av = $('patient-avatar-wrap');
    if (av) av.classList.remove('prank-angry', 'prank-bleeding');
    const layer = $('prank-blood-layer');
    if (layer) layer.innerHTML = '';
    const stars = document.querySelector('#prank-avatar-fx .prank-stars');
    if (stars) stars.innerHTML = '';
    document.querySelectorAll('#prank-avatar-fx .prank-minisplat').forEach((n) => n.remove());
    ['prank-up-blood', 'prank-up-stars'].forEach((id) => { const n = $(id); if (n) n.innerHTML = ''; });
  }

  function updateStash() {
    const v = $('hud-stash-val');
    if (v) v.textContent = 'NT$ ' + R.stash.toLocaleString('en-US');
  }

  function updateChip() {
    const chip = $('hud-complaint');
    if (!chip) return;
    const shown = Math.min(R.complaint, C.complaintMax);
    $('hud-complaint-val').textContent = `${shown}/${C.complaintMax}`;
    chip.classList.toggle('prank-complaint-hot', shown >= C.complaintMax * 0.7);
  }

  // ================================================================ 效果
  function shakeScreen() {
    anim($('viewport'), [
      { transform: 'translate(0,0)' }, { transform: 'translate(-6px,3px)' }, { transform: 'translate(5px,-3px)' },
      { transform: 'translate(-3px,2px)' }, { transform: 'translate(0,0)' }
    ], { duration: 260, easing: 'ease-out' });
  }

  function shakeAvatar(strong) {
    const av = $('patient-avatar-wrap');
    anim(av, strong
      ? [{ transform: 'translateX(0) rotate(0)' }, { transform: 'translateX(14px) rotate(9deg)' }, { transform: 'translateX(-6px) rotate(-4deg)' }, { transform: 'translateX(0) rotate(0)' }]
      : [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }],
    { duration: strong ? 360 : 300, easing: 'ease-out' });
  }

  function spawnStars() {
    const box = document.querySelector('#prank-avatar-fx .prank-stars');
    if (!box) return;
    for (let i = 0; i < 5; i++) {
      const s = document.createElement('span');
      s.className = 'prank-star';
      s.textContent = i % 2 ? '★' : '✦';
      box.appendChild(s);
      const ang = rnd(0, Math.PI * 2);
      const dist = rnd(16, 32);
      const a = anim(s, [
        { transform: 'translate(0,0) scale(0.4)', opacity: 1 },
        { transform: `translate(${Math.cos(ang) * dist}px,${Math.sin(ang) * dist}px) scale(1.1)`, opacity: 0 }
      ], { duration: 520, easing: 'ease-out' });
      if (a) a.onfinish = () => s.remove(); else s.remove();
    }
  }

  function flyFist() {
    const av = targetRect();
    const f = document.createElement('div');
    f.className = 'prank-fist';
    f.textContent = '👊';
    document.body.appendChild(f);
    const tx = av.left + av.width / 2 - 28;
    const ty = av.top + av.height / 2 - 28;
    const a = anim(f, [
      { transform: `translate(${tx + 80}px,${window.innerHeight}px) rotate(20deg) scale(1.2)`, opacity: 0.9 },
      { transform: `translate(${tx}px,${ty}px) rotate(-10deg) scale(1.5)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${tx - 6}px,${ty - 4}px) rotate(-10deg) scale(1.6)`, opacity: 0 }
    ], { duration: 420, easing: 'ease-in' });
    if (a) a.onfinish = () => f.remove(); else f.remove();
  }

  function setAngry() {
    $('patient-avatar-wrap').classList.add('prank-angry');
  }

  // 平塗卡通血花：星芒狀的主體、幾顆小血滴、往下滴的血痕
  function splatSVG() {
    const spikes = 8 + Math.floor(Math.random() * 5);
    const pts = [];
    for (let i = 0; i < spikes * 2; i++) {
      const ang = (i * Math.PI) / spikes + rnd(-0.12, 0.12);
      const r = i % 2 === 0 ? rnd(32, 46) : rnd(15, 24);
      pts.push(`${(Math.cos(ang) * r).toFixed(1)},${(Math.sin(ang) * r).toFixed(1)}`);
    }
    let drops = '';
    const nd = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < nd; i++) {
      const ang = rnd(0, Math.PI * 2);
      const r = rnd(40, 48);
      drops += `<circle cx="${(Math.cos(ang) * r).toFixed(1)}" cy="${(Math.sin(ang) * r).toFixed(1)}" r="${rnd(2, 5).toFixed(1)}"/>`;
    }
    let drips = '';
    const ndr = 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < ndr; i++) {
      const x = rnd(-12, 10);
      drips += `<rect x="${x.toFixed(1)}" y="8" width="${rnd(5, 8).toFixed(1)}" height="${rnd(24, 40).toFixed(1)}" rx="3"/>`;
    }
    return `<svg viewBox="-50 -50 100 100" aria-hidden="true"><g fill="#c8141c"><polygon points="${pts.join(' ')}"/>${drops}${drips}</g>` +
      '<ellipse cx="-8" cy="-9" rx="7" ry="4" fill="#e5535a" opacity="0.7"/></svg>';
  }

  function addSplat() {
    const layer = $('prank-blood-layer');
    if (!layer) return;
    const w = layer.clientWidth || 800;
    const h = layer.clientHeight || 160;
    const size = rnd(40, 84);
    // 兩個落點：頭像周圍、窗口玻璃右端的空處；都在 #window-glass 之內（不蓋到下方櫃台的處方箋與對話泡泡），
    // 也避開上方標語列與中間的對話按鈕，字才不會被蓋住
    const nearAvatar = cur.splats % 2 === 0;
    // 隨機試幾次，找不會蓋到按鈕、標語、對話泡泡文字的位置；都不行就只濺頭像上的小血花
    const lr = layer.getBoundingClientRect();
    const avoid = splatAvoidRects();
    let x = 0, y = 0, found = false;
    for (let i = 0; i < 32 && !found; i++) {
      const near = i < 8 ? nearAvatar : !nearAvatar;
      // 前 16 次試頭像旁與玻璃右端；再不行就整片玻璃隨便找空處
      x = i < 16 ? (near ? rnd(-20, 30) : rnd(w - 150, w - size * 0.6)) : rnd(-10, w - size * 0.6);
      y = rnd(h * 0.38, Math.max(h * 0.38 + 4, h - size * 0.75));
      const pad = size * 0.21; // 旋轉後外框最多變大約 1.41 倍
      const box = { l: lr.left + x - pad, t: lr.top + y - pad, r: lr.left + x + size + pad, b: lr.top + y + size + pad };
      found = !avoid.some((a) => box.l < a.right && box.r > a.left && box.t < a.bottom && box.b > a.top);
    }
    if (!found) { addMiniSplat(); cur.splats++; return; }
    const d = document.createElement('div');
    d.className = 'prank-splat';
    d.style.cssText = `left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${size.toFixed(0)}px;height:${size.toFixed(0)}px;transform:rotate(${rnd(0, 360).toFixed(0)}deg)`;
    d.innerHTML = splatSVG();
    layer.appendChild(d);
    addMiniSplat();
    anim(d, [{ opacity: 0, scale: '0.3' }, { opacity: 0.95, scale: '1.15', offset: 0.6 }, { opacity: 0.95, scale: '1' }], { duration: 260, easing: 'ease-out' });
    cur.splats++;
  }

  function splatAvoidRects() {
    const sel = '#patient-queue-badge, #dialogue-bar .dlg-btn, #prank-row button, #window-num-sign, #window-sub-text, #window-status-line, #bubble-patient, #bubble-pharmacist, #window-led-num, #prank-pocket';
    return Array.from(document.querySelectorAll(sel))
      .filter((n) => n.offsetParent !== null && !n.classList.contains('hidden'))
      .map((n) => n.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0);
  }

  // 頭像上也濺幾小片（在頭像疊層裡，被頭像框裁切）
  function addMiniSplat() {
    const fx = $('prank-avatar-fx');
    if (!fx || cur.splats > 4) return;
    const size = rnd(20, 34);
    const d = document.createElement('div');
    d.className = 'prank-minisplat';
    d.style.cssText = `left:${rnd(0, 68 - size).toFixed(0)}px;top:${rnd(4, 68 - size).toFixed(0)}px;width:${size.toFixed(0)}px;height:${size.toFixed(0)}px;transform:rotate(${rnd(0, 360).toFixed(0)}deg)`;
    d.innerHTML = splatSVG();
    fx.appendChild(d);
  }

  function showBanner(title, line) {
    if (S().finished) return;
    let b = $('prank-banner');
    if (!b) {
      b = document.createElement('div');
      b.id = 'prank-banner';
      b.className = 'prank-banner';
      b.setAttribute('aria-live', 'polite');
      document.body.appendChild(b);
    }
    b.innerHTML = '';
    const t = document.createElement('div');
    t.className = 'prank-banner-title';
    t.textContent = title;
    b.appendChild(t);
    if (line) {
      const l = document.createElement('div');
      l.className = 'prank-banner-line';
      l.textContent = `「${line}」`;
      b.appendChild(l);
    }
    b.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(hideBanner, 3600);
  }
  function hideBanner() {
    clearTimeout(bannerTimer);
    const b = $('prank-banner');
    if (b) b.classList.remove('show');
  }

  // ================================================================ 客訴值與糾紛
  function addComplaint(n) {
    if (!isCost()) return;
    R.complaint += n;
    updateChip();
  }

  function triggerDispute() {
    cur.disputed = true;
    R.disputes++;
    const ev = pick(LINES.dispute);
    showBanner(ev.title, fill(pick(ev.lines)));
    sfx('playError');
    addComplaint(C.dispute);
  }

  function checkDispute(force) {
    if (cur.disputed) return;
    if (force || cur.anger >= C.angerDisputeAt) triggerDispute();
  }

  function checkOver() {
    if (!isCost() || R.over || S().finished) return;
    if (R.complaint < C.complaintMax) return;
    R.over = true;
    hideBanner();
    updateChip();
    const talk = R.taunts + R.slams;
    const reason = `${pick(LINES.gameOver)}（這輪你砸了 ${R.throws} 次、揍了 ${R.punches} 次、威脅 ${R.threats} 次、嗆聲 ${talk} 次、嚇跑 ${R.fled} 位、偷卡 ${R.steals} 張，鬧出 ${R.disputes} 起糾紛。）`;
    G().prankGameOver(reason);
    setGameoverStamp('客訴爆表 — 院長約談');
  }

  // 結束畫面的戳章：客訴爆表時換字，重新開始時還原成原本的「重大發藥疏失」
  let stampOriginal = null;
  function setGameoverStamp(text) {
    const st = document.querySelector('#modal-gameover .briefing-stamp');
    if (!st) return;
    if (stampOriginal === null) stampOriginal = st.textContent;
    st.textContent = text === null ? stampOriginal : text;
  }

  // ================================================================ 命中（砸中＋毆打）與濺血
  // 回傳這次是否第一次濺血
  function registerHit(kind) {
    cur.hits++;
    cur.anger += C.angerPerAction;
    setAngry();
    spawnStars();
    shakeAvatar(kind === 'punch');
    upHitFx(kind);
    addComplaint(kind === 'punch' ? C.punch : C.throwHit);
    // cost 模式的好處：砸中或揍下去，委屈大對話框就閉嘴（旗標一起清掉，之後不會再冒出來）
    const s = S();
    if (isCost() && s.session && s.session.aggrieved) s.session.aggrieved = false;

    let firstBlood = false;
    if (C.bloodEnabled && cur.hits >= C.bloodAfterHits) {
      if (cur.splats < C.bloodMaxSplats) { addSplat(); addUpSplat(); }
      $('patient-avatar-wrap').classList.add('prank-bleeding');
      if (!cur.blooded) {
        cur.blooded = true;
        firstBlood = true;
        R.bloodPatients++;
        addComplaint(C.bloodSpill);
      }
    }
    return firstBlood;
  }

  function hitLine(kind, firstBlood) {
    if (firstBlood) return pick(LINES.patient.blood);
    return pick(kind === 'punch' ? LINES.patient.punch : LINES.patient.throw);
  }

  // 砸中
  function onThrowHit() {
    sync();
    if (!playable()) return;
    R.throws++;
    sfx('playPaper', 0.16);
    const firstBlood = registerHit('throw');
    patientSay(hitLine('throw', firstBlood));
    checkDispute(isCost() && firstBlood);
    if (isCost()) {
      const line = fill(pick(LINES.patient.flee));
      const leavingVisual = S().currentVisit ? S().currentVisit.visual : null;
      const leavingBlood = cur.blooded;
      if (G().prankScareOff()) {
        R.fled++;
        showLeaving(leavingVisual, leavingBlood);
        sync(); // 先換人、清掉舊病人的畫面，再跳橫幅，橫幅才不會被順手收掉
        showBanner('💨 領藥人被嚇跑了', line);
      }
    }
    checkOver();
  }

  // 毆打：點頭像
  function onAvatarClick(ev) {
    if (mode() === 'off') return;
    sync();
    if (!playable()) return;
    ev.stopPropagation();
    R.punches++;
    flyFist();
    shakeScreen();
    sfx('playError');
    const firstBlood = registerHit('punch');
    patientSay(hitLine('punch', firstBlood));
    checkDispute(isCost() && firstBlood);
    checkOver();
  }

  // 威脅、嗆聲、拍桌
  function doVerbal(act) {
    sync();
    if (!playable()) return;
    cur.anger += C.angerPerAction;
    pharmSay(pick(LINES.pharm[act]));
    if (act === 'threat') {
      R.threats++;
      sfx('playClick');
      if (isCost()) {
        addComplaint(C.threat);
        const fixed = G().prankResolveAnomalies();
        if (fixed > 0) {
          patientSay(pick(LINES.patient.comply));
        } else {
          addComplaint(C.threatNothingToFix);
          patientSay(pick(LINES.patient.threat));
        }
      } else {
        patientSay(pick(LINES.patient.threat));
      }
    } else if (act === 'slam') {
      R.slams++;
      shakeScreen();
      sfx('playStamp');
      addComplaint(C.taunt);
      patientSay(pick(LINES.patient.slam));
    } else {
      R.taunts++;
      sfx('playClick');
      addComplaint(C.taunt);
      patientSay(pick(LINES.patient.taunt));
    }
    if (cur.anger > 0) setAngry();
    checkDispute(false);
    checkOver();
  }


  // ================================================================ 偷信用卡
  // 不改 enableDocDragging：用捕獲階段的 pointerup 搶在 game.js 之前看一眼正在拖的文件；
  // 偷走時只把 DOM 拿掉，不碰 session／cardState，所以「這是信用卡，請出示健保卡」照常運作。
  function pocketNear(x, y) {
    const p = $('prank-pocket');
    if (!p) return false;
    const r = p.getBoundingClientRect();
    const pad = 10;
    return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
  }
  function draggingCard() {
    const s = S();
    const d = s && s.draggingDoc;
    return d && d.dom && d.dom.classList.contains('doc-credit-card') && d.movedDist >= 4 ? d : null;
  }
  function onDocMove(ev) {
    const p = $('prank-pocket');
    if (!p) return;
    p.classList.toggle('prank-pocket-hot', !!(draggingCard() && pocketNear(ev.clientX, ev.clientY)));
  }
  function catchChance() {
    return Math.min(C.stealCatchMax, C.stealCatchBase + cur.anger * C.stealCatchPerAnger);
  }
  function stealAmount() {
    const raw = rnd(C.stealAmountMin, C.stealAmountMax);
    const v = Math.round(raw / 100) * 100;
    return Math.max(C.stealAmountMin, Math.min(C.stealAmountMax, v));
  }
  function floatText(text) {
    const p = $('prank-pocket');
    if (!p) return;
    const r = p.getBoundingClientRect();
    const t = document.createElement('div');
    t.className = 'prank-float';
    t.textContent = text;
    t.style.left = `${r.left + r.width / 2}px`;
    t.style.top = `${r.top}px`;
    document.body.appendChild(t);
    const a = anim(t, [
      { transform: 'translate(-50%,0)', opacity: 1 },
      { transform: 'translate(-50%,-34px)', opacity: 0 }
    ], { duration: 1100, easing: 'ease-out' });
    if (a) a.onfinish = () => t.remove(); else setTimeout(() => t.remove(), 1100);
  }
  function bouncePocket() {
    anim($('prank-pocket'), [
      { transform: 'scale(1)' }, { transform: 'scale(1.35) rotate(-8deg)' }, { transform: 'scale(0.95) rotate(4deg)' }, { transform: 'scale(1)' }
    ], { duration: 380, easing: 'ease-out' });
  }

  function onDocUp(ev) {
    const p = $('prank-pocket');
    if (p) p.classList.remove('prank-pocket-hot');
    if (ev.button !== 0 || mode() === 'off') return;
    const d = draggingCard();
    if (!d || !pocketNear(ev.clientX, ev.clientY)) return;
    sync();
    if (!playable()) return;
    const dom = d.dom;
    if (Math.random() < catchChance()) {
      // 被抓：卡回到原位（文件仍由 game.js 照常收尾），病人抓包
      dom.style.left = `${d.startLeft}px`;
      dom.style.top = `${d.startTop}px`;
      R.caught++;
      cur.anger += C.angerPerAction;
      setAngry();
      sfx('playError');
      shakeAvatar(false);
      patientSay(pick(LINES.caught));
      if (cur.disputed) {
        const ev2 = pick(LINES.dispute);
        showBanner(ev2.title, fill(pick(ev2.lines))); // 這位已糾紛過：只跳橫幅，不重複計次
      } else {
        triggerDispute();
      }
      addComplaint(C.stealCaught);
      checkOver();
    } else {
      // 得手：只把卡從櫃台拿掉，不動 cardState
      d.dom.classList.remove('dragging');
      s_clearDrag();
      dom.remove();
      const amt = stealAmount();
      R.steals++;
      R.stash += amt;
      updateStash();
      bouncePocket();
      floatText(`+NT$ ${amt.toLocaleString('en-US')}`);
      sfx('playPaper', 0.12);
      pharmSay(pick(LINES.steal));
    }
  }
  function s_clearDrag() { S().draggingDoc = null; }

  // ================================================================ 拖道具
  function removeGhost() {
    if (ghost) { ghost.remove(); ghost = null; }
    document.body.classList.remove('prank-dragging');
    window.removeEventListener('pointermove', onGhostMove, true);
    window.removeEventListener('pointerup', onGhostUp, true);
    window.removeEventListener('pointercancel', onGhostCancel, true);
  }
  // 拖道具時用捕獲階段先接走事件（不讓 game.js 的滑鼠位置更新），避免拖到畫面左緣時視角被轉走
  function onGhostMove(ev) {
    if (!ghost) return;
    ev.stopPropagation();
    ghost.style.left = `${ev.clientX - 20}px`;
    ghost.style.top = `${ev.clientY - 20}px`;
  }
  function onGhostCancel() { removeGhost(); }
  function onGhostUp(ev) {
    if (!ghost) return;
    ev.stopPropagation();
    const g = ghost;
    ghost = null;
    window.removeEventListener('pointermove', onGhostMove, true);
    window.removeEventListener('pointerup', onGhostUp, true);
    window.removeEventListener('pointercancel', onGhostCancel, true);
    document.body.classList.remove('prank-dragging');
    const av = $('patient-avatar-wrap');
    const r = av ? targetRect() : null;
    sync();
    const pad = 8;
    const hit = !!(r && playable() &&
      ev.clientX >= r.left - pad && ev.clientX <= r.right + pad &&
      ev.clientY >= r.top - pad && ev.clientY <= r.bottom + pad);
    if (hit) {
      // 飛向頭像再消失
      const a = anim(g, [
        { transform: 'scale(1) rotate(0)', opacity: 1 },
        { transform: `translate(${r.left + r.width / 2 - ev.clientX}px,${r.top + r.height / 2 - ev.clientY}px) scale(0.5) rotate(200deg)`, opacity: 0 }
      ], { duration: 220, easing: 'ease-in' });
      if (a) a.onfinish = () => g.remove(); else g.remove();
      onThrowHit();
    } else {
      // 掉回道具盤
      const home = g.dataset.homeX ? { x: Number(g.dataset.homeX), y: Number(g.dataset.homeY) } : null;
      const a = home ? anim(g, [
        { transform: 'translate(0,0)', opacity: 1 },
        { transform: `translate(${home.x - (ev.clientX - 20)}px,${home.y - (ev.clientY - 20)}px)`, opacity: 0.2 }
      ], { duration: 240, easing: 'ease-out' }) : null;
      if (a) a.onfinish = () => g.remove(); else g.remove();
    }
  }
  function startThrow(item, node, ev) {
    if (ev.button !== 0) return;
    ev.preventDefault();
    ev.stopPropagation();
    const s = S();
    if (!s || !s.started || s.paused || s.finished) return;
    if (s.heldBags.length > 0 || s.draggingDoc || ghost) return;
    const r = node.getBoundingClientRect();
    ghost = document.createElement('div');
    ghost.className = 'prank-ghost';
    ghost.innerHTML = item.svg;
    ghost.dataset.homeX = String(r.left + r.width / 2 - 20);
    ghost.dataset.homeY = String(r.top + r.height / 2 - 20);
    ghost.style.left = `${ev.clientX - 20}px`;
    ghost.style.top = `${ev.clientY - 20}px`;
    document.body.appendChild(ghost);
    document.body.classList.add('prank-dragging');
    sfx('playPaper', 0.06);
    window.addEventListener('pointermove', onGhostMove, true);
    window.addEventListener('pointerup', onGhostUp, true);
    window.addEventListener('pointercancel', onGhostCancel, true);
  }

  // ================================================================ 往上看病人的臉（第 11 步）
  // 一層蓋在 #viewport 上（HUD 之下）的大臉畫面。W／↑ 或「▲ 病人」進入，S／↓ 或「▼ 回櫃台」離開；
  // 往上時 state.prankUpView 為真，game.js 的左右自動轉視角與 A／D、←／→ 暫停。
  // 臉優先用 PRANK_FACES 的圖片，沒有就用 SVG（buildPatientSVG 放大後疊上表情）。
  let upOpen = false;
  let hitUntil = 0;
  let faceSig = '';
  let bubbleObserver = null;
  let upKeyHandler = null;

  function modalOpen() { return !!document.querySelector('.modal-backdrop:not(.hidden)'); }

  // 病人（visual：性別、年長、眼鏡、口罩）對應哪一筆臉；符合的條件最多者優先，沒有就回傳 null（用 SVG）
  function pickFace(v) {
    if (!v) return null;
    let best = null;
    let bestScore = -1;
    PRANK_FACES.forEach((f) => {
      let score = 0;
      let okAll = true;
      [['gender', v.gender], ['elderly', !!v.elderly], ['glasses', !!v.glasses], ['mask', !!v.mask]].forEach(([k, val]) => {
        if (f[k] === undefined) return;
        if (f[k] === val) score++; else okAll = false;
      });
      if (okAll && score > bestScore) { best = f; bestScore = score; }
    });
    return best;
  }

  // 目前該顯示哪種表情；窗口沒人回傳 null
  function currentExpr() {
    const s = S();
    if (!s || !s.currentVisit) return null;
    if (Date.now() < hitUntil) return 'hit';
    if (cur.blooded) return 'bleeding';
    if (s.session && s.session.aggrieved) return 'aggrieved';
    if (cur.anger > 0 || cur.hits > 0) return 'angry';
    return 'calm';
  }

  const NOSE_PATH = 'M35 42 C34 48 34 54 35.5 58 C37 54 37 48 36 42 Z M41 42 C40 48 40 54 41.5 58 C43 54 43 48 42 42 Z';
  function faceOverlaySVG(v, expr, blooded) {
    const brow = (d) => `<path d="${d}" stroke="#3a1d16" stroke-width="3" stroke-linecap="round" fill="none"/>`;
    const angryBrows = brow('M23 29 L35 35 M53 29 L41 35');
    let g = '';
    if (expr === 'angry' || expr === 'bleeding') g += angryBrows;
    else if (expr === 'hit') {
      g += `<circle cx="31" cy="37" r="3.4" fill="${v.skin}"/><circle cx="45" cy="37" r="3.4" fill="${v.skin}"/>` +
        '<path d="M28.5 34.5 L33 37 L28.5 39.5 M47.5 34.5 L43 37 L47.5 39.5" stroke="#222" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
        angryBrows + (v.mask ? '' : '<ellipse cx="38" cy="50" rx="3.4" ry="4.4" fill="#5a1a14"/>');
    } else if (expr === 'aggrieved') {
      g += brow('M24 33 L34 29 M52 33 L42 29') +
        '<path d="M28 41 C26.5 44 26.5 46 28 47 C29.5 46 29.5 44 28 41 Z M48 41 C46.5 44 46.5 46 48 47 C49.5 46 49.5 44 48 41 Z" fill="#6bb8e8"/>';
    } else if (expr === 'scared') {
      g += '<circle cx="31" cy="37" r="3.8" fill="#fff" stroke="#222" stroke-width="1"/><circle cx="45" cy="37" r="3.8" fill="#fff" stroke="#222" stroke-width="1"/>' +
        '<circle cx="31" cy="37" r="1.2" fill="#222"/><circle cx="45" cy="37" r="1.2" fill="#222"/>' +
        brow('M25 29 L35 27 M51 29 L41 27') +
        '<path d="M56 24 C53 29 53 31.5 56 32.5 C59 31.5 59 29 56 24 Z" fill="#6bb8e8"/>';
    }
    if (blooded) g += `<path class="prank-up-nose" d="${NOSE_PATH}" fill="#c8141c"/><circle class="prank-up-nose-drop" cx="35.5" cy="60" r="2.2" fill="#c8141c"/>`;
    return `<svg class="prank-up-overlay" viewBox="10 6 56 56" aria-hidden="true">${g}</svg>`;
  }
  function faceBaseSVG(v) {
    const make = G() && G().buildPatientSVG;
    if (!make) return '';
    return make(v).replace(/ width="64" height="64"/, '').replace('viewBox="0 0 76 76"', 'viewBox="10 6 56 56" class="prank-up-base" preserveAspectRatio="xMidYMid meet"');
  }

  // 組一張臉：有圖用圖，沒圖（或圖載入失敗）退回 SVG
  function buildFaceEl(v, expr, blooded) {
    const wrap = document.createElement('div');
    wrap.className = 'prank-up-facestack';
    wrap.dataset.expr = expr;
    const face = pickFace(v);
    const src = face && face.images ? face.images[expr] : '';
    const useSvg = () => {
      wrap.dataset.kind = 'svg';
      wrap.innerHTML = faceBaseSVG(v) + faceOverlaySVG(v, expr, blooded);
    };
    if (src) {
      wrap.dataset.kind = 'img';
      wrap.dataset.faceCode = face.code || '';
      const img = document.createElement('img');
      img.className = 'prank-up-img';
      img.alt = '';
      img.draggable = false;
      img.addEventListener('error', useSvg);
      img.src = src;
      wrap.appendChild(img);
    } else {
      useSvg();
    }
    return wrap;
  }

  function refreshFace() {
    const box = $('prank-up-face');
    if (!box) return;
    const s = S();
    const v = s && s.currentVisit ? s.currentVisit.visual : null;
    const expr = v ? currentExpr() : null;
    const sig = expr ? `${visitKey()}|${expr}|${cur.blooded}|${PRANK_FACES.length}` : '';
    if (sig === faceSig) return;
    faceSig = sig;
    box.innerHTML = '';
    box.dataset.expr = expr || '';
    $('prank-up').classList.toggle('is-empty', !expr);
    if (expr) box.appendChild(buildFaceEl(v, expr, cur.blooded));
  }

  function syncUpBubbles() {
    [['bubble-patient', 'prank-up-bubble-patient'], ['bubble-pharmacist', 'prank-up-bubble-pharm']].forEach(([src, dst]) => {
      const a = $(src);
      const b = $(dst);
      if (!a || !b) return;
      b.classList.toggle('hidden', a.classList.contains('hidden'));
      b.classList.toggle('giant', a.classList.contains('bubble-giant'));
      b.querySelector('.cb-speaker').textContent = $(src + '-speaker').textContent;
      b.querySelector('.cb-text').textContent = $(src + '-text').textContent;
    });
  }

  function buildUpView() {
    const up = document.createElement('div');
    up.id = 'prank-up';
    up.className = 'prank-up is-empty';
    up.setAttribute('aria-label', '病人特寫');
    up.innerHTML =
      '<div class="prank-up-stage">' +
      '<div class="prank-up-side prank-up-side-l"><div id="prank-up-bubble-pharm" class="prank-up-bubble prank-up-bubble-pharm hidden"><div class="cb-speaker"></div><div class="cb-text"></div></div></div>' +
      '<div id="prank-up-facewrap" class="prank-up-facewrap">' +
      '<div id="prank-up-face" class="prank-up-face"></div>' +
      '<div id="prank-up-stars" class="prank-up-stars"></div>' +
      '<button id="prank-up-hit" type="button" class="prank-up-hit" aria-label="揍一拳"></button>' +
      '</div>' +
      '<div class="prank-up-side prank-up-side-r"><div id="prank-up-bubble-patient" class="prank-up-bubble prank-up-bubble-patient hidden"><div class="cb-speaker"></div><div class="cb-text"></div></div></div>' +
      '<div id="prank-up-empty" class="prank-up-empty">窗口目前沒有人</div>' +
      '<div id="prank-up-blood" class="prank-up-blood" aria-hidden="true"></div>' +
      '</div>' +
      '<div id="prank-up-bar" class="prank-up-bar"></div>';
    $('viewport').appendChild(up);

    const hit = $('prank-up-hit');
    hit.addEventListener('mousedown', (ev) => ev.preventDefault());
    hit.addEventListener('click', onAvatarClick);

    const bar = $('prank-up-bar');
    const items = document.createElement('div');
    items.className = 'prank-up-items';
    ITEMS.forEach((it) => {
      const b = document.createElement('div');
      b.className = 'prank-item prank-up-item';
      b.dataset.item = it.id;
      b.title = it.name;
      b.innerHTML = it.svg;
      b.addEventListener('pointerdown', (ev) => startThrow(it, b, ev));
      items.appendChild(b);
    });
    bar.appendChild(items);
    [['threat', '再鬧我就叫保全喔'], ['taunt', '你很閒喔？後面還有人在排'], ['slam', '拍桌']].forEach(([act, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'prank-btn prank-up-btn';
      b.dataset.prankAct = act;
      b.textContent = label;
      b.disabled = true;
      b.addEventListener('mousedown', (ev) => ev.preventDefault());
      b.addEventListener('click', () => doVerbal(act));
      bar.appendChild(b);
    });
    const back = document.createElement('button');
    back.id = 'prank-up-back';
    back.type = 'button';
    back.className = 'prank-up-back';
    back.textContent = '▼ 回櫃台';
    back.addEventListener('mousedown', (ev) => ev.preventDefault());
    back.addEventListener('click', () => exitUp());
    bar.appendChild(back);

    // 導覽列多一顆「▲ 病人」
    const pill = document.createElement('button');
    pill.id = 'nav-up';
    pill.type = 'button';
    pill.className = 'nav-pill';
    pill.title = '往上看病人的臉 (快捷鍵 W / ↑)';
    pill.textContent = '▲ 病人';
    pill.addEventListener('click', () => { if (upOpen) exitUp(); else enterUp(); });
    document.querySelector('.hud-nav').appendChild(pill);
    // 往上時按左右導覽，等於先回櫃台再轉過去
    ['nav-left', 'nav-center', 'nav-right'].forEach((id) => {
      const n = $(id);
      if (n) n.addEventListener('click', onNavOther);
    });

    bubbleObserver = new MutationObserver(() => { syncUpBubbles(); refreshFace(); });
    ['bubble-patient', 'bubble-pharmacist'].forEach((id) => {
      bubbleObserver.observe($(id), { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] });
    });

    upKeyHandler = (ev) => {
      if (mode() === 'off' || !built) return;
      if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const k = ev.key;
      if (k === 'w' || k === 'W' || k === 'ArrowUp') { if (enterUp()) ev.preventDefault(); }
      else if (k === 's' || k === 'S' || k === 'ArrowDown') { if (exitUp()) ev.preventDefault(); }
    };
    window.addEventListener('keydown', upKeyHandler);
    // #viewport 是 overflow:hidden，但瀏覽器把元素捲進可視範圍時仍會改它的 scrollLeft，
    // 整個世界會錯位；惡搞模式下一被捲動就歸零（正常版不加，維持原狀）
    const vp = $('viewport');
    if (vp) vp.addEventListener('scroll', resetViewportScroll);
  }
  function resetViewportScroll() {
    const vp = $('viewport');
    if (vp && (vp.scrollLeft || vp.scrollTop)) { vp.scrollLeft = 0; vp.scrollTop = 0; }
  }
  // 往上時按左右導覽：game.js 已經把 cameraTarget 設成要去的位置，這裡只收起往上畫面、不要蓋回置中
  function onNavOther() { if (upOpen) exitUp(true); }

  function removeUpView() {
    window.removeEventListener('keydown', upKeyHandler);
    upKeyHandler = null;
    const vp = $('viewport');
    if (vp) vp.removeEventListener('scroll', resetViewportScroll);
    if (bubbleObserver) { bubbleObserver.disconnect(); bubbleObserver = null; }
    ['nav-left', 'nav-center', 'nav-right'].forEach((id) => {
      const n = $(id);
      if (n) n.removeEventListener('click', onNavOther);
    });
    ['prank-up', 'nav-up'].forEach((id) => { const n = $(id); if (n) n.remove(); });
    upOpen = false;
    faceSig = '';
    document.body.classList.remove('prank-up-open');
    const s = S();
    if (s) s.prankUpView = false;
  }

  // 回傳是否真的切換了
  function enterUp() {
    const s = S();
    const layer = $('prank-up');
    if (!s || !layer || !built || mode() === 'off' || upOpen) return false;
    if (!s.started || s.paused || s.finished || modalOpen()) return false;
    if (s.heldBags.length > 0 || s.draggingDoc || ghost) return false;
    upOpen = true;
    s.prankUpView = true;
    s.cameraTarget = 0.5; // 底下的左右視角回到窗口，回來時正好在窗口
    s.keys.left = false;
    s.keys.right = false;
    document.body.classList.add('prank-up-open');
    $('nav-up').classList.add('active');
    layer.classList.remove('closing');
    layer.classList.add('open');
    anim(layer, [{ transform: 'translateY(-100%)' }, { transform: 'translateY(0)' }], { duration: 300, easing: 'ease-out' });
    syncUpBubbles();
    refreshFace();
    sync();
    return true;
  }
  function exitUp(keepTarget) {
    const s = S();
    const layer = $('prank-up');
    if (!upOpen) { if (s && !layer) s.prankUpView = false; return false; }
    upOpen = false;
    if (s) { s.prankUpView = false; if (!keepTarget) s.cameraTarget = 0.5; }
    document.body.classList.remove('prank-up-open');
    const pill = $('nav-up');
    if (pill) pill.classList.remove('active');
    if (layer) {
      layer.classList.add('closing');
      const a = anim(layer, [{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }], { duration: 300, easing: 'ease-in' });
      const done = () => { if (!upOpen) layer.classList.remove('open', 'closing'); };
      if (a) a.onfinish = done; else done();
    }
    return true;
  }

  function targetRect() {
    if (upOpen) {
      const w = $('prank-up-facewrap');
      if (w) return w.getBoundingClientRect();
    }
    return $('patient-avatar-wrap').getBoundingClientRect();
  }

  function shakeFace(strong) {
    if (!upOpen) return;
    anim($('prank-up-facewrap'), strong
      ? [{ transform: 'translateX(0) rotate(0)' }, { transform: 'translateX(46px) rotate(7deg)' }, { transform: 'translateX(-18px) rotate(-3deg)' }, { transform: 'translateX(0) rotate(0)' }]
      : [{ transform: 'translateX(0)' }, { transform: 'translateX(-18px)' }, { transform: 'translateX(14px)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(0)' }],
    { duration: strong ? 380 : 320, easing: 'ease-out' });
  }

  function spawnUpStars() {
    const box = $('prank-up-stars');
    if (!box) return;
    for (let i = 0; i < 7; i++) {
      const st = document.createElement('span');
      st.className = 'prank-up-star';
      st.textContent = i % 2 ? '★' : '✦';
      box.appendChild(st);
      const ang = rnd(0, Math.PI * 2);
      const dist = rnd(70, 150);
      const a = anim(st, [
        { transform: 'translate(0,0) scale(0.4)', opacity: 1 },
        { transform: `translate(${Math.cos(ang) * dist}px,${Math.sin(ang) * dist}px) scale(1.2)`, opacity: 0 }
      ], { duration: 560, easing: 'ease-out' });
      if (a) a.onfinish = () => st.remove(); else st.remove();
    }
  }

  // 命中時大臉的效果：表情切到 hit、星星、晃動
  function upHitFx(kind) {
    hitUntil = Date.now() + HIT_FACE_MS;
    setTimeout(refreshFace, HIT_FACE_MS + 30);
    spawnUpStars();
    shakeFace(kind === 'punch');
    refreshFace();
  }

  function addUpSplat() {
    const layer = $('prank-up-blood');
    if (!layer) return;
    const lr = layer.getBoundingClientRect();
    const fr = $('prank-up-facewrap').getBoundingClientRect();
    if (!lr.width || !fr.width) return;
    const avoid = Array.from(document.querySelectorAll('#prank-up-bubble-patient, #prank-up-bubble-pharm'))
      .filter((n) => !n.classList.contains('hidden'))
      .map((n) => n.getBoundingClientRect());
    const size = rnd(fr.width * 0.22, fr.width * 0.42);
    let x = 0, y = 0, found = false;
    for (let i = 0; i < 30 && !found; i++) {
      // 多半濺在臉上，後面幾次放寬到臉的周圍
      const spread = i < 20 ? 0.9 : 1.3;
      const cx = fr.left + fr.width * (0.5 + rnd(-0.5, 0.5) * spread) - lr.left;
      const cy = fr.top + fr.height * (0.5 + rnd(-0.5, 0.5) * spread) - lr.top;
      x = cx - size / 2;
      y = cy - size / 2;
      const pad = size * 0.21;
      const box = { l: lr.left + x - pad, t: lr.top + y - pad, r: lr.left + x + size + pad, b: lr.top + y + size + pad };
      found = !avoid.some((a) => box.l < a.right && box.r > a.left && box.t < a.bottom && box.b > a.top);
    }
    if (!found) return;
    const d = document.createElement('div');
    d.className = 'prank-up-splat';
    d.style.cssText = `left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${size.toFixed(0)}px;height:${size.toFixed(0)}px;transform:rotate(${rnd(0, 360).toFixed(0)}deg)`;
    d.innerHTML = splatSVG();
    layer.appendChild(d);
    anim(d, [{ opacity: 0, scale: '0.3' }, { opacity: 0.95, scale: '1.15', offset: 0.6 }, { opacity: 0.95, scale: '1' }], { duration: 260, easing: 'ease-out' });
    cur.upSplats++;
  }

  // 被嚇跑：大臉用 scared 表情往右邊滑出去（窗口本身馬上變空）
  function showLeaving(v, blooded) {
    const wrap = $('prank-up-facewrap');
    if (!wrap || !v) return;
    const el = buildFaceEl(v, 'scared', blooded);
    el.classList.add('prank-up-leaving');
    wrap.appendChild(el);
    const a = anim(el, [{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(60%)', opacity: 0 }], { duration: 600, easing: 'ease-in' });
    if (a) a.onfinish = () => el.remove(); else setTimeout(() => el.remove(), 600);
  }

  // ================================================================ 虛構院名（惡搞模式）
  // 作法：換掉文字節點與 title 屬性並記住原文；MutationObserver 處理之後動態生成的文件；
  // 切回正常版時用記住的原文還原（不需要重新整理頁面）。
  const origText = new WeakMap();
  const origAttr = new WeakMap();
  let brandObserver = null;

  function brandReplace(str) {
    let out = str;
    for (let i = 0; i < C.branding.length; i++) out = out.split(C.branding[i][0]).join(C.branding[i][1]);
    return out;
  }
  function brandTextNode(n) {
    const v = n.nodeValue;
    const r = brandReplace(v);
    if (r !== v) { origText.set(n, v); n.nodeValue = r; }
  }
  function brandElementAttr(e) {
    const v = e.getAttribute('title');
    if (!v) return;
    const r = brandReplace(v);
    if (r !== v) { origAttr.set(e, v); e.setAttribute('title', r); }
  }
  function walkTexts(root, fn) {
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => {
        const p = n.parentNode;
        return p && (p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    const list = [];
    while (tw.nextNode()) list.push(tw.currentNode);
    list.forEach(fn);
  }
  function brandSubtree(root) {
    if (root.nodeType === 3) { brandTextNode(root); return; }
    if (root.nodeType !== 1) return;
    walkTexts(root, brandTextNode);
    if (root.hasAttribute && root.hasAttribute('title')) brandElementAttr(root);
    root.querySelectorAll('[title]').forEach(brandElementAttr);
  }
  function brandingOn() {
    if (brandObserver) return;
    brandSubtree(document.body);
    brandObserver = new MutationObserver((muts) => {
      muts.forEach((m) => {
        if (m.type === 'childList') m.addedNodes.forEach(brandSubtree);
        else if (m.type === 'characterData') brandTextNode(m.target);
        else if (m.type === 'attributes') brandElementAttr(m.target);
      });
    });
    brandObserver.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['title'] });
  }
  function brandingOff() {
    if (!brandObserver) return;
    brandObserver.disconnect();
    brandObserver = null;
    walkTexts(document.body, (n) => {
      if (origText.has(n)) { n.nodeValue = origText.get(n); origText.delete(n); }
    });
    document.body.querySelectorAll('[title]').forEach((e) => {
      if (origAttr.has(e)) { e.setAttribute('title', origAttr.get(e)); origAttr.delete(e); }
    });
  }

  // ================================================================ 開始畫面的模式選擇
  function selectMode(m, save) {
    const s = S();
    if (!s) return;
    s.selectedPrankMode = m;
    document.querySelectorAll('#prank-mode-picker .stage-pick-btn').forEach((b) => {
      const on = b.dataset.prankMode === m;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    if (save) {
      try { global.localStorage.setItem(STORAGE_KEY, m); } catch (e) { /* file:// 下有些瀏覽器不給存，略過 */ }
    }
    if (m === 'off') brandingOff(); // 選正常版後，選單上的院名馬上還原
  }
  function syncPickerWithTutorial() {
    const picker = $('prank-mode-picker');
    const tut = $('pick-tutorial');
    if (picker && tut) picker.classList.toggle('hidden', tut.classList.contains('active'));
  }
  function initPicker() {
    const picker = $('prank-mode-picker');
    if (!picker) return;
    let saved = 'off';
    try { saved = global.localStorage.getItem(STORAGE_KEY) || 'off'; } catch (e) { saved = 'off'; }
    if (saved !== 'cost' && saved !== 'chaos') saved = 'off';
    selectMode(saved, false);
    picker.querySelectorAll('.stage-pick-btn').forEach((b) => {
      b.addEventListener('click', () => {
        if (global.PharmacyAudio) global.PharmacyAudio.playClick();
        selectMode(b.dataset.prankMode, true);
      });
    });
    const tut = $('pick-tutorial');
    if (tut) new MutationObserver(syncPickerWithTutorial).observe(tut, { attributes: true, attributeFilter: ['class'] });
    syncPickerWithTutorial();
  }

  // ================================================================ 給 game.js 的掛勾
  function onReset() {
    exitUpNow();
    R = freshRun();
    cur = freshPatient(null);
    if (stampOriginal !== null) setGameoverStamp(null);
    hideBanner();
    const m = mode();
    const st = S();
    // 教學一定是正常版；教學結束或跳過後接著玩的時段一也維持正常版（不存進 localStorage）
    if (st && st.tutorial) selectMode('off', false);
    if (m === 'off') {
      teardown();
      brandingOff();
      return;
    }
    if (built && builtMode !== m) teardown();
    build();
    brandingOn();
    clearPatientUI();
    updateChip();
    updateStash();
    sync();
  }

  function exitUpNow() {
    upOpen = false;
    const s = S();
    if (s) s.prankUpView = false;
    document.body.classList.remove('prank-up-open');
    const layer = $('prank-up');
    if (layer) layer.classList.remove('open', 'closing');
    const pill = $('nav-up');
    if (pill) pill.classList.remove('active');
  }

  function onVisitDone(wasPerfect) {
    if (!isCost() || !wasPerfect) return;
    R.complaint = Math.max(0, R.complaint - C.perfectServeRelief);
    updateChip();
  }

  function summaryRows() {
    if (mode() === 'off') return [];
    const rows = [
      ['砸中', `${R.throws} 次`],
      ['揍', `${R.punches} 次`],
      ['濺血病人', `${R.bloodPatients} 位`],
      ...(isCost() ? [['嚇跑', `${R.fled} 位`]] : []),
      ['威脅', `${R.threats} 次`],
      ['嗆聲', `${R.taunts + R.slams} 次`],
      ['糾紛', `${R.disputes} 次`],
      ['偷卡', `${R.steals} 張`],
      ['被抓', `${R.caught} 次`],
      ['私房錢', `NT$ ${R.stash.toLocaleString('en-US')}`]
    ];
    if (isCost()) rows.push(['最後客訴值', `${Math.min(R.complaint, C.complaintMax)}/${C.complaintMax}`]);
    return rows;
  }

  function gradeLine() {
    const g = LINES.grade;
    const extra = R.stash > 0 ? g.stash : '';
    if (isCost()) {
      if (R.complaint >= C.complaintMax * 0.7) return g.costHigh + extra;
      if (R.complaint >= C.complaintMax * 0.3) return g.costMid + extra;
      return g.costLow + extra;
    }
    const total = R.throws + R.punches + R.threats + R.taunts + R.slams + R.steals;
    if (total >= 20) return g.chaosHigh + extra;
    if (total >= 8) return g.chaosMid + extra;
    return g.chaosLow + extra;
  }

  function onSummary() {
    const old = $('prank-summary');
    if (old) old.remove();
    if (mode() === 'off') return;
    const s = S();
    const title = $('summary-title');
    title.textContent = title.textContent.replace('發藥績效報告', '惡搞績效報告');
    $('summary-grade-line').textContent = `${s.pharmacist.name} 藥師：${gradeLine()}`;
    const kpis = document.querySelector('#modal-summary .summary-kpis');
    const box = document.createElement('div');
    box.id = 'prank-summary';
    box.className = 'summary-kpis prank-summary';
    summaryRows().forEach(([label, value]) => {
      const k = document.createElement('div');
      k.className = 'kpi-box';
      k.innerHTML = '<span class="kpi-label"></span><strong class="kpi-value"></strong>';
      k.querySelector('.kpi-label').textContent = label;
      k.querySelector('.kpi-value').textContent = value;
      box.appendChild(k);
    });
    kpis.parentNode.insertBefore(box, kpis.nextSibling);
  }

  // 測試用：讀目前狀態、直接調客訴值或改設定
  function runtime() {
    return {
      mode: mode(),
      complaint: R.complaint,
      throws: R.throws,
      punches: R.punches,
      threats: R.threats,
      taunts: R.taunts,
      slams: R.slams,
      disputes: R.disputes,
      bloodPatients: R.bloodPatients,
      fled: R.fled,
      steals: R.steals,
      caught: R.caught,
      stash: R.stash,
      hits: cur.hits,
      anger: cur.anger,
      disputed: cur.disputed,
      splats: cur.splats,
      upSplats: cur.upSplats,
      up: upOpen,
      faceExpr: currentExpr()
    };
  }
  function setComplaint(n) { R.complaint = n; updateChip(); }
  function setStash(n) { R.stash = n; updateStash(); } // 測試用

  global.PharmacyPrank = {
    config: PRANK_CONFIG,
    lines: LINES,
    onReset,
    onVisitDone,
    onSummary,
    summaryRows,
    runtime,
    setComplaint,
    setStash,
    faces: PRANK_FACES,
    faceExprs: FACE_EXPRS,
    pickFace,
    enterUp,
    exitUp
  };

  document.addEventListener('DOMContentLoaded', initPicker);
})(window);
