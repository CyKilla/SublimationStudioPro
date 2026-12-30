(function () {
  const blanks = window.SUB_BLANKS || [];
  const params = new URLSearchParams(window.location.search);

  // Exact IDs matched 100% against studio.html
  const tabPage1 = document.getElementById('tabPage1');
  const tabPage2 = document.getElementById('tabPage2');
  const controlsPage1 = document.getElementById('controlsPage1');
  const controlsPage2 = document.getElementById('controlsPage2');
  const goPage2Btn = document.getElementById('goPage2Btn');
  const backPage1Btn = document.getElementById('backPage1Btn');

  const blankSelect = document.getElementById('blankSelect');
  const inpW = document.getElementById('inpW');
  const inpH = document.getElementById('inpH');
  const inpBleed = document.getElementById('inpBleed');
  const chkMirror = document.getElementById('chkMirror');
  const chkGuides = document.getElementById('chkGuides');
  const chkMugOverlay = document.getElementById('chkMugOverlay');

  const bgTemplateSelect = document.getElementById('bgTemplateSelect');
  const bgSwatches = document.getElementById('bgSwatches');
  const bgCol1 = document.getElementById('bgCol1');
  const bgCol2 = document.getElementById('bgCol2');
  const bgImgInput = document.getElementById('bgImgInput');
  const clearBgImgBtn = document.getElementById('clearBgImgBtn');
  const bgImgSliders = document.getElementById('bgImgSliders');
  const bgImgZoom = document.getElementById('bgImgZoom');
  const bgImgAlpha = document.getElementById('bgImgAlpha');

  const layoutSelect = document.getElementById('layoutSelect');
  const spineRibbonRow = document.getElementById('spineRibbonRow');
  const chkSpineRibbon = document.getElementById('chkSpineRibbon');
  const spineRibbonCol = document.getElementById('spineRibbonCol');
  const slotFilesInput = document.getElementById('slotFilesInput');
  const replaceSlotInput = document.getElementById('replaceSlotInput');

  const activeSlotLabel = document.getElementById('activeSlotLabel');
  const clearSlotBtn = document.getElementById('clearSlotBtn');
  const slotMask = document.getElementById('slotMask');
  const slotFrameScale = document.getElementById('slotFrameScale');
  const slotZoom = document.getElementById('slotZoom');
  const slotRot = document.getElementById('slotRot');
  const slotBorderW = document.getElementById('slotBorderW');
  const slotBorderCol = document.getElementById('slotBorderCol');
  const centerPhotoInSlotBtn = document.getElementById('centerPhotoInSlotBtn');

  const newTextInp = document.getElementById('newTextInp');
  const addTextBtn = document.getElementById('addTextBtn');
  const textEditBox = document.getElementById('textEditBox');
  const delTextBtn = document.getElementById('delTextBtn');
  const txtContent = document.getElementById('txtContent');
  const txtFont = document.getElementById('txtFont');
  const txtSize = document.getElementById('txtSize');
  const txtColor = document.getElementById('txtColor');
  const txtStrokeCol = document.getElementById('txtStrokeCol');
  const txtStrokeW = document.getElementById('txtStrokeW');
  const txtBold = document.getElementById('txtBold');
  const txtShadow = document.getElementById('txtShadow');
  const snapTextSpineBtn = document.getElementById('snapTextSpineBtn');

  const colorPresetSelect = document.getElementById('colorPresetSelect');
  const slSat = document.getElementById('slSat');
  const slVib = document.getElementById('slVib');
  const slShad = document.getElementById('slShad');
  const slHigh = document.getElementById('slHigh');
  const slCon = document.getElementById('slCon');
  const slBri = document.getElementById('slBri');
  const slWarm = document.getElementById('slWarm');
  const slVig = document.getElementById('slVig');
  const vSat = document.getElementById('vSat');
  const vVib = document.getElementById('vVib');
  const vShad = document.getElementById('vShad');
  const vHigh = document.getElementById('vHigh');
  const vCon = document.getElementById('vCon');
  const vBri = document.getElementById('vBri');
  const vWarm = document.getElementById('vWarm');
  const vVig = document.getElementById('vVig');
  const resetColoursBtn = document.getElementById('resetColoursBtn');

  const pressRecipeCard = document.getElementById('pressRecipeCard');
  const downloadPngBtn = document.getElementById('downloadPngBtn');
  const printCopies = document.getElementById('printCopies');
  const printOrient = document.getElementById('printOrient');
  const printExactBtn = document.getElementById('printExactBtn');
  const printMount = document.getElementById('printMount');

  const stageInfoText = document.getElementById('stageInfoText');
  const holdCompareBtn = document.getElementById('holdCompareBtn');
  const studioCanvas = document.getElementById('studioCanvas');
  const mockup3dCanvas = document.getElementById('mockup3dCanvas');
  const rot3d = document.getElementById('rot3d');
  const snap3dBtns = document.querySelectorAll('.snap3d');
  const spin3dBtn = document.getElementById('spin3dBtn');

  const PX_MM_300DPI = 300 / 25.4; // 11.8110236 px per mm
  const PREVIEW_PX_MM = 4.2;

  const COLOR_PRESETS = {
    none:   { sat: 0,  vib: 0,  shad: 0,  high: 0,  con: 0,  bri: 0, warm: 0, vig: 0 },
    glass:  { sat: 14, vib: 18, shad: 14, high: 8,  con: 10, bri: 4, warm: 2, vig: 0 },
    mug:    { sat: 12, vib: 10, shad: 8,  high: 5,  con: 8,  bri: 2, warm: 0, vig: 0 },
    slate:  { sat: 15, vib: 14, shad: 18, high: 6,  con: 12, bri: 5, warm: 3, vig: 0 },
    fabric: { sat: 20, vib: 16, shad: 6,  high: 4,  con: 10, bri: 2, warm: 0, vig: 0 }
  };

  function makeEmptySlot() {
    return {
      img: null,
      mask: 'rect',
      frameScale: 94,
      zoom: 100,
      rot: 0,
      panX: 0,
      panY: 0,
      borderW: 0,
      borderCol: '#ffffff'
    };
  }

  const state = {
    blankId: params.get('blank') || 'mug_11oz',
    blankName: '11oz Standard Mug (Full Wrap)',
    w: Number(params.get('w')) || 200,
    h: Number(params.get('h')) || 85,
    bleed: params.get('bleed') !== null ? Number(params.get('bleed')) : 3,
    safe: 6,
    shape: 'rect',
    type3d: 'mug',
    mirror: true,
    temp: '190°C',
    time: '180s',
    pressure: 'Medium',
    tip: '',

    showGuides: true,
    showMugOverlay: true,
    comparingOriginal: false,

    bgTemplate: 'solid',
    bgCol1: '#ffffff',
    bgCol2: '#dbeafe',
    bgImg: null,
    bgZoom: 100,
    bgAlpha: 100,

    layout: 'full_1',
    spineRibbon: false,
    spineRibbonCol: '#e2e8f0',
    slots: Array.from({ length: 8 }, makeEmptySlot),
    activeSlot: 0,

    texts: [],
    activeTextId: null,

    color: { ...COLOR_PRESETS.mug },

    angle3d: 0,
    spinning3d: false
  };

  // Offscreen clean artwork buffer for live 3D texture mapping
  const cleanBuffer = document.createElement('canvas');

  // --- 1. PAGE 1 / PAGE 2 TAB SWITCHING ---
  function switchPage(pageNum) {
    const isP1 = pageNum === 1;
    tabPage1.classList.toggle('active', isP1);
    tabPage2.classList.toggle('active', !isP1);
    controlsPage1.classList.toggle('hidden', !isP1);
    controlsPage2.classList.toggle('hidden', isP1);
  }
  tabPage1.addEventListener('click', () => switchPage(1));
  tabPage2.addEventListener('click', () => switchPage(2));
  goPage2Btn.addEventListener('click', () => switchPage(2));
  backPage1Btn.addEventListener('click', () => switchPage(1));

  // --- 2. POPULATE BLANKS & APPLY PRESETS ---
  function initBlankSelector() {
    blankSelect.innerHTML = '';
    blanks.forEach(b => {
      const opt = document.createElement('option');
      opt.value = b.id;
      opt.textContent = `${b.name} (${b.w}×${b.h}mm)`;
      blankSelect.appendChild(opt);
    });
    const custOpt = document.createElement('option');
    custOpt.value = 'custom';
    custOpt.textContent = '📐 Custom Blank Dimensions (mm)';
    blankSelect.appendChild(custOpt);

    const exists = blanks.some(b => b.id === state.blankId);
    blankSelect.value = exists ? state.blankId : 'custom';
    applyBlankPreset(blankSelect.value, true);

    blankSelect.addEventListener('change', () => applyBlankPreset(blankSelect.value, false));
  }

  function applyBlankPreset(id, fromUrl) {
    const found = blanks.find(b => b.id === id);
    if (found) {
      state.blankId = found.id;
      state.blankName = found.name;
      state.w = found.w;
      state.h = found.h;
      state.bleed = found.bleed;
      state.safe = found.safe || 6;
      state.shape = found.shape || 'rect';
      state.type3d = found.type3d || 'mug';
      state.mirror = Boolean(found.mirror);
      state.temp = found.temp;
      state.time = found.time;
      state.pressure = found.pressure;
      state.tip = found.tip;

      if (found.profile && COLOR_PRESETS[found.profile]) {
        colorPresetSelect.value = found.profile;
        applyColorPreset(found.profile);
      }
    } else {
      state.blankId = 'custom';
      state.blankName = 'Custom Sublimation Blank';
      if (!fromUrl) {
        state.w = Number(inpW.value) || 180;
        state.h = Number(inpH.value) || 130;
        state.bleed = Number(inpBleed.value) || 5;
      }
      state.safe = 8;
      state.shape = 'rect';
      state.type3d = 'metal';
      state.temp = '190°C';
      state.time = '60s';
      state.pressure = 'Medium';
      state.tip = 'Verify mirror setting & protective peel film for your custom blank.';
    }

    inpW.value = state.w;
    inpH.value = state.h;
    inpBleed.value = state.bleed;
    chkMirror.checked = state.mirror;

    updateRecipeAndStageInfo();
    renderAll();
  }

  [inpW, inpH, inpBleed].forEach(el => {
    el.addEventListener('input', () => {
      state.w = Math.max(20, Math.min(600, Number(inpW.value) || 100));
      state.h = Math.max(20, Math.min(600, Number(inpH.value) || 100));
      state.bleed = Math.max(0, Math.min(25, Number(inpBleed.value) || 0));
      updateRecipeAndStageInfo();
      renderAll();
    });
  });

  chkMirror.addEventListener('change', () => {
    state.mirror = chkMirror.checked;
    updateRecipeAndStageInfo();
    renderAll();
  });
  chkGuides.addEventListener('change', () => {
    state.showGuides = chkGuides.checked;
    renderAll();
  });
  chkMugOverlay.addEventListener('change', () => {
    state.showMugOverlay = chkMugOverlay.checked;
    renderAll();
  });

  function updateRecipeAndStageInfo() {
    const cutW = state.w + state.bleed * 2;
    const cutH = state.h + state.bleed * 2;
    const pxW = Math.round(cutW * PX_MM_300DPI);
    const pxH = Math.round(cutH * PX_MM_300DPI);

    stageInfoText.innerHTML = `<strong>${state.blankName}</strong> • Trim: <b>${state.w}×${state.h}mm</b> • Cut w/ Bleed: <b>${cutW}×${cutH}mm</b> (${pxW}×${pxH}px @ 300 DPI) • Mirror: <b>${state.mirror ? 'ON' : 'OFF'}</b>`;

    pressRecipeCard.innerHTML = `
      <div style="margin-bottom:6px;"><strong>${state.blankName}</strong></div>
      <div>🌡️ <b>Temp:</b> ${state.temp} &nbsp;•&nbsp; ⏱️ <b>Time:</b> ${state.time} &nbsp;•&nbsp; 🗜️ <b>Pressure:</b> ${state.pressure}</div>
      <div style="margin-top:5px;">🪞 <b>Mirror Output:</b> <span class="mirror-tag ${state.mirror ? 'mir-yes' : 'mir-no'}">${state.mirror ? 'MIRROR ON (Transfer Face-Down)' : 'MIRROR OFF (Back-Coated Glass/Acrylic)'}</span></div>
      <div style="margin-top:6px;color:#cbd5e1;">💡 ${state.tip}</div>
    `;
  }

  // --- 3. FULL-WRAP BACKGROUND PRESETS, SWATCHES & IMAGE ---
  const SWATCH_PALETTE = [
    '#ffffff', '#fef3c7', '#fce7f3', '#dbeafe', '#dcfce7',
    '#f3e8ff', '#e2e8f0', '#1e293b', '#0f172a', '#7f1d1d',
    '#14532d', '#d97706'
  ];

  const BG_TEMPLATE_COLORS = {
    solid:     ['#ffffff', '#dbeafe'],
    cream:     ['#fdf8ef', '#eadbc8'],
    blush:     ['#fff1f2', '#fbcfe8'],
    sky:       ['#f0f9ff', '#bae6fd'],
    sage:      ['#f2f7f2', '#bbf7d0'],
    navy_gold: ['#0f172a', '#eab308'],
    charcoal:  ['#1f2937', '#4b5563'],
    sunset:    ['#ffedd5', '#fda4af'],
    spotlight: ['#ffffff', '#cbd5e1'],
    dots:      ['#fffbeb', '#fde68a'],
    stripes:   ['#f8fafc', '#e2e8f0'],
    gold_foil: ['#fef08a', '#ca8a04']
  };

  SWATCH_PALETTE.forEach(hex => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'swatch-btn';
    btn.style.background = hex;
    btn.title = hex;
    btn.addEventListener('click', () => {
      state.bgCol1 = hex;
      bgCol1.value = hex;
      renderAll();
    });
    bgSwatches.appendChild(btn);
  });

  bgTemplateSelect.addEventListener('change', () => {
    state.bgTemplate = bgTemplateSelect.value;
    const pair = BG_TEMPLATE_COLORS[state.bgTemplate];
    if (pair) {
      state.bgCol1 = pair[0];
      state.bgCol2 = pair[1];
      bgCol1.value = pair[0];
      bgCol2.value = pair[1];
    }
    renderAll();
  });

  bgCol1.addEventListener('input', () => { state.bgCol1 = bgCol1.value; renderAll(); });
  bgCol2.addEventListener('input', () => { state.bgCol2 = bgCol2.value; renderAll(); });

  bgImgInput.addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    loadImage(file, img => {
      state.bgImg = img;
      bgImgSliders.classList.remove('hidden');
      renderAll();
    });
  });

  clearBgImgBtn.addEventListener('click', () => {
    state.bgImg = null;
    bgImgInput.value = '';
    bgImgSliders.classList.add('hidden');
    renderAll();
  });

  bgImgZoom.addEventListener('input', () => { state.bgZoom = Number(bgImgZoom.value); renderAll(); });
  bgImgAlpha.addEventListener('input', () => { state.bgAlpha = Number(bgImgAlpha.value); renderAll(); });

  // --- 4. PHOTO SLOT LAYOUTS, MASKS & EDITOR ---
  function getLayoutBoxes(layout, W, H, bleedPx) {
    const trimX = bleedPx;
    const trimY = bleedPx;
    const trimW = W - bleedPx * 2;
    const trimH = H - bleedPx * 2;
    const pad = Math.min(trimW, trimH) * 0.04;

    const sideW = trimW * 0.41;
    const leftCenterX = trimX + trimW * 0.24;
    const rightCenterX = trimX + trimW * 0.76;
    const midY = trimY + trimH * 0.5;

    switch (layout) {
      case 'full_1':
        return [{ x: 0, y: 0, w: W, h: H, fullBleed: true }];
      case 'left_1':
        return [{ x: leftCenterX - sideW / 2, y: trimY + pad, w: sideW, h: trimH - pad * 2 }];
      case 'right_1':
        return [{ x: rightCenterX - sideW / 2, y: trimY + pad, w: sideW, h: trimH - pad * 2 }];
      case 'lr_2':
        return [
          { x: leftCenterX - sideW / 2, y: trimY + pad, w: sideW, h: trimH - pad * 2 },
          { x: rightCenterX - sideW / 2, y: trimY + pad, w: sideW, h: trimH - pad * 2 }
        ];
      case 'spine_2': {
        const sw = trimW * 0.36;
        return [
          { x: trimX + trimW * 0.21 - sw / 2, y: trimY + pad, w: sw, h: trimH - pad * 2 },
          { x: trimX + trimW * 0.79 - sw / 2, y: trimY + pad, w: sw, h: trimH - pad * 2 }
        ];
      }
      case 'wrap_3': {
        const w3 = (trimW - pad * 4) / 3;
        return [0, 1, 2].map(i => ({
          x: trimX + pad + i * (w3 + pad),
          y: trimY + pad,
          w: w3,
          h: trimH - pad * 2
        }));
      }
      case 'grid_2x2_wide': {
        const gw = (trimW - pad * 3) / 2;
        const gh = (trimH - pad * 3) / 2;
        return [
          { x: trimX + pad, y: trimY + pad, w: gw, h: gh },
          { x: trimX + pad * 2 + gw, y: trimY + pad, w: gw, h: gh },
          { x: trimX + pad, y: trimY + pad * 2 + gh, w: gw, h: gh },
          { x: trimX + pad * 2 + gw, y: trimY + pad * 2 + gh, w: gw, h: gh }
        ];
      }
      case 'row_4_sq': {
        const sq = Math.min((trimW - pad * 5) / 4, trimH - pad * 2);
        const totalRow = sq * 4 + pad * 3;
        const startX = trimX + (trimW - totalRow) / 2;
        return [0, 1, 2, 3].map(i => ({
          x: startX + i * (sq + pad),
          y: midY - sq / 2,
          w: sq,
          h: sq
        }));
      }
      case 'block_4_sq': {
        const sq = Math.min((trimW - pad * 3) / 2, (trimH - pad * 3) / 2);
        const startX = trimX + (trimW - (sq * 2 + pad)) / 2;
        const startY = trimY + (trimH - (sq * 2 + pad)) / 2;
        return [
          { x: startX, y: startY, w: sq, h: sq },
          { x: startX + sq + pad, y: startY, w: sq, h: sq },
          { x: startX, y: startY + sq + pad, w: sq, h: sq },
          { x: startX + sq + pad, y: startY + sq + pad, w: sq, h: sq }
        ];
      }
      case 'mug_8_sq': {
        const sq = Math.min((sideW - pad) / 2, (trimH - pad * 3) / 2);
        const out = [];
        [leftCenterX, rightCenterX].forEach(cx => {
          const sx = cx - (sq * 2 + pad) / 2;
          const sy = midY - (sq * 2 + pad) / 2;
          out.push(
            { x: sx, y: sy, w: sq, h: sq },
            { x: sx + sq + pad, y: sy, w: sq, h: sq },
            { x: sx, y: sy + sq + pad, w: sq, h: sq },
            { x: sx + sq + pad, y: sy + sq + pad, w: sq, h: sq }
          );
        });
        return out;
      }
      default:
        return [{ x: 0, y: 0, w: W, h: H, fullBleed: true }];
    }
  }

  layoutSelect.addEventListener('change', () => {
    state.layout = layoutSelect.value;
    const isSpineMode = state.layout === 'spine_2' || state.layout === 'lr_2';
    spineRibbonRow.classList.toggle('hidden', !isSpineMode);
    const maxSlots = getLayoutBoxes(state.layout, 200, 100, 0).length;
    if (state.activeSlot >= maxSlots) state.activeSlot = 0;
    syncSlotControls();
    renderAll();
  });

  chkSpineRibbon.addEventListener('change', () => { state.spineRibbon = chkSpineRibbon.checked; renderAll(); });
  spineRibbonCol.addEventListener('input', () => { state.spineRibbonCol = spineRibbonCol.value; renderAll(); });

  slotFilesInput.addEventListener('change', e => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const slotCount = getLayoutBoxes(state.layout, 200, 100, 0).length;
    files.forEach((f, idx) => {
      const target = (state.activeSlot + idx) % slotCount;
      loadImage(f, img => {
        state.slots[target].img = img;
        state.slots[target].panX = 0;
        state.slots[target].panY = 0;
        state.slots[target].zoom = 100;
        if (idx === 0) state.activeSlot = target;
        syncSlotControls();
        renderAll();
      });
    });
    slotFilesInput.value = '';
  });

  replaceSlotInput.addEventListener('change', e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    loadImage(f, img => {
      const s = state.slots[state.activeSlot];
      s.img = img;
      s.panX = 0;
      s.panY = 0;
      s.zoom = 100;
      syncSlotControls();
      renderAll();
    });
    replaceSlotInput.value = '';
  });

  function syncSlotControls() {
    const s = state.slots[state.activeSlot];
    activeSlotLabel.textContent = `Selected Slot #${state.activeSlot + 1}${s.img ? ' (Photo Loaded)' : ' (Empty)'}`;
    slotMask.value = s.mask;
    slotFrameScale.value = s.frameScale;
    slotZoom.value = s.zoom;
    slotRot.value = s.rot;
    slotBorderW.value = s.borderW;
    slotBorderCol.value = s.borderCol;
  }

  clearSlotBtn.addEventListener('click', () => {
    state.slots[state.activeSlot] = makeEmptySlot();
    syncSlotControls();
    renderAll();
  });

  slotMask.addEventListener('change', () => { state.slots[state.activeSlot].mask = slotMask.value; renderAll(); });
  slotFrameScale.addEventListener('input', () => { state.slots[state.activeSlot].frameScale = Number(slotFrameScale.value); renderAll(); });
  slotZoom.addEventListener('input', () => { state.slots[state.activeSlot].zoom = Number(slotZoom.value); renderAll(); });
  slotRot.addEventListener('input', () => { state.slots[state.activeSlot].rot = Number(slotRot.value); renderAll(); });
  slotBorderW.addEventListener('input', () => { state.slots[state.activeSlot].borderW = Number(slotBorderW.value); renderAll(); });
  slotBorderCol.addEventListener('input', () => { state.slots[state.activeSlot].borderCol = slotBorderCol.value; renderAll(); });
  centerPhotoInSlotBtn.addEventListener('click', () => {
    const s = state.slots[state.activeSlot];
    s.panX = 0;
    s.panY = 0;
    s.zoom = 100;
    s.rot = 0;
    syncSlotControls();
    renderAll();
  });

  // --- 5. FREE MOUSE-DRAGGABLE TEXT LAYERS ---
  function addNewText() {
    const val = (newTextInp.value || '').trim() || 'Your Custom Text';
    const layer = {
      id: Date.now() + Math.random(),
      text: val,
      font: txtFont.value || 'Cinzel',
      sizeMm: Number(txtSize.value) || 12,
      color: txtColor.value || '#111827',
      strokeCol: txtStrokeCol.value || '#ffffff',
      strokeW: Number(txtStrokeW.value) || 0,
      bold: txtBold.checked,
      shadow: txtShadow.checked,
      nx: 0.5,
      ny: 0.82
    };
    state.texts.push(layer);
    state.activeTextId = layer.id;
    newTextInp.value = '';
    syncTextControls();
    renderAll();
  }

  addTextBtn.addEventListener('click', addNewText);
  newTextInp.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addNewText();
    }
  });

  function getActiveText() {
    return state.texts.find(t => t.id === state.activeTextId) || null;
  }

  function syncTextControls() {
    const t = getActiveText();
    if (!t) {
      textEditBox.classList.add('hidden');
      return;
    }
    textEditBox.classList.remove('hidden');
    txtContent.value = t.text;
    txtFont.value = t.font;
    txtSize.value = t.sizeMm;
    txtColor.value = t.color;
    txtStrokeCol.value = t.strokeCol;
    txtStrokeW.value = t.strokeW;
    txtBold.checked = t.bold;
    txtShadow.checked = t.shadow;
  }

  delTextBtn.addEventListener('click', () => {
    state.texts = state.texts.filter(t => t.id !== state.activeTextId);
    state.activeTextId = state.texts.length ? state.texts[state.texts.length - 1].id : null;
    syncTextControls();
    renderAll();
  });

  txtContent.addEventListener('input', () => { const t = getActiveText(); if (t) { t.text = txtContent.value; renderAll(); } });
  txtFont.addEventListener('change', () => { const t = getActiveText(); if (t) { t.font = txtFont.value; renderAll(); } });
  txtSize.addEventListener('input', () => { const t = getActiveText(); if (t) { t.sizeMm = Math.max(3, Number(txtSize.value) || 10); renderAll(); } });
  txtColor.addEventListener('input', () => { const t = getActiveText(); if (t) { t.color = txtColor.value; renderAll(); } });
  txtStrokeCol.addEventListener('input', () => { const t = getActiveText(); if (t) { t.strokeCol = txtStrokeCol.value; renderAll(); } });
  txtStrokeW.addEventListener('input', () => { const t = getActiveText(); if (t) { t.strokeW = Number(txtStrokeW.value); renderAll(); } });
  txtBold.addEventListener('change', () => { const t = getActiveText(); if (t) { t.bold = txtBold.checked; renderAll(); } });
  txtShadow.addEventListener('change', () => { const t = getActiveText(); if (t) { t.shadow = txtShadow.checked; renderAll(); } });
  snapTextSpineBtn.addEventListener('click', () => {
    const t = getActiveText();
    if (t) {
      t.nx = 0.5;
      renderAll();
    }
  });

  // --- 6. SUBSTRATE COLOUR BOOSTER & COMPARE BUTTON ---
  function applyColorPreset(key) {
    const p = COLOR_PRESETS[key] || COLOR_PRESETS.none;
    state.color = { ...p };
    slSat.value = p.sat;
    slVib.value = p.vib;
    slShad.value = p.shad;
    slHigh.value = p.high;
    slCon.value = p.con;
    slBri.value = p.bri;
    slWarm.value = p.warm;
    slVig.value = p.vig;
    updateSliderLabels();
  }

  function updateSliderLabels() {
    vSat.textContent = state.color.sat;
    vVib.textContent = state.color.vib;
    vShad.textContent = state.color.shad;
    vHigh.textContent = state.color.high;
    vCon.textContent = state.color.con;
    vBri.textContent = state.color.bri;
    vWarm.textContent = state.color.warm;
    vVig.textContent = state.color.vig;
  }

  colorPresetSelect.addEventListener('change', () => {
    applyColorPreset(colorPresetSelect.value);
    renderAll();
  });

  [
    [slSat, 'sat'], [slVib, 'vib'], [slShad, 'shad'], [slHigh, 'high'],
    [slCon, 'con'], [slBri, 'bri'], [slWarm, 'warm'], [slVig, 'vig']
  ].forEach(([el, key]) => {
    el.addEventListener('input', () => {
      state.color[key] = Number(el.value);
      updateSliderLabels();
      renderAll();
    });
  });

  resetColoursBtn.addEventListener('click', () => {
    colorPresetSelect.value = 'none';
    applyColorPreset('none');
    renderAll();
  });

  ['mousedown', 'touchstart'].forEach(ev => {
    holdCompareBtn.addEventListener(ev, () => { state.comparingOriginal = true; renderAll(); });
  });
  ['mouseup', 'mouseleave', 'touchend'].forEach(ev => {
    holdCompareBtn.addEventListener(ev, () => {
      if (state.comparingOriginal) {
        state.comparingOriginal = false;
        renderAll();
      }
    });
  });

  // --- 7. INTERACTIVE CANVAS DRAGGING (TEXT & PHOTO PAN/ZOOM) ---
  let dragAction = null;

  function getCanvasCoords(e) {
    const rect = studioCanvas.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((cx - rect.left) / rect.width) * studioCanvas.width,
      y: ((cy - rect.top) / rect.height) * studioCanvas.height
    };
  }

  function onPointerDown(e) {
    const pt = getCanvasCoords(e);
    const W = studioCanvas.width;
    const H = studioCanvas.height;
    const ctx = studioCanvas.getContext('2d');

    // Hit-test text layers from top to bottom
    for (let i = state.texts.length - 1; i >= 0; i--) {
      const t = state.texts[i];
      const pxSize = Math.max(10, t.sizeMm * PREVIEW_PX_MM);
      ctx.font = `${t.bold ? '700' : '500'} ${pxSize}px "${t.font}", sans-serif`;
      const lines = t.text.split('\n');
      const maxLineW = Math.max(...lines.map(l => ctx.measureText(l).width), 30);
      const totalH = lines.length * pxSize * 1.2;
      const tx = t.nx * W;
      const ty = t.ny * H;
      if (Math.abs(pt.x - tx) <= maxLineW / 2 + 12 && Math.abs(pt.y - ty) <= totalH / 2 + 12) {
        state.activeTextId = t.id;
        syncTextControls();
        dragAction = { type: 'text', layer: t, startX: pt.x, startY: pt.y, ox: t.nx, oy: t.ny };
        renderAll();
        return;
      }
    }

    // Hit-test photo slots
    const bleedPx = state.bleed * PREVIEW_PX_MM;
    const boxes = getLayoutBoxes(state.layout, W, H, bleedPx);
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
        state.activeSlot = i;
        syncSlotControls();
        dragAction = {
          type: 'slot',
          idx: i,
          boxW: b.w,
          boxH: b.h,
          startX: pt.x,
          startY: pt.y,
          ox: state.slots[i].panX,
          oy: state.slots[i].panY
        };
        renderAll();
        return;
      }
    }
  }

  function onPointerMove(e) {
    if (!dragAction) return;
    if (e.cancelable) e.preventDefault();
    const pt = getCanvasCoords(e);
    const dx = pt.x - dragAction.startX;
    const dy = pt.y - dragAction.startY;

    if (dragAction.type === 'text') {
      dragAction.layer.nx = Math.min(0.98, Math.max(0.02, dragAction.ox + dx / studioCanvas.width));
      dragAction.layer.ny = Math.min(0.98, Math.max(0.02, dragAction.oy + dy / studioCanvas.height));
    } else if (dragAction.type === 'slot') {
      const slot = state.slots[dragAction.idx];
      slot.panX = dragAction.ox + dx / dragAction.boxW;
      slot.panY = dragAction.oy + dy / dragAction.boxH;
    }
    renderAll();
  }

  function onPointerUp() {
    dragAction = null;
  }

  studioCanvas.addEventListener('mousedown', onPointerDown);
  window.addEventListener('mousemove', onPointerMove);
  window.addEventListener('mouseup', onPointerUp);
  studioCanvas.addEventListener('touchstart', onPointerDown, { passive: false });
  window.addEventListener('touchmove', onPointerMove, { passive: false });
  window.addEventListener('touchend', onPointerUp);

  studioCanvas.addEventListener('wheel', e => {
    e.preventDefault();
    const s = state.slots[state.activeSlot];
    if (!s || !s.img) return;
    s.zoom = Math.min(300, Math.max(30, s.zoom + (e.deltaY < 0 ? 6 : -6)));
    syncSlotControls();
    renderAll();
  }, { passive: false });

  // --- 8. SHAPE PATH HELPER (Rect, Rounded, Circle, Heart, Memorial Arch) ---
  function traceShapePath(ctx, shape, x, y, w, h) {
    ctx.beginPath();
    if (shape === 'circle') {
      ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else if (shape === 'rounded') {
      const r = Math.min(w, h) * 0.12;
      ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
    } else if (shape === 'arch') {
      const r = w / 2;
      const archCenterY = y + Math.min(r, h * 0.48);
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, archCenterY);
      ctx.arc(x + w / 2, archCenterY, r, Math.PI, 0, false);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
    } else if (shape === 'heart') {
      const cx = x + w / 2;
      const topDip = y + h * 0.26;
      ctx.moveTo(cx, y + h * 0.96);
      ctx.bezierCurveTo(x - w * 0.06, y + h * 0.62, x - w * 0.02, y + h * 0.04, cx, topDip);
      ctx.bezierCurveTo(x + w * 1.02, y + h * 0.04, x + w * 1.06, y + h * 0.62, cx, y + h * 0.96);
      ctx.closePath();
    } else {
      ctx.rect(x, y, w, h);
    }
  }

  // --- 9. MASTER RENDER ENGINE (Live Canvas, Clean 3D Texture, & 300 DPI Export) ---
  function buildPhotoFilterString() {
    if (state.comparingOriginal) return 'none';
    const c = state.color;
    const sat = Math.max(10, 100 + c.sat + Math.round(c.vib * 0.65));
    const con = Math.max(40, 100 + c.con - Math.round(c.shad * 0.2));
    const bri = Math.max(40, 100 + c.bri + Math.round(c.shad * 0.35) - Math.round(c.high * 0.15));
    const sep = c.warm > 0 ? Math.round(c.warm * 0.5) : 0;
    const hue = c.warm < 0 ? Math.round(c.warm * 0.4) : 0;
    return `saturate(${sat}%) contrast(${con}%) brightness(${bri}%) sepia(${sep}%) hue-rotate(${hue}deg)`;
  }

  function renderBackground(ctx, W, H, pxPerMm) {
    const tpl = state.bgTemplate;
    const c1 = state.bgCol1;
    const c2 = state.bgCol2;

    if (tpl === 'sunset' || tpl === 'cream' || tpl === 'blush' || tpl === 'sky' || tpl === 'sage' || tpl === 'charcoal') {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    } else if (tpl === 'spotlight' || tpl === 'navy_gold') {
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.08, W / 2, H / 2, Math.max(W, H) * 0.72);
      g.addColorStop(0, tpl === 'navy_gold' ? '#1e293b' : c1);
      g.addColorStop(1, tpl === 'navy_gold' ? c1 : c2);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      if (tpl === 'navy_gold') {
        ctx.save();
        ctx.fillStyle = c2;
        for (let i = 0; i < 90; i++) {
          const sx = ((i * 73) % 100) / 100 * W;
          const sy = ((i * 41) % 100) / 100 * H;
          const r = (((i * 19) % 10) / 10 + 0.3) * pxPerMm * 0.35;
          ctx.globalAlpha = 0.28;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    } else if (tpl === 'gold_foil') {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, c2);
      g.addColorStop(0.35, c1);
      g.addColorStop(0.65, '#fef9c3');
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    } else if (tpl === 'dots') {
      ctx.fillStyle = c1;
      ctx.fillRect(0, 0, W, H);
      const step = 8 * pxPerMm;
      const rad = 1.6 * pxPerMm;
      ctx.fillStyle = c2;
      for (let y = step / 2; y < H; y += step) {
        for (let x = step / 2; x < W; x += step) {
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (tpl === 'stripes') {
      ctx.fillStyle = c1;
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.strokeStyle = c2;
      ctx.lineWidth = 4 * pxPerMm;
      const step = 10 * pxPerMm;
      for (let x = -H; x < W + H; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + H, H);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      ctx.fillStyle = c1;
      ctx.fillRect(0, 0, W, H);
    }

    // Optional uploaded full-wrap background image
    if (state.bgImg) {
      ctx.save();
      ctx.globalAlpha = state.bgAlpha / 100;
      ctx.filter = buildPhotoFilterString();
      const scale = state.bgZoom / 100;
      drawCoverImage(ctx, state.bgImg, 0, 0, W, H, scale, 0, 0, 0);
      ctx.restore();
    }

    // Optional contrasting spine ribbon for 2-photo mug layouts
    if (state.spineRibbon && (state.layout === 'spine_2' || state.layout === 'lr_2')) {
      const ribW = W * 0.14;
      ctx.save();
      ctx.fillStyle = state.spineRibbonCol;
      ctx.fillRect(W / 2 - ribW / 2, 0, ribW, H);
      ctx.restore();
    }
  }

  function renderDesign(targetCanvas, pxPerMm, opts = {}) {
    const { showGuides = false, showOverlay = false, applyMirror = false } = opts;
    const cutWmm = state.w + state.bleed * 2;
    const cutHmm = state.h + state.bleed * 2;

    const W = Math.max(40, Math.round(cutWmm * pxPerMm));
    const H = Math.max(40, Math.round(cutHmm * pxPerMm));
    targetCanvas.width = W;
    targetCanvas.height = H;

    const ctx = targetCanvas.getContext('2d');
    const bleedPx = state.bleed * pxPerMm;

    ctx.save();
    if (applyMirror) {
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
    }

    // 1. Full-Bleed Background
    renderBackground(ctx, W, H, pxPerMm);

    // 2. Photo Slots
    const boxes = getLayoutBoxes(state.layout, W, H, bleedPx);
    const photoFilter = buildPhotoFilterString();

    boxes.forEach((b, idx) => {
      const s = state.slots[idx];
      const fScale = b.fullBleed && s.frameScale >= 94 && s.mask === 'rect' ? 1 : s.frameScale / 100;
      const fw = b.w * fScale;
      const fh = b.h * fScale;
      const fx = b.x + (b.w - fw) / 2;
      const fy = b.y + (b.h - fh) / 2;

      if (s.img) {
        ctx.save();
        traceShapePath(ctx, s.mask, fx, fy, fw, fh);
        ctx.clip();
        ctx.filter = photoFilter;
        drawCoverImage(
          ctx,
          s.img,
          fx,
          fy,
          fw,
          fh,
          s.zoom / 100,
          s.panX * fw,
          s.panY * fh,
          (s.rot * Math.PI) / 180
        );
        ctx.filter = 'none';

        // Warmth tint overlay if warm != 0 and not comparing original
        if (!state.comparingOriginal && state.color.warm !== 0) {
          ctx.fillStyle = state.color.warm > 0
            ? `rgba(251, 146, 60, ${Math.abs(state.color.warm) * 0.004})`
            : `rgba(56, 189, 248, ${Math.abs(state.color.warm) * 0.004})`;
          ctx.fillRect(fx, fy, fw, fh);
        }
        ctx.restore();

        if (s.borderW > 0) {
          ctx.save();
          traceShapePath(ctx, s.mask, fx, fy, fw, fh);
          ctx.lineWidth = (s.borderW * 0.25) * pxPerMm;
          ctx.strokeStyle = s.borderCol;
          ctx.stroke();
          ctx.restore();
        }
      } else if (showOverlay) {
        // Empty slot helper placeholder (never exported or printed)
        ctx.save();
        traceShapePath(ctx, s.mask, fx, fy, fw, fh);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.fill();
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = idx === state.activeSlot ? 2.5 : 1.4;
        ctx.strokeStyle = idx === state.activeSlot ? '#f97316' : 'rgba(148, 163, 184, 0.8)';
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.font = `600 ${Math.max(11, 3.2 * pxPerMm)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`Slot #${idx + 1}`, fx + fw / 2, fy + fh / 2);
        ctx.restore();
      }

      // Highlight active slot outline in workspace only
      if (showOverlay && idx === state.activeSlot && s.img) {
        ctx.save();
        traceShapePath(ctx, s.mask, fx, fy, fw, fh);
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#f97316';
        ctx.stroke();
        ctx.restore();
      }
    });

    // Soft Feather Edge / Vignette
    if (!state.comparingOriginal && state.color.vig > 0) {
      const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.68);
      vg.addColorStop(0, 'rgba(255,255,255,0)');
      vg.addColorStop(1, `rgba(255,255,255,${state.color.vig / 45})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
    }

    // 3. Free Draggable Text Layers
    state.texts.forEach(t => {
      if (!t.text) return;
      const pxSize = Math.max(8, t.sizeMm * pxPerMm);
      ctx.save();
      ctx.font = `${t.bold ? '700' : '500'} ${pxSize}px "${t.font}", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';

      if (t.shadow) {
        ctx.shadowColor = 'rgba(0,0,0,0.42)';
        ctx.shadowBlur = pxSize * 0.18;
        ctx.shadowOffsetY = pxSize * 0.07;
      }

      const lines = t.text.split('\n');
      const lineH = pxSize * 1.18;
      const tx = t.nx * W;
      const startY = t.ny * H - ((lines.length - 1) * lineH) / 2;

      lines.forEach((ln, i) => {
        const ly = startY + i * lineH;
        if (t.strokeW > 0) {
          ctx.lineWidth = (t.strokeW * 0.22) * pxPerMm;
          ctx.strokeStyle = t.strokeCol;
          ctx.strokeText(ln, tx, ly);
        }
        ctx.fillStyle = t.color;
        ctx.fillText(ln, tx, ly);
      });

      if (showOverlay && t.id === state.activeTextId) {
        const maxW = Math.max(...lines.map(l => ctx.measureText(l).width), 24);
        const totH = lines.length * lineH;
        ctx.shadowColor = 'transparent';
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(tx - maxW / 2 - 8, t.ny * H - totH / 2 - 6, maxW + 16, totH + 12);
      }
      ctx.restore();
    });

    ctx.restore();

    // 4. Non-Printing Cut, Safe & Mug Spine Guides (Workspace Only)
    if (showOverlay && state.type3d === 'mug') {
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(W / 2, 0);
      ctx.lineTo(W / 2, H);
      ctx.stroke();

      ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.font = '600 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('LEFT MUG SIDE', W * 0.25, 14);
      ctx.fillText('SPINE', W * 0.5, 14);
      ctx.fillText('RIGHT MUG SIDE', W * 0.75, 14);
      ctx.restore();
    }

    if (showGuides) {
      const trimW = state.w * pxPerMm;
      const trimH = state.h * pxPerMm;
      const safePx = (state.bleed + state.safe) * pxPerMm;
      const safeW = Math.max(10, W - safePx * 2);
      const safeH = Math.max(10, H - safePx * 2);

      ctx.save();
      // Red outer full-bleed border
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, W - 2, H - 2);

      // White dashed physical blank trim
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.6;
      traceShapePath(ctx, state.shape, bleedPx, bleedPx, trimW, trimH);
      ctx.stroke();

      // Green dashed bevel / handle safe zone
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 1.5;
      traceShapePath(ctx, state.shape, safePx, safePx, safeW, safeH);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawCoverImage(ctx, img, x, y, w, h, zoom, panX, panY, rad) {
    const imgRatio = img.width / img.height;
    const boxRatio = w / h;
    let drawW, drawH;
    if (imgRatio > boxRatio) {
      drawH = h * zoom;
      drawW = drawH * imgRatio;
    } else {
      drawW = w * zoom;
      drawH = drawW / imgRatio;
    }
    ctx.save();
    ctx.translate(x + w / 2 + panX, y + h / 2 + panY);
    if (rad) ctx.rotate(rad);
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }

  // --- 10. UNIVERSAL 3D BLANK PREVIEW (Cylinders & Flat/Bevelled Plaques) ---
  function render3DPreview() {
    if (!mockup3dCanvas) return;
    const ctx = mockup3dCanvas.getContext('2d');
    const cw = mockup3dCanvas.width;
    const ch = mockup3dCanvas.height;
    ctx.clearRect(0, 0, cw, ch);

    // Build clean unmirrored artwork so 3D preview always shows pressed product right-reading
    renderDesign(cleanBuffer, 2.5, { showGuides: false, showOverlay: false, applyMirror: false });

    const isCylinder = state.type3d === 'mug' || state.type3d === 'tumbler' || state.type3d === 'bottle';
    const angRad = (state.angle3d * Math.PI) / 180;

    // Ground drop shadow
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(cw / 2, ch - 24, isCylinder ? 95 : 120, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (isCylinder) {
      const cylH = state.type3d === 'tumbler' ? 215 : 175;
      const cylR = state.type3d === 'tumbler' ? 58 : 78;
      const topY = (ch - cylH) / 2 - 4;
      const cx = cw / 2;

      // Handle behind/side for ceramic mugs
      if (state.type3d === 'mug') {
        const handleAng = angRad + Math.PI; // Handle opposite centre spine
        const hx = cx + Math.sin(handleAng) * (cylR + 18);
        const depth = Math.cos(handleAng);
        if (depth <= 0.45) {
          drawMugHandle(ctx, cx, hx, topY, cylH, cylR);
        }
      }

      // Ceramic body base
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(cx - cylR, topY, cylR * 2, cylH);

      // Wrap artwork strips around front 180° of cylinder
      const strips = 64;
      const wrapArc = Math.PI * 1.68; // ~302 deg wrap, leaving handle gap
      for (let i = 0; i < strips; i++) {
        const t0 = -Math.PI / 2 + (i / strips) * Math.PI;
        const t1 = -Math.PI / 2 + ((i + 1) / strips) * Math.PI;
        const x0 = cx + Math.sin(t0) * cylR;
        const x1 = cx + Math.sin(t1) * cylR;
        const sliceW = Math.max(1.5, x1 - x0 + 0.8);

        // Map cylinder angle + user rotation onto wrap texture
        let relAng = t0 - angRad;
        while (relAng > Math.PI) relAng -= Math.PI * 2;
        while (relAng < -Math.PI) relAng += Math.PI * 2;

        const u = 0.5 + relAng / wrapArc;
        if (u >= 0 && u <= 1) {
          const sx = Math.min(cleanBuffer.width - 2, Math.max(0, u * cleanBuffer.width));
          const sw = Math.max(1, cleanBuffer.width / strips);
          ctx.drawImage(cleanBuffer, sx, 0, sw, cleanBuffer.height, x0, topY + 5, sliceW, cylH - 10);
        }

        // Cylindrical lighting & specular highlight
        const shade = Math.cos(t0);
        if (shade < 0.85) {
          ctx.fillStyle = `rgba(15, 23, 42, ${(1 - shade) * 0.34})`;
          ctx.fillRect(x0, topY, sliceW, cylH);
        } else if (t0 > -0.35 && t0 < -0.12) {
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(x0, topY, sliceW, cylH);
        }
      }

      // Top rim ellipse
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.ellipse(cx, topY, cylR, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(cx, topY, cylR - 6, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Handle in front if rotated around
      if (state.type3d === 'mug') {
        const handleAng = angRad + Math.PI;
        const hx = cx + Math.sin(handleAng) * (cylR + 18);
        if (Math.cos(handleAng) > 0.45) {
          drawMugHandle(ctx, cx, hx, topY, cylH, cylR);
        }
      }
    } else {
      // Flat / Bevelled 3D Plaque (Glass Block, Rock Slate, Coaster, Metal, Fabric)
      const maxH = 215;
      const maxW = 340;
      const ratio = state.w / state.h;
      let dw = maxH * ratio;
      let dh = maxH;
      if (dw > maxW) {
        dw = maxW;
        dh = dw / ratio;
      }

      const cosA = Math.cos(angRad);
      const sinA = Math.sin(angRad);
      const projW = Math.max(14, Math.abs(dw * cosA));
      const thickness = state.type3d === 'glass' ? 22 : state.type3d === 'slate' ? 14 : 5;
      const edgeShift = sinA * thickness;

      const x = cw / 2 - projW / 2;
      const y = (ch - dh) / 2 - 4;

      // Extruded 3D side edge (Crystal glass refraction or dark stone slate edge)
      ctx.save();
      ctx.fillStyle = state.type3d === 'glass'
        ? 'rgba(186, 230, 253, 0.55)'
        : state.type3d === 'slate'
          ? '#1e293b'
          : '#64748b';
      traceShapePath(ctx, state.shape, x + edgeShift, y + 3, projW, dh);
      ctx.fill();
      ctx.restore();

      // Front face (or back face if rotated > 90°)
      ctx.save();
      traceShapePath(ctx, state.shape, x, y, projW, dh);
      ctx.clip();
      if (cosA >= 0) {
        ctx.drawImage(cleanBuffer, x, y, projW, dh);
      } else {
        ctx.fillStyle = state.type3d === 'slate' ? '#0f172a' : '#e2e8f0';
        ctx.fillRect(x, y, projW, dh);
      }

      // Crystal glass bevel & gloss reflection
      if (state.type3d === 'glass') {
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 8;
        traceShapePath(ctx, state.shape, x + 4, y + 4, Math.max(4, projW - 8), dh - 8);
        ctx.stroke();

        const gloss = ctx.createLinearGradient(x, y, x + projW, y + dh);
        gloss.addColorStop(0, 'rgba(255,255,255,0.28)');
        gloss.addColorStop(0.45, 'rgba(255,255,255,0)');
        ctx.fillStyle = gloss;
        ctx.fillRect(x, y, projW, dh);
      } else if (state.type3d === 'slate') {
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 7;
        traceShapePath(ctx, state.shape, x + 2, y + 2, Math.max(4, projW - 4), dh - 4);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawMugHandle(ctx, cx, hx, topY, cylH, cylR) {
    ctx.save();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const attachX = hx > cx ? cx + cylR * 0.82 : cx - cylR * 0.82;
    const bulgeX = hx > cx ? hx + 26 : hx - 26;
    ctx.moveTo(attachX, topY + cylH * 0.2);
    ctx.bezierCurveTo(bulgeX, topY + cylH * 0.16, bulgeX, topY + cylH * 0.84, attachX, topY + cylH * 0.8);
    ctx.stroke();
    ctx.restore();
  }

  rot3d.addEventListener('input', () => {
    state.angle3d = Number(rot3d.value);
    render3DPreview();
  });

  snap3dBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      state.spinning3d = false;
      spin3dBtn.textContent = '▶ Auto-Spin';
      state.angle3d = Number(btn.getAttribute('data-ang')) || 0;
      rot3d.value = state.angle3d;
      render3DPreview();
    });
  });

  function spinLoop() {
    if (!state.spinning3d) return;
    state.angle3d += 1.2;
    if (state.angle3d > 180) state.angle3d = -180;
    rot3d.value = Math.round(state.angle3d);
    render3DPreview();
    requestAnimationFrame(spinLoop);
  }

  spin3dBtn.addEventListener('click', () => {
    state.spinning3d = !state.spinning3d;
    spin3dBtn.textContent = state.spinning3d ? '⏸ Pause Spin' : '▶ Auto-Spin';
    if (state.spinning3d) requestAnimationFrame(spinLoop);
  });

  // --- 11. TRUE 300 DPI PNG EXPORT (Embeds pHYs 300 DPI Chunk) & EXACT-MM PRINT ---
  function injectPng300Dpi(dataUrl) {
    try {
      const bin = atob(dataUrl.split(',')[1]);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

      // 300 DPI = 11811 pixels per metre (0x00002E23)
      const ppm = 11811;
      const physData = new Uint8Array([
        0x70, 0x48, 0x59, 0x73, // 'pHYs'
        (ppm >> 24) & 255, (ppm >> 16) & 255, (ppm >> 8) & 255, ppm & 255,
        (ppm >> 24) & 255, (ppm >> 16) & 255, (ppm >> 8) & 255, ppm & 255,
        1 // unit: metre
      ]);
      const crc = crc32(physData);
      const chunk = new Uint8Array(4 + physData.length + 4);
      chunk[0] = 0; chunk[1] = 0; chunk[2] = 0; chunk[3] = 9;
      chunk.set(physData, 4);
      chunk[17] = (crc >>> 24) & 255;
      chunk[18] = (crc >>> 16) & 255;
      chunk[19] = (crc >>> 8) & 255;
      chunk[20] = crc & 255;

      // Insert right after IHDR chunk (8-byte PNG signature + 25-byte IHDR = offset 33)
      const out = new Uint8Array(bytes.length + chunk.length);
      out.set(bytes.subarray(0, 33), 0);
      out.set(chunk, 33);
      out.set(bytes.subarray(33), 33 + chunk.length);

      return new Blob([out], { type: 'image/png' });
    } catch (_) {
      return null;
    }
  }

  function crc32(buf) {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      c ^= buf[i];
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  downloadPngBtn.addEventListener('click', () => {
    const outCanvas = document.createElement('canvas');
    const prevCompare = state.comparingOriginal;
    state.comparingOriginal = false;
    renderDesign(outCanvas, PX_MM_300DPI, {
      showGuides: false,
      showOverlay: false,
      applyMirror: state.mirror
    });
    state.comparingOriginal = prevCompare;

    const cutW = state.w + state.bleed * 2;
    const cutH = state.h + state.bleed * 2;
    const filename = `${state.blankId}_${cutW}x${cutH}mm_300dpi${state.mirror ? '_MIRRORED' : ''}.png`;

    const rawUrl = outCanvas.toDataURL('image/png');
    const dpiBlob = injectPng300Dpi(rawUrl);
    const a = document.createElement('a');
    if (dpiBlob) {
      const url = URL.createObjectURL(dpiBlob);
      a.href = url;
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } else {
      a.href = rawUrl;
      a.download = filename;
      a.click();
    }
  });

  printExactBtn.addEventListener('click', () => {
    const outCanvas = document.createElement('canvas');
    const prevCompare = state.comparingOriginal;
    state.comparingOriginal = false;
    renderDesign(outCanvas, PX_MM_300DPI, {
      showGuides: false,
      showOverlay: false,
      applyMirror: state.mirror
    });
    state.comparingOriginal = prevCompare;

    const dataUrl = outCanvas.toDataURL('image/png');
    const cutW = state.w + state.bleed * 2;
    const cutH = state.h + state.bleed * 2;
    const copies = Number(printCopies.value) || 1;
    const orient = printOrient.value === 'landscape' ? 'landscape' : 'portrait';

    let pageStyle = document.getElementById('dynamicPrintPageRule');
    if (!pageStyle) {
      pageStyle = document.createElement('style');
      pageStyle.id = 'dynamicPrintPageRule';
      document.head.appendChild(pageStyle);
    }
    pageStyle.textContent = `@media print { @page { size: ${orient}; margin: 5mm; } }`;

    printMount.innerHTML = '';
    let loaded = 0;
    for (let i = 0; i < copies; i++) {
      const img = document.createElement('img');
      img.className = 'print-item-img';
      img.style.width = `${cutW}mm`;
      img.style.height = `${cutH}mm`;
      img.onload = () => {
        loaded++;
        if (loaded === copies) window.print();
      };
      img.src = dataUrl;
      printMount.appendChild(img);
    }
  });

  // --- 12. UTILITIES & INITIAL RENDER ---
  function loadImage(file, cb) {
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => cb(img);
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function renderAll() {
    renderDesign(studioCanvas, PREVIEW_PX_MM, {
      showGuides: state.showGuides,
      showOverlay: state.showMugOverlay,
      applyMirror: state.mirror
    });
    render3DPreview();
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => renderAll());
  }

  initBlankSelector();
  syncSlotControls();
  syncTextControls();
  renderAll();
})();
