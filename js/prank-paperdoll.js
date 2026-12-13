// 惡搞版模組化紙娃娃系統：服裝局部換色 + 跨角色台味配件 + 性格視覺線索
(function (global) {
  'use strict';

  // 4 位人類角色的服裝局部換色遮罩（只覆蓋衣物填色區，保留原本膚色、口罩與黑色漫畫線條）
  const OUTFIT_PALETTES = {
    'f-elder': {
      mask: 'img/faces/outfit-f-elder.png',
      variants: [
        { id: 'orig', label: '原色花衫', filter: '' },
        { id: 'teal', label: '青綠碎花', filter: 'saturate(1.15) hue-rotate(165deg) brightness(0.96)' },
        { id: 'indigo', label: '靛藍碎花', filter: 'saturate(1.15) hue-rotate(225deg) brightness(0.95)' },
        { id: 'autumn', label: '秋金碎花', filter: 'saturate(1.1) hue-rotate(45deg) brightness(0.98)' },
        { id: 'sage', label: '草綠碎花', filter: 'saturate(1.05) hue-rotate(110deg) brightness(0.98)' }
      ]
    },
    'm-elder': {
      mask: 'img/faces/outfit-m-elder.png',
      variants: [
        { id: 'orig', label: '原色卡其背心', filter: '' },
        { id: 'olive', label: '軍綠釣魚背心', filter: 'sepia(0.15) saturate(1.4) hue-rotate(55deg) brightness(0.92)' },
        { id: 'navy', label: '藏青背心', filter: 'sepia(0.2) saturate(1.5) hue-rotate(175deg) brightness(0.88)' },
        { id: 'burgundy', label: '酒紅背心', filter: 'sepia(0.25) saturate(1.6) hue-rotate(315deg) brightness(0.88)' },
        { id: 'teal', label: '湖藍背心', filter: 'sepia(0.2) saturate(1.5) hue-rotate(130deg) brightness(0.92)' }
      ]
    },
    'm-adult': {
      mask: 'img/faces/outfit-m-adult.png',
      variants: [
        { id: 'orig', label: '原色淺藍襯衫', filter: '' },
        { id: 'mint', label: '薄荷襯衫', filter: 'saturate(1.35) hue-rotate(-55deg) brightness(0.98)' },
        { id: 'lilac', label: '淡紫襯衫', filter: 'saturate(1.4) hue-rotate(70deg) brightness(0.96)' },
        { id: 'coral', label: '蜜桃襯衫', filter: 'saturate(1.45) hue-rotate(155deg) brightness(0.97)' },
        { id: 'charcoal', label: '深灰襯衫', filter: 'saturate(0.3) brightness(0.78)' }
      ]
    },
    'f-adult': {
      mask: 'img/faces/outfit-f-adult.png',
      variants: [
        { id: 'orig', label: '原色米白西裝', filter: '' },
        { id: 'sage', label: '鼠尾草綠西裝', filter: 'sepia(0.25) saturate(1.5) hue-rotate(70deg) brightness(0.94)' },
        { id: 'rose', label: '乾燥玫瑰西裝', filter: 'sepia(0.25) saturate(1.6) hue-rotate(305deg) brightness(0.94)' },
        { id: 'slate', label: '霧藍西裝', filter: 'sepia(0.25) saturate(1.55) hue-rotate(175deg) brightness(0.92)' },
        { id: 'charcoal', label: '炭灰套裝', filter: 'saturate(0.35) brightness(0.72)' }
      ]
    }
  };

  // 13 款台灣醫院場景跨角色配件（對應 3 個槽位：head / face / neck）
  // 使用 only / exclude 嚴格過濾不合理組合（例如男性不戴髮捲／阿嬤遮陽帽、長輩不戴公司識別證、已有掛胸眼鏡或金項鍊不重疊）
  const ACCESSORIES = [
    // Head / 頭頂・額頭（5 款）
    {
      id: 'temple-cap', slot: 'head', anchor: 'hat', label: '宮廟進香帽',
      src: 'img/faces/acc/acc-head-temple-cap.png',
      motives: ['pride'], personas: ['karen', 'stubborn'], elderly: true,
      exclude: ['f-adult']
    },
    {
      id: 'helmet', slot: 'head', anchor: 'helmet', label: '沒脫安全帽',
      src: 'img/faces/acc/acc-head-helmet.png',
      motives: ['rush'], personas: ['karen', 'stubborn']
    },
    {
      id: 'sunhat', slot: 'head', anchor: 'sunhat', label: '防曬遮陽帽',
      src: 'img/faces/acc/acc-head-sunhat.png',
      motives: ['rules', 'pride'], elderly: true, gender: 'F',
      only: ['f-elder', 'f-adult']
    },
    {
      id: 'curlers', slot: 'head', anchor: 'curlers', label: '美髮院髮捲',
      src: 'img/faces/acc/acc-head-curlers.png',
      motives: ['rush'], personas: ['stubborn', 'karen'], gender: 'F',
      only: ['f-elder', 'f-adult']
    },
    {
      id: 'cooling-patch', slot: 'head', anchor: 'forehead', label: '額頭退熱貼',
      src: 'img/faces/acc/acc-head-cooling-patch.png',
      motives: ['rush', 'rules'], personas: ['karen', 'cooperative'],
      exclude: ['ghost']
    },
    // Face / 眼部・臉頰（4 款）
    {
      id: 'glasses', slot: 'face', anchor: 'eyes', label: '細金框眼鏡',
      src: 'img/faces/acc/acc-face-glasses.png',
      motives: ['rules'], personas: ['cooperative', 'stubborn'],
      exclude: ['f-elder', 'alien', 'gangster']
    },
    {
      id: 'shades', slot: 'face', anchor: 'eyes', label: '復古茶墨鏡',
      src: 'img/faces/acc/acc-face-shades.png',
      motives: ['pride'], personas: ['karen']
    },
    {
      id: 'bandage', slot: 'face', anchor: 'cheek', label: '臉頰 OK 繃',
      src: 'img/faces/acc/acc-face-bandage.png',
      motives: ['rush'], personas: ['stubborn', 'cooperative']
    },
    {
      id: 'salonpas', slot: 'face', anchor: 'cheek', label: '酸痛貼布',
      src: 'img/faces/acc/acc-face-salonpas.png',
      motives: ['rules'], elderly: true,
      exclude: ['cat', 'alien']
    },
    // Neck / 頸部・胸前（4 款）
    {
      id: 'badge', slot: 'neck', anchor: 'pendant', label: '公司識別證',
      src: 'img/faces/acc/acc-neck-badge.png',
      motives: ['rush', 'rules'], elderly: false,
      only: ['m-adult', 'f-adult', 'ghost', 'alien']
    },
    {
      id: 'jade', slot: 'neck', anchor: 'pendant', label: '紅繩玉珮',
      src: 'img/faces/acc/acc-neck-jade.png',
      motives: ['pride'], elderly: true,
      exclude: ['gangster', 'f-elder']
    },
    {
      id: 'fan', slot: 'neck', anchor: 'pendant', label: '頸掛小風扇',
      src: 'img/faces/acc/acc-neck-fan.png',
      motives: ['rush', 'pride'], personas: ['karen', 'stubborn'],
      exclude: ['f-elder']
    },
    {
      id: 'scarf', slot: 'neck', anchor: 'scarf', label: '格子小方巾',
      src: 'img/faces/acc/acc-neck-scarf.png',
      motives: ['pride', 'rules'],
      only: ['f-elder', 'm-elder', 'f-adult', 'ghost']
    }
  ];

  const ACC_MAP = {};
  ACCESSORIES.forEach((a) => { ACC_MAP[a.id] = a; });

  // 各角色 640x640 立繪上的百分比錨點（以配件中心定位）
  // 會在配件去背後透過合成檢查表逐一微調到最佳貼合度
  const CHAR_ANCHORS = {
    'f-elder': {
      hat:      { x: 50, y: 18, w: 42, rot: 0 },
      helmet:   { x: 50, y: 22, w: 50, rot: 0 },
      sunhat:   { x: 50, y: 20, w: 58, rot: 0 },
      curlers:  { x: 50, y: 16, w: 40, rot: 0 },
      forehead: { x: 50, y: 29, w: 18, rot: -3 },
      eyes:     { x: 50, y: 41.5, w: 30, rot: 0 },
      cheek:    { x: 61, y: 49, w: 11.5, rot: 12 },
      pendant:  { x: 50, y: 88, w: 23, rot: 0 },
      scarf:    { x: 50, y: 89, w: 34, rot: 0 }
    },
    'm-elder': {
      hat:      { x: 50, y: 21, w: 41, rot: 0 },
      helmet:   { x: 50, y: 25, w: 47, rot: 0 },
      sunhat:   { x: 50, y: 23, w: 56, rot: 0 },
      curlers:  { x: 50, y: 22, w: 36, rot: 0 },
      forehead: { x: 50, y: 29, w: 18, rot: -2 },
      eyes:     { x: 50, y: 41.5, w: 31, rot: 0 },
      cheek:    { x: 61.5, y: 49, w: 11.5, rot: 12 },
      pendant:  { x: 50, y: 87, w: 23, rot: 0 },
      scarf:    { x: 50, y: 89, w: 34, rot: 0 }
    },
    'm-adult': {
      hat:      { x: 50, y: 18, w: 40, rot: 0 },
      helmet:   { x: 50, y: 22, w: 49, rot: 0 },
      sunhat:   { x: 50, y: 20, w: 56, rot: 0 },
      curlers:  { x: 50, y: 17, w: 38, rot: 0 },
      forehead: { x: 50, y: 29, w: 18, rot: -3 },
      eyes:     { x: 50, y: 41.5, w: 31, rot: 0 },
      cheek:    { x: 60.5, y: 49, w: 11.5, rot: 12 },
      pendant:  { x: 50, y: 87, w: 23, rot: 0 },
      scarf:    { x: 50, y: 88, w: 34, rot: 0 }
    },
    'f-adult': {
      hat:      { x: 50, y: 18, w: 40, rot: 0 },
      helmet:   { x: 50, y: 22, w: 48, rot: 0 },
      sunhat:   { x: 50, y: 20, w: 56, rot: 0 },
      curlers:  { x: 50, y: 18, w: 38, rot: 0 },
      forehead: { x: 50, y: 29, w: 17, rot: -3 },
      eyes:     { x: 50, y: 40.5, w: 29, rot: 0 },
      cheek:    { x: 59.5, y: 48.5, w: 11.5, rot: 12 },
      pendant:  { x: 50, y: 88, w: 22, rot: 0 },
      scarf:    { x: 50, y: 88, w: 33, rot: 0 }
    },
    'alien': {
      hat:      { x: 50, y: 18, w: 39, rot: 0 },
      helmet:   { x: 50, y: 22, w: 46, rot: 0 },
      sunhat:   { x: 50, y: 20, w: 54, rot: 0 },
      curlers:  { x: 50, y: 17, w: 34, rot: 0 },
      forehead: { x: 50, y: 27, w: 17, rot: -3 },
      eyes:     { x: 50, y: 41.5, w: 32, rot: 0 },
      cheek:    { x: 59, y: 51.5, w: 11, rot: 12 },
      pendant:  { x: 50, y: 88, w: 22, rot: 0 },
      scarf:    { x: 50, y: 89, w: 32, rot: 0 }
    },
    'cat': {
      hat:      { x: 50, y: 20, w: 40, rot: 0 },
      helmet:   { x: 50, y: 25, w: 52, rot: 0 },
      sunhat:   { x: 50, y: 22, w: 58, rot: 0 },
      curlers:  { x: 50, y: 22, w: 34, rot: 0 },
      forehead: { x: 50, y: 31, w: 17, rot: -2 },
      eyes:     { x: 50, y: 43, w: 34, rot: 0 },
      cheek:    { x: 64.5, y: 51.5, w: 12, rot: 14 },
      pendant:  { x: 50, y: 90, w: 24, rot: 0 },
      scarf:    { x: 50, y: 92, w: 36, rot: 0 }
    },
    'gangster': {
      hat:      { x: 50, y: 18, w: 41, rot: 0 },
      helmet:   { x: 50, y: 22, w: 48, rot: 0 },
      sunhat:   { x: 50, y: 20, w: 56, rot: 0 },
      curlers:  { x: 50, y: 17, w: 36, rot: 0 },
      forehead: { x: 50, y: 30, w: 17, rot: -3 },
      eyes:     { x: 50, y: 40, w: 30, rot: 0 },
      cheek:    { x: 60, y: 48, w: 11.5, rot: 12 },
      pendant:  { x: 50, y: 89, w: 23, rot: 0 },
      scarf:    { x: 50, y: 89, w: 34, rot: 0 }
    },
    'ghost': {
      hat:      { x: 50, y: 18, w: 40, rot: 0 },
      helmet:   { x: 50, y: 22, w: 48, rot: 0 },
      sunhat:   { x: 50, y: 20, w: 56, rot: 0 },
      curlers:  { x: 50, y: 17, w: 36, rot: 0 },
      forehead: { x: 44, y: 29, w: 16, rot: -4 },
      eyes:     { x: 50, y: 42, w: 30, rot: 0 },
      cheek:    { x: 59.5, y: 51, w: 11.5, rot: 12 },
      pendant:  { x: 50, y: 88, w: 22, rot: 0 },
      scarf:    { x: 50, y: 89, w: 33, rot: 0 }
    }
  };

  // 洗牌袋與近期記憶，避免連續幾位病人重複相同配色或配件
  const outfitBags = new Map();
  const recentAccIds = [];

  function drawOutfitIdx(code) {
    const pal = OUTFIT_PALETTES[code];
    if (!pal || !pal.variants || pal.variants.length <= 1) return 0;
    let bag = outfitBags.get(code);
    if (!bag || bag.length === 0) {
      bag = pal.variants.map((_, i) => i);
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = bag[i]; bag[i] = bag[j]; bag[j] = tmp;
      }
      outfitBags.set(code, bag);
    }
    return bag.pop();
  }

  function weightedPick(items, weightFn) {
    if (!items.length) return null;
    const weights = items.map((it) => Math.max(0.1, weightFn(it)));
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < items.length; i++) {
      r -= weights[i];
      if (r <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  function accWeight(acc, ctx) {
    let w = 1.0;
    const motive = ctx.profile && ctx.profile.motive;
    const persona = ctx.persona;
    const v = ctx.visual || {};
    if (motive && acc.motives && acc.motives.includes(motive)) w += 2.6;
    if (persona && acc.personas && acc.personas.includes(persona)) w += 1.4;
    if (acc.elderly !== undefined) {
      w += (!!v.elderly === acc.elderly) ? 1.5 : -0.6;
    }
    if (acc.gender !== undefined) {
      w += (v.gender === acc.gender) ? 1.3 : -0.7;
    }
    // 近期剛出現過的配件降低權重，保持新鮮感
    if (recentAccIds.includes(acc.id)) w *= 0.22;
    return Math.max(0.15, w);
  }

  function isAllowed(acc, code) {
    if (!acc || !code) return false;
    if (acc.only && !acc.only.includes(code)) return false;
    if (acc.exclude && acc.exclude.includes(code)) return false;
    return true;
  }

  function roll(code, ctx = {}) {
    if (!code || !CHAR_ANCHORS[code]) return { outfitIdx: 0, accs: [] };
    const outfitIdx = drawOutfitIdx(code);
    const isSpecial = !OUTFIT_PALETTES[code];
    // 人類 88% 配戴 1~2 件配件；特殊角色本身辨識度高，60% 配戴 1 件（偶爾 2 件）製造反差喜感
    const rollN = Math.random();
    let count = 0;
    if (isSpecial) {
      count = rollN < 0.40 ? 0 : (rollN < 0.85 ? 1 : 2);
    } else {
      count = rollN < 0.12 ? 0 : (rollN < 0.48 ? 1 : 2);
    }
    const eligible = ACCESSORIES.filter((a) => isAllowed(a, code));
    const usedSlots = new Set();
    const chosen = [];
    for (let i = 0; i < count; i++) {
      const pool = eligible.filter((a) => !usedSlots.has(a.slot));
      const picked = weightedPick(pool, (a) => accWeight(a, ctx));
      if (!picked) break;
      chosen.push(picked.id);
      usedSlots.add(picked.slot);
      recentAccIds.push(picked.id);
      if (recentAccIds.length > 6) recentAccIds.shift();
    }
    return { outfitIdx, accs: chosen };
  }

  function normalize(code, look) {
    if (!look || !code || !CHAR_ANCHORS[code]) return { outfitIdx: 0, accs: [] };
    const pal = OUTFIT_PALETTES[code];
    let outfitIdx = 0;
    if (pal && pal.variants) {
      if (typeof look.outfitIdx === 'number' && look.outfitIdx >= 0 && look.outfitIdx < pal.variants.length) {
        outfitIdx = look.outfitIdx;
      } else if (typeof look.outfit === 'string') {
        const idx = pal.variants.findIndex((v) => v.id === look.outfit);
        if (idx >= 0) outfitIdx = idx;
      }
    }
    const accs = [];
    const usedSlots = new Set();
    const raw = Array.isArray(look.accs) ? look.accs : [];
    raw.forEach((id) => {
      const acc = ACC_MAP[id];
      if (!isAllowed(acc, code)) return;
      if (usedSlots.has(acc.slot)) return;
      usedSlots.add(acc.slot);
      accs.push(acc.id);
    });
    return { outfitIdx, accs };
  }

  function describe(code, look) {
    if (!look) return [];
    const out = [];
    const pal = OUTFIT_PALETTES[code];
    if (pal && look.outfitIdx > 0 && pal.variants[look.outfitIdx]) {
      out.push(pal.variants[look.outfitIdx].label);
    }
    (look.accs || []).forEach((id) => {
      if (ACC_MAP[id]) out.push(ACC_MAP[id].label);
    });
    return out;
  }

  function signature(code, look) {
    if (!look) return '';
    return `${code || ''}:${look.outfitIdx || 0}:${(look.accs || []).join(',')}`;
  }

  // 在 .prank-up-facestack 內、主立繪 <img class="prank-up-img"> 之後疊加換裝圖層
  // 絕不取代第一個 <img>，確保 009/010 測試對主立繪的檢查 100% 相容
  function decorate(wrap, code, look) {
    if (!wrap || !code || !look) return;
    const norm = normalize(code, look);
    const pal = OUTFIT_PALETTES[code];
    const hasOutfit = !!(pal && norm.outfitIdx > 0 && pal.variants[norm.outfitIdx]);
    const hasAccs = norm.accs.length > 0;
    if (!hasOutfit && !hasAccs) return;

    const layer = document.createElement('div');
    layer.className = 'prank-pd-layer';
    layer.setAttribute('aria-hidden', 'true');

    if (hasOutfit) {
      const v = pal.variants[norm.outfitIdx];
      wrap.dataset.outfit = v.id;
      const oImg = document.createElement('img');
      oImg.className = 'prank-pd-outfit';
      oImg.alt = '';
      oImg.draggable = false;
      oImg.src = pal.mask;
      if (v.filter) oImg.style.filter = v.filter;
      oImg.addEventListener('error', () => oImg.remove());
      layer.appendChild(oImg);
    }

    if (hasAccs) {
      const anchors = CHAR_ANCHORS[code] || {};
      wrap.dataset.accs = norm.accs.join(',');
      // 渲染層級：頸部(1) -> 臉部(2) -> 頭頂(3)
      const order = { neck: 1, face: 2, head: 3 };
      const sorted = norm.accs.slice().sort((a, b) => (order[ACC_MAP[a].slot] || 2) - (order[ACC_MAP[b].slot] || 2));
      sorted.forEach((id) => {
        const acc = ACC_MAP[id];
        const pos = anchors[acc.anchor];
        if (!acc || !pos) return;
        const aImg = document.createElement('img');
        aImg.className = `prank-pd-acc prank-pd-slot-${acc.slot}`;
        aImg.dataset.accId = acc.id;
        aImg.alt = '';
        aImg.draggable = false;
        aImg.src = acc.src;
        aImg.style.left = pos.x + '%';
        aImg.style.top = pos.y + '%';
        aImg.style.width = pos.w + '%';
        if (pos.rot) aImg.style.transform = `translate(-50%, -50%) rotate(${pos.rot}deg)`;
        aImg.addEventListener('error', () => aImg.remove());
        layer.appendChild(aImg);
      });
    }

    wrap.appendChild(layer);
  }

  function resetBags() {
    outfitBags.clear();
    recentAccIds.length = 0;
  }

  global.PharmacyPaperdoll = {
    OUTFIT_PALETTES,
    ACCESSORIES,
    CHAR_ANCHORS,
    roll,
    normalize,
    describe,
    signature,
    decorate,
    resetBags
  };
})(window);
