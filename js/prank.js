/**
 * 惡搞模式：開始畫面選「惡搞（有代價）」或「惡搞（純搞笑）」才會啟用；正常版與教學關完全不碰。
 * - 只依賴 game.js 對外的 window.PharmacyGame；game.js 只加少量掛勾：
 *   onReset / onVisitDone / onSummary / prankSnapNav / prankMaxShiftVw / prankUpView
 * - 惡搞畫面（道具盤、白袍口袋、五把武器、大臉特寫、血花、橫幅）全部在這裡動態建立，切回正常版整個移除。
 * - 台詞與數字都放在本檔開頭（PRANK_CONFIG、LINES），不動 dialogues.json／js/dialogues.js。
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
    punch: 20,               // 徒手毆打加的客訴
    bat: 30,                 // 球棒重擊加的客訴
    batHitPower: 3,          // 球棒一揮抵幾次命中（直接見血）
    backscratcher: 5,        // 搥背棒連敲加的客訴（低客訴、高怒氣）
    backscratcherAnger: 2,   // 搥背棒每敲一下加的怒氣
    alcohol: 10,             // 75% 酒精噴臉加的客訴
    alcoholCombo: 15,        // 連招原始加成，由下方首次喝采抵掉部分客訴
    firstComboRelief: 35,    // 首次消毒連招，讓玩家還能接一招反制
    crowdBeats: 3,           // 事件中連續出招，或收尾後再起一場
    crowdTip: 100,           // 全場起鬨成功，後排抖內
    mixTip: 200,             // 中途換招的加碼
    stapler: 18,             // 釘書機釘嘴加的客訴
    stapleMuteMs: 5000,      // 釘書機物理靜音持續時間（毫秒）
    scanner: 12,             // 條碼雷射槍照眼睛加的客訴
    laserBlindMs: 4000,      // 條碼槍致盲持續時間（毫秒，期間偷錢／偷卡 0% 抓包）
    bloodAfterHits: 3,       // 同一位病人命中累積幾次開始濺血
    bloodMaxSplats: 8,       // 血花最多幾片
    bloodSpill: 20,          // 第一次濺血加的客訴
    bloodEnabled: true,      // 濺血總開關
    stealCatchBase: 0.1,     // 偷信用卡：病人平靜時被抓的機率
    stealCash100Base: 0.06,  // 偷 100 元鈔票基礎抓包率
    stealCash500Base: 0.18,  // 偷 500 元鈔票基礎抓包率
    stealCash1000Base: 0.35, // 偷 1000 元鈔票基礎抓包率
    stealCatchPerAnger: 0.25,// 怒氣每 1 點多加的被抓機率
    stealCatchMax: 0.9,      // 被抓機率上限
    stealAmountMin: 300,     // 偷一張信用卡最少私房錢
    stealAmountMax: 3000,    // 偷一張信用卡最多私房錢
    stealCaught: 30,         // 被抓加的客訴（只有 cost）
    autoLookUpOnFling: true, // 櫃台往上甩雜物／道具時自動抬頭看大臉爆頭
    snapNav: true,           // 惡搞模式啟用窄版面＋三段卡位切頁
    prankMaxShiftVw: 80,     // 惡搞模式 #world 寬 180vw，最大平移 80vw
    rudeTalk: 5,             // 惡質口氣按對話鈕加的客訴
    notorietyMax: 5,         // 窗口殺氣上限
    notorietyIntimidateAt: 3,// 殺氣達門檻，下一位愛盧病人進場發抖並降格
    lootDropEnabled: true,   // 愛盧／硬核奧客被物理打服交卡時手抖掉現金在櫃台
    liveDisputes: true,      // 第二批：三大糾紛真後果與反制開關
    familyDialMs: 6000,      // 打電話烙人倒數（毫秒），期間可釘嘴／球棒／砸物斷法
    familyTickMs: 4000,      // 家屬到場後每隔幾毫秒跳客訴與嘴砲
    familyTickComplaint: 5,  // 家屬到場後每次嘴砲加的客訴
    phoneViralMs: 4500,      // 直播開播滿幾毫秒進入「炎上中」
    phoneViralPenalty: 10,   // 直播炎上期間每次暴力攻擊額外加的客訴
    phoneActRelief: 15,      // 切客氣演戲反轉輿論倒扣的客訴
    securityWatchMs: 10000,  // 保全現場盯場時間（毫秒）
    securityWitnessPenalty: 15, // 保全盯場期間當面動手／偷竊額外加的客訴
    bribeCost: 1500,         // 塞錢買通保全金額
    bribeRelief: 25,         // 買通保全倒扣客訴
    bobaCost: 2000,          // 請督導喝手搖飲壓公文金額
    bobaRelief: 30,          // 請喝飲料倒扣客訴
    bobaMinComplaint: 30,    // 客訴達多少且私房錢夠才亮請喝飲料按鈕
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

  // ================================================================ 台詞（台灣藥局地獄嘴砲版，無 AI 味）
  const LINES = {
    pharm: {
      // 一組一起抽，避免吐槽和回答各自抽到不同話題。
      exchanges: {
        threat: [
          ['再鬧我叫保全來喔！', '叫啊！我要問他這裡有沒有別的窗口！'],
          ['保全大哥！這位想加演一場！', '我只是想領藥，怎麼連保全都要買票？'],
          ['要不要我按鈴請保全過來聽？', '按啊！正好缺個人幫我評評理！']
        ],
        taunt: [
          ['站這麼久，窗口要改登記在你名下嗎？', '改啊！先把你這個房客趕出去！'],
          ['後面都排到可以組棒球隊了，你還要站多久？', '那我排第一個，怎麼還不讓我上場？'],
          ['你這包藥沒救啦，健保不給付智商。', '那你這張嘴有自費消音的選項嗎？'],
          ['領藥還是走紅毯？要不要幫你拍照？', '拍啊！你名牌記得一起入鏡，我要附在客訴單上！'],
          ['你跟這個窗口感情很好齁？捨不得走？', '我跟我的藥感情比較好，快讓我們團圓啦！']
        ],
        slam: [
          ['（砰！）醒醒，這張桌子都比你有反應！', '桌子會回你喔？那你跟它講好了！'],
          ['（砰！）聽到沒？這叫窗口服務鈴！', '服務鈴是給我按的吧？你自己拍什麼啦！'],
          ['（砰！）桌子都震三下了！', '你那一下連我昨天的早餐都震出來了啦！']
        ],
        paper: [['紙團接好，裡面有後排的心聲！', '誰在紙團上寫「換下一位」？字還這麼大！']],
        eraser: [['橡皮擦借你，投訴單重寫！', '橡皮擦丟回來也沒用，我用原子筆寫的！']],
        box: [['空藥盒送你，裝一下你的耐心。', '難怪是空盒，我的耐心早就用完了！']],
        cap: [['筆蓋接好，你那支筆快乾了！', '筆蓋還我！投訴單還差你名字沒寫！']]
      },
      throwClutter: {
        blood_slip: [
          ['抽血單放藥局幹嘛？要我幫你抽喔？', '抽血單還我！我空腹八小時就等這張！'],
          ['抽血單退件，請往隔壁飛！', '抽血單飛過去了，我人還在這裡啊！']
        ],
        med_receipt: [
          ['繳費收據塞這裡幹嘛？當我要幫你報稅喔？', '報什麼稅啦！那張收據我要拿去請保險的！'],
          ['這張收據是給我對發票的嗎？', '收據又不會中獎！你把它揉成這樣我要怎麼報帳啦！']
        ],
        reg_ticket: [
          ['舊號碼牌留著集點喔？', '集滿十張號碼牌可以換一個正常的藥師嗎？'],
          ['這張過期號碼牌貼你額頭剛好。', '號碼牌貼這裡我自己哪看得到啦！']
        ],
        banknote: [
          ['鈔票拿好，這窗不收小費。', '誰要給你小費！我的鈔票都被你揉爛了啦！'],
          ['這張鈔票原路退回，免手續費。', '退錢就退錢，誰叫你拿鈔票甩我臉啦！']
        ],
        credit_card: [
          ['這張信用卡要刷分期還是買一送一？', '我信用卡都快刷爆了，你還想賣我什麼啦！'],
          ['信用卡退刷，感應一下你的額頭！', '感應機在櫃台！你把信用卡往我臉上刷幹嘛？！']
        ]
      },
      weapon: {
        fist: [
          ['這拳免掛號，現場直接叫號！', '幹！叫號用喊的就好，幹嘛用拳頭啦？！'],
          ['本窗口提供拳頭蓋章，請查收。', '章蓋在紙上啦！我這張臉哪裡像處方箋！']
        ],
        bat: [
          ['藥局棒球隊，第四棒上場！', '我又不是棒球！你那根球棒從哪冒出來的啦！'],
          ['來，這一球直接送上看台。', '看台在哪？我只看到球棒欸！']
        ],
        backscratcher: [
          ['搥背棒加值服務，免費敲兩下。', '搥背棒是敲背的！我頭頂有長背嗎？！'],
          ['叩叩叩，裡面聽起來空空的欸。', '你再敲一次，裡面就只剩回音了啦！']
        ],
        alcohol: [
          ['本窗口免費清消，酒精不用錢！', '咳咳！要清消你噴桌子啊！'],
          ['75% 酒精，這下夠清醒了吧？', '清醒到眼淚都出來了！酒精收起來啦！']
        ],
        alcoholCombo: [
          ['流血了還附消毒服務，夠周到吧？', '鼻血是你弄的，消毒也你來，整套都給你賺！'],
          ['酒精加碼，這次不收部分負擔！', '我寧可付錢！酒精噴到傷口超痛啦！']
        ],
        stapler: [
          ['幫你嘴角收個邊，防漏風。', '唔唔唔！（指著嘴角瘋狂搖頭）'],
          ['窗口靜音鍵，喀嚓！', '唔——！（指著釘書機，拚命比「復原」）']
        ],
        scanner: [
          ['嗶不出來欸，你這顆頭是不是過期條碼？', '條碼在紙上！你照得我眼前一片白啦！'],
          ['系統顯示查無腦部資料。', '你拿條碼槍掃我眼睛，當然查不到腦啊！']
        ]
      }
    },
    patient: {
      glassMiss: [
        '砸玻璃幹嘛啦，要拆醫院喔？！',
        '靠北嚇死我，你丟那麼歪還想打人喔？',
        '玻璃都快被你砸破了，你們醫院不管管喔？！'
      ],
      comply: [
        '好啦好啦！！都在這裡了，不要把藥丟掉啦！',
        '幹那麼兇幹嘛，我剛只是夾在皮夾裡啦，拿去！',
        '拿去拿去！下次我不來你這窗口了行不行！',
        '好可怕……都放桌上了，不要拿球棒出來拜託！',
        '我拿出來了啦，你把東西收回去喔！'
      ],
      flee: [
        '幹這家醫院藥師會打人！！我不領了！！',
        '救命啊！！藥師發瘋啦！！',
        '我不來了！！……明天換個窗口再來。',
        '算了這包藥不要吃了，保命要緊！！'
      ]
    },
    steal: [
      '這算精神賠償，健保點值那麼爛我自己補。',
      '今天撿藥還撿到一張信用卡，賺到了。',
      '放桌上都顧不好，留著也是被詐騙集團騙走，不如給我。',
      '領藥順便做公益，幫低薪藥師加個滷蛋。',
      '感謝乾爹，今天下班吃好一點。',
      '這不叫偷，這叫自費藥事服務費。'
    ],
    caught: [
      '欸手縮回去喔！！你剛剛是不是在背我後面那三碼？！',
      '靠北你偷我信用卡幹嘛，我這張早就刷爆了啦！！還我！！',
      '好膽在監視器下面摸我東西？！你們醫院欠薪欠成這樣喔？！',
      '欸！！我都看到你往白袍口袋塞了！！吐出來喔幹！！',
      '抓到了吧！！我的信用卡怎麼在你那裡？！'
    ],
    caughtCash: [
      '欸！！那張是我等下坐計程車的錢！！吐出來喔幹！！',
      '靠北連現金都摸？！你口袋裝那麼多鈔票是當提款機喔？！',
      '抓到了！！藥師在窗口偷抽病人現金！！快叫保全！！'
    ],
    dispute: [
      { kind: 'phone', title: '📱 領藥人掏出手機開直播' },
      { kind: 'family', title: '📞 領藥人打電話撂人' },
      { kind: 'security', title: '🛡️ 保全衝過來：「窗口發生什麼事？！」' }
    ],
    gameOver: [
      '今天客訴單印到碳粉夾沒墨，院長算了一下，換掉你比買碳粉便宜。',
      '院長室來電：「你的客訴單已經比今天的處方箋厚了，過來解釋一下。」'
    ],
    grade: {
      stash: ' 另外私房錢入袋，記得別讓會計室看到。',
      costHigh: '客訴差點破百，院長室茶已經泡好等你了。',
      costMid: '客訴單已經能裝訂成冊，督導在問封面要印誰的照片。',
      costLow: '今天客訴不多，督導總算能喝到熱咖啡。',
      chaosHigh: '今天這窗加演到大家忘記自己來領藥。',
      chaosMid: '後面那排開始問下一場幾點開演了。',
      chaosLow: '今天這一窗走短場路線，觀眾還在等安可。'
    }
  };

  // ================================================================ 臉部素材清單（往上看病人的臉 — A 方案台式惡搞漫畫風）
  const PRANK_FACES = [
    {
      code: 'f-elder',
      gender: 'F',
      elderly: true,
      fallback: true,
      images: {
        calm: 'img/faces/f-elder-calm.png',
        angry: 'img/faces/f-elder-angry.png',
        hit: 'img/faces/f-elder-hit.png',
        aggrieved: 'img/faces/f-elder-aggrieved.png',
        scared: 'img/faces/f-elder-scared.png'
      }
    },
    {
      code: 'm-elder',
      gender: 'M',
      elderly: true,
      fallback: true,
      images: {
        calm: 'img/faces/m-elder-calm.png'
      }
    },
    {
      code: 'm-adult',
      gender: 'M',
      elderly: false,
      fallback: true,
      images: {
        calm: 'img/faces/m-adult-calm.png',
        angry: 'img/faces/m-adult-angry.png'
      }
    },
    {
      code: 'f-adult',
      gender: 'F',
      elderly: false,
      fallback: true,
      images: {
        calm: 'img/faces/f-adult-calm.png'
      }
    }
  ];
  const NPC_PORTRAITS = {
    family: 'img/faces/npc-family.png',
    security: 'img/faces/npc-security.png'
  };
  const FACE_EXPRS = ['calm', 'angry', 'hit', 'bleeding', 'aggrieved', 'scared'];
  const HIT_FACE_MS = 450;

  const C = PRANK_CONFIG;
  const STORAGE_KEY = 'pharmacyPrankMode';

  // ================================================================ 道具與五把武器定義
  const ITEMS = [
    { id: 'paper', name: '紙團', soft: true, svg: '<svg viewBox="0 0 32 32"><path d="M16 4l5 2 6 5-1 7 3 5-5 5-7 1-6-3-5-5 1-7 4-6z" fill="#f3f0e6" stroke="#8c8672" stroke-width="1.6" stroke-linejoin="round"/><path d="M11 12l6 3-3 5M20 10l-2 6 6 2" fill="none" stroke="#a9a38c" stroke-width="1.2"/></svg>' },
    { id: 'eraser', name: '橡皮擦', soft: false, svg: '<svg viewBox="0 0 32 32"><rect x="3" y="10" width="26" height="13" rx="3" fill="#f4a7b2" stroke="#9c4b58" stroke-width="1.6"/><rect x="3" y="10" width="11" height="13" rx="3" fill="#6fa8dc" stroke="#3c6e9f" stroke-width="1.6"/></svg>' },
    { id: 'box', name: '空藥盒', soft: false, svg: '<svg viewBox="0 0 32 32"><path d="M4 11l12-6 12 6v14l-12 5-12-5z" fill="#e8f5ee" stroke="#2c7a5a" stroke-width="1.6" stroke-linejoin="round"/><path d="M4 11l12 5 12-5M16 16v14" fill="none" stroke="#2c7a5a" stroke-width="1.4"/><rect x="18" y="19" width="7" height="3" fill="#2c7a5a"/></svg>' },
    { id: 'cap', name: '筆蓋', soft: false, svg: '<svg viewBox="0 0 32 32"><g transform="rotate(-35 16 16)"><rect x="12" y="3" width="8" height="26" rx="4" fill="#3f6fb5" stroke="#233f6b" stroke-width="1.6"/><rect x="12" y="20" width="8" height="4" fill="#233f6b"/></g></svg>' }
  ];

  const WEAPONS = [
    {
      id: 'fist', name: '徒手', key: '1',
      svg: '<svg viewBox="0 0 32 32"><rect x="7" y="11" width="18" height="14" rx="5" fill="#f4c29f" stroke="#7a4b2a" stroke-width="1.8"/><path d="M11 11v5M16 11v5M21 11v5" stroke="#7a4b2a" stroke-width="1.6" stroke-linecap="round"/></svg>'
    },
    {
      id: 'bat', name: '球棒', key: '2',
      svg: '<svg viewBox="0 0 32 32"><g transform="rotate(-42 16 16)"><path d="M14 29 L14 19 L12 4 Q16 1 20 4 L18 19 L18 29 Z" fill="#d9dfe4" stroke="#3b4852" stroke-width="1.6"/><rect x="13" y="25" width="6" height="4" rx="1" fill="#2b2b2b"/></g></svg>'
    },
    {
      id: 'backscratcher', name: '搥背棒', key: '3',
      svg: '<svg viewBox="0 0 32 32"><g transform="rotate(-38 16 16)"><rect x="14" y="10" width="4" height="20" rx="2" fill="#c98e4c" stroke="#6e441b" stroke-width="1.5"/><ellipse cx="16" cy="8" rx="7" ry="4.5" fill="#a8632b" stroke="#5e3210" stroke-width="1.6"/></g></svg>'
    },
    {
      id: 'alcohol', name: '75%酒精', key: '4',
      svg: '<svg viewBox="0 0 32 32"><path d="M12 12 L20 12 L22 28 L10 28 Z" fill="#dff6ff" stroke="#2d7c9c" stroke-width="1.6" stroke-linejoin="round"/><rect x="13" y="7" width="6" height="5" fill="#2d7c9c"/><path d="M11 7 L23 7 L25 9" stroke="#1e536b" stroke-width="2" fill="none" stroke-linecap="round"/><text x="16" y="23" text-anchor="middle" font-size="7" font-weight="900" fill="#1e536b">75%</text></svg>'
    },
    {
      id: 'stapler', name: '釘書機', key: '5',
      svg: '<svg viewBox="0 0 32 32"><path d="M4 22 L28 22 L28 26 L4 26 Z" fill="#637078" stroke="#222a2e" stroke-width="1.5"/><path d="M5 17 L25 11 L28 19 L6 22 Z" fill="#c6372f" stroke="#5e1612" stroke-width="1.5" stroke-linejoin="round"/></svg>'
    },
    {
      id: 'scanner', name: '條碼槍', key: '6',
      svg: '<svg viewBox="0 0 32 32"><path d="M6 10 L22 8 L25 15 L14 17 L12 27 L7 26 L9 17 L5 15 Z" fill="#3a4a52" stroke="#182126" stroke-width="1.5" stroke-linejoin="round"/><line x1="25" y1="11" x2="31" y2="10" stroke="#ff2626" stroke-width="2.6" stroke-linecap="round"/></svg>'
    }
  ];

  // ================================================================ 005 因果纏鬥：惡質按鈕、異常弱點與專屬劇本
  const RUDE_DLG_LABELS = {
    ask_nhi: '健保卡交出來，不要裝死',
    reject_credit: '拿信用卡領藥，刷分期喔？',
    mismatch_nhi: '拿別人的卡冒領喔？換本人',
    ask_refill_slip: '今天號碼單藏哪？拿出來',
    ask_missing_rx: '慢箋藏屁股裡喔？交出來',
    wrong_window_b: '字不會看喔？滾去 B 窗',
    reconfirm_dob: '連生日都背錯，重報一次',
    not_called: '突發性眼盲喔？回去等叫號'
  };

  const PERSONA_META = {
    cooperative: { label: '😇 好說話', cls: 'p-coop', resolve: 1 },
    stubborn: { label: '😒 愛盧小', cls: 'p-stubborn', resolve: 2 },
    karen: { label: '🤬 硬核奧客', cls: 'p-karen', resolve: 3 }
  };

  const ISSUE_META = {
    not_called: {
      follow: {
        slam: '再拍桌也不會跳號啦！我等就是了！',
        threat: '保全也不能幫我叫號，我知道啦！',
        taunt: '叫號燈我盯著啦，你先喘口氣！'
      },
      yield: '還沒叫到我的號碼，我等你叫。',
      label: '未到號插隊',
      weak: ['slam', 'bat', 'throw', 'rude'],
      rudePharm: [
        '號碼還沒亮就衝過來，你要領藥還是搶頭香？回去等！',
        '燈號才叫到前面而已你擠來幹嘛？字不會看還是眼睛長頭頂？'
      ],
      politeResist: [
        '才差幾號而已，先幫我拿一下會死喔？我站這邊等！',
        '藥都已經包好了吧？幹嘛那麼死板，我趕時間啦！'
      ],
      rudeResist: [
        '號碼我有看啦！才差幾號而已我今天偏站這不走，有種叫到我啊！',
        '你兇三小！！我繳健保費的耶，先拿給我會少一塊肉喔？！'
      ],
      surrender: [
        '好啦幹我去旁邊等！！神經病藥局，領個藥差點沒命！！',
        '好啦好啦！我退回去候藥區等叫號總行了吧！！'
      ]
    },
    wrong_window_b: {
      follow: {
        slam: '桌子都快震到 B 窗了，我看見了啦！',
        threat: '不用保全帶路，B 窗就在隔壁嘛！',
        taunt: 'A 和 B 我分得清楚了，別再考我英文！'
      },
      yield: 'B 窗在隔壁對吧？',
      label: '排錯 B 窗',
      weak: ['slam', 'throw', 'bat', 'rude'],
      rudePharm: [
        '上面寫 B 窗口你是瞎了喔？這裡 A 窗，滾去隔壁排！',
        'B 跟 A 分不出來，國小英文是體育老師教的喔？去隔壁！'
      ],
      politeResist: [
        '那邊排那麼長，你這邊順便幫我拿一下不行喔？都是同一家醫院欸！',
        '蛤我排這裡排很久了耶，你走兩步去隔壁幫我拿過來啦！'
      ],
      rudeResist: [
        '我不去！！我腳很痠你叫我重排是把我當猴耍喔？！我今天死都不動！！',
        '我排到腿軟還要重排？！你們醫院動線那麼爛怪我喔？！'
      ],
      surrender: [
        '靠北好啦我去 B 窗！！這窗口藥師是流氓是不是！！',
        '好啦！我現在馬上滾去隔壁 B 窗！！'
      ]
    },
    reject_credit: {
      follow: {
        slam: '你再拍桌，我又會抽成信用卡啦！',
        threat: '保全也要看我的健保卡喔？我在找了！',
        taunt: '信用卡先收起來，健保卡到底卡在哪一層啦！'
      },
      yield: '信用卡我收好，先讓我翻一下健保卡啦！', done: '換健保卡了啦！',
      label: '拿信用卡裝傻',
      weak: ['throw_credit', 'threat', 'bat', 'rude'],
      rudePharm: [
        '拿信用卡領藥，你要刷分期還是集紅利點數？換健保卡！',
        '這張刷不出來你的智商啦，把健保卡掏出來！'
      ],
      politeResist: [
        '啊皮夾太多張懶得找啦，名字都一樣你直接看信用卡不行喔？',
        '我剛剛批價刷完順手放的啦，電腦查一下資料不會喔？'
      ],
      rudeResist: [
        '兇屁喔！！一張卡而已在那邊靠北靠母，我偏慢慢找看你能怎樣！！',
        '我這張御璽卡有機場接送，你們這邊連領藥都不行？！'
      ],
      surrender: [
        '好啦好啦，這張才是健保卡啦！剛才那張當我沒拿！',
        '拿去拿去！！健保卡放桌上了，放過我的信用卡拜託！！'
      ]
    },
    ask_nhi: {
      follow: {
        slam: '桌子一震，健保卡差點掉進包包夾層！',
        threat: '別叫保全來翻包包，健保卡我自己找！',
        taunt: '健保卡有帶啦！快被你唸到忘記放哪了！'
      },
      yield: '健保卡我找，別催啦！', done: '健保卡給你！',
      label: '沒交健保卡',
      weak: ['threat', 'stapler', 'bat', 'rude'],
      rudePharm: [
        '健保卡交出來不要裝死，還是要我用通靈幫你核對？',
        '手伸進包包掏出來，站在這裡發呆健保卡不會自己長腳！'
      ],
      politeResist: [
        '我剛剛掛號就過過卡了，幹嘛領藥還要再看一次？很煩欸！',
        '電腦不是都連線了嗎？一定要我翻包包找半天喔？'
      ],
      rudeResist: [
        '就說電腦裡有資料了你是在刁難三小？！沒帶健保卡就不能領喔？！',
        '健保卡在包包最底下！我包包很亂不想翻啦，先給我藥會死喔？！'
      ],
      surrender: [
        '好啦好啦！！健保卡在這裡！！卡套記得還我！！',
        '掏出來了啦！！健保卡放桌上了啦！'
      ]
    },
    mismatch_nhi: {
      follow: {
        slam: '你再拍桌，兩張健保卡又要混在一起了！',
        threat: '保全也認不得我家人啊，我自己找本人的卡！',
        taunt: '我有看名字啦！本人的卡在另一格！'
      },
      yield: '我找本人的健保卡，先別瞪我！', done: '這張才是本人的卡！',
      label: '拿家人健保卡',
      weak: ['threat', 'stapler', 'bat', 'rude'],
      rudePharm: [
        '拿別人的卡冒領喔？上面三個字跟你處方箋哪裡長一樣？換本人！',
        '你拿錯張了啦！本人健保卡拿出來！'
      ],
      politeResist: [
        '都同一家人姓都一樣，通融一下領個藥有什麼關係啦！',
        '啊就拿到家人的卡嘛，順便幫領還要帶兩張卡喔？'
      ],
      rudeResist: [
        '靠北全家健保費都我繳的，拿這張領一下會違法喔？！少囉唆！！',
        '你懷疑我冒領喔？！打我啊我就是不想翻另一張！！'
      ],
      surrender: [
        '好啦幹這張才是本人的！！拿去核對啦！！',
        '靠北兇成這樣，換正確那張給你了行不行！！'
      ]
    },
    ask_missing_rx: {
      follow: {
        slam: '桌子拍小力點，慢箋正本會飛走！',
        threat: '保全知道我慢箋夾哪頁嗎？等我翻啦！',
        taunt: '慢箋正本在資料夾裡，你唸一次我就翻錯一頁！'
      },
      yield: '我找慢箋正本，給我兩秒！', done: '慢箋正本在這！',
      label: '偷藏慢箋',
      weak: ['threat', 'stapler', 'bat', 'rude'],
      rudePharm: [
        '慢箋藏屁股裡喔？沒正本蓋章你是想領空氣喔？交出來！',
        '只給號碼單裝什麼傻？連續處方箋正本攤出來！'
      ],
      politeResist: [
        '上次別家藥局看號碼單就直接給我了，就你規矩最多！',
        '慢箋收在資料夾最裡面很難拿欸，直接刷電腦不行喔？'
      ],
      rudeResist: [
        '就跟你說上次不用拿出來！！你是不是故意找碴拖我時間？！',
        '正本折到口袋裡了啦！慢箋我折得好好的不想拿出來啦！！'
      ],
      surrender: [
        '好啦慢箋拿出來了！！給你蓋章啦！',
        '放桌上了啦！！蓋完快點給我藥我要回家！！'
      ]
    },
    ask_refill_slip: {
      follow: {
        slam: '別拍啦！號碼單那麼小張，震飛了你幫我撿喔！',
        threat: '叫保全也不能補印號碼單，我再翻一下！',
        taunt: '號碼單一定在口袋裡，我這件外套有六個口袋！'
      },
      yield: '今天的號碼單我再找找！', done: '今天的號碼單給你！',
      label: '沒給本次號碼單',
      weak: ['threat', 'slam', 'bat', 'rude'],
      rudePharm: [
        '今天報到的號碼單藏哪裡了？交出來，不要考我猜號碼！',
        '只給舊慢箋我哪知道你今天幾號？號碼牌拿出來！'
      ],
      politeResist: [
        '我剛剛去報到機刷過卡了啊，號碼應該在你們電腦裡吧？',
        '那張小紙片塞在口袋最深處啦，一定要看喔？'
      ],
      rudeResist: [
        '幹一張號碼單也要找半天，你們醫院系統這麼爛怪我喔？！',
        '不要催啦！！兇三小我慢慢掏不行喔？！'
      ],
      surrender: [
        '找到了啦！！今天的號碼單在這裡，不要再兇了！！',
        '拿去拿去！！塞在口袋揉爛的號碼單給你！！'
      ]
    },
    reconfirm_dob: {
      follow: {
        slam: '你拍桌那一下，我連自己的生日都忘了！',
        threat: '叫保全來也不能替我報生日吧？',
        taunt: '生日讓我看著卡唸，這次你先別插嘴！'
      },
      yield: '生日我再核對一次啦！', done: '生日我重新確認了！',
      label: '報錯生日',
      weak: ['slam', 'threat', 'bat', 'rude'],
      rudePharm: [
        '連生日都報錯，你是來冒領還是失智提前報到？重報！',
        '跟電腦對不起來啦，看清楚健保卡再講一遍！'
      ],
      politeResist: [
        '我哪有記錯！就是那一天啦，是你們醫院建檔建錯吧！',
        '差一兩年而已差不多啦，名字對了就快給我藥！'
      ],
      rudeResist: [
        '幹你質疑我連生日都不會背？！我講的才對啦你們電腦爛！！',
        '兇屁喔！！差幾天而已你是在審問犯人喔？！'
      ],
      surrender: [
        '靠北好啦我看一下卡…對不起是我背錯，這才是真的生日啦！！',
        '好了啦我重新確認過了，是我報錯生日啦！'
      ]
    }
  };

  const INTIMIDATED_OPENS = [
    '藥、藥師，剛剛後面的人都在看這一窗耶。',
    '（發抖）我先聲明，我今天沒有要跟你吵喔。',
    '藥師辛苦了！我不敢吵，要什麼證件你說一聲我馬上雙手奉上！'
  ];
  const EMBOLDENED_OPENS = [
    '聽說這窗口藥師脾氣超好喔？先幫我插隊處理一下啦！',
    '剛看你對前面那個那麼客氣，我趕時間，通融一下直接給我藥啦！'
  ];

  // 第二批：三大糾紛即時彈幕與 NPC 台詞
  const DANMAKU_NORMAL = [
    '卡一個置板凳',
    '嘴砲醫院日常笑死',
    '記者快來抄，標題我都想好了',
    '藥師壓力太大了吧哈哈',
    '這家領藥本來就要等超久',
    '看起來好兇喔不敢去這間',
    '有人知道這幾號窗口嗎？朝聖',
    '這奧客聲音好吵喔'
  ];
  const DANMAKU_VIRAL = [
    '🔥 炎上啦！聊天室刷太快了！',
    '🔥 已經轉貼到爆料社團了！',
    '🔥 院長出來面對！！',
    '🔥 這段剪起來絕對上今晚新聞！'
  ];
  const DANMAKU_PRO_PHARM = [
    '風向大逆轉！奧客自己在發瘋吧',
    '藥師講話超客氣的啊，直播主在鬧三小',
    '已檢舉造謠直播主，藥師辛苦了',
    '拍拍藥師，遇到神經病好可憐',
    '笑死公審翻車現場，關播吧阿伯'
  ];
  const FAMILY_NPC_SVG =
    '<svg viewBox="0 0 80 80" aria-hidden="true">' +
    '<circle cx="40" cy="40" r="24" fill="#e8b892" stroke="#5a3822" stroke-width="2"/>' +
    '<path d="M18 32 Q40 12 62 32 L60 22 Q40 6 20 22 Z" fill="#1e1e1e"/>' +
    '<rect x="20" y="33" width="17" height="10" rx="2" fill="#111" stroke="#444" stroke-width="1.5"/>' +
    '<rect x="43" y="33" width="17" height="10" rx="2" fill="#111" stroke="#444" stroke-width="1.5"/>' +
    '<line x1="37" y1="37" x2="43" y2="37" stroke="#111" stroke-width="2"/>' +
    '<path d="M22 29 L36 33 M58 29 L44 33" stroke="#1a1a1a" stroke-width="3.5" stroke-linecap="round"/>' +
    '<path d="M30 55 Q40 48 50 55" stroke="#6b1d18" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<path d="M16 74 Q40 58 64 74 Z" fill="#2b2b2b"/>' +
    '</svg>';
  const SECURITY_NPC_SVG =
    '<svg viewBox="0 0 80 80" aria-hidden="true">' +
    '<circle cx="40" cy="42" r="22" fill="#f0c8a4" stroke="#6a4830" stroke-width="2"/>' +
    '<path d="M16 30 Q40 14 64 30 L62 24 Q40 12 18 24 Z" fill="#1b3a5c" stroke="#0d2238" stroke-width="1.5"/>' +
    '<rect x="20" y="27" width="40" height="6" rx="2" fill="#0d2238"/>' +
    '<circle cx="40" cy="22" r="4" fill="#f2d16b"/>' +
    '<circle cx="32" cy="40" r="2.5" fill="#1c1c1c"/><circle cx="48" cy="40" r="2.5" fill="#1c1c1c"/>' +
    '<path d="M26 35 L36 36 M54 35 L44 36" stroke="#222" stroke-width="2.2" stroke-linecap="round"/>' +
    '<line x1="33" y1="52" x2="47" y2="52" stroke="#5a3822" stroke-width="2.4" stroke-linecap="round"/>' +
    '<path d="M16 76 Q40 60 64 76 Z" fill="#1f4975"/>' +
    '</svg>';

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
  function isMutedNow() { return prankNow() < cur.muteUntil; }
  function isBlindedNow() { return prankNow() < cur.blindUntil; }

  let clockValue = 0;
  let clockWall = Date.now();
  let clockRunning = false;
  let pauseObserver = null;
  let disputeHudKey = '';
  let eventCues = [];
  function prankNow() {
    const wall = Date.now();
    if (clockRunning) clockValue += Math.max(0, wall - clockWall);
    clockWall = wall;
    const st = S();
    clockRunning = !!(st && st.started && !st.paused && !st.finished && !modalOpen());
    return clockValue;
  }
  function queueEventCue(delay, callback) {
    eventCues.push({ at: prankNow() + delay, patient: cur, callback });
  }
  function tickEventCues() {
    if (!playable()) return;
    const now = prankNow();
    const due = eventCues.filter((cue) => cue.at <= now);
    eventCues = eventCues.filter((cue) => cue.at > now);
    due.forEach((cue) => {
      if (cue.patient === cur && cur.key === visitKey() && playable()) cue.callback();
    });
  }

  // ================================================================ 本輪統計與目前病人
  const Story = global.PharmacyStory;
  let R = freshRun();
  let cur = freshPatient(null);
  let selectedWeapon = 'fist';
  let stance = 'polite'; // 'polite'（客氣） | 'rude'（惡質）
  let notoriety = 0;     // 窗口殺氣（跨訪客群眾傳染 0..5）
  let comboCount = 0;
  let lastComboTime = 0;
  const origDlgText = new WeakMap();

  function freshRun() {
    return {
      throws: 0, punches: 0, threats: 0, taunts: 0, slams: 0,
      disputes: 0, bloodPatients: 0, fled: 0,
      steals: 0, stealCash: 0, caught: 0, stash: 0,
      combos: 0, politeActs: 0, rudeActs: 0, brokenCount: 0, lootDrops: 0,
      disputesCountered: 0, bribes: 0,
      complaint: 0, over: false, crowdWins: 0, tips: 0, echo: '',
      weaponHits: { fist: 0, bat: 0, backscratcher: 0, alcohol: 0, stapler: 0, scanner: 0 }
    };
  }
  function freshPatient(key) {
    return {
      key, hits: 0, anger: 0, disputed: false, blooded: false,
      splats: 0, upSplats: 0, muteUntil: 0, blindUntil: 0,
      persona: 'cooperative', resolve: 0, maxResolve: 0,
      broken: false, droppedLoot: false, intimidated: false, emboldened: false,
      activeDispute: null, story: Story.fresh(), issueKey: null, comboCheered: false, storyDrop: false
    };
  }

  // 偵測目前病人當下最高優先異常（因果綁定核心）
  function activeIssue() {
    const s = S();
    if (!s || !s.currentVisit || !s.session) return null;
    const activeA = G().getActiveARxStates ? G().getActiveARxStates() : [];
    const activeB = G().getActiveBRxStates ? G().getActiveBRxStates() : [];
    if (activeA.some((rs) => rs.rx.queueNum > s.calledMax)) return 'not_called';
    if (activeB.length > 0) return 'wrong_window_b';
    const owners = Object.values(s.session.ownerStates || {});
    if (owners.some((o) => o.cardState === 'credit_card')) return 'reject_credit';
    if (owners.some((o) => o.cardState === 'missing')) return 'ask_nhi';
    if (owners.some((o) => o.cardState === 'mismatch')) return 'mismatch_nhi';
    const activeAll = G().getActiveRxStates ? G().getActiveRxStates() : [];
    if (activeAll.some((rs) => rs.missingRx)) return 'ask_missing_rx';
    if (activeAll.some((rs) => rs.rx.isRefill23 && rs.refillSlipState === 'need_ask')) return 'ask_refill_slip';
    if (Object.values(s.session.rxStates || {}).some((rs) => rs.dobAsked && rs.rx.wrongBirthdayFirst && !rs.dobReconfirmed)) return 'reconfirm_dob';
    return null;
  }

  function isActionValidNow(action) {
    const s = S();
    if (!s || !s.currentVisit || !s.session) return false;
    const owners = Object.values(s.session.ownerStates || {});
    const activeA = G().getActiveARxStates ? G().getActiveARxStates() : [];
    const activeB = G().getActiveBRxStates ? G().getActiveBRxStates() : [];
    const activeAll = G().getActiveRxStates ? G().getActiveRxStates() : [];
    if (action === 'ask_nhi') return owners.some((o) => o.cardState === 'missing');
    if (action === 'reject_credit') return owners.some((o) => o.cardState === 'credit_card');
    if (action === 'mismatch_nhi') return owners.some((o) => o.cardState === 'mismatch');
    if (action === 'ask_refill_slip') return activeAll.some((rs) => rs.rx.isRefill23 && rs.refillSlipState === 'need_ask');
    if (action === 'ask_missing_rx') return activeAll.some((rs) => rs.missingRx);
    if (action === 'wrong_window_b') return activeB.length > 0;
    if (action === 'reconfirm_dob') return Object.values(s.session.rxStates || {}).some((rs) => rs.dobAsked && rs.rx.wrongBirthdayFirst && !rs.dobReconfirmed);
    if (action === 'not_called') return activeA.some((rs) => rs.rx.queueNum > s.calledMax);
    return false;
  }

  function addNotoriety(n) {
    notoriety = Math.max(0, Math.min(C.notorietyMax, notoriety + n));
  }

  function rollPersonaForPatient() {
    const r = Math.random();
    let p = r < 0.4 ? 'cooperative' : (r < 0.75 ? 'stubborn' : 'karen');
    let intimidated = false;
    let emboldened = false;
    // Ambition 廣度：窗口殺氣高時，後面排隊目睹血案的奧客自動降格發抖
    if (notoriety >= C.notorietyIntimidateAt) {
      intimidated = true;
      if (p === 'stubborn') p = 'cooperative';
      else if (p === 'karen') p = 'stubborn';
    } else if (notoriety === 0 && R.politeActs >= 2 && p === 'karen') {
      emboldened = true;
    }
    setPersona(p, { intimidated, emboldened });
  }

  function setPersona(p, opts) {
    const meta = PERSONA_META[p] || PERSONA_META.cooperative;
    const o = opts || {};
    cur.persona = p;
    cur.maxResolve = meta.resolve;
    cur.issueKey = activeIssue();
    cur.resolve = cur.issueKey ? meta.resolve : 0;
    cur.broken = false;
    cur.intimidated = !!o.intimidated;
    cur.emboldened = !!o.emboldened;
    renderPersonaUI();
  }

  function ensureResolveForIssue() {
    const iss = activeIssue();
    if (iss !== cur.issueKey) {
      cur.issueKey = iss;
      if (iss) cur.broken = false;
      cur.resolve = iss ? cur.maxResolve : 0;
    }
    if (!iss) { cur.resolve = 0; return null; }
    if (!cur.broken && cur.resolve === 0 && cur.maxResolve > 0) {
      cur.resolve = cur.maxResolve;
    }
    return iss;
  }

  function renderPersonaUI() {
    const chip = $('prank-persona-chip');
    const upBar = $('prank-up-persona');
    const ok = playable();
    if (!ok) {
      if (chip) chip.classList.add('hidden');
      if (upBar) upBar.classList.add('hidden');
      return;
    }
    const iss = ensureResolveForIssue();
    const meta = PERSONA_META[cur.persona] || PERSONA_META.cooperative;
    const cls = cur.broken ? 'p-broken' : meta.cls;
    let pips = '';
    if (iss && cur.maxResolve > 0) {
      for (let i = 0; i < cur.maxResolve; i++) {
        pips += `<span class="prank-pip${i < cur.resolve ? ' filled' : ''}"></span>`;
      }
    }
    const issueHtml = iss ? `<span class="prank-up-issue">${ISSUE_META[iss].label}</span>` : '';
    const notoHtml = notoriety >= C.notorietyIntimidateAt ? `<span class="prank-notoriety-tag">🔥 殺氣 ${notoriety}</span>` : '';
    const stateLabel = cur.broken ? '🏳️ 已屈服' : (cur.intimidated ? '😨 嚇到發抖' : meta.label);
    for (const btn of document.querySelectorAll('#dialogue-bar .dlg-btn')) {
      btn.classList.toggle('prank-ready', !!iss && cur.broken && btn.dataset.action === iss);
    }

    if (chip) {
      chip.className = `prank-persona-chip ${cls}`;
      chip.innerHTML = `<span>${stateLabel}</span>` +
        (iss ? `<span class="prank-resolve-pips" title="臉皮頑固值">${pips}</span>` : '') +
        notoHtml;
    }
    if (upBar) {
      upBar.className = `prank-up-persona ${cls}`;
      upBar.innerHTML = `<span>${stateLabel}</span>${issueHtml}` +
        (iss ? `<span class="prank-resolve-pips">${pips}</span><span>${cur.resolve}/${cur.maxResolve}</span>` : '') +
        notoHtml;
    }
  }

  function applyStanceUI() {
    const rude = stance === 'rude';
    document.body.classList.toggle('prank-rude', rude);
    ['prank-stance-btn', 'prank-up-stance-btn'].forEach((id) => {
      const b = $(id);
      if (!b) return;
      b.classList.toggle('is-rude', rude);
      b.textContent = rude ? '😈 惡質藥師' : '😇 客氣藥師';
    });
    document.querySelectorAll('#dialogue-bar .dlg-btn').forEach((b) => {
      if (!origDlgText.has(b)) origDlgText.set(b, b.textContent);
      const act = b.dataset.action;
      b.textContent = rude && RUDE_DLG_LABELS[act] ? RUDE_DLG_LABELS[act] : origDlgText.get(b);
    });
  }
  function setStance(next) {
    stance = next === 'rude' ? 'rude' : 'polite';
    applyStanceUI();
  }
  function restoreDlgLabels() {
    document.body.classList.remove('prank-rude');
    document.querySelectorAll('#dialogue-bar .dlg-btn').forEach((b) => {
      if (origDlgText.has(b)) b.textContent = origDlgText.get(b);
    });
  }

  // 在同一次點擊的冒泡階段接續原本的補件結果，避免延後的句子蓋掉下一招。
  const dialogueTurns = new WeakMap();
  function onDialogueResult(ev) {
    const turn = dialogueTurns.get(ev);
    if (!turn) return;
    const { patient, action, valid, rude, missingDob, cardGone } = turn;
    if (!playable() || cur !== patient || visitKey() !== patient.key) { checkOver(); return; }
    if (rude) pharmSay(RUDE_DLG_LABELS[action]);
    // 正常流程已填入生日、單據種類、分窗結果。保留這些具體資訊。
    const cards = Object.values(S().session.ownerStates).map(o => o.cardState);
    if (missingDob) patientSay('你還沒問我生日，就知道我報錯了喔？');
    else if (!valid && action === 'ask_nhi' && cards.includes('credit_card')) {
      patientSay('我剛才有拿卡啊！蛤？你說那張信用卡不算喔？');
    } else if (!valid && action === 'ask_nhi' && cards.includes('mismatch')) {
      patientSay('健保卡有拿啊！等等，你是說上面的名字對不起來？');
    } else if (!valid && ['reject_credit', 'mismatch_nhi'].includes(action) && cards.every(c => c === 'missing')) {
      patientSay('我的卡還在包包裡，你隔著包包也看得出來喔？！');
    } else if (cardGone && valid) patientSay('信用卡剛剛還在你手上欸！算了，這張才是健保卡。');
    else if (isMutedNow()) patientSay($('bubble-patient-text').textContent);
    if (rude && valid && !cardGone) {
      checkDispute(false);
      checkOver();
    }
  }

  function onDialogueCapture(ev) {
    if (mode() === 'off' || !playable()) return;
    const btn = ev.target && ev.target.closest ? ev.target.closest('.dlg-btn') : null;
    if (!btn || btn.disabled) return;
    const action = btn.dataset.action;
    // 讓原有流程處理補件與委屈框，再用惡搞版口氣接話。
    const patient = cur;
    const valid = isActionValidNow(action);
    const missingDob = action === 'reconfirm_dob' && !Object.values(S().session.rxStates).some(rs => rs.dobAsked);
    const cardGone = action === 'reject_credit' && !document.querySelector('#documents-layer [data-doc-type="credit_card"]');
    dialogueTurns.set(ev, { patient, action, valid, rude: stance === 'rude', missingDob, cardGone });
    if (!valid) return;

    // 若已偷走信用卡，讓「這是信用卡」照常直接換健保卡（不卡關且相容既有測試）
    if (cardGone) return;

    ensureResolveForIssue();
    const meta = ISSUE_META[action];
    if (stance === 'polite') {
      R.politeActs++;
      addNotoriety(-1);
      if (cur.resolve > 1) {
        ev.stopPropagation();
        ev.preventDefault();
        cur.resolve--;
        sfx('playClick');
        pharmSay(`不好意思，麻煩配合一下（${origDlgText.get(btn) || btn.textContent}）。`);
        patientSay(meta ? pick(meta.politeResist) : '等一下啦急什麼！');
        renderPersonaUI();
        showComboBadge(ev.clientX || 480, ev.clientY || 220, '😒 還在盧…（再催或按 Tab 切惡質）');
      } else {
        cur.resolve = 0;
        cur.broken = true;
        renderPersonaUI();
      }
    } else {
      // 惡質藥師口氣：加少許客訴、提殺氣、重扣 2 點頑固值
      R.rudeActs++;
      addNotoriety(1);
      cur.anger += C.angerPerAction;
      setAngry();
      addComplaint(C.rudeTalk);
      const nextRes = Math.max(0, cur.resolve - 2);
      if (nextRes > 0) {
        ev.stopPropagation();
        ev.preventDefault();
        cur.resolve = nextRes;
        sfx('playError');
        shakeAvatar(false);
        pharmSay(meta ? pick(meta.rudePharm) : '快點配合不要拖時間！');
        patientSay(meta ? pick(meta.rudeResist) : '靠北你兇屁喔！！');
        renderPersonaUI();
        showComboBadge(ev.clientX || 480, ev.clientY || 220, '😈 惡質壓制 -2！奧客反嗆！');
        checkDispute(false);
        checkOver();
      } else {
        // 放行給 game.js 正式解決該異常，由 onDialogueResult 接回這次的對話。
        cur.resolve = 0;
        cur.broken = true;
        renderPersonaUI();
      }
    }
  }

  // 物理／惡搞動作推進「當前異常」的因果結果
  function applyCausalPressure(source, reaction = '') {
    const iss = ensureResolveForIssue();
    if (!iss) {
      if (reaction) patientSay(reaction);
      return { issue: null, handledOutcome: false };
    }
    const meta = ISSUE_META[iss];
    const weak = !!(meta && meta.weak.includes(source));
    let dmg = weak ? 2 : 1;
    if (source === 'throw_credit' && iss === 'reject_credit') dmg = 3; // 信用卡甩臉一擊破防！
    if (source === 'bat') dmg = 3;
    if (cur.hits >= C.bloodAfterHits) dmg = Math.max(dmg, 3); // 已經打到噴血還敢盧？直接破防

    const prev = cur.resolve;
    cur.resolve = Math.max(0, cur.resolve - dmg);
    const broke = prev > 0 && cur.resolve === 0;
    if (weak) {
      const r = targetRect();
      showComboBadge(r.left + r.width / 2, r.top + 18, `💥 弱點破防（${meta.label}）！`);
    }

    let handledOutcome = false;
    let reply = reaction;
    if (broke) {
      cur.broken = true;
      R.brokenCount++;
      addNotoriety(cur.maxResolve >= 2 ? 2 : 1);
      if (isCost()) {
        if (iss === 'not_called' || iss === 'wrong_window_b') {
          const line = fill(pick(meta.surrender));
          const leavingVisual = S().currentVisit ? S().currentVisit.visual : null;
          const leavingBlood = cur.blooded;
          if (iss === 'wrong_window_b' && G().prankReturnMixedB()) {
            handledOutcome = true;
            reply += 'B 窗這張我收回去，A 的拜託你！';
          } else if (G().prankScareOff()) {
            R.fled++;
            handledOutcome = true;
            showLeaving(leavingVisual, leavingBlood);
            sync();
            showBanner(`💨 ${meta.label}的領藥人被嚇跑了！`, line);
            reply = '';
          }
        } else {
          const fixed = G().prankResolveAnomalies();
          if (fixed > 0) {
            handledOutcome = true;
            reply += reaction ? meta.done : pick(meta.surrender);
            // Ambition 戰利品：原頑固值 >= 2 的愛盧／硬核奧客被物理打服，手抖掉一張現金在櫃台
            if (C.lootDropEnabled && cur.maxResolve >= 2 && !cur.droppedLoot && G().prankSpawnCash) {
              cur.droppedLoot = true;
              R.lootDrops++;
              const lootDenom = cur.maxResolve >= 3 ? 500 : 100;
              G().prankSpawnCash(lootDenom);
              showBanner(`💵 奧客嚇到手抖掉錢（NT$ ${lootDenom}）！`, '櫃台掉出一張鈔票，快往下拉進白袍口袋！');
            }
          }
        }
      } else {
        // 純搞笑保留正式流程。屈服後顯示能直接處理的指正，不能假稱交件或離開。
        if (!reaction) reply = '我認輸！' + meta.yield;
      }
    } else if (!reaction) {
      reply = cur.broken ? meta.follow[source] : pick(meta.rudeResist);
    }
    if (reply) patientSay(reply);
    renderPersonaUI();
    return { issue: iss, broke, weak, handledOutcome };
  }

  function visitKey() {
    const s = S();
    return s && s.currentVisit ? s.currentVisit.visitId : null;
  }
  function playable() {
    const s = S();
    return !!(s && s.prankMode !== 'off' && s.started && !s.paused && !s.finished && !modalOpen() && s.currentVisit && s.session);
  }

  function syncStatusTags() {
    const av = $('patient-avatar-wrap');
    const muted = isMutedNow();
    const blinded = isBlindedNow();
    if (av) {
      av.classList.toggle('prank-muted', muted);
      av.classList.toggle('prank-blinded', blinded);
    }
    const tags = $('prank-status-tags');
    if (tags) {
      tags.innerHTML = '';
      if (muted) {
        const sec = Math.max(1, Math.ceil((cur.muteUntil - prankNow()) / 1000));
        const sp = document.createElement('span');
        sp.className = 'prank-status-pill prank-status-mute';
        sp.textContent = `📎 釘嘴靜音 ${sec}s`;
        tags.appendChild(sp);
      }
      if (blinded) {
        const sec = Math.max(1, Math.ceil((cur.blindUntil - prankNow()) / 1000));
        const sp = document.createElement('span');
        sp.className = 'prank-status-pill prank-status-blind';
        sp.textContent = `😵 雷射失明 ${sec}s（偷錢 0% 抓包）`;
        tags.appendChild(sp);
      }
    }
    // 釘嘴時間過期就拿掉嘴上的訂書針視覺
    if (!muted) document.querySelectorAll('.prank-staple-mark').forEach((n) => n.remove());
    if (!blinded) document.querySelectorAll('.prank-blind-mark').forEach((n) => n.remove());
    const p = $('prank-pocket');
    if (p) p.classList.toggle('prank-pocket-blind', blinded);
  }

  // 病人換人就清掉怒氣、命中數與血花
  function sync() {
    if (mode() === 'off') return;
    prankNow();
    const st = S();
    if (st && st.finished) hideBanner();
    const key = visitKey();
    if (key !== cur.key) {
      cur = freshPatient(key);
      hitUntil = 0;
      comboCount = 0;
      clearPatientUI();
      if (key) {
        document.querySelectorAll('.prank-up-leaving').forEach(node => node.remove());
        rollPersonaForPatient();
        const opening = R.echo || (cur.intimidated ? pick(INTIMIDATED_OPENS)
          : cur.emboldened && activeIssue() ? pick(EMBOLDENED_OPENS) : '');
        R.echo = '';
        const bubble = $('bubble-patient-text').textContent;
        if (opening) queueEventCue(140, () => {
          if (!cur.story.actions && !cur.anger && $('bubble-patient-text').textContent === bubble) patientSay(opening);
        });
      }
    }
    renderPersonaUI();
    const row = $('prank-row');
    if (row) {
      const s = S();
      const ok = !!(s && s.started && !s.paused && !s.finished && !modalOpen() && s.currentVisit && s.session);
      row.querySelectorAll('button').forEach((b) => { b.disabled = !ok; });
      const upBar = $('prank-up-bar');
      if (upBar) {
        upBar.querySelectorAll('.prank-up-btn').forEach((b) => { b.disabled = !ok; });
        upBar.querySelectorAll('.prank-item').forEach((n) => n.classList.toggle('prank-item-off', !ok));
      }
      if (upOpen && (!s || !s.started || s.paused || s.finished || modalOpen())) exitUp();
    }
    syncStatusTags();
    tickLiveDispute();
    tickEventCues();
    updateBobaBtn();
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
  function patientSay(text, opts) {
    const s = S();
    const actual = (!opts || !opts.raw) && isMutedNow() && !text.startsWith('唔')
      ? '唔唔！〔舉牌〕' + fill(text) : fill(text);
    if (s && s.session && s.session.aggrieved) {
      G().setPatientBubble(actual, true, '💢 委屈的領藥人');
      return;
    }
    const label = isMutedNow() ? '🤐 被釘嘴的領藥人' : (cur.hits > 0 || cur.anger > 0 ? '💢 氣炸的領藥人' : '領藥人');
    G().setPatientBubble(actual, false, label);
  }
  function pharmSay(text) { G().setPharmacistBubble(text); }

  function selectWeapon(id) {
    if (!WEAPONS.some((w) => w.id === id)) id = 'fist';
    selectedWeapon = id;
    document.querySelectorAll('.prank-wbtn').forEach((b) => {
      const on = b.dataset.weapon === id;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  // ================================================================ 三段卡位切頁（選項 1）
  const SNAP_STOPS = [0, 0.5, 1.0];
  let wheelCooldown = 0;

  function currentStopIdx() {
    const s = S();
    if (!s) return 1;
    const p = s.cameraTarget !== null ? s.cameraTarget : s.cameraPos;
    if (p < 0.25) return 0;
    if (p > 0.75) return 2;
    return 1;
  }
  function snapStep(dir) {
    const s = S();
    if (!s || !s.started || s.paused || s.finished || modalOpen() || upOpen) return false;
    const nextIdx = Math.max(0, Math.min(2, currentStopIdx() + dir));
    s.cameraTarget = SNAP_STOPS[nextIdx];
    return true;
  }
  function onEdgeLeftClick(ev) {
    if (mode() === 'off' || upOpen) return;
    ev.stopPropagation();
    if (snapStep(-1)) sfx('playClick');
  }
  function onEdgeRightClick(ev) {
    if (mode() === 'off' || upOpen) return;
    ev.stopPropagation();
    if (snapStep(1)) sfx('playClick');
  }
  function onSnapWheel(ev) {
    if (mode() === 'off' || upOpen || !C.snapNav) return;
    const s = S();
    if (!s || !s.started || s.paused || s.finished || modalOpen()) return;
    if (ev.target && ev.target.closest && ev.target.closest('.summary-log-list, .settings-body, .briefing-body')) return;
    const now = Date.now();
    if (now < wheelCooldown) return;
    const delta = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY;
    if (Math.abs(delta) < 12) return;
    wheelCooldown = now + 220;
    snapStep(delta > 0 ? 1 : -1);
  }
  function onViewportScroll() {
    const vp = $('viewport');
    if (vp && (vp.scrollLeft !== 0 || vp.scrollTop !== 0)) {
      vp.scrollLeft = 0;
      vp.scrollTop = 0;
    }
  }
  function onRightClickClearWeapon(ev) {
    if (mode() === 'off' || selectedWeapon === 'fist') return;
    if (ev.target && ev.target.closest && ev.target.closest('.player-pharm-stamp')) return;
    if (upOpen || (ev.target && ev.target.closest && ev.target.closest('#window-glass, #prank-up'))) {
      ev.preventDefault();
      selectWeapon('fist');
      sfx('playClick');
    }
  }

  // ================================================================ 畫面：建立與移除
  let built = false;
  let builtMode = 'off';
  let syncTimer = null;
  let ghost = null;
  let ghostTrail = [];
  let ghostItem = null;
  let ghostStartX = 0;
  let ghostStartY = 0;
  let docGhost = null;
  let docTrail = [];
  let activeDraggedDom = null;
  let bannerTimer = null;

  function buildWeaponBar(idPrefix) {
    const wrap = document.createElement('div');
    wrap.id = idPrefix + '-weapons';
    wrap.className = 'prank-weapons';
    WEAPONS.forEach((w) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'prank-wbtn' + (w.id === selectedWeapon ? ' active' : '');
      b.dataset.weapon = w.id;
      b.title = `${w.name}（快捷鍵 ${w.key}）`;
      b.innerHTML = w.svg + `<span>${w.name}</span>`;
      b.addEventListener('mousedown', (ev) => ev.preventDefault());
      b.addEventListener('click', () => {
        sfx('playClick');
        selectWeapon(w.id);
      });
      wrap.appendChild(b);
    });
    return wrap;
  }

  function build() {
    document.body.classList.add('prank-on');
    const st = S();
    if (st) {
      st.prankSnapNav = !!C.snapNav;
      st.prankMaxShiftVw = C.snapNav ? C.prankMaxShiftVw : 120;
    }
    if (built) return;
    built = true;
    builtMode = mode();

    // 道具盤（放大好抓，拖起往上甩可砸臉）
    const tray = document.createElement('div');
    tray.id = 'prank-tray';
    tray.className = 'prank-tray';
    tray.setAttribute('aria-label', '惡搞道具盤');
    ITEMS.forEach((it) => {
      const b = document.createElement('div');
      b.className = 'prank-item';
      b.dataset.item = it.id;
      b.title = `${it.name}（往上甩砸臉）`;
      b.innerHTML = it.svg;
      b.addEventListener('pointerdown', (ev) => startThrow(it, b, ev));
      tray.appendChild(b);
    });
    $('desk-tray').appendChild(tray);

    // 櫃台上緣：往上甩砸臉提示條
    const flingZone = document.createElement('div');
    flingZone.id = 'prank-fling-zone';
    flingZone.className = 'prank-fling-zone';
    flingZone.textContent = '▲ 往上甩出櫃台砸臉';
    $('counter-surface').appendChild(flingZone);

    // 底部超大「白袍口袋」（現金＋信用卡拖下來直接偷）
    const pocket = document.createElement('div');
    pocket.id = 'prank-pocket';
    pocket.className = 'prank-pocket';
    pocket.title = '白袍口袋（把現金或信用卡拖到這裡偷走）';
    pocket.innerHTML =
      '<svg viewBox="0 0 34 28" aria-hidden="true"><path d="M5 10 Q5 5 10 5 L24 5 Q29 5 29 10 L29 22 Q29 25 26 25 L8 25 Q5 25 5 22 Z" fill="#c98a4b" stroke="#6b4420" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M5 11 L29 11" stroke="#6b4420" stroke-width="1.4"/><circle cx="17" cy="11" r="3" fill="#f2d16b" stroke="#6b4420" stroke-width="1.2"/></svg>' +
      '<span id="prank-pocket-label" class="prank-pocket-label">白袍口袋（拖現金／信用卡下來偷）</span>';
    document.body.appendChild(pocket);

    window.addEventListener('pointermove', onDocMove);
    window.addEventListener('pointerup', onDocUp, true);
    window.addEventListener('contextmenu', onRightClickClearWeapon);
    $('dialogue-bar').addEventListener('click', onDialogueCapture, true);
    $('dialogue-bar').addEventListener('click', onDialogueResult);
    $('edge-left').addEventListener('click', onEdgeLeftClick);
    $('edge-right').addEventListener('click', onEdgeRightClick);
    $('viewport').addEventListener('wheel', onSnapWheel, { passive: true });
    $('viewport').addEventListener('scroll', onViewportScroll);

    // 態度切換鈕（😇 客氣 ⇄ 😈 惡質，放在對話列最前面）
    const stanceBtn = document.createElement('button');
    stanceBtn.id = 'prank-stance-btn';
    stanceBtn.type = 'button';
    stanceBtn.className = 'prank-stance-btn';
    stanceBtn.title = '切換客氣／惡質藥師（快捷鍵 Tab）';
    stanceBtn.addEventListener('mousedown', (ev) => ev.preventDefault());
    stanceBtn.addEventListener('click', () => {
      sfx('playClick');
      setStance(stance === 'rude' ? 'polite' : 'rude');
    });
    const dlgBar = $('dialogue-bar');
    dlgBar.insertBefore(stanceBtn, dlgBar.firstChild);

    // 窗口標語列中間放病人個性＋頑固條（不額外佔用垂直高度）
    const pChip = document.createElement('div');
    pChip.id = 'prank-persona-chip';
    pChip.className = 'prank-persona-chip hidden';
    const signbar = document.querySelector('#window-glass .window-signbar');
    const ledMirror = signbar ? signbar.querySelector('.window-led-mirror') : null;
    if (signbar && ledMirror) signbar.insertBefore(pChip, ledMirror);
    applyStanceUI();

    // 惡搞口頭按鈕
    const row = document.createElement('div');
    row.id = 'prank-row';
    row.className = 'prank-row';
    [['threat', '再鬧叫保全'], ['taunt', '開嘴砲'], ['slam', '拍桌']].forEach(([act, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'prank-btn';
      b.dataset.prankAct = act;
      b.textContent = label;
      b.disabled = true;
      b.addEventListener('mousedown', (ev) => ev.preventDefault());
      b.addEventListener('click', () => doVerbal(act));
      row.appendChild(b);
    });
    $('dialogue-bar').appendChild(row);

    // 頭像疊層與透明打擊區
    const fx = document.createElement('div');
    fx.id = 'prank-avatar-fx';
    fx.className = 'prank-avatar-fx';
    // 眉毛和鼻血由雙視角共用的臉部圖層負責，保留櫃台的命中特效。
    fx.innerHTML = '<span class="prank-vein" aria-hidden="true">💢</span><div class="prank-stars"></div>';
    $('patient-avatar-wrap').appendChild(fx);

    const hit = document.createElement('button');
    hit.id = 'prank-hit';
    hit.type = 'button';
    hit.className = 'prank-hit';
    hit.setAttribute('aria-label', '攻擊病人');
    hit.addEventListener('mousedown', (ev) => ev.preventDefault());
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

    // 私房錢與客訴值
    const scoreChip0 = document.querySelector('.hud-stats .stat-score');
    const stash = document.createElement('div');
    stash.id = 'hud-stash';
    stash.className = 'stat-chip prank-stash';
    stash.innerHTML = '<span class="stat-label">私房錢</span><span id="hud-stash-val" class="stat-val">NT$ 0</span>';
    scoreChip0.parentNode.insertBefore(stash, scoreChip0);

    // 私房錢常駐黑市：請督導喝珍奶壓客訴（客訴 >= 30 且私房錢 >= 2000 才顯示）
    const boba = document.createElement('button');
    boba.id = 'hud-boba-btn';
    boba.type = 'button';
    boba.className = 'prank-boba-btn';
    boba.title = `花 NT$ ${C.bobaCost.toLocaleString('en-US')} 請督導喝珍奶，壓掉 ${C.bobaRelief} 點客訴`;
    boba.textContent = '🧋 壓客訴';
    boba.addEventListener('mousedown', (ev) => ev.preventDefault());
    boba.addEventListener('click', buySupervisorBoba);
    scoreChip0.parentNode.insertBefore(boba, scoreChip0);

    // 第二批：三大糾紛互動面板、彈幕層、家屬/保全 NPC
    const dh = document.createElement('div');
    dh.id = 'prank-dispute-hud';
    dh.className = 'prank-dispute-hud';
    document.body.appendChild(dh);

    const dm = document.createElement('div');
    dm.id = 'prank-danmaku-layer';
    dm.className = 'prank-danmaku-layer';
    dm.setAttribute('aria-hidden', 'true');
    document.body.appendChild(dm);

    const npc = document.createElement('div');
    npc.id = 'prank-npc-box';
    npc.className = 'prank-npc-box';
    npc.addEventListener('click', onNpcClick);
    document.body.appendChild(npc);
    if (builtMode === 'cost') {
      const chip = document.createElement('div');
      chip.id = 'hud-complaint';
      chip.className = 'stat-chip prank-complaint';
      chip.innerHTML = '<span class="stat-label">客訴</span><span id="hud-complaint-val" class="stat-val">0/100</span>';
      const scoreChip = document.querySelector('.hud-stats .stat-score');
      scoreChip.parentNode.insertBefore(chip, scoreChip);
    }

    buildUpView();
    for (const host of [document.querySelector('#desk-tray .tray-header'), $('prank-up')]) {
      const note = document.createElement('span');
      note.className = 'prank-story';
      note.hidden = true;
      host.appendChild(note);
    }
    pauseObserver = new MutationObserver(() => { prankNow(); renderDisputeHud(); });
    document.querySelectorAll('.modal-backdrop').forEach((node) => {
      pauseObserver.observe(node, { attributes: true, attributeFilter: ['class'] });
    });
    syncTimer = setInterval(sync, 250);
  }

  function teardown() {
    document.body.classList.remove('prank-on');
    const st = S();
    if (st) {
      st.prankSnapNav = false;
      st.prankMaxShiftVw = 120;
    }
    if (!built) return;
    built = false;
    if (pauseObserver) pauseObserver.disconnect();
    pauseObserver = null;
    eventCues = [];
    clearInterval(syncTimer);
    syncTimer = null;
    removeGhost();
    clearDocGhost();
    removeUpView();
    document.querySelectorAll('.prank-story').forEach((node) => node.remove());
    document.querySelectorAll('.prank-ready').forEach((node) => node.classList.remove('prank-ready'));
    window.removeEventListener('pointermove', onDocMove);
    window.removeEventListener('pointerup', onDocUp, true);
    window.removeEventListener('contextmenu', onRightClickClearWeapon);
    if ($('dialogue-bar')) $('dialogue-bar').removeEventListener('click', onDialogueCapture, true);
    if ($('dialogue-bar')) $('dialogue-bar').removeEventListener('click', onDialogueResult);
    restoreDlgLabels();
    if ($('edge-left')) $('edge-left').removeEventListener('click', onEdgeLeftClick);
    if ($('edge-right')) $('edge-right').removeEventListener('click', onEdgeRightClick);
    if ($('viewport')) {
      $('viewport').removeEventListener('wheel', onSnapWheel);
      $('viewport').removeEventListener('scroll', onViewportScroll);
    }
    ['prank-tray', 'prank-pocket', 'prank-fling-zone', 'prank-stance-btn', 'prank-persona-chip', 'prank-row', 'prank-avatar-fx', 'prank-hit', 'prank-blood-layer', 'hud-prank-badge', 'hud-complaint', 'hud-stash', 'hud-boba-btn', 'prank-banner', 'prank-dispute-hud', 'prank-danmaku-layer', 'prank-npc-box'].forEach((id) => {
      const n = $(id);
      if (n) n.remove();
    });
    const av = $('patient-avatar-wrap');
    if (av) av.classList.remove('prank-angry', 'prank-bleeding', 'prank-muted', 'prank-blinded');
  }

  function clearPatientUI() {
    document.querySelectorAll('.prank-ready').forEach((node) => node.classList.remove('prank-ready'));
    eventCues = [];
    renderStory();
    const av = $('patient-avatar-wrap');
    if (av) av.classList.remove('prank-angry', 'prank-bleeding', 'prank-muted', 'prank-blinded');
    const layer = $('prank-blood-layer');
    if (layer) layer.innerHTML = '';
    const stars = document.querySelector('#prank-avatar-fx .prank-stars');
    if (stars) stars.innerHTML = '';
    document.querySelectorAll('#prank-avatar-fx .prank-minisplat').forEach((n) => n.remove());
    ['prank-up-blood', 'prank-up-stars', 'prank-up-marks', 'prank-status-tags'].forEach((id) => {
      const n = $(id);
      if (n) n.innerHTML = '';
    });
    clearLiveDispute();
  }

  function updateStash() {
    const v = $('hud-stash-val');
    if (v) v.textContent = 'NT$ ' + R.stash.toLocaleString('en-US');
    updateBobaBtn();
    renderDisputeHud();
  }

  function updateChip() {
    const chip = $('hud-complaint');
    if (!chip) return;
    const shown = Math.min(R.complaint, C.complaintMax);
    $('hud-complaint-val').textContent = `${shown}/${C.complaintMax}`;
    chip.classList.toggle('prank-complaint-hot', shown >= C.complaintMax * 0.7);
    updateBobaBtn();
  }

  function updateBobaBtn() {
    const b = $('hud-boba-btn');
    if (!b) return;
    const show = isCost() && playable() && R.complaint >= C.bobaMinComplaint && R.stash >= C.bobaCost;
    b.classList.toggle('show', show);
  }

  function buySupervisorBoba() {
    if (!isCost() || !playable()) return;
    if (R.stash < C.bobaCost || R.complaint <= 0) return;
    R.stash -= C.bobaCost;
    R.bribes++;
    R.complaint = Math.max(0, R.complaint - C.bobaRelief);
    updateStash();
    updateChip();
    sfx('playSuccess');
    showBanner(`🧋 請督導喝全糖珍奶成功壓公文！（客訴 -${C.bobaRelief}）`, '督導邊咬珍珠邊把今天的客訴單塞進碎紙機。');
  }

  // ================================================================ 視覺特效與分部位打擊
  function shakeScreen(power) {
    const m = power || 1;
    anim($('viewport'), [
      { transform: 'translate(0,0)' },
      { transform: `translate(${-6 * m}px,${3 * m}px)` },
      { transform: `translate(${6 * m}px,${-4 * m}px)` },
      { transform: `translate(${-3 * m}px,${2 * m}px)` },
      { transform: 'translate(0,0)' }
    ], { duration: Math.min(340, 200 + 60 * m), easing: 'ease-out' });
  }

  function shakeAvatar(strong, dir) {
    const av = $('patient-avatar-wrap');
    const d = dir || 1;
    anim(av, strong
      ? [{ transform: 'translateX(0) rotate(0)' }, { transform: `translateX(${14 * d}px) rotate(${9 * d}deg)` }, { transform: `translateX(${-6 * d}px) rotate(${-4 * d}deg)` }, { transform: 'translateX(0) rotate(0)' }]
      : [{ transform: 'translateX(0)' }, { transform: `translateX(${-6 * d}px)` }, { transform: `translateX(${5 * d}px)` }, { transform: 'translateX(0)' }],
    { duration: strong ? 280 : 240, easing: 'ease-out' });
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
      ], { duration: 480, easing: 'ease-out' });
      if (a) a.onfinish = () => s.remove(); else s.remove();
    }
  }

  function spawnImpactRing(x, y, color) {
    const r = document.createElement('div');
    r.className = 'prank-impact-ring';
    if (color) r.style.borderColor = color;
    r.style.left = `${x - 12}px`;
    r.style.top = `${y - 12}px`;
    document.body.appendChild(r);
    const a = anim(r, [
      { transform: 'scale(0.3)', opacity: 1 },
      { transform: 'scale(3.4)', opacity: 0 }
    ], { duration: 260, easing: 'ease-out' });
    if (a) a.onfinish = () => r.remove(); else r.remove();
  }

  function showComboBadge(x, y, label) {
    const c = document.createElement('div');
    c.className = 'prank-combo';
    c.textContent = label;
    c.style.left = `${Math.max(40, Math.min(window.innerWidth - 180, x + 16))}px`;
    c.style.top = `${Math.max(60, y - 34)}px`;
    document.body.appendChild(c);
    const a = anim(c, [
      { transform: 'translateY(8px) scale(0.6) rotate(-6deg)', opacity: 0.9 },
      { transform: 'translateY(-10px) scale(1.18) rotate(3deg)', opacity: 1, offset: 0.35 },
      { transform: 'translateY(-44px) scale(0.95) rotate(0deg)', opacity: 0 }
    ], { duration: 680, easing: 'ease-out' });
    if (a) a.onfinish = () => c.remove(); else c.remove();
  }

  // 快拳左右勾拳：依點擊位置決定從左下或右下揮入
  function flyFist(tx, ty, side) {
    const f = document.createElement('div');
    f.className = 'prank-fist';
    f.textContent = '👊';
    document.body.appendChild(f);
    const startX = tx + side * 140;
    const startY = Math.min(window.innerHeight + 20, ty + 220);
    const a = anim(f, [
      { transform: `translate(${startX - 30}px,${startY}px) rotate(${side * 28}deg) scale(1.1)`, opacity: 0.9 },
      { transform: `translate(${tx - 30}px,${ty - 30}px) rotate(${-side * 16}deg) scale(1.6)`, opacity: 1, offset: 0.52 },
      { transform: `translate(${tx - 30 - side * 12}px,${ty - 36}px) rotate(${-side * 18}deg) scale(1.75)`, opacity: 0 }
    ], { duration: 200, easing: 'ease-out' });
    if (a) a.onfinish = () => f.remove(); else f.remove();
  }

  // 球棒橫掃大弧線
  function swingBat(tx, ty, side) {
    const w = document.createElement('div');
    w.className = 'prank-weapon-fx';
    w.style.width = '180px';
    w.style.height = '180px';
    w.style.left = `${tx - 90}px`;
    w.style.top = `${ty - 90}px`;
    w.innerHTML = WEAPONS[1].svg;
    document.body.appendChild(w);
    const a = anim(w, [
      { transform: `translate(${side * 180}px, 90px) rotate(${side * 85}deg) scale(1.1)`, opacity: 0.9 },
      { transform: `translate(0px, 0px) rotate(${-side * 40}deg) scale(1.45)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${-side * 170}px, -40px) rotate(${-side * 120}deg) scale(1.2)`, opacity: 0 }
    ], { duration: 280, easing: 'cubic-bezier(.15,.85,.35,1)' });
    if (a) a.onfinish = () => w.remove(); else w.remove();
  }

  // 搥背棒快速連敲＋額頭冒紅包
  function bonkBackscratcher(tx, ty) {
    const w = document.createElement('div');
    w.className = 'prank-weapon-fx';
    w.style.width = '110px';
    w.style.height = '110px';
    w.style.left = `${tx - 40}px`;
    w.style.top = `${ty - 75}px`;
    w.innerHTML = WEAPONS[2].svg;
    document.body.appendChild(w);
    const a = anim(w, [
      { transform: 'rotate(38deg) translate(25px,-30px)', opacity: 1 },
      { transform: 'rotate(-28deg) translate(0,12px) scale(1.12)', opacity: 1, offset: 0.5 },
      { transform: 'rotate(18deg) translate(16px,-18px)', opacity: 0 }
    ], { duration: 170, easing: 'ease-out' });
    if (a) a.onfinish = () => w.remove(); else w.remove();
    // 在大臉頭頂留一顆紅腫包
    const marks = $('prank-up-marks');
    if (marks && marks.querySelectorAll('.prank-bump').length < 4) {
      const b = document.createElement('div');
      b.className = 'prank-bump';
      b.style.left = `${rnd(28, 62).toFixed(0)}%`;
      b.style.top = `${rnd(10, 26).toFixed(0)}%`;
      marks.appendChild(b);
      anim(b, [{ transform: 'scaleY(0.2)' }, { transform: 'scaleY(1.25)', offset: 0.5 }, { transform: 'scaleY(1)' }], { duration: 220, easing: 'ease-out' });
    }
  }

  // 75% 酒精水霧噴射
  function sprayAlcoholFx(tx, ty, isCombo) {
    const ox = tx + 70;
    const oy = Math.min(window.innerHeight - 20, ty + 160);
    for (let i = 0; i < (isCombo ? 18 : 12); i++) {
      const d = document.createElement('div');
      d.className = 'prank-mist-drop';
      const sz = rnd(14, isCombo ? 42 : 30);
      d.style.width = `${sz}px`;
      d.style.height = `${sz}px`;
      d.style.left = `${ox}px`;
      d.style.top = `${oy}px`;
      document.body.appendChild(d);
      const ex = tx + rnd(-75, 75) - ox;
      const ey = ty + rnd(-65, 65) - oy;
      const a = anim(d, [
        { transform: 'translate(0,0) scale(0.25)', opacity: 0.9 },
        { transform: `translate(${ex}px,${ey}px) scale(1.3)`, opacity: 0.65, offset: 0.55 },
        { transform: `translate(${ex * 1.1}px,${ey + 24}px) scale(1.6)`, opacity: 0 }
      ], { duration: rnd(340, 560), easing: 'ease-out' });
      if (a) a.onfinish = () => d.remove(); else d.remove();
    }
    if (isCombo) {
      // 血花被酒精沖糊往下流
      document.querySelectorAll('.prank-splat, .prank-up-splat').forEach((sp) => {
        sp.classList.add('prank-splat-run');
        const curTop = parseFloat(sp.style.top) || 0;
        sp.style.top = `${curTop + rnd(10, 26)}px`;
      });
    }
  }

  // 釘書機喀嚓＋嘴巴三根釘書針
  function clampStaplerFx(tx, ty) {
    const w = document.createElement('div');
    w.className = 'prank-weapon-fx';
    w.style.width = '96px';
    w.style.height = '96px';
    w.style.left = `${tx - 48}px`;
    w.style.top = `${ty - 48}px`;
    w.innerHTML = WEAPONS[4].svg;
    document.body.appendChild(w);
    const a = anim(w, [
      { transform: 'scale(1.35) rotate(-14deg)', opacity: 1 },
      { transform: 'scale(0.92) rotate(4deg)', opacity: 1, offset: 0.45 },
      { transform: 'scale(1.05) rotate(0deg)', opacity: 0 }
    ], { duration: 240, easing: 'ease-out' });
    if (a) a.onfinish = () => w.remove(); else w.remove();

    const marks = $('prank-up-marks');
    if (marks && !marks.querySelector('.prank-staple-mark')) {
      const svg = document.createElement('div');
      svg.className = 'prank-staple-mark';
      svg.style.cssText = 'position:absolute;left:41%;top:51%;width:18%;height:11%;pointer-events:none;';
      svg.innerHTML =
        '<svg viewBox="0 0 90 36" width="100%" height="100%">' +
        '<path d="M16 4 L16 32 M45 4 L45 32 M74 4 L74 32" stroke="#d5dde2" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M16 4 L16 32 M45 4 L45 32 M74 4 L74 32" stroke="#2c353a" stroke-width="2" stroke-linecap="round"/>' +
        '</svg>';
      marks.appendChild(svg);
    }
  }

  // 條碼雷射掃描槍紅光射眼
  function fireLaserFx(tx, ty) {
    const ox = tx + 110;
    const oy = Math.min(window.innerHeight - 10, ty + 230);
    const len = Math.hypot(tx - ox, ty - oy);
    const ang = Math.atan2(ty - oy, tx - ox) * (180 / Math.PI);
    const beam = document.createElement('div');
    beam.className = 'prank-laser-shot';
    beam.style.left = `${ox}px`;
    beam.style.top = `${oy}px`;
    beam.style.width = `${len}px`;
    beam.style.transform = `rotate(${ang}deg)`;
    document.body.appendChild(beam);
    const a = anim(beam, [
      { opacity: 1, filter: 'brightness(1.8)' },
      { opacity: 0.9, offset: 0.6 },
      { opacity: 0 }
    ], { duration: 300, easing: 'ease-out' });
    if (a) a.onfinish = () => beam.remove(); else beam.remove();

    const marks = $('prank-up-marks');
    if (marks && !marks.querySelector('.prank-blind-mark')) {
      const m = document.createElement('div');
      m.className = 'prank-blind-mark';
      m.style.cssText = 'position:absolute;left:36%;top:35%;width:28%;height:13%;pointer-events:none;display:flex;justify-content:space-around;align-items:center;font-size:28px;text-shadow:0 0 12px #ff3333;';
      m.innerHTML = '<span>🌀</span><span>🌀</span>';
      marks.appendChild(m);
    }
  }

  function setAngry() {
    $('patient-avatar-wrap').classList.add('prank-angry');
  }

  // 平塗卡通血花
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
    const nearAvatar = cur.splats % 2 === 0;
    const lr = layer.getBoundingClientRect();
    const avoid = splatAvoidRects();
    let x = 0, y = 0, found = false;
    for (let i = 0; i < 32 && !found; i++) {
      const near = i < 8 ? nearAvatar : !nearAvatar;
      x = i < 16 ? (near ? rnd(-20, 30) : rnd(w - 150, w - size * 0.6)) : rnd(-10, w - size * 0.6);
      y = rnd(h * 0.38, Math.max(h * 0.38 + 4, h - size * 0.75));
      const pad = size * 0.21;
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
    const sel = '#patient-queue-badge, #dialogue-bar .dlg-btn, #prank-row button, #window-num-sign, #window-sub-text, #window-status-line, #bubble-patient, #bubble-pharmacist, #window-led-num';
    return Array.from(document.querySelectorAll(sel))
      .filter((n) => n.offsetParent !== null && !n.classList.contains('hidden'))
      .map((n) => n.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0);
  }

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
    bannerTimer = setTimeout(hideBanner, 3200);
  }
  function hideBanner() {
    clearTimeout(bannerTimer);
    const b = $('prank-banner');
    if (b) b.classList.remove('show');
  }

  // ================================================================ 客訴值與三大糾紛真後果（第二批）
  function addComplaint(n) {
    if (!isCost() || !n) return;
    R.complaint = Math.max(0, R.complaint + n);
    updateChip();
  }

  function spawnDanmaku(text, cls) {
    const layer = $('prank-danmaku-layer');
    if (!layer) return;
    const d = document.createElement('div');
    d.className = 'prank-danmaku' + (cls ? ' ' + cls : '');
    d.textContent = text;
    d.style.top = `${rnd(8, 170).toFixed(0)}px`;
    layer.appendChild(d);
    const dist = window.innerWidth + 460;
    const a = anim(d, [
      { transform: 'translateX(0)' },
      { transform: `translateX(${-dist}px)` }
    ], { duration: rnd(3800, 5600), easing: 'linear' });
    if (a) a.onfinish = () => d.remove(); else setTimeout(() => d.remove(), 5000);
  }

  function flyPhoneAway() {
    const r = targetRect();
    const ph = document.createElement('div');
    ph.className = 'prank-fist';
    ph.textContent = '📱';
    ph.style.left = `${r.left + r.width / 2}px`;
    ph.style.top = `${r.top + r.height / 2}px`;
    document.body.appendChild(ph);
    const a = anim(ph, [
      { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 },
      { transform: 'translate(260px,-220px) rotate(540deg) scale(0.5)', opacity: 0 }
    ], { duration: 520, easing: 'ease-out' });
    if (a) a.onfinish = () => ph.remove(); else ph.remove();
  }

  function clearLiveDispute(reason) {
    if (reason && cur.activeDispute) {
      const kind = cur.activeDispute.kind;
      Story.closed(cur.story, kind, reason);
      R.echo = Story.scenes[kind].echo;
      renderStory();
    }
    cur.activeDispute = null;
    disputeHudKey = '';
    const hud = $('prank-dispute-hud');
    if (hud) { hud.className = 'prank-dispute-hud'; hud.innerHTML = ''; }
    const npc = $('prank-npc-box');
    if (npc) { npc.className = 'prank-npc-box'; npc.innerHTML = ''; }
    const dm = $('prank-danmaku-layer');
    if (dm) dm.innerHTML = '';
  }

  function startLiveDispute(kind) {
    if (!C.liveDisputes) return;
    Story.opened(cur.story, kind);
    renderStory();
    const now = prankNow();
    if (kind === 'family') {
      cur.activeDispute = { kind: 'family', stage: 'dialing', startAt: now, endAt: now + C.familyDialMs, hp: 2, lastTick: now };
    } else if (kind === 'phone') {
      cur.activeDispute = { kind: 'phone', stage: 'live', startAt: now, viewers: 64, viral: false, lastDanmaku: 0 };
      spawnDanmaku(pick(DANMAKU_NORMAL));
    } else if (kind === 'security') {
      cur.activeDispute = { kind: 'security', stage: 'watching', startAt: now, endAt: now + C.securityWatchMs };
    }
    renderDisputeHud();
  }

  function renderDisputeHud() {
    const hud = $('prank-dispute-hud');
    const npc = $('prank-npc-box');
    if (!hud || !npc) return;
    const d = cur.activeDispute;
    if (!d) {
      disputeHudKey = '';
      hud.className = 'prank-dispute-hud';
      hud.innerHTML = '';
      npc.className = 'prank-npc-box';
      npc.innerHTML = '';
      return;
    }

    const now = prankNow();
    const key = `${d.kind}:${d.stage}:${isCost()}`;
    const enabled = playable();
    // Keep action nodes alive across the 250ms refresh and pointerdown/up.
    if (disputeHudKey === key) {
      const metric = hud.querySelector('.prank-dh-top > span:last-child');
      if (metric) {
        if (d.kind === 'phone') metric.textContent = `👁 ${d.viewers.toLocaleString('en-US')}`;
        else if (d.kind === 'family' && d.stage === 'arrived') metric.textContent = `體力 ${d.hp}/2`;
        else metric.textContent = `剩 ${Math.max(1, Math.ceil((d.endAt - now) / 1000))}s${d.kind === 'family' ? ' 殺到窗口' : ''}`;
      }
      if (d.kind === 'phone') {
        const badge = hud.querySelector('.prank-dh-badge');
        if (badge) badge.innerHTML = '<span class="prank-dh-live-dot"></span>' + (d.viral ? (isCost() ? '🔥 炎上中（動手 +10 客訴）' : '🔥 炎上中') : '🔴 LIVE 直播中');
      }
      const hp = npc.querySelector('.prank-npc-hp');
      if (hp) hp.textContent = d.kind === 'family' ? `點我開扁 (${d.hp}/2)` : `現場監控 ${Math.max(1, Math.ceil((d.endAt - now) / 1000))}s`;
      hud.querySelectorAll('button').forEach((b) => { b.disabled = !enabled || (b.id === 'prank-dh-bribe' && R.stash < C.bribeCost); });
      return;
    }
    disputeHudKey = key;
    hud.className = `prank-dispute-hud show kind-${d.kind}`;
    const canBribe = R.stash >= C.bribeCost;

    if (d.kind === 'family') {
      if (d.stage === 'dialing') {
        const sec = Math.max(1, Math.ceil((d.endAt - now) / 1000));
        hud.innerHTML =
          `<div class="prank-dh-top"><span class="prank-dh-badge">📞 正在烙人中</span><span>剩 ${sec}s 殺到窗口</span></div>` +
          '<div class="prank-dh-desc">快用 <strong>📎 釘書機</strong>、<strong>⚾ 球棒</strong> 或 <strong>砸東西</strong> 斷法打飛手機！</div>';
        npc.className = 'prank-npc-box';
        npc.innerHTML = '';
      } else {
        hud.innerHTML =
          `<div class="prank-dh-top"><span class="prank-dh-badge">🚨 家屬殺到現場</span><span>體力 ${d.hp}/2</span></div>` +
          `<div class="prank-dh-desc">${isCost() ? '練過的姪子堵在窗口雙倍嘴砲，每 4 秒狂加客訴！' : '練過的姪子堵在窗口雙倍嘴砲，連他一起放倒！'}</div>` +
          '<div class="prank-dh-actions">' +
          '<button id="prank-dh-fight" type="button" class="prank-dh-btn btn-fight">⚾ 連家屬一起放倒</button>' +
          `<button id="prank-dh-bribe" type="button" class="prank-dh-btn"${canBribe ? '' : ' disabled'}>💸 塞 $${C.bribeCost} 請保全架走家屬</button>` +
          '</div>';
        const fb = $('prank-dh-fight');
        if (fb) fb.addEventListener('click', hitFamilyNpc);
        const bb = $('prank-dh-bribe');
        if (bb) bb.addEventListener('click', bribeSecurity);
        npc.className = 'prank-npc-box show';
        npc.innerHTML = `<div class="prank-npc-portrait"></div><div class="prank-npc-tag">💪 烙來的姪子</div><div class="prank-npc-hp">點我開扁 (${d.hp}/2)</div>`;
        mountNpcPortrait(npc.querySelector('.prank-npc-portrait'), 'family', FAMILY_NPC_SVG);
      }
    } else if (d.kind === 'phone') {
      const tag = d.viral ? (isCost() ? '🔥 炎上中（動手 +10 客訴）' : '🔥 炎上中') : '🔴 LIVE 直播中';
      hud.innerHTML =
        `<div class="prank-dh-top"><span class="prank-dh-badge"><span class="prank-dh-live-dot"></span>${tag}</span><span>👁 ${d.viewers.toLocaleString('en-US')}</span></div>` +
        '<div class="prank-dh-desc">用 <strong>🔫 條碼槍</strong> 燒鏡頭／砸手機斷播，或裝無辜演戲反轉風向！</div>' +
        '<div class="prank-dh-actions">' +
        `<button id="prank-dh-act" type="button" class="prank-dh-btn btn-act">🎭 切客氣裝無辜演戲${isCost() ? `（客訴 -${C.phoneActRelief}）` : ''}</button>` +
        '</div>';
      const ab = $('prank-dh-act');
      if (ab) ab.addEventListener('click', actInnocentOnStream);
      npc.className = 'prank-npc-box';
      npc.innerHTML = '';
    } else if (d.kind === 'security') {
      const sec = Math.max(1, Math.ceil((d.endAt - now) / 1000));
      hud.innerHTML =
        `<div class="prank-dh-top"><span class="prank-dh-badge">🛡️ 保全盯場中</span><span>剩 ${sec}s</span></div>` +
        `<div class="prank-dh-desc">${isCost() ? `別當面打人或偷錢（被抓包額外 +${C.securityWitnessPenalty} 客訴），或直接塞錢打發！` : '保全正盯著你，塞錢請他接管排隊，自己繼續招呼病人！'}</div>` +
        '<div class="prank-dh-actions">' +
        `<button id="prank-dh-bribe" type="button" class="prank-dh-btn"${canBribe ? '' : ' disabled'}>💸 塞 $${C.bribeCost} 請保全接管排隊${isCost() ? `（客訴 -${C.bribeRelief}）` : ''}</button>` +
        '</div>';
      const bb = $('prank-dh-bribe');
      if (bb) bb.addEventListener('click', bribeSecurity);
      npc.className = 'prank-npc-box show npc-security';
      npc.innerHTML = `<div class="prank-npc-portrait"></div><div class="prank-npc-tag">🛡️ 保全大哥</div><div class="prank-npc-hp">現場監控 ${sec}s</div>`;
      mountNpcPortrait(npc.querySelector('.prank-npc-portrait'), 'security', SECURITY_NPC_SVG);
    }
    hud.querySelectorAll('button').forEach((b) => { b.disabled = !enabled || (b.id === 'prank-dh-bribe' && !canBribe); });
  }

  function tickLiveDispute() {
    const d = cur.activeDispute;
    if (!d || !playable()) return;
    const now = prankNow();
    if (d.kind === 'family') {
      if (d.stage === 'dialing' && now >= d.endAt) {
        d.stage = 'arrived';
        d.lastTick = now;
        // 家屬衝進窗口：頑固值 +2，雙倍壓力
        if (activeIssue()) {
          cur.broken = false;
          cur.resolve = Math.min(cur.maxResolve + 2, cur.resolve + 2);
          cur.maxResolve = Math.max(cur.maxResolve, cur.resolve);
        }
        sfx('playError');
        shakeScreen(1.4);
        showBanner('🚨 烙來的家屬殺到窗口了！', '練過的姪子：「聽說就是你這個數藥的在欺負我阿伯？！」');
        renderPersonaUI();
      } else if (d.stage === 'arrived' && now - d.lastTick >= C.familyTickMs) {
        d.lastTick = now;
        addComplaint(C.familyTickComplaint);
        spawnDanmaku('阿明：我還在這裡等你道歉喔！', 'viral');
        checkOver();
      }
    } else if (d.kind === 'phone') {
      d.viewers += Math.round(rnd(35, 95));
      if (!d.viral && now - d.startAt >= C.phoneViralMs) {
        d.viral = true;
        spawnDanmaku(pick(DANMAKU_VIRAL), 'viral');
      }
      if (now - d.lastDanmaku >= 1100) {
        d.lastDanmaku = now;
        spawnDanmaku(d.viral && Math.random() < 0.4 ? pick(DANMAKU_VIRAL) : pick(DANMAKU_NORMAL), d.viral ? 'viral' : '');
      }
    } else if (d.kind === 'security') {
      if (now >= d.endAt) {
        clearLiveDispute('timeout');
        showBanner('🛡️ 保全巡完離開了', '保全大哥：「看來沒事了，我去巡別層樓喔。」');
        return;
      }
    }
    renderDisputeHud();
  }

  // 反制 1：打斷烙人撥號 / 扁家屬 / 燒直播鏡頭 / 裝無辜演戲 / 塞錢買通保全
  function checkDisputeActionReaction(actionKind, isSteal) {
    const d = cur.activeDispute;
    if (!d) return false;
    if (d.kind === 'family' && d.stage === 'dialing') {
      if (actionKind === 'stapler' || actionKind === 'bat' || actionKind === 'throw') {
        flyPhoneAway();
        clearLiveDispute('interrupt');
        R.disputesCountered++;
        sfx('playSuccess');
        showBanner('📵 斷法成功！手機被你打飛！', '病人：「幹我手機飛出去了！！喂？喂？！沒訊號了啦！！」');
        return true;
      }
    } else if (d.kind === 'phone') {
      if (actionKind === 'scanner' || actionKind === 'throw') {
        flyPhoneAway();
        clearLiveDispute('interrupt');
        R.disputesCountered++;
        sfx('playSuccess');
        showBanner('📵 直播訊號中斷！', actionKind === 'scanner' ? '條碼雷射精準燒出黑點，直播強制斷線！' : '手機被你砸飛，爆料直播強制下線！');
        return true;
      } else if (d.viral && !isSteal && isCost()) {
        addComplaint(C.phoneViralPenalty);
        const r = targetRect();
        showComboBadge(r.left + r.width / 2, r.top + 36, `🔥 直播炎上 +${C.phoneViralPenalty} 客訴`);
      }
    } else if (d.kind === 'security') {
      // 保全盯場期間當面揮武器／打人／偷竊被抓包
      addComplaint(C.securityWitnessPenalty);
      const penalty = isCost() ? `（客訴 +${C.securityWitnessPenalty}）` : '';
      showBanner('📯 保全吹哨抓包！' + penalty, isSteal
        ? '保全：「你那隻手！從白袍口袋拿出來！」'
        : '保全：「喂！當著我的面還敢亂來？！」');
    }
    return false;
  }

  function onNpcClick(ev) {
    const d = cur.activeDispute;
    if (!d || d.kind !== 'family' || d.stage !== 'arrived') return;
    ev.stopPropagation();
    hitFamilyNpc();
  }

  function hitFamilyNpc() {
    const d = cur.activeDispute;
    if (!d || d.kind !== 'family' || d.stage !== 'arrived' || d.hp <= 0 || !playable()) return;
    const dmg = selectedWeapon === 'bat' ? 2 : 1;
    d.hp = Math.max(0, d.hp - dmg);
    shakeScreen(1.6);
    sfx('playStamp');
    sfx('playError');
    const npc = $('prank-npc-box');
    if (d.hp <= 0) {
      R.disputesCountered++;
      addNotoriety(2);
      addComplaint(10);
      const leaving = npc ? npc.cloneNode(true) : null;
      if (leaving) {
        leaving.removeAttribute('id');
        const rect = npc.getBoundingClientRect();
        Object.assign(leaving.style, { position: 'fixed', left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, pointerEvents: 'none' });
        document.body.appendChild(leaving);
        const flight = anim(leaving, [
          { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
          { transform: 'translate(220px,-140px) rotate(120deg)', opacity: 0 }
        ], { duration: 420, easing: 'ease-out' });
        if (flight) flight.onfinish = () => leaving.remove(); else leaving.remove();
      }
      clearLiveDispute('defeat');
      showBanner('💥 連烙來的家屬一起物理放倒！', '練過的姪子：「靠北這藥師比我還會打…阿伯你保重我先閃了…」');
      pharmSay('還有誰要叫？一起叫過來我順便幫你們團購急診掛號。');
      patientSay('阿明都跑了，團購算誰的啦？！');
      checkOver();
    } else {
      if (npc) anim(npc, [{ transform: 'translateX(0)' }, { transform: 'translateX(18px) rotate(8deg)' }, { transform: 'translateX(0)' }], { duration: 240 });
      renderDisputeHud();
      pharmSay('阿明，插隊也要先抽號碼牌！');
      patientSay('幹你連我姪子都敢打？！阿明快扁他啊！！');
    }
  }

  function actInnocentOnStream() {
    const d = cur.activeDispute;
    if (!d || d.kind !== 'phone' || !playable()) return;
    setStance('polite');
    clearLiveDispute('act');
    R.disputesCountered++;
    R.politeActs++;
    addComplaint(-C.phoneActRelief);
    sfx('playSuccess');
    for (let i = 0; i < 4; i++) {
      queueEventCue(i * 260, () => spawnDanmaku(pick(DANMAKU_PRO_PHARM), 'pro-pharm'));
    }
    pharmSay('先生您冷靜一下，我們一切照健保規定幫您核對喔，後面大家都在等呢（微笑）。');
    patientSay('靠北聊天室風向怎麼全在罵我？！不播了啦幹！！');
    showBanner(`🎭 裝無辜反轉輿論成功！${isCost() ? `（客訴 -${C.phoneActRelief}）` : ''}`, '網友一面倒力挺藥師，奧客公審翻車氣到關播！');
  }

  function bribeSecurity() {
    const d = cur.activeDispute;
    if (!d || !playable() || R.stash < C.bribeCost || !(d.kind === 'security' || (d.kind === 'family' && d.stage === 'arrived'))) return;
    R.stash -= C.bribeCost;
    R.bribes++;
    R.disputesCountered++;
    addComplaint(-C.bribeRelief);
    updateStash();
    clearLiveDispute('bribe');
    sfx('playSuccess');
    let outcome = d.kind === 'family' ? '保全收下茶水費，把練過的姪子架出窗口：「家屬去外面等，病人留下領藥！」' : '保全收下茶水費，轉身接管排隊：「後面不要擠！這位病人留在窗口配合領藥。」';
    if (isCost()) {
      const iss = activeIssue();
      if (iss === 'not_called' || iss === 'wrong_window_b') {
        const leavingVisual = S().currentVisit ? S().currentVisit.visual : null;
        const leavingBlood = cur.blooded;
        if (iss === 'wrong_window_b' && G().prankReturnMixedB()) {
          outcome += ' B 窗那張退回了，A 窗的繼續處理。';
        } else if (G().prankScareOff()) {
          R.fled++;
          showLeaving(leavingVisual, leavingBlood);
          outcome = '保全把走錯窗口或還沒到號的訪客請到外面等：「輪到你再過來！」';
          sync();
        }
      } else {
        const fixed = G().prankResolveAnomalies();
        if (fixed > 0) outcome += ' 病人乖乖把該補的資料拿出來，繼續領藥。';
      }
    }
    showBanner(`💸 塞 NT$ ${C.bribeCost} 買通保全！${isCost() ? `（客訴 -${C.bribeRelief}）` : ''}`, outcome);
    if (playable() && cur.key === visitKey()) {
      pharmSay('保全大哥辛苦了，這點茶水費拿去買飲料喔。');
      patientSay(d.kind === 'family' ? '一杯飲料就把我姪子架走了？！' : '保全大哥，你喝誰的飲料就聽誰的喔？');
    }
  }

  function renderStory() {
    const s = cur.story;
    for (const b of document.querySelectorAll('[data-prank-act]')) {
      const act = b.dataset.prankAct;
      const cue = act === s.cue;
      b.classList.toggle('prank-cue', cue);
      b.textContent = cue ? Story.cueNames[act] : Story.actNames[act];
      b.title = cue ? Story.actNames[act] + ' · ' + s.caption : Story.actNames[act];
    }
    for (const box of document.querySelectorAll('.prank-story')) {
      box.hidden = !s.caption;
      box.textContent = s.caption;
      box.dataset.beat = s.beat;
    }
  }

  function startMove() {
    return { patient: cur, live: cur.activeDispute, issue: activeIssue(), broken: cur.broken };
  }

  function finishMove(before, act) {
    if (cur !== before.patient || !playable() || cur.key !== visitKey()) return;
    const s = cur.story;
    // 新事件剛開場、剛斷法都保留自己的演出，不讓同一擊把劇情跑兩遍。
    if (before.live !== cur.activeDispute) {
      s.actions++;
      s.last = act;
      s.streak = 1;
      return;
    }
    const result = Story.play(s, act, {
      live: cur.activeDispute, threshold: C.crowdBeats
    });
    if (result.award) {
      const tip = s.mix ? C.mixTip : C.crowdTip;
      clearLiveDispute('crowd');
      R.disputesCountered++;
      s.wins++;
      R.crowdWins++;
      R.stash += tip;
      R.tips += tip;
      updateStash();
      bouncePocket();
      spawnStars();
      sfx('playSuccess');
      showBanner(`👏 全場起鬨 ×${s.wins}　抖內 +$${tip}`, result.line);
    } else if (result.next) {
      triggerDispute(result.next, true);
    } else if (result.drop && C.lootDropEnabled && !cur.storyDrop && !$('documents-layer').querySelector('.doc-banknote')) {
      cur.storyDrop = !!G().prankSpawnCash(C.crowdTip);
      if (cur.storyDrop) {
        R.lootDrops++;
        s.caption = '一拍，皮夾彈開！';
      }
    } else if (result.chant) {
      spawnDanmaku('後排：再來！再來！', 'pro-pharm');
      addNotoriety(1);
    }
    // 起鬨用接招欄、彈幕和橫幅。對話框保留這次玩家動作的回應。
    renderStory();
  }

  function triggerDispute(forceKind, encore = false) {
    cur.disputed = true;
    R.disputes++;
    const ev = forceKind ? (LINES.dispute.find((e) => e.kind === forceKind) || pick(LINES.dispute)) : pick(LINES.dispute);
    const line = ev.kind === 'family' ? '阿明！你聽一下，我開擴音！'
      : ev.kind === 'phone' ? '各位看一下！就是這個窗口！' : '大哥你評評理，剛才大家都看到了！';
    showBanner(ev.title, encore ? '後面那排還在喊安可！' : line);
    sfx('playError');
    if (!encore) addComplaint(C.dispute);
    startLiveDispute(ev.kind);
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
    const reason = `${pick(LINES.gameOver)}（這輪你砸了 ${R.throws} 次、打／用武器 ${R.punches} 次、威脅 ${R.threats} 次、嗆聲 ${R.taunts} 次、拍桌 ${R.slams} 次、嚇跑 ${R.fled} 位、偷卡 ${R.steals} 張、偷現金 ${R.stealCash} 張，鬧出 ${R.disputes} 起糾紛。）`;
    G().prankGameOver(reason);
    setGameoverStamp('客訴爆表 — 院長約談');
  }

  let stampOriginal = null;
  function setGameoverStamp(text) {
    const st = document.querySelector('#modal-gameover .briefing-stamp');
    if (!st) return;
    if (stampOriginal === null) stampOriginal = st.textContent;
    st.textContent = text === null ? stampOriginal : text;
  }

  // ================================================================ 命中與五把武器系統
  function registerHit(kind, opts) {
    const o = opts || {};
    const hitPower = o.hitPower ?? 1;
    const angerGain = o.angerGain !== undefined ? o.angerGain : C.angerPerAction;
    const complaintGain = o.complaintGain !== undefined ? o.complaintGain : (kind === 'punch' ? C.punch : C.throwHit);
    const dir = o.dir || 1;

    cur.hits += hitPower;
    cur.anger += angerGain;
    setAngry();
    spawnStars();
    shakeAvatar(kind === 'punch' || hitPower >= 2, dir);
    upHitFx(kind, dir, hitPower >= 2);
    addComplaint(complaintGain);

    const s = S();
    if (isCost() && s.session && s.session.aggrieved) s.session.aggrieved = false;

    let firstBlood = false;
    if (C.bloodEnabled && cur.hits >= C.bloodAfterHits && !o.noBlood) {
      const splatRuns = hitPower >= 3 ? 2 : 1;
      for (let k = 0; k < splatRuns; k++) {
        if (cur.splats < C.bloodMaxSplats) { addSplat(); addUpSplat(); }
      }
      $('patient-avatar-wrap').classList.add('prank-bleeding');
      if (!cur.blooded) {
        cur.blooded = true;
        firstBlood = true;
        R.bloodPatients++;
        addNotoriety(2);
        addComplaint(C.bloodSpill);
      }
    }
    return firstBlood;
  }

  function hitLine(line, firstBlood) {
    return firstBlood ? line + '我流血了啦！' : line;
  }

  // 一次出手只取一次回應，屈服或補件結果接在同一句後面。
  function onThrowHit(clutterKind, prop) {
    sync();
    if (!playable()) return;
    const move = startMove();
    R.throws++;
    sfx('playPaper', 0.16);
    const firstBlood = registerHit('throw');
    const [prompt, response] = pick(clutterKind ? LINES.pharm.throwClutter[clutterKind] : LINES.pharm.exchanges[prop]);
    pharmSay(prompt);
    const hadDispute = !!cur.activeDispute;
    checkDispute(isCost() && firstBlood);
    if (hadDispute) checkDisputeActionReaction('throw', false);
    const src = clutterKind === 'credit_card' ? 'throw_credit' : 'throw';
    const causal = applyCausalPressure(src, hitLine(response, firstBlood));
    // 若未到號／B 窗已被打穿但在 applyCausalPressure 前還沒清掉，保持嚇跑行為一致
    if (isCost() && !causal.handledOutcome && cur.resolve === 0) {
      const line = fill(pick(LINES.patient.flee));
      const leavingVisual = S().currentVisit ? S().currentVisit.visual : null;
      const leavingBlood = cur.blooded;
      if (G().prankScareOff()) {
        R.fled++;
        showLeaving(leavingVisual, leavingBlood);
        sync();
        showBanner('💨 領藥人被嚇跑了', line);
      }
    }
    finishMove(move, 'throw');
    checkOver();
  }

  // 攻擊病人（徒手＋五把武器分部位互動）
  function onAvatarClick(ev) {
    if (mode() === 'off') return;
    sync();
    if (!playable()) return;
    ev.stopPropagation();

    const rect = targetRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const tx = ev && typeof ev.clientX === 'number' && ev.clientX > 0 ? ev.clientX : cx;
    const ty = ev && typeof ev.clientY === 'number' && ev.clientY > 0 ? ev.clientY : cy;
    // 點左臉出左勾拳往右甩（dir = +1），點右臉出右勾拳往左甩（dir = -1）
    const side = tx < cx ? -1 : 1;
    const knockDir = -side;

    // 連擊計數
    const now = prankNow();
    comboCount = (now - lastComboTime < 1800) ? comboCount + 1 : 1;
    lastComboTime = now;

    const hadDispute = !!cur.activeDispute;
    const move = startMove();
    R.punches++;
    R.weaponHits[selectedWeapon] = (R.weaponHits[selectedWeapon] || 0) + 1;

    const exchange = selectedWeapon === 'alcohol' && cur.blooded ? 'alcoholCombo' : selectedWeapon;
    const [prompt, response] = pick(LINES.pharm.weapon[exchange]);
    pharmSay(prompt);
    let reaction = response;
    if (selectedWeapon === 'bat') {
      swingBat(tx, ty, side);
      spawnImpactRing(tx, ty, '#ff564a');
      shakeScreen(2.1);
      sfx('playStamp');
      sfx('playError');
      const firstBlood = registerHit('punch', { hitPower: C.batHitPower, complaintGain: C.bat, angerGain: 2, dir: knockDir });
      showComboBadge(tx, ty, '⚾ 全壘打重擊！');
      reaction = hitLine(response, firstBlood);
      checkDispute(isCost() && firstBlood);
    } else if (selectedWeapon === 'backscratcher') {
      bonkBackscratcher(tx, ty);
      spawnImpactRing(tx, ty, '#ffcf56');
      shakeScreen(0.7);
      sfx('playStamp');
      sfx('playClick');
      const mutedCombo = isMutedNow();
      const firstBlood = registerHit('punch', { hitPower: 1, complaintGain: C.backscratcher, angerGain: C.backscratcherAnger, dir: knockDir });
      if (mutedCombo) {
        R.combos++;
        showComboBadge(tx, ty, `🪵 靜音打地鼠 x${comboCount}!`);
      } else if (comboCount >= 3) {
        showComboBadge(tx, ty, `🪵 叩叩連敲 x${comboCount}!`);
      }
      reaction = hitLine(response, firstBlood);
      checkDispute(isCost() && firstBlood);
    } else if (selectedWeapon === 'alcohol') {
      const bleedCombo = cur.blooded;
      sprayAlcoholFx(tx, ty, bleedCombo);
      sfx('playPaper', 0.2);
      if (bleedCombo) {
        R.combos++;
        shakeScreen(1.4);
        sfx('playError');
        registerHit('punch', { hitPower: 1, complaintGain: C.alcohol + C.alcoholCombo, angerGain: 2, dir: knockDir, noBlood: true });
        showComboBadge(tx, ty, '🧴 專業消毒 Combo！');
        const cheer = isCost() && !cur.comboCheered;
        if (cheer) addComplaint(-C.firstComboRelief);
        cur.comboCheered = true;
        showBanner('🧴 專業消毒 Combo！', cheer ? `整排笑翻，連署撤回 ${C.firstComboRelief} 點客訴！` : '後面那排開始幫你配音了！');
      } else {
        registerHit('punch', { hitPower: 0, complaintGain: C.alcohol, angerGain: 1, dir: knockDir, noBlood: true });
      }
      checkDispute(false);
    } else if (selectedWeapon === 'stapler') {
      clampStaplerFx(tx, ty);
      spawnImpactRing(tx, ty, '#c99eff');
      shakeScreen(0.9);
      sfx('playStamp');
      cur.muteUntil = prankNow() + C.stapleMuteMs;
      const firstBlood = registerHit('punch', { hitPower: 1, complaintGain: C.stapler, angerGain: 2, dir: knockDir });
      showComboBadge(tx, ty, '📎 物理靜音 5s！');
      syncStatusTags();
      checkDispute(isCost() && firstBlood);
    } else if (selectedWeapon === 'scanner') {
      fireLaserFx(tx, ty);
      spawnImpactRing(tx, ty, '#ff2b2b');
      sfx('playBeep');
      cur.blindUntil = prankNow() + C.laserBlindMs;
      registerHit('punch', { hitPower: 0, complaintGain: C.scanner, angerGain: 1, dir: knockDir, noBlood: true });
      showBanner('⚠ 刷取失敗：此人查無腦部資料', '病人正在揉眼睛，暫時看不到你的動作！');
      syncStatusTags();
      checkDispute(false);
    } else {
      // 徒手快拳左右勾拳
      flyFist(tx, ty, side);
      spawnImpactRing(tx, ty, '#ffe27a');
      shakeScreen(1.0);
      sfx('playError');
      const firstBlood = registerHit('punch', { dir: knockDir });
      if (comboCount >= 2) showComboBadge(tx, ty, `👊 COMBO x${comboCount}!`);
      reaction = hitLine(response, firstBlood);
      checkDispute(isCost() && firstBlood);
    }

    // 任何武器攻擊都會針對「當前異常」推進因果纏鬥（打穿臉皮直接交卡／轟走），並觸發糾紛反制／目擊判定
    if (playable()) {
      if (hadDispute) checkDisputeActionReaction(selectedWeapon, false);
      applyCausalPressure(selectedWeapon, reaction);
      if (C.lootDropEnabled && selectedWeapon === 'scanner' && move.patient === cur && move.issue === 'reject_credit'
          && isCost() && !cur.droppedLoot && !$('documents-layer').querySelector('.doc-credit-card, .doc-banknote')) {
        cur.droppedLoot = !!G().prankSpawnCash(C.crowdTip);
        if (cur.droppedLoot) {
          R.lootDrops++;
          showBanner('換卡掉零錢！', '鈔票滑出來了，趁他還在揉眼睛！');
        }
      }
    }
    finishMove(move, selectedWeapon);
    checkOver();
  }

  // 威脅、嗆聲、拍桌（與當前異常因果綁定）
  function doVerbal(act) {
    sync();
    if (!playable()) return;
    const move = startMove();
    cur.anger += C.angerPerAction;
    const iss = activeIssue();
    const meta = iss ? ISSUE_META[iss] : null;
    const s = cur.story;
    const afterStream = act === 'taunt' && !cur.activeDispute && s.finish === 'act' && !s.beat;
    const guardHere = cur.activeDispute?.kind === 'security';
    let prompt, response;
    if (meta) {
      const lead = act === 'slam' ? '（砰！）' : act === 'threat'
        ? (guardHere ? '保全大哥，你評評理！' : '再盧我叫保全喔！') : '';
      prompt = lead + pick(meta.rudePharm);
      if (act === 'threat') response = cur.broken ? meta.follow.threat : pick(meta.rudeResist);
    } else if (guardHere && act === 'threat') {
      prompt = '保全大哥，這位要跟你單獨聊聊！';
      response = '他都站在這裡了，我還能躲到哪去啦？';
    } else if (!cur.activeDispute && !s.lastEvent && !s.actions && act === 'taunt') {
      prompt = '領藥附贈一段脫口秀，第一排要不要加價？';
      response = {
        cooperative: '我只帶了領藥的錢，可以坐最後一排嗎？',
        stubborn: '我都排到第一個了還要加價？你先講一段我聽聽。',
        karen: '第一排還敢收錢？後面的，幫我錄起來！'
      }[cur.persona];
    } else {
      [prompt, response] = pick(LINES.pharm.exchanges[act]);
    }
    if (afterStream && (!iss || cur.broken)) {
      prompt = '下播了齁？剛剛那個笑容是給鏡頭的。';
      response = '鏡頭一關你就變臉！誰手機還有電？借我！';
    }
    pharmSay(prompt);
    if (act === 'threat') {
      R.threats++;
      sfx('playClick');
      if (isCost()) {
        addComplaint(C.threat);
        // 先處理排隊與分窗，不能因為同時缺件就假裝已離場。
        const routing = iss === 'not_called' || iss === 'wrong_window_b';
        const fixed = routing ? 0 : G().prankResolveAnomalies();
        if (fixed > 0) {
          cur.resolve = 0;
          cur.broken = true;
          R.brokenCount++;
          patientSay(meta ? pick(meta.surrender) : pick(LINES.patient.comply));
        } else if (routing) {
          applyCausalPressure('threat');
        } else {
          addComplaint(C.threatNothingToFix);
          patientSay(response);
        }
      } else {
        patientSay(response);
      }
    } else if (act === 'slam') {
      R.slams++;
      shakeScreen(1.15);
      sfx('playStamp');
      addComplaint(C.taunt);
      applyCausalPressure('slam', response);
    } else {
      R.taunts++;
      sfx('playClick');
      addComplaint(C.taunt);
      applyCausalPressure('taunt', response);
    }
    if (cur !== move.patient || visitKey() !== cur.key) { checkOver(); return; }
    if (cur.anger > 0) setAngry();
    renderPersonaUI();
    checkDispute(false);
    finishMove(move, act);
    checkOver();
  }

  // ================================================================ 櫃台雜物甩投＋白袍口袋偷現金與信用卡
  function docKindOf(dom) {
    if (!dom) return null;
    const t = dom.dataset.docType || '';
    if (dom.classList.contains('doc-credit-card')) return 'credit_card';
    if (dom.classList.contains('doc-banknote')) return 'banknote';
    if (t === 'clutter_blood_slip') return 'blood_slip';
    if (t === 'clutter_med_receipt') return 'med_receipt';
    if (t === 'clutter_reg_ticket') return 'reg_ticket';
    return null;
  }
  function isStealableKind(k) { return k === 'credit_card' || k === 'banknote'; }
  function banknoteDenom(dom) {
    const n = dom.querySelector('.bn-denom');
    const v = n ? parseInt(n.textContent, 10) : 100;
    return (v === 500 || v === 1000) ? v : 100;
  }

  function pocketNear(x, y) {
    const p = $('prank-pocket');
    if (!p) return false;
    const r = p.getBoundingClientRect();
    const pad = 16;
    if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) return true;
    // 放寬下方整個寬感應帶，直接往畫面最底下拉就能進口袋
    return y >= window.innerHeight - 102 && x >= window.innerWidth * 0.16 && x <= window.innerWidth * 0.84;
  }
  function pushTrail(trail, x, y) {
    const now = performance.now();
    trail.push({ x, y, t: now });
    while (trail.length > 1 && now - trail[0].t > 95) trail.shift();
  }
  function trailVelocity(trail) {
    if (trail.length < 2) return { vx: 0, vy: 0 };
    const a = trail[0];
    const b = trail[trail.length - 1];
    const dt = Math.max(12, b.t - a.t);
    return { vx: (b.x - a.x) / dt, vy: (b.y - a.y) / dt };
  }

  function clearDocGhost() {
    if (docGhost) { docGhost.remove(); docGhost = null; }
    if (activeDraggedDom) { activeDraggedDom.classList.remove('prank-lifted'); activeDraggedDom = null; }
    const p = $('prank-pocket');
    if (p) p.classList.remove('prank-pocket-open', 'prank-pocket-hot');
    const fz = $('prank-fling-zone');
    if (fz) fz.classList.remove('show', 'hot');
  }

  function updateDocGhost(dom, x, y, vx, vy) {
    const surf = $('counter-surface');
    const sr = surf ? surf.getBoundingClientRect() : null;
    const outsideCounter = !sr || y < sr.top + 14 || y > sr.bottom - 14 || Math.abs(vy) > 0.55;
    if (outsideCounter) {
      if (!docGhost) {
        docGhost = dom.cloneNode(true);
        docGhost.className = dom.className + ' prank-doc-ghost';
        docGhost.style.position = 'fixed';
        docGhost.style.margin = '0';
        docGhost.style.width = `${dom.offsetWidth || 120}px`;
        docGhost.style.height = `${dom.offsetHeight || 76}px`;
        document.body.appendChild(docGhost);
        activeDraggedDom = dom;
        dom.classList.add('prank-lifted');
      }
      const gw = parseFloat(docGhost.style.width) || 120;
      const gh = parseFloat(docGhost.style.height) || 76;
      const tilt = Math.max(-24, Math.min(24, vx * 22));
      docGhost.style.left = `${x - gw / 2}px`;
      docGhost.style.top = `${y - gh / 2}px`;
      docGhost.style.transform = `rotate(${tilt.toFixed(1)}deg) scale(1.06)`;
    } else if (docGhost) {
      docGhost.remove();
      docGhost = null;
      if (activeDraggedDom) { activeDraggedDom.classList.remove('prank-lifted'); activeDraggedDom = null; }
    }
  }

  function onDocMove(ev) {
    if (mode() === 'off') return;
    const s = S();
    const d = s && s.draggingDoc;
    const kind = d && d.dom && d.movedDist >= 4 ? docKindOf(d.dom) : null;
    const p = $('prank-pocket');
    const fz = $('prank-fling-zone');
    const lbl = $('prank-pocket-label');
    if (!kind) {
      if (docGhost || (p && p.classList.contains('prank-pocket-open'))) clearDocGhost();
      docTrail = [];
      return;
    }
    pushTrail(docTrail, ev.clientX, ev.clientY);
    const vel = trailVelocity(docTrail);
    updateDocGhost(d.dom, ev.clientX, ev.clientY, vel.vx, vel.vy);

    const stealable = isStealableKind(kind);
    if (p) {
      p.classList.toggle('prank-pocket-open', stealable);
      const hot = stealable && pocketNear(ev.clientX, ev.clientY);
      p.classList.toggle('prank-pocket-hot', hot);
      if (lbl) {
        if (stealable && isBlindedNow()) lbl.textContent = '😵 病人失明中！放進白袍口袋 0% 抓包！';
        else if (stealable) lbl.textContent = kind === 'banknote' ? '🧥 放進白袍口袋（偷現金）' : '🧥 放進白袍口袋（偷信用卡）';
        else lbl.textContent = '白袍口袋（拖現金／信用卡下來偷）';
      }
    }
    if (fz) {
      const surf = $('counter-surface');
      const sr = surf ? surf.getBoundingClientRect() : null;
      fz.classList.add('show');
      fz.classList.toggle('hot', !!(sr && (ev.clientY < sr.top + 30 || vel.vy < -0.5)));
    }
  }

  function catchChanceFor(kind, denom) {
    if (isBlindedNow()) return 0; // 雷射致盲期間 0% 抓包！
    let base = C.stealCatchBase;
    if (kind === 'banknote') {
      if (denom >= 1000) base = C.stealCash1000Base;
      else if (denom >= 500) base = C.stealCash500Base;
      else base = C.stealCash100Base;
    }
    return Math.min(C.stealCatchMax, base + cur.anger * C.stealCatchPerAnger);
  }
  function stealCardAmount() {
    const raw = rnd(C.stealAmountMin, C.stealAmountMax);
    const v = Math.round(raw / 100) * 100;
    return Math.max(C.stealAmountMin, Math.min(C.stealAmountMax, v));
  }
  function floatText(text, x, y) {
    const p = $('prank-pocket');
    const r = p ? p.getBoundingClientRect() : { left: window.innerWidth / 2, width: 0, top: window.innerHeight - 80 };
    const t = document.createElement('div');
    t.className = 'prank-float';
    t.textContent = text;
    t.style.left = `${x !== undefined ? x : r.left + r.width / 2}px`;
    t.style.top = `${y !== undefined ? y : r.top - 8}px`;
    document.body.appendChild(t);
    const a = anim(t, [
      { transform: 'translate(-50%,0) scale(0.8)', opacity: 1 },
      { transform: 'translate(-50%,-48px) scale(1.15)', opacity: 0 }
    ], { duration: 1150, easing: 'ease-out' });
    if (a) a.onfinish = () => t.remove(); else setTimeout(() => t.remove(), 1150);
  }
  function bouncePocket() {
    anim($('prank-pocket'), [
      { transform: 'translateX(-50%) scale(1)' },
      { transform: 'translateX(-50%) scale(1.08, 1.2)' },
      { transform: 'translateX(-50%) scale(1)' }
    ], { duration: 320, easing: 'ease-out' });
  }

  // 飛出櫃台砸臉／貼臉滑落／撞玻璃彈飛的物理動畫
  function launchFlyingVisual(visualEl, fromX, fromY, opts) {
    const o = opts || {};
    const w = o.width || 110;
    const h = o.height || 72;
    visualEl.className = (visualEl.className || '') + ' prank-flying';
    visualEl.style.position = 'fixed';
    visualEl.style.left = `${fromX - w / 2}px`;
    visualEl.style.top = `${fromY - h / 2}px`;
    visualEl.style.width = `${w}px`;
    visualEl.style.height = `${h}px`;
    visualEl.style.margin = '0';
    document.body.appendChild(visualEl);

    if (o.mode === 'sideways') {
      const dx = (o.vx >= 0 ? 1 : -1) * (window.innerWidth * 0.65);
      const a = anim(visualEl, [
        { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 },
        { transform: `translate(${dx}px,${o.vy * 180}px) rotate(${dx > 0 ? 340 : -340}deg) scale(0.75)`, opacity: 0 }
      ], { duration: 340, easing: 'ease-out' });
      if (a) a.onfinish = () => visualEl.remove(); else visualEl.remove();
      return;
    }

    if (o.mode === 'glassMiss') {
      const tx = Math.max(80, Math.min(window.innerWidth - 80, fromX + (o.vx || 0) * 180));
      const ty = rnd(85, 175);
      const a = anim(visualEl, [
        { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 },
        { transform: `translate(${tx - fromX}px,${ty - fromY}px) rotate(180deg) scale(0.85)`, opacity: 0.98, offset: 0.35 },
        { transform: `translate(${tx - fromX}px,${ty - fromY + 110}px) rotate(195deg) scale(0.82)`, opacity: 0 }
      ], { duration: 760, easing: 'ease-out' });
      if (a) a.onfinish = () => visualEl.remove(); else visualEl.remove();
      return;
    }

    // 命中病人臉：紙類糊臉往下滑，硬物撞臉反彈飛出
    const tr = targetRect();
    const tx = tr.left + tr.width * rnd(0.38, 0.62);
    const ty = tr.top + tr.height * rnd(0.36, 0.58);
    const spin = (Math.random() < 0.5 ? 1 : -1) * rnd(210, 420);
    if (o.soft) {
      const a = anim(visualEl, [
        { transform: 'translate(0,0) rotate(0deg) scale(1.05)', opacity: 1 },
        { transform: `translate(${tx - fromX}px,${ty - fromY}px) rotate(${spin}deg) scale(0.95)`, opacity: 1, offset: 0.34 },
        { transform: `translate(${tx - fromX}px,${ty - fromY + 18}px) rotate(${spin + 8}deg) scale(0.92)`, opacity: 0.96, offset: 0.55 },
        { transform: `translate(${tx - fromX}px,${ty - fromY + 165}px) rotate(${spin + 22}deg) scale(0.86)`, opacity: 0 }
      ], { duration: 840, easing: 'ease-out' });
      if (a) a.onfinish = () => visualEl.remove(); else visualEl.remove();
    } else {
      const bounceX = (Math.random() < 0.5 ? -1 : 1) * rnd(180, 320);
      const a = anim(visualEl, [
        { transform: 'translate(0,0) rotate(0deg) scale(1.05)', opacity: 1 },
        { transform: `translate(${tx - fromX}px,${ty - fromY}px) rotate(${spin}deg) scale(0.92)`, opacity: 1, offset: 0.38 },
        { transform: `translate(${tx - fromX + bounceX}px,${ty - fromY + 210}px) rotate(${spin * 1.8}deg) scale(0.65)`, opacity: 0 }
      ], { duration: 640, easing: 'ease-out' });
      if (a) a.onfinish = () => visualEl.remove(); else visualEl.remove();
    }
  }

  function handleSteal(d, kind, ev) {
    const dom = d.dom;
    const isCash = kind === 'banknote';
    const denom = isCash ? banknoteDenom(dom) : 0;
    const wasBlind = isBlindedNow();
    if (Math.random() < catchChanceFor(kind, denom)) {
      dom.style.left = `${d.startLeft}px`;
      dom.style.top = `${d.startTop}px`;
      R.caught++;
      cur.anger += C.angerPerAction;
      setAngry();
      sfx('playError');
      shakeAvatar(false);
      pharmSay(isCash ? '這張鈔票自己往我口袋跑的啦！' : '這張信用卡自己滑進來的啦！');
      patientSay(pick(isCash ? LINES.caughtCash : LINES.caught));
      const wasSec = !!(cur.activeDispute && cur.activeDispute.kind === 'security');
      if (!cur.activeDispute && (!cur.disputed || C.liveDisputes)) triggerDispute(null, cur.disputed);
      else if (cur.activeDispute?.kind === 'phone') spawnDanmaku('聊天室：剛才那隻手！倒帶！', 'viral');
      else if (cur.activeDispute?.kind === 'family') showBanner('阿明聽到了！', '我開著擴音啦！你手伸去哪？');
      addComplaint(C.stealCaught);
      if (wasSec) checkDisputeActionReaction('steal', true);
      checkOver();
    } else {
      dom.classList.remove('dragging');
      s_clearDrag();
      dom.remove();
      const amt = isCash ? denom : stealCardAmount();
      if (isCash) R.stealCash++; else R.steals++;
      R.stash += amt;
      updateStash();
      bouncePocket();
      floatText(`+NT$ ${amt.toLocaleString('en-US')}`, ev.clientX, window.innerHeight - 94);
      sfx('playSuccess');
      if (wasBlind) {
        R.combos++;
        showBanner('😎 趁瞎行竊 Combo！', `病人揉眼睛完全沒看到，順手幹走 NT$ ${amt.toLocaleString('en-US')}！`);
        pharmSay(isCash ? '趁他還在揉眼睛，這張鈔票我先收了。' : '這張信用卡先到白袍口袋避避光。');
        patientSay('等一下！眼前還是白的，剛剛什麼東西滑過去了？');
        if (cur.activeDispute?.kind === 'security') {
          spawnDanmaku('保全：我看到了。這次算你手快！', 'pro-pharm');
          cur.story.caption = '保全默默把頭轉開';
          renderStory();
        }
      } else {
        pharmSay(isCash ? '這張 ' + denom + ' 塊先進我的白袍基金。' : pick(LINES.steal));
        patientSay('（低頭翻包包，完全沒注意到那隻手。）', { raw: true });
        if (cur.activeDispute && cur.activeDispute.kind === 'security') {
          checkDisputeActionReaction('steal', true);
          checkOver();
        }
      }
    }
  }

  function onDocUp(ev) {
    const trail = docTrail.slice();
    docTrail = [];
    clearDocGhost();
    if (ev.button !== 0 || mode() === 'off') return;
    const s = S();
    const d = s && s.draggingDoc;
    if (!d || !d.dom || d.movedDist < 4) return;
    const kind = docKindOf(d.dom);
    if (!kind) return;

    const vel = trailVelocity(trail);
    const dx = ev.clientX - d.startMouseX;
    const dy = ev.clientY - d.startMouseY;

    // 1. 往下拉進白袍口袋（現金＋信用卡）
    if (isStealableKind(kind) && (pocketNear(ev.clientX, ev.clientY) || (vel.vy > 0.55 && dy > 55))) {
      sync();
      if (!playable()) return;
      handleSteal(d, kind, ev);
      return;
    }

    // 2. 往上拉出櫃台或快速往上一甩 → 丟到病人臉上（自動抬頭看大臉！）
    const surf = $('counter-surface');
    const sr = surf ? surf.getBoundingClientRect() : null;
    const pulledAboveCounter = !!(sr && ev.clientY < sr.top + 8);
    const fastUpFlick = vel.vy < -0.48 && dy < -35;
    if (pulledAboveCounter || fastUpFlick) {
      sync();
      if (!playable()) return;
      const dom = d.dom;
      const clone = dom.cloneNode(true);
      const w = dom.offsetWidth || 120;
      const h = dom.offsetHeight || 76;
      const isPatientCredit = dom.dataset.docType === 'credit_card';
      dom.classList.remove('dragging');
      s_clearDrag();
      if (isPatientCredit) {
        // 拿錯當健保卡的信用卡保留回原位，不影響「這是信用卡」按鈕判定
        dom.style.left = `${d.startLeft}px`;
        dom.style.top = `${d.startTop}px`;
      } else {
        // 雜物與鈔票直接甩出清空櫃台
        dom.remove();
      }
      sfx('playShakeDrop');
      const farRightMiss = vel.vx > 0.85 && ev.clientX > window.innerWidth * 0.78;
      if (farRightMiss) {
        launchFlyingVisual(clone, ev.clientX, ev.clientY, { width: w, height: h, vx: vel.vx, mode: 'glassMiss' });
        sfx('playStamp');
        pharmSay('（咚！）玻璃先幫你簽收了。');
        patientSay(pick(LINES.patient.glassMiss));
        return;
      }
      // 跨視角聯動：自動抬頭進大臉特寫，東西從下方飛起直接砸爆大臉
      if (!upOpen && C.autoLookUpOnFling) enterUp();
      const startY = upOpen ? Math.min(window.innerHeight - 30, Math.max(window.innerHeight * 0.78, ev.clientY)) : ev.clientY;
      const soft = kind !== 'credit_card';
      launchFlyingVisual(clone, ev.clientX, startY, { width: w, height: h, soft });
      // 飛行期間暫停時保留命中，換人或重開則由 clearPatientUI / onReset 取消。
      queueEventCue(180, () => onThrowHit(kind));
      setTimeout(tickEventCues, 180);
      return;
    }

    // 3. 純雜物（抽血單、收據、抽號單）往左右用力一甩 → 帥氣掃出櫃台清桌
    if (!isStealableKind(kind) && Math.abs(vel.vx) > 0.82 && Math.abs(dx) > 90 && Math.abs(vel.vy) < 0.45) {
      const dom = d.dom;
      const clone = dom.cloneNode(true);
      const w = dom.offsetWidth || 120;
      const h = dom.offsetHeight || 76;
      dom.classList.remove('dragging');
      s_clearDrag();
      dom.remove();
      sfx('playShakeDrop');
      launchFlyingVisual(clone, ev.clientX, ev.clientY, { width: w, height: h, vx: vel.vx, vy: vel.vy, mode: 'sideways' });
      const paper = { blood_slip: '抽血單', med_receipt: '繳費收據', reg_ticket: '舊號碼牌' }[kind];
      pharmSay(paper + '靠邊，櫃台清場！');
      patientSay('欸！我的' + paper + '飛到隔壁窗口了啦！');
    }
  }
  function s_clearDrag() { S().draggingDoc = null; }

  // ================================================================ 道具盤甩投（拖曳甩出＋大臉單點連射）
  function removeGhost() {
    if (ghost) { ghost.remove(); ghost = null; }
    ghostItem = null;
    ghostTrail = [];
    document.body.classList.remove('prank-dragging');
    window.removeEventListener('pointermove', onGhostMove, true);
    window.removeEventListener('pointerup', onGhostUp, true);
    window.removeEventListener('pointercancel', onGhostCancel, true);
  }
  function onGhostMove(ev) {
    if (!ghost) return;
    ev.stopPropagation();
    pushTrail(ghostTrail, ev.clientX, ev.clientY);
    const vel = trailVelocity(ghostTrail);
    const tilt = Math.max(-28, Math.min(28, vel.vx * 24));
    ghost.style.left = `${ev.clientX - 24}px`;
    ghost.style.top = `${ev.clientY - 24}px`;
    ghost.style.transform = `rotate(${tilt.toFixed(1)}deg) scale(1.12)`;
  }
  function onGhostCancel() { removeGhost(); }
  function onGhostUp(ev) {
    if (!ghost) return;
    ev.stopPropagation();
    const g = ghost;
    const item = ghostItem;
    const trail = ghostTrail.slice();
    const moved = Math.hypot(ev.clientX - ghostStartX, ev.clientY - ghostStartY);
    ghost = null;
    ghostItem = null;
    ghostTrail = [];
    window.removeEventListener('pointermove', onGhostMove, true);
    window.removeEventListener('pointerup', onGhostUp, true);
    window.removeEventListener('pointercancel', onGhostCancel, true);
    document.body.classList.remove('prank-dragging');

    const av = $('patient-avatar-wrap');
    const r = av ? targetRect() : null;
    sync();
    const vel = trailVelocity(trail);
    const pad = upOpen ? 40 : 18;
    const inTarget = !!(r && playable() &&
      ev.clientX >= r.left - pad && ev.clientX <= r.right + pad &&
      ev.clientY >= r.top - pad && ev.clientY <= r.bottom + pad);
    const quickClickInUp = upOpen && playable() && moved < 10;
    const fastUpFlick = playable() && vel.vy < -0.45 && (ev.clientY - ghostStartY) < -30;

    if (inTarget || quickClickInUp || fastUpFlick) {
      g.remove();
      sfx('playShakeDrop');
      if (fastUpFlick && !upOpen && !inTarget && C.autoLookUpOnFling) enterUp();
      const fly = document.createElement('div');
      fly.innerHTML = item ? item.svg : g.innerHTML;
      launchFlyingVisual(fly, ev.clientX, quickClickInUp ? window.innerHeight - 60 : ev.clientY, {
        width: 52, height: 52, soft: !!(item && item.soft)
      });
      onThrowHit(null, item?.id);
    } else {
      const home = g.dataset.homeX ? { x: Number(g.dataset.homeX), y: Number(g.dataset.homeY) } : null;
      const a = home ? anim(g, [
        { transform: 'translate(0,0)', opacity: 1 },
        { transform: `translate(${home.x - (ev.clientX - 24)}px,${home.y - (ev.clientY - 24)}px)`, opacity: 0.2 }
      ], { duration: 220, easing: 'ease-out' }) : null;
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
    ghostItem = item;
    ghostStartX = ev.clientX;
    ghostStartY = ev.clientY;
    ghostTrail = [];
    pushTrail(ghostTrail, ev.clientX, ev.clientY);
    ghost = document.createElement('div');
    ghost.className = 'prank-ghost';
    ghost.innerHTML = item.svg;
    ghost.dataset.homeX = String(r.left + r.width / 2 - 24);
    ghost.dataset.homeY = String(r.top + r.height / 2 - 24);
    ghost.style.left = `${ev.clientX - 24}px`;
    ghost.style.top = `${ev.clientY - 24}px`;
    document.body.appendChild(ghost);
    document.body.classList.add('prank-dragging');
    sfx('playPaper', 0.06);
    window.addEventListener('pointermove', onGhostMove, true);
    window.addEventListener('pointerup', onGhostUp, true);
    window.addEventListener('pointercancel', onGhostCancel, true);
  }

  // ================================================================ 往上看病人的臉（#prank-up）
  let upOpen = false;
  let hitUntil = 0;
  let faceSig = '';
  let bubbleObserver = null;
  let upKeyHandler = null;

  function modalOpen() { return !!document.querySelector('.modal-backdrop:not(.hidden)'); }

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

  function currentExpr() {
    const s = S();
    if (!s || !s.currentVisit) return null;
    if (prankNow() < hitUntil) return 'hit';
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

  function mountNpcPortrait(slot, kind, fallbackSvg) {
    if (!slot) return;
    const src = NPC_PORTRAITS[kind];
    if (!src) { slot.innerHTML = fallbackSvg; return; }
    const img = document.createElement('img');
    img.className = 'prank-npc-img';
    img.alt = '';
    img.draggable = false;
    img.addEventListener('error', () => { slot.innerHTML = fallbackSvg; });
    img.src = src;
    slot.appendChild(img);
  }

  function portraitNosebleedSVG() {
    return '<svg class="prank-up-overlay prank-up-portrait-fx" viewBox="0 0 100 100" aria-hidden="true">' +
      '<path class="prank-up-nose" d="M47.8 49.5 C47.3 54 47.4 58.5 48.2 61.8 C49.1 58.5 49.1 54 48.6 49.5 Z M51.5 49.5 C51.1 53.2 51.2 57 51.9 59.8 C52.7 57 52.7 53.2 52.3 49.5 Z" fill="#c8141c"/>' +
      '<circle class="prank-up-nose-drop" cx="48.2" cy="63.5" r="1.4" fill="#c8141c"/>' +
      '</svg>';
  }

  function fallbackFaceSrc(face, expr) {
    if (!face || !face.fallback || !face.images) return '';
    const imgs = face.images;
    if (expr === 'bleeding' || expr === 'hit') return imgs.angry || imgs.calm || '';
    return imgs.calm || imgs.angry || '';
  }

  function buildFaceEl(v, expr, blooded) {
    const wrap = document.createElement('div');
    wrap.className = 'prank-up-facestack';
    wrap.dataset.expr = expr;
    const face = pickFace(v);
    const exactSrc = face && face.images ? face.images[expr] : '';
    const src = exactSrc || fallbackFaceSrc(face, expr);
    const isFallback = !exactSrc && !!src;
    const useSvg = () => {
      wrap.dataset.kind = 'svg';
      wrap.classList.remove('is-portrait', 'prank-up-fb-angry', 'prank-up-fb-hit', 'prank-up-fb-bleeding', 'prank-up-fb-aggrieved', 'prank-up-fb-scared');
      wrap.innerHTML = faceBaseSVG(v) + faceOverlaySVG(v, expr, blooded);
    };
    if (src) {
      wrap.dataset.kind = 'img';
      wrap.dataset.faceCode = face.code || '';
      wrap.classList.add('is-portrait');
      if (isFallback) wrap.classList.add('prank-up-fb-' + expr);
      const img = document.createElement('img');
      img.className = 'prank-up-img';
      img.alt = '';
      img.draggable = false;
      img.addEventListener('error', useSvg);
      img.src = src;
      wrap.appendChild(img);
      if ((blooded && expr !== 'bleeding') || (isFallback && expr === 'bleeding')) {
        wrap.insertAdjacentHTML('beforeend', portraitNosebleedSVG());
      }
    } else {
      useSvg();
    }
    return wrap;
  }

  function refreshFace() {
    const box = $('prank-up-face');
    if (!box) return;
    const desk = $('patient-portrait');
    const s = S();
    const v = s && s.currentVisit ? s.currentVisit.visual : null;
    const expr = v ? currentExpr() : null;
    const sig = expr ? [visitKey(), v.gender, v.elderly, v.glasses, v.mask, expr, cur.blooded, PRANK_FACES.length].join('|') : '';
    // game.js 重繪窗口時會先放回預設 SVG。即使訪客不變也要接回漫畫頭像。
    const mounted = desk.firstElementChild?.classList.contains('prank-up-facestack');
    if (sig === faceSig && (expr ? mounted : !desk.firstChild)) return;
    faceSig = sig;
    for (const slot of [desk, box]) {
      if (expr) slot.replaceChildren(buildFaceEl(v, expr, cur.blooded));
      else slot.replaceChildren();
    }
    box.dataset.expr = expr || '';
    $('prank-up').classList.toggle('is-empty', !expr);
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
      '<div id="prank-status-tags" class="prank-status-tags"></div>' +
      '<div id="prank-up-persona" class="prank-up-persona hidden"></div>' +
      '<div class="prank-up-side prank-up-side-l"><div id="prank-up-bubble-pharm" class="prank-up-bubble prank-up-bubble-pharm hidden"><div class="cb-speaker"></div><div class="cb-text"></div></div></div>' +
      '<div id="prank-up-facewrap" class="prank-up-facewrap">' +
      '<div id="prank-up-face" class="prank-up-face"></div>' +
      '<div id="prank-up-marks" class="prank-up-marks"></div>' +
      '<div id="prank-up-stars" class="prank-up-stars"></div>' +
      '<button id="prank-up-hit" type="button" class="prank-up-hit" aria-label="攻擊病人"></button>' +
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

    // 委屈大對話框直接點也能用釘書機釘爆它閉嘴
    const pBub = $('prank-up-bubble-patient');
    pBub.addEventListener('click', (ev) => {
      if (!pBub.classList.contains('giant') || !playable()) return;
      if (selectedWeapon === 'stapler') onAvatarClick(ev);
    });

    const bar = $('prank-up-bar');
    const upStance = document.createElement('button');
    upStance.id = 'prank-up-stance-btn';
    upStance.type = 'button';
    upStance.className = 'prank-stance-btn';
    upStance.title = '切換客氣／惡質藥師（快捷鍵 Tab）';
    upStance.addEventListener('mousedown', (ev) => ev.preventDefault());
    upStance.addEventListener('click', () => {
      sfx('playClick');
      setStance(stance === 'rude' ? 'polite' : 'rude');
    });
    bar.appendChild(upStance);
    bar.appendChild(buildWeaponBar('prank-up'));

    const items = document.createElement('div');
    items.className = 'prank-up-items';
    ITEMS.forEach((it) => {
      const b = document.createElement('div');
      b.className = 'prank-item prank-up-item';
      b.dataset.item = it.id;
      b.title = `${it.name}（點一下直接砸或往上甩）`;
      b.innerHTML = it.svg;
      b.addEventListener('pointerdown', (ev) => startThrow(it, b, ev));
      items.appendChild(b);
    });
    bar.appendChild(items);

    [['threat', '再鬧叫保全'], ['taunt', '開嘴砲'], ['slam', '拍桌']].forEach(([act, label]) => {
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

    // 導覽列「▲ 病人」
    const pill = document.createElement('button');
    pill.id = 'nav-up';
    pill.type = 'button';
    pill.className = 'nav-pill';
    pill.title = '往上看病人的臉 (快捷鍵 W / ↑)';
    pill.textContent = '▲ 病人';
    pill.addEventListener('click', () => { if (upOpen) exitUp(); else enterUp(); });
    document.querySelector('.hud-nav').appendChild(pill);

    // 修正 A1：在往上視角點左右導覽時保留 game.js 剛設定的 cameraTarget
    ['nav-left', 'nav-center', 'nav-right'].forEach((id) => {
      const n = $(id);
      if (n) n.addEventListener('click', onNavOther);
    });

    bubbleObserver = new MutationObserver(() => {
      syncUpBubbles();
      if (visitKey() !== cur.key) sync();
      else refreshFace();
    });
    bubbleObserver.observe($('patient-portrait'), { childList: true });
    ['bubble-patient', 'bubble-pharmacist'].forEach((id) => {
      bubbleObserver.observe($(id), { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] });
    });

    upKeyHandler = (ev) => {
      if (mode() === 'off' || !built) return;
      if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const k = ev.key;
      if (k === 'Tab') {
        ev.preventDefault();
        sfx('playClick');
        setStance(stance === 'rude' ? 'polite' : 'rude');
      } else if (k === 'w' || k === 'W' || k === 'ArrowUp') { if (enterUp()) ev.preventDefault(); }
      else if (k === 's' || k === 'S' || k === 'ArrowDown') { if (exitUp()) ev.preventDefault(); }
      else if (!upOpen && C.snapNav && (k === 'a' || k === 'A' || k === 'ArrowLeft')) {
        if (snapStep(-1)) ev.preventDefault();
      } else if (!upOpen && C.snapNav && (k === 'd' || k === 'D' || k === 'ArrowRight')) {
        if (snapStep(1)) ev.preventDefault();
      } else if (k >= '1' && k <= '6') {
        const w = WEAPONS[Number(k) - 1];
        if (w) { selectWeapon(w.id); sfx('playClick'); }
      }
    };
    window.addEventListener('keydown', upKeyHandler);
  }
  function onNavOther() { if (upOpen) exitUp({ keepTarget: true }); }

  function removeUpView() {
    window.removeEventListener('keydown', upKeyHandler);
    upKeyHandler = null;
    if (bubbleObserver) { bubbleObserver.disconnect(); bubbleObserver = null; }
    document.querySelector('#patient-avatar-wrap .prank-up-leaving')?.remove();
    const desk = $('patient-portrait');
    if (desk.querySelector('.prank-up-facestack')) {
      const visual = S()?.currentVisit?.visual;
      desk.innerHTML = visual ? G().buildPatientSVG(visual) : '';
    }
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

  function enterUp() {
    const s = S();
    const layer = $('prank-up');
    if (!s || !layer || !built || mode() === 'off' || upOpen) return false;
    if (!s.started || s.paused || s.finished || modalOpen()) return false;
    if (s.heldBags.length > 0 || s.draggingDoc || ghost) return false;
    upOpen = true;
    s.prankUpView = true;
    s.cameraTarget = 0.5;
    s.keys.left = false;
    s.keys.right = false;
    document.body.classList.add('prank-up-open');
    $('nav-up').classList.add('active');
    layer.classList.remove('closing');
    layer.classList.add('open');
    anim(layer, [{ transform: 'translateY(-100%)' }, { transform: 'translateY(0)' }], { duration: 240, easing: 'ease-out' });
    syncUpBubbles();
    refreshFace();
    sync();
    return true;
  }
  function exitUp(opts) {
    const s = S();
    const layer = $('prank-up');
    const keepTarget = !!(opts && opts.keepTarget);
    if (!upOpen) { if (s && !layer) s.prankUpView = false; return false; }
    upOpen = false;
    if (s) {
      s.prankUpView = false;
      if (!keepTarget) s.cameraTarget = 0.5;
    }
    document.body.classList.remove('prank-up-open');
    const pill = $('nav-up');
    if (pill) pill.classList.remove('active');
    if (layer) {
      layer.classList.add('closing');
      const a = anim(layer, [{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }], { duration: 240, easing: 'ease-in' });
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

  function shakeFace(strong, dir, heavy) {
    if (!upOpen) return;
    const d = dir || 1;
    const amp = heavy ? 72 : (strong ? 52 : 22);
    const rot = heavy ? 14 : (strong ? 9 : 4);
    anim($('prank-up-facewrap'), [
      { transform: 'translateX(0) rotate(0)' },
      { transform: `translateX(${amp * d}px) rotate(${rot * d}deg)` },
      { transform: `translateX(${-amp * 0.35 * d}px) rotate(${-rot * 0.4 * d}deg)` },
      { transform: 'translateX(0) rotate(0)' }
    ], { duration: heavy ? 360 : (strong ? 260 : 220), easing: 'ease-out' });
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
      ], { duration: 500, easing: 'ease-out' });
      if (a) a.onfinish = () => st.remove(); else st.remove();
    }
  }

  function upHitFx(kind, dir, heavy) {
    hitUntil = prankNow() + HIT_FACE_MS;
    setTimeout(refreshFace, HIT_FACE_MS + 30);
    if (upOpen) {
      spawnUpStars();
      shakeFace(kind === 'punch', dir, heavy);
    }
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
    const size = rnd(fr.width * 0.2, fr.width * 0.38);
    let x = 0, y = 0, found = false;
    for (let i = 0; i < 30 && !found; i++) {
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

  function showLeaving(v, blooded) {
    // 離場時 game.js 已清空原本的立繪位置，在玩家目前看到的視角播放退場。
    const wrap = upOpen ? $('prank-up-facewrap') : $('patient-avatar-wrap');
    if (!wrap || !v) return;
    const el = buildFaceEl(v, 'scared', blooded);
    el.classList.add('prank-up-leaving');
    wrap.appendChild(el);
    const a = anim(el, [{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(60%)', opacity: 0 }], { duration: 600, easing: 'ease-in' });
    if (a) a.onfinish = () => el.remove(); else setTimeout(() => el.remove(), 600);
  }

  // ================================================================ 虛構院名（惡搞模式）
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
      try { global.localStorage.setItem(STORAGE_KEY, m); } catch (e) { /* file:// 下略過 */ }
    }
    if (m === 'off') brandingOff();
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
    eventCues = [];
    clockValue = 0;
    clockWall = Date.now();
    clockRunning = false;
    R = freshRun();
    cur = freshPatient(null);
    selectedWeapon = 'fist';
    stance = 'polite';
    notoriety = 0;
    comboCount = 0;
    if (stampOriginal !== null) setGameoverStamp(null);
    hideBanner();
    const m = mode();
    const st = S();
    if (st && st.tutorial) selectMode('off', false);
    if (m === 'off') {
      teardown();
      brandingOff();
      return;
    }
    if (built && builtMode !== m) teardown();
    build();
    selectWeapon('fist');
    setStance('polite');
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
      ['打／武器', `${R.punches} 次`],
      ['濺血病人', `${R.bloodPatients} 位`],
      ...(isCost() ? [['嚇跑', `${R.fled} 位`]] : []),
      ['威脅', `${R.threats} 次`],
      ['嗆聲／拍桌', `${R.taunts}／${R.slams} 次`],
      ['糾紛', `${R.disputes} 次`],
      ['偷卡', `${R.steals} 張`],
      ...(R.stealCash > 0 ? [['偷現金', `${R.stealCash} 張`]] : []),
      ['被抓', `${R.caught} 次`],
      ['私房錢', `NT$ ${R.stash.toLocaleString('en-US')}`]
    ];
    if (R.combos > 0) rows.push(['地獄連招', `${R.combos} 次`]);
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
    const total = R.throws + R.punches + R.threats + R.taunts + R.slams + R.steals + R.stealCash;
    if (total >= 20) return g.chaosHigh + extra;
    if (total >= 8) return g.chaosMid + extra;
    return g.chaosLow + extra;
  }

  // Ambition 高度：依因果行為軌跡頒發台灣醫院地獄執業稱號
  function pharmacistTitle() {
    if (R.stash >= 3000) return '【白袍扒手大師】';
    if ((R.weaponHits.bat || 0) >= 2 || R.bloodPatients >= 2) return '【藥局球棒隊隊長】';
    if (R.rudeActs >= 2 && R.punches <= 1 && R.throws <= 1) return '【嘴砲醫院門神】';
    if (R.politeActs >= 2 && (R.punches >= 2 || R.throws >= 2)) return '【表面微笑內心想砍人】';
    if (R.politeActs >= 2 && R.rudeActs === 0 && R.punches === 0 && R.throws === 0) return '【聖母院活菩薩】';
    if (R.brokenCount >= 2) return '【奧客物理超渡師】';
    return '【嘴砲醫院值班藥師】';
  }

  function onSummary() {
    const old = $('prank-summary');
    if (old) old.remove();
    if (mode() === 'off') return;
    const s = S();
    const title = $('summary-title');
    title.textContent = title.textContent.replace('發藥績效報告', '惡搞績效報告');
    const encore = R.crowdWins ? `　全場起鬨 ${R.crowdWins} 次，抖內共 $${R.tips}` : '';
    $('summary-grade-line').textContent = `${pharmacistTitle()} ${s.pharmacist.name} 藥師：${gradeLine()}${encore}`;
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

  // 測試用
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
      stealCash: R.stealCash,
      caught: R.caught,
      stash: R.stash,
      combos: R.combos,
      hits: cur.hits,
      anger: cur.anger,
      disputed: cur.disputed,
      splats: cur.splats,
      upSplats: cur.upSplats,
      up: upOpen,
      faceExpr: currentExpr(),
      weapon: selectedWeapon,
      stance,
      persona: cur.persona,
      resolve: cur.resolve,
      maxResolve: cur.maxResolve,
      broken: cur.broken,
      issue: activeIssue(),
      notoriety,
      lootDrops: R.lootDrops,
      politeActs: R.politeActs,
      rudeActs: R.rudeActs,
      brokenCount: R.brokenCount,
      title: pharmacistTitle(),
      disputesCountered: R.disputesCountered,
      bribes: R.bribes,
      activeDispute: cur.activeDispute ? { kind: cur.activeDispute.kind, stage: cur.activeDispute.stage, viral: !!cur.activeDispute.viral, hp: cur.activeDispute.hp || 0 } : null,
      muted: isMutedNow(),
      blinded: isBlindedNow(),
      comboCount,
      story: { ...cur.story }, crowdWins: R.crowdWins, tips: R.tips
    };
  }
  function setComplaint(n) { R.complaint = n; updateChip(); }
  function setStash(n) { R.stash = n; updateStash(); }

  global.PharmacyPrank = {
    config: PRANK_CONFIG,
    lines: LINES,
    weapons: WEAPONS,
    onReset,
    onVisitDone,
    onSummary,
    summaryRows,
    runtime,
    setComplaint,
    setStash,
    selectWeapon,
    setStance,
    setPersona,
    activeIssue,
    triggerDispute,
    buySupervisorBoba,
    snapStep,
    faces: PRANK_FACES,
    faceExprs: FACE_EXPRS,
    pickFace,
    enterUp,
    exitUp
  };

  document.addEventListener('DOMContentLoaded', initPicker);
})(window);
