/**
 * Taiwan Hospital Pharmacy — Authentic NTUH Patient, General & Continuous Prescription,
 * Confusable Name/DOB Generator, Clutter, and Stage 1 / 2 / 3 / 4 (Multi-Rx Visits) Data
 */
(function (global) {
  'use strict';

  const DEFAULT_CONFIG = {
    testMode: false,
    refillIntervalSec: 15,   // 補藥間隔秒數
    messyLayoutRate: 33.3,   // 文件凌亂擺放機率 (%)
    missingCardRate: 15,     // 未出示健保卡機率 (%)
    creditCardRate: 15,      // 拿出信用卡取代健保卡機率 (%)
    mismatchCardRate: 15,    // 健保卡資料不符機率 (%)
    clutterChance: 60,       // 櫃台出現不相干干擾物品機率 (%)
    clutterMaxCount: 3,      // 單次最多出現幾個干擾物品
    doubleBagRate: 5,        // 取藥時黏住兩袋機率 (%)
    wrongDobRate: 10,        // 領藥人回覆錯誤病人生日機率 (%)
    immediateShowRate: 66.7, // 叫號後立即出現機率 (%)
    earlyPatientRate: 45,    // 未到號病人插入隊伍機率 (%)
    // Stage 2+ Continuous Prescription parameters
    continuousRxRate: 80,    // 時段二～四：連續處方箋比例 (%)
    refill23Rate: 70,        // 連處為第 2 或第 3 次領藥比例 (%)
    askSlipRate: 34,         // 需詢問才出示本次號碼牌機率 (%)
    hiddenSlipRate: 33,      // 本次號碼牌夾在文件中機率 (%)
    missingRxRate: 10,       // 連處第 2、3 次只給號碼單、未主動給處方箋機率 (%)
    // Stage 3+ A/B Window parameters
    wrongWindowRate: 40,     // B 窗口病人／處方誤排機率 (%)
    // Stage 4 Multi-Prescription parameters
    multiRxRate: 85,         // 時段四：一次攜帶 2～3 張處方箋機率 (%)
    diffPersonMultiRate: 10, // 時段四：複數處方非同一人機率 (%)（90% 同一人）
    stackedRxRate: 5         // 時段四：處方箋異常整齊疊放藏住下方處方機率 (%)
  };

  const SURNAMES = [
    '陳', '林', '黃', '張', '李', '王', '吳', '劉', '蔡', '楊',
    '許', '鄭', '謝', '郭', '洪', '邱', '曾', '廖', '賴', '徐'
  ];

  const MALE_NAMES = [
    '志明', '冠宇', '家豪', '俊傑', '建宏', '柏翰', '承恩', '文雄',
    '宗翰', '明哲', '政宏', '國華', '宇軒', '世昌', '信宏', '韋廷'
  ];

  const FEMALE_NAMES = [
    '淑芬', '怡君', '美玲', '雅婷', '佳穎', '郁婷', '淑惠', '佩珊',
    '惠美', '詩涵', '雅筑', '玉蘭', '心怡', '靜宜', '秀英', '思妤'
  ];

  const LOOKALIKE_NAME_PAIRS = [
    { a: { name: '林怡君', gender: 'F' }, b: { name: '林怡均', gender: 'F' } },
    { a: { name: '張建宏', gender: 'M' }, b: { name: '張健宏', gender: 'M' } },
    { a: { name: '王淑芬', gender: 'F' }, b: { name: '王淑芳', gender: 'F' } },
    { a: { name: '吳冠宇', gender: 'M' }, b: { name: '吳冠羽', gender: 'M' } },
    { a: { name: '陳雅婷', gender: 'F' }, b: { name: '陳雅萍', gender: 'F' } },
    { a: { name: '黃志明', gender: 'M' }, b: { name: '黃志銘', gender: 'M' } },
    { a: { name: '李家豪', gender: 'M' }, b: { name: '李嘉豪', gender: 'M' } },
    { a: { name: '蔡佩珊', gender: 'F' }, b: { name: '蔡佩瑜', gender: 'F' } }
  ];

  const PHARMACIST_NAMES = ['林怡臻', '陳柏宇', '王雅惠', '張家銘', '黃婉婷', '吳宗憲'];

  const DEPARTMENTS = [
    { name: '家醫部', doctor: '周明德', icd: 'J06.9' },
    { name: '內科部', doctor: '林佳樺', icd: 'E11.9' },
    { name: '心臟內科', doctor: '吳政達', icd: 'I10' },
    { name: '耳鼻喉部', doctor: '蔡宗翰', icd: 'J30.4' },
    { name: '骨科部', doctor: '許宏毅', icd: 'M54.5' },
    { name: '腸胃肝膽科', doctor: '陳佩君', icd: 'K21.9' },
    { name: '皮膚部', doctor: '黃建銘', icd: 'L40.0' },
    { name: '神經部', doctor: '張育誠', icd: 'G43.9' }
  ];

  const MEDICATIONS = [
    {
      zh: '普拿疼 500mg', en: 'Acetaminophen 500 mg/tab', generic: 'Acetaminophen',
      route: 'PO', dose: '1 tab', freq: 'TID', qty: '9 tab',
      nhiCode: 'AC42159100', days: '3天', usage: '每日三次，飯後口服'
    },
    {
      zh: '脈優錠 5mg', en: 'Norvasc 5 mg/tab', generic: 'Amlodipine',
      route: 'PO', dose: '1 tab', freq: 'QD', qty: '28 tab',
      nhiCode: 'BC21571100', days: '28天', usage: '每日一次，早上口服'
    },
    {
      zh: '冠脂妥膜衣錠 10mg', en: 'Crestor 10 mg/tab', generic: 'Rosuvastatin',
      route: 'PO', dose: '1 tab', freq: 'HS', qty: '28 tab',
      nhiCode: 'BC24124100', days: '28天', usage: '每日一次，睡前口服'
    },
    {
      zh: '耐適恩錠 40mg', en: 'Nexium 40 mg/tab', generic: 'Esomeprazole',
      route: 'PO', dose: '1 tab', freq: 'QD', qty: '28 tab',
      nhiCode: 'BC23221100', days: '28天', usage: '每日一次，早餐前口服'
    },
    {
      zh: '驅異樂膜衣錠 5mg', en: 'Xyzal 5 mg/tab', generic: 'Levocetirizine',
      route: 'PO', dose: '1 tab', freq: 'HS', qty: '28 tab',
      nhiCode: 'BC23859100', days: '28天', usage: '每日一次，睡前口服'
    },
    {
      zh: '滅咳康複合膠囊', en: 'Medicon-A Cap', generic: 'Dextromethorphan comp.',
      route: 'PO', dose: '1 cap', freq: 'TID', qty: '9 cap',
      nhiCode: 'AC29842100', days: '3天', usage: '每日三次，飯後口服'
    },
    {
      zh: '庫魯化錠 500mg', en: 'Glucophage 500 mg/tab', generic: 'Metformin',
      route: 'PO', dose: '1 tab', freq: 'BID', qty: '56 tab',
      nhiCode: 'BC22749100', days: '28天', usage: '每日二次，隨餐口服'
    },
    {
      zh: '保栓通膜衣錠 75mg', en: 'Plavix 75 mg/tab', generic: 'Clopidogrel',
      route: 'PO', dose: '1 tab', freq: 'QD', qty: '28 tab',
      nhiCode: 'BC22932100', days: '28天', usage: '每日一次，飯後口服'
    },
    {
      zh: '莫痛寧膜衣錠 400mg', en: 'Ibuprofen 400 mg/tab', generic: 'Ibuprofen',
      route: 'PO', dose: '1 tab', freq: 'PRN', qty: '6 tab',
      nhiCode: 'AC35102100', days: '3天', usage: '需要時服用，飯後口服'
    },
    {
      zh: '胃利贊膜衣錠 20mg', en: 'Famotidine 20 mg/tab', generic: 'Famotidine',
      route: 'PO', dose: '1 tab', freq: 'BID', qty: '28 tab',
      nhiCode: 'AC40118100', days: '14天', usage: '每日二次，早晚飯後'
    }
  ];

  const CREDIT_BANKS = [
    { name: '台灣商業銀行', network: 'VISA', color: '#1b365d', accent: '#d4af37' },
    { name: '寶島聯名卡', network: 'Mastercard', color: '#2b2d42', accent: '#e07a5f' },
    { name: '玉山金控御璽卡', network: 'JCB', color: '#1d4d4f', accent: '#c9a227' }
  ];

  const BANKNOTE_TYPES = [
    { denom: 100, zh: '壹佰圓', bg: 'linear-gradient(135deg, #c95a5a 0%, #a93c3f 55%, #d67672 100%)', border: '#7f2629', serial: 'AB482910CD' },
    { denom: 500, zh: '伍佰圓', bg: 'linear-gradient(135deg, #9a6c4f 0%, #7a5038 55%, #b38364 100%)', border: '#593724', serial: 'EF719304GH' },
    { denom: 1000, zh: '壹仟圓', bg: 'linear-gradient(135deg, #3e6b9c 0%, #2a4d75 55%, #5584b5 100%)', border: '#1d3756', serial: 'JK903412LM' }
  ];

  const PORTRAIT_COLORS = [
    { jacket: '#3b5998', hair: '#2a2a2a', skin: '#f2cba5', mask: true },
    { jacket: '#8c4a4a', hair: '#3d2b1f', skin: '#f5d5b8', mask: true },
    { jacket: '#4d7c6f', hair: '#4a4a4a', skin: '#ecc29b', mask: false },
    { jacket: '#6b5b7b', hair: '#1e1e1e', skin: '#f6d8bc', mask: true },
    { jacket: '#9a7b4f', hair: '#6c6c6c', skin: '#e8be96', mask: true },
    { jacket: '#3d6b82', hair: '#2c221e', skin: '#f3cfa8', mask: false }
  ];

  const ID_LETTERS = 'ABCDEFGHJKLMNPQRSTUVXYWZ';
  const TODAY = new Date(2026, 11, 9);

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function pad2(n) { return String(n).padStart(2, '0'); }
  function pad3(n) { return String(n).padStart(3, '0'); }
  function pad4(n) { return String(n).padStart(4, '0'); }

  function formatDateAD(d) {
    return `${d.getFullYear()}/${pad2(d.getMonth() + 1)}/${pad2(d.getDate())}`;
  }

  function formatDateROC(d) {
    return `${d.getFullYear() - 1911}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())}`;
  }

  function addDays(base, days) {
    const d = new Date(base.getTime());
    d.setDate(d.getDate() + days);
    return d;
  }

  function generateTaiwanId(gender) {
    const letter = ID_LETTERS[randInt(0, ID_LETTERS.length - 1)];
    const firstDigit = gender === 'M' ? '1' : '2';
    let rest = '';
    for (let i = 0; i < 8; i++) rest += String(randInt(0, 9));
    return letter + firstDigit + rest;
  }

  function makeDobObject(rocYear, month, day) {
    return {
      rocYear,
      adYear: rocYear + 1911,
      month,
      day,
      rocShort: `${pad3(rocYear)}/${pad2(month)}/${pad2(day)}`,
      ntuhShort: `${rocYear}/${pad2(month)}/${pad2(day)}`,
      spoken: `民國 ${rocYear} 年 ${month} 月 ${day} 日`,
      monitorDisplay: `民國 ${rocYear} 年 ${pad2(month)} 月 ${pad2(day)} 日`
    };
  }

  function generateDob(excludeRocShort) {
    let dob;
    let tries = 0;
    do {
      const rocYear = randInt(38, 95);
      const month = randInt(1, 12);
      const maxDay = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
      const day = randInt(1, maxDay);
      dob = makeDobObject(rocYear, month, day);
      tries++;
    } while (excludeRocShort && dob.rocShort === excludeRocShort && tries < 20);
    return dob;
  }

  function generateWrongDob(realDob) {
    const mode = randInt(0, 2);
    let rocYear = realDob.rocYear;
    let month = realDob.month;
    let day = realDob.day;

    if (mode === 0) {
      const shift = pick([-3, -2, -1, 1, 2, 3, 5]);
      rocYear = Math.max(30, Math.min(99, rocYear + shift));
      if (rocYear === realDob.rocYear) rocYear += 1;
    } else if (mode === 1) {
      month = ((month - 1 + pick([1, 2, 3, 9, 10])) % 12) + 1;
    } else {
      day = ((day - 1 + pick([2, 3, 5, 7, 10])) % 28) + 1;
    }
    return { rocYear, month, day, spoken: `民國 ${rocYear} 年 ${month} 月 ${day} 日` };
  }

  function generatePersonName(gender, excludeName) {
    let full = '';
    let tries = 0;
    do {
      full = pick(SURNAMES) + (gender === 'M' ? pick(MALE_NAMES) : pick(FEMALE_NAMES));
      tries++;
    } while (full === excludeName && tries < 10);
    return full;
  }

  function generateCreditCardNumber() {
    const g = () => String(randInt(1000, 9999));
    return `4${randInt(100, 999)} ${g()} ${g()} ${g()}`;
  }

  function generateBarcodeDigits(queueNum, dateObj, winPrefix) {
    const d = dateObj || TODAY;
    const ymd = `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
    return `${ymd}01${winPrefix || 'A'}${pad3(queueNum)}`;
  }

  function generateBagBarcode(queueNum, winPrefix) {
    return `BAG261209${winPrefix || 'A'}${pad3(queueNum)}`;
  }

  function generateAccountBarcode(queueNum) {
    return `10T0${randInt(100, 999)}${pad3(queueNum)}8`;
  }

  function generateNHICardNo() {
    const g = () => String(randInt(1000, 9999));
    return `0000 ${g()} ${g()}`;
  }

  function generateClutterItems(patientName, hasCreditOrMissingCard, cfg, excludeTypes) {
    const chance = (cfg.clutterChance ?? DEFAULT_CONFIG.clutterChance) / 100;
    const maxCount = Math.max(0, Math.min(5, Math.round(cfg.clutterMaxCount ?? DEFAULT_CONFIG.clutterMaxCount)));
    if (maxCount === 0 || Math.random() >= chance) return [];

    const allowClutterCredit = !hasCreditOrMissingCard;
    const excluded = new Set(excludeTypes || []);
    const types = ['banknote', 'reg_ticket', 'blood_slip', 'med_receipt'].filter((t) => !excluded.has(t));
    if (allowClutterCredit && !excluded.has('clutter_credit')) types.push('clutter_credit');

    const shuffled = shuffle(types);
    const count = randInt(1, Math.min(maxCount, shuffled.length));
    const chosen = shuffled.slice(0, count);

    return chosen.map((type, idx) => {
      if (type === 'banknote') return { id: `clutter-${idx}`, type, data: pick(BANKNOTE_TYPES) };
      if (type === 'reg_ticket') {
        return {
          id: `clutter-${idx}`,
          type,
          data: {
            counter: pick(['掛號櫃檯', '批價櫃檯', '檢驗抽號']),
            ticketNo: `${pick(['C', 'D', 'E'])}-${randInt(101, 498)}`,
            ahead: randInt(2, 18),
            time: `08:${pad2(randInt(1, 55))}`
          }
        };
      }
      if (type === 'blood_slip') {
        return {
          id: `clutter-${idx}`,
          type,
          data: {
            patientName,
            labNo: `LAB-${randInt(20400, 98999)}`,
            tests: pick(['CBC / GOT / GPT / Creatinine', 'HbA1c / Fasting Glucose / Lipid', 'TSH / Free T4 / Electrolytes']),
            fasting: Math.random() < 0.6 ? '需空腹 8 小時' : '無須空腹'
          }
        };
      }
      if (type === 'med_receipt') {
        const copay = pick([150, 240, 360, 420]);
        return {
          id: `clutter-${idx}`,
          type,
          data: {
            patientName,
            receiptNo: `R261209-${randInt(1000, 9999)}`,
            regFee: 100,
            copay,
            total: 100 + copay
          }
        };
      }
      const bank = pick(CREDIT_BANKS);
      return {
        id: `clutter-${idx}`,
        type: 'clutter_credit',
        data: {
          bank: bank.name,
          network: bank.network,
          color: bank.color,
          accent: bank.accent,
          number: generateCreditCardNumber(),
          expiry: `${pad2(randInt(1, 12))}/${randInt(27, 31)}`
        }
      };
    });
  }

  function createPersonProfile(name, gender, dob) {
    return {
      ownerKey: `P-${name}-${dob.rocShort}-${randInt(100, 999)}`,
      name,
      honorific: gender === 'M' ? '先生' : '小姐',
      gender,
      dob,
      nationalId: generateTaiwanId(gender),
      nhiCardNo: generateNHICardNo(),
      wrongDob: generateWrongDob(dob),
      visual: Object.assign({}, pick(PORTRAIT_COLORS), {
        gender,
        glasses: Math.random() < 0.4,
        elderly: dob.rocYear < 52
      })
    };
  }

  function buildConfusableIdentities(count) {
    const identities = new Array(count).fill(null);
    const indices = shuffle(Array.from({ length: count }, (_, i) => i));
    const pairPool = shuffle(LOOKALIKE_NAME_PAIRS);

    const usedNameDobKeys = new Set();
    const usedNames = new Set();

    function registerIdentity(idx, name, gender, dob) {
      identities[idx] = createPersonProfile(name, gender, dob);
      usedNameDobKeys.add(`${name}|${dob.rocShort}`);
      usedNames.add(name);
    }

    // 1. Exact SAME NAME, DIFFERENT DOB pair
    const sameNameGender = Math.random() < 0.5 ? 'M' : 'F';
    const sharedName = generatePersonName(sameNameGender);
    const dobA = generateDob();
    const dobB = generateDob(dobA.rocShort);
    registerIdentity(indices[0], sharedName, sameNameGender, dobA);
    registerIdentity(indices[1], sharedName, sameNameGender, dobB);

    // 2. Two LOOK-ALIKE NAME pairs
    const lp1 = pairPool[0];
    registerIdentity(indices[2], lp1.a.name, lp1.a.gender, generateDob());
    registerIdentity(indices[3], lp1.b.name, lp1.b.gender, generateDob());

    const lp2 = pairPool[1];
    registerIdentity(indices[4], lp2.a.name, lp2.a.gender, generateDob());
    registerIdentity(indices[5], lp2.b.name, lp2.b.gender, generateDob());

    // 3. Exact SAME BIRTHDAY, DIFFERENT NAMES pair
    const sharedDob = generateDob();
    let n1 = generatePersonName('M');
    while (usedNames.has(n1)) n1 = generatePersonName('M');
    let n2 = generatePersonName('F', n1);
    while (usedNames.has(n2) || n2 === n1) n2 = generatePersonName('F', n1);
    registerIdentity(indices[6], n1, 'M', makeDobObject(sharedDob.rocYear, sharedDob.month, sharedDob.day));
    registerIdentity(indices[7], n2, 'F', makeDobObject(sharedDob.rocYear, sharedDob.month, sharedDob.day));

    for (let k = 8; k < count; k++) {
      const idx = indices[k];
      const gender = Math.random() < 0.5 ? 'M' : 'F';
      let name = generatePersonName(gender);
      let dob = generateDob();
      let tries = 0;
      while ((usedNames.has(name) || usedNameDobKeys.has(`${name}|${dob.rocShort}`)) && tries < 25) {
        name = generatePersonName(gender);
        dob = generateDob();
        tries++;
      }
      registerIdentity(idx, name, gender, dob);
    }

    return identities;
  }

  function rollOwnerCardRecord(profile, cfg) {
    let pMiss = Math.max(0, cfg.missingCardRate) / 100;
    let pCred = Math.max(0, cfg.creditCardRate) / 100;
    let pMism = Math.max(0, cfg.mismatchCardRate) / 100;
    const sumAnom = pMiss + pCred + pMism;
    if (sumAnom > 1) {
      pMiss /= sumAnom;
      pCred /= sumAnom;
      pMism /= sumAnom;
    }

    const roll = Math.random();
    let initialCardIssue = 'valid';
    if (roll < pMiss) initialCardIssue = 'missing';
    else if (roll < pMiss + pCred) initialCardIssue = 'credit_card';
    else if (roll < pMiss + pCred + pMism) initialCardIssue = 'mismatch';

    const wrongGender = profile.gender === 'M' ? 'F' : 'M';
    const wrongCardHolder = {
      name: generatePersonName(wrongGender, profile.name),
      dob: generateDob(profile.dob.rocShort),
      nationalId: generateTaiwanId(wrongGender),
      nhiCardNo: generateNHICardNo()
    };

    const bank = pick(CREDIT_BANKS);
    return {
      ownerKey: profile.ownerKey,
      name: profile.name,
      dob: profile.dob,
      nationalId: profile.nationalId,
      nhiCardNo: profile.nhiCardNo,
      initialCardIssue,
      wrongCardHolder,
      creditCard: {
        bank: bank.name,
        network: bank.network,
        color: bank.color,
        accent: bank.accent,
        number: generateCreditCardNumber(),
        expiry: `${pad2(randInt(1, 12))}/${randInt(27, 31)}`
      }
    };
  }

  function buildRxRecord({
    patientKey,
    queueNum,
    windowCode,
    isBVisitor,
    stage,
    profile,
    cfg,
    usedDeptNames
  }) {
    const wrongDobProb = Math.max(0, Math.min(1, cfg.wrongDobRate / 100));
    const contProb = Math.max(0, Math.min(1, (cfg.continuousRxRate ?? DEFAULT_CONFIG.continuousRxRate) / 100));
    const refill23Prob = Math.max(0, Math.min(1, (cfg.refill23Rate ?? DEFAULT_CONFIG.refill23Rate) / 100));
    const missingRxProb = Math.max(0, Math.min(1, (cfg.missingRxRate ?? DEFAULT_CONFIG.missingRxRate) / 100));

    let pAskSlip = Math.max(0, cfg.askSlipRate ?? DEFAULT_CONFIG.askSlipRate) / 100;
    let pHidSlip = Math.max(0, cfg.hiddenSlipRate ?? DEFAULT_CONFIG.hiddenSlipRate) / 100;
    if (pAskSlip + pHidSlip > 1) {
      const s = pAskSlip + pHidSlip;
      pAskSlip /= s;
      pHidSlip /= s;
    }

    // Prefer a distinct department when same person has multiple Rx in Stage 4
    let dept = pick(DEPARTMENTS);
    if (usedDeptNames && usedDeptNames.size < DEPARTMENTS.length) {
      let tries = 0;
      while (usedDeptNames.has(dept.name) && tries < 10) {
        dept = pick(DEPARTMENTS);
        tries++;
      }
      usedDeptNames.add(dept.name);
    }

    const med1 = pick(MEDICATIONS);
    let med2 = pick(MEDICATIONS);
    while (med2.zh === med1.zh) med2 = pick(MEDICATIONS);

    const queueLabel = stage >= 3 ? `${windowCode}-${pad2(queueNum)}` : pad2(queueNum);

    let isContinuous = false;
    let totalRefills = 1;
    let currentRefill = 1;
    let mustKeepPrescription = true;
    let rxSubtitle = '門診一般處方箋';
    let rxDateObj = TODAY;
    let refillDates = [];
    let stampedRefills = [];
    let firstVisitQueueLabel = queueLabel;
    let refillSlip = null;
    let missingContinuousRx = false;

    if (stage >= 2 && Math.random() < contProb) {
      isContinuous = true;
      rxSubtitle = '門診連續處方箋';
      totalRefills = Math.random() < 0.45 ? 2 : 3;

      if (Math.random() < refill23Prob) {
        currentRefill = totalRefills === 2 ? 2 : (Math.random() < 0.5 ? 2 : 3);
      } else {
        currentRefill = 1;
      }

      mustKeepPrescription = (currentRefill === totalRefills);

      const offsetDays = (currentRefill - 1) * 28;
      rxDateObj = addDays(TODAY, -offsetDays);
      const d1 = rxDateObj;
      const d2 = addDays(rxDateObj, 28);
      const d3 = addDays(rxDateObj, 56);
      refillDates = totalRefills === 2
        ? [formatDateAD(d1), formatDateAD(d2), null]
        : [formatDateAD(d1), formatDateAD(d2), formatDateAD(d3)];

      if (currentRefill >= 2) {
        stampedRefills.push({
          refillIndex: 1,
          dateROC: formatDateROC(d1),
          pharmacist: pick(PHARMACIST_NAMES)
        });
      }
      if (currentRefill >= 3) {
        stampedRefills.push({
          refillIndex: 2,
          dateROC: formatDateROC(d2),
          pharmacist: pick(PHARMACIST_NAMES)
        });
      }

      if (currentRefill >= 2) {
        const oldWinPrefix = stage >= 3 ? (Math.random() < 0.5 ? 'B' : 'A') : 'S';
        firstVisitQueueLabel = `${oldWinPrefix}-${pad2(randInt(16, 89))}`;

        // Core Fix #5: 10% chance patient only hands over refill queue slip and WITHHOLDS the continuous prescription!
        missingContinuousRx = Math.random() < missingRxProb;

        const slipKind = Math.random() < 0.5 ? 'refill_ticket' : 'refill_receipt';
        let delivery = 'proactive';
        if (!missingContinuousRx) {
          const dRoll = Math.random();
          if (dRoll < pAskSlip) delivery = 'need_ask';
          else if (dRoll < pAskSlip + pHidSlip) delivery = 'hidden';
        }

        if (slipKind === 'refill_ticket') {
          refillSlip = {
            kind: 'refill_ticket',
            delivery,
            counter: '掛號／連處報到櫃檯',
            ticketNo: `${pick(['C', 'D'])}-${randInt(101, 498)}`,
            todayQueueLabel: queueLabel,
            time: `${stage >= 3 ? '10' : '09'}:${pad2(randInt(1, 55))}`
          };
        } else {
          refillSlip = {
            kind: 'refill_receipt',
            delivery,
            patientName: profile.name,
            receiptNo: `C261209-${randInt(1000, 9999)}`,
            todayQueueLabel: queueLabel,
            refillTag: `連處第 ${currentRefill} 次調劑`,
            copay: 0,
            total: 0
          };
        }
      }
    }

    const isRefill23 = isContinuous && currentRefill >= 2;
    const rxBarcode = isRefill23
      ? generateBarcodeDigits(randInt(210, 899), rxDateObj, windowCode)
      : generateBarcodeDigits(queueNum, TODAY, windowCode);

    return {
      patientKey,
      ownerKey: profile.ownerKey,
      queueNum,
      queueLabel,
      windowCode,
      isBVisitor: !!isBVisitor,
      name: profile.name,
      honorific: profile.honorific,
      gender: profile.gender,
      nationalId: profile.nationalId,
      dob: profile.dob,
      wrongDob: profile.wrongDob,
      wrongBirthdayFirst: Math.random() < wrongDobProb,
      nhiCardNo: profile.nhiCardNo,
      visitSeq: pad4(randInt(1, 24)),
      chartNo: generateAccountBarcode(queueNum),
      barcode: rxBarcode,
      bagBarcode: generateBagBarcode(queueNum, windowCode),
      prescriptionFormat: 'ntuh',
      isContinuous,
      totalRefills,
      currentRefill,
      isRefill23,
      missingContinuousRx,
      mustKeepPrescription,
      rxSubtitle,
      rxDate: formatDateAD(rxDateObj),
      refillDates,
      stampedRefills,
      firstVisitQueueLabel,
      refillSlip,
      dept: dept.name,
      doctor: dept.doctor,
      icdCode: dept.icd,
      meds: [med1, med2],
      warnings: isBVisitor ? ['非本窗口領藥號碼（請引導至 B 窗口）'] : [],
      needsCounseling: false,
      visual: profile.visual,
      bagReady: false,
      served: false
    };
  }

  function makeVisitFromRxList(visitId, rxList, ownersList, stage, cfg, isStackedTrap) {
    const messyProb = Math.max(0, Math.min(1, cfg.messyLayoutRate / 100));
    const isNeatLayout = isStackedTrap ? true : (Math.random() >= messyProb);

    const hasCreditOrMissing = ownersList.some(
      (o) => o.initialCardIssue === 'credit_card' || o.initialCardIssue === 'missing'
    );
    const excludeClutter = [];
    rxList.forEach((rx) => {
      if (rx.refillSlip) {
        if (rx.refillSlip.kind === 'refill_ticket') excludeClutter.push('reg_ticket');
        if (rx.refillSlip.kind === 'refill_receipt') excludeClutter.push('med_receipt');
      }
    });

    const clutterItems = generateClutterItems(rxList[0].name, hasCreditOrMissing, cfg, excludeClutter);

    return {
      visitId,
      rxList,
      owners: ownersList,
      visual: rxList[0].visual,
      isNeatLayout,
      isStackedTrap: !!isStackedTrap,
      clutterItems,
      allBOnly: rxList.every((rx) => rx.isBVisitor),
      completed: false
    };
  }

  /**
   * Generate complete stage dataset:
   * - aRxList: 15 A-window prescriptions (indexed 0..14 -> queueNum 1..15, stored in left baskets!)
   * - visits: Array of counter visits (Stages 1–3: 1 Rx per visit; Stage 4: 1–3 Rx per visit!)
   * - bOnlyVisits: Stage 3 & Stage 4 pure B-window visits that occasionally queue up
   */
  function generateStageDataset(stageNum, configOverride) {
    const stage = Math.max(1, Math.min(4, Math.round(stageNum || 1)));
    const cfg = Object.assign({}, DEFAULT_CONFIG, configOverride || {});

    const aRxList = [];
    const visits = [];
    const bOnlyVisits = [];

    if (stage <= 3) {
      // Stages 1, 2, 3: 15 distinct confusable identities, 1 Rx per A-window visit
      const profiles = buildConfusableIdentities(15);
      profiles.forEach((profile, idx) => {
        const num = idx + 1;
        const rx = buildRxRecord({
          patientKey: `A:${num}`,
          queueNum: num,
          windowCode: 'A',
          isBVisitor: false,
          stage,
          profile,
          cfg
        });
        aRxList.push(rx);
        const ownerRec = rollOwnerCardRecord(profile, cfg);
        visits.push(makeVisitFromRxList(`V-A${num}`, [rx], [ownerRec], stage, cfg, false));
      });

      if (stage === 3) {
        const existingKeys = new Set(aRxList.map((p) => `${p.name}|${p.dob.rocShort}`));
        const nums = shuffle(Array.from({ length: 15 }, (_, i) => i + 1)).slice(0, 7);
        nums.forEach((num, idx) => {
          let name, gender, dob;
          if (idx === 0) {
            const ref = pick(aRxList);
            name = ref.name;
            gender = ref.gender;
            dob = generateDob(ref.dob.rocShort);
          } else {
            gender = Math.random() < 0.5 ? 'M' : 'F';
            name = generatePersonName(gender);
            dob = generateDob();
            while (existingKeys.has(`${name}|${dob.rocShort}`)) dob = generateDob();
          }
          existingKeys.add(`${name}|${dob.rocShort}`);
          const profile = createPersonProfile(name, gender, dob);
          const rx = buildRxRecord({
            patientKey: `B:${idx + 1}`,
            queueNum: num,
            windowCode: 'B',
            isBVisitor: true,
            stage: 3,
            profile,
            cfg
          });
          const ownerRec = rollOwnerCardRecord(profile, cfg);
          bOnlyVisits.push(makeVisitFromRxList(`V-B${idx + 1}`, [rx], [ownerRec], 3, cfg, false));
        });
      }

      return { aRxList, visits, bOnlyVisits };
    }

    // ==================== STAGE 4: MULTI-PRESCRIPTION VISITS ====================
    const multiProb = Math.max(0, Math.min(1, (cfg.multiRxRate ?? 85) / 100));
    const diffPersonProb = Math.max(0, Math.min(1, (cfg.diffPersonMultiRate ?? 10) / 100));
    const stackedProb = Math.max(0, Math.min(1, (cfg.stackedRxRate ?? 5) / 100));
    const wrongWinProb = Math.max(0, Math.min(1, (cfg.wrongWindowRate ?? 40) / 100));

    // Pre-build a pool of confusable identities (for distinct visit owners & family members)
    const identityPool = buildConfusableIdentities(15);
    let poolCursor = 0;
    function nextProfile() {
      const prof = identityPool[poolCursor % identityPool.length];
      poolCursor++;
      return prof;
    }

    // Partition A-window numbers 1..15 into visits of size 1, 2, or 3
    let cursor = 1;
    let visitCounter = 1;
    let bCounter = 1;

    while (cursor <= 15) {
      const remaining = 16 - cursor;
      let aCount = 1;
      if (remaining >= 2 && Math.random() < multiProb) {
        aCount = (remaining >= 3 && Math.random() < 0.45) ? 3 : 2;
      }

      // Check if we also mix a B-window Rx into this visit (when total Rx < 3)
      const mixB = (aCount < 3) && (Math.random() < wrongWinProb * 0.65);
      const totalRxInVisit = aCount + (mixB ? 1 : 0);

      // 90% same person, 10% different people (family members)!
      const isSamePerson = (totalRxInVisit === 1) || (Math.random() >= diffPersonProb);
      const primaryProfile = nextProfile();
      const visitProfiles = [];
      const ownerMap = new Map();

      for (let i = 0; i < totalRxInVisit; i++) {
        const prof = (isSamePerson || i === 0) ? primaryProfile : nextProfile();
        visitProfiles.push(prof);
        if (!ownerMap.has(prof.ownerKey)) {
          ownerMap.set(prof.ownerKey, rollOwnerCardRecord(prof, cfg));
        }
      }

      const usedDepts = new Set();
      const rxList = [];
      const usedNumsInVisit = new Set();

      for (let i = 0; i < aCount; i++) {
        const num = cursor++;
        usedNumsInVisit.add(num);
        const rx = buildRxRecord({
          patientKey: `A:${num}`,
          queueNum: num,
          windowCode: 'A',
          isBVisitor: false,
          stage: 4,
          profile: visitProfiles[i],
          cfg,
          usedDeptNames: usedDepts
        });
        aRxList.push(rx);
        rxList.push(rx);
      }

      if (mixB) {
        let bNum = randInt(1, 15);
        while (usedNumsInVisit.has(bNum)) bNum = randInt(1, 15);
        const bRx = buildRxRecord({
          patientKey: `B:${bCounter++}`,
          queueNum: bNum,
          windowCode: 'B',
          isBVisitor: true,
          stage: 4,
          profile: visitProfiles[aCount],
          cfg,
          usedDeptNames: usedDepts
        });
        rxList.push(bRx);
      }

      // 5% Stacked Hidden Prescription Trap (only when >= 2 visible prescriptions exist on counter!)
      const visibleRxCount = rxList.filter((r) => !r.missingContinuousRx).length;
      const isStackedTrap = (aCount >= 2 && visibleRxCount >= 2) && (Math.random() < stackedProb);

      // If stacked trap triggers, make sure none of the A-window Rx in this stack are missingContinuousRx
      // so all stacked sheets physically sit hidden right under the top sheet!
      if (isStackedTrap) {
        rxList.forEach((r) => { r.missingContinuousRx = false; });
      }

      visits.push(
        makeVisitFromRxList(`V-${visitCounter++}`, rxList, Array.from(ownerMap.values()), 4, cfg, isStackedTrap)
      );
    }

    // Also create 2 pure B-window visits (each 1–2 B prescriptions) that can randomly walk up to Window A
    for (let k = 0; k < 2; k++) {
      const prof = nextProfile();
      const bCount = Math.random() < 0.5 ? 2 : 1;
      const usedDepts = new Set();
      const bRxList = [];
      const bNum1 = randInt(1, 14);
      for (let j = 0; j < bCount; j++) {
        bRxList.push(buildRxRecord({
          patientKey: `B:${bCounter++}`,
          queueNum: bNum1 + j,
          windowCode: 'B',
          isBVisitor: true,
          stage: 4,
          profile: prof,
          cfg,
          usedDeptNames: usedDepts
        }));
      }
      const ownerRec = rollOwnerCardRecord(prof, cfg);
      bOnlyVisits.push(makeVisitFromRxList(`V-BOnly-${k + 1}`, bRxList, [ownerRec], 4, cfg, false));
    }

    return { aRxList, visits, bOnlyVisits };
  }

  global.PharmacyData = {
    DEFAULT_CONFIG,
    generateStageDataset,
    pad2,
    pad3
  };
})(window);
