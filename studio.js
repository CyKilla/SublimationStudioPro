(function () {
  const blanks = window.SUB_BLANKS || [];
  const params = new URLSearchParams(window.location.search);

  // DOM Elements (non-destructive lookups so existing HTML layout is untouched)
  const canvas = document.getElementById('studioCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const mockCanvas = document.getElementById('mockup3dCanvas');
  const mockCtx = mockCanvas ? mockCanvas.getContext('2d') : null;

  const blankSelect = document.getElementById('blankSelect');
  const custWInput = document.getElementById('custW');
  const custHInput = document.getElementById('custH');
  const custBleedInput = document.getElementById('custBleed');
  const customDimsWrap = document.getElementById('customDimsWrap');

  const stepTabs = document.querySelectorAll('.step-tab');
  const stepPanels = document.querySelectorAll('[data-step-panel]');

  const bgColorInput = document.getElementById('bgColor');
  const bgImgInput = document.getElementById('bgImgInput');
  const clearBgImgBtn = document.getElementById('clearBgImgBtn');
  const swatchRow = document.getElementById('swatchRow');

  const layoutModeSelect = document.getElementById('layoutMode');
  const slotsContainer = document.getElementById('slotsContainer');
  const addPhotoInput = document.getElementById('addPhotoInput');

  const textInput = document.getElementById('overlayText');
  const textFontSelect = document.getElementById('textFont');
  const textColorInput = document.getElementById('textColor');
  const textStrokeInput = document.getElementById('textStroke');
  const textSizeInput = document.getElementById('textSize');
  const textYInput = document.getElementById('textY');

  const brightnessInput = document.getElementById('adjBrightness');
  const contrastInput = document.getElementById('adjContrast');
  const saturateInput = document.getElementById('adjSaturate');
  const subBoostChk = document.getElementById('subBoostChk');
  const resetAdjBtn = document.getElementById('resetAdjBtn');

  const showGuidesChk = document.getElementById('showGuidesChk');
  const mirrorOutputChk = document.getElementById('mirrorOutputChk');
  const copiesInput = document.getElementById('printCopies');
  const stageInfoLabel = document.getElementById('stageInfoLabel');
  const recipeBox = document.getElementById('recipeCard');

  const downloadPngBtn = document.getElementById('downloadPngBtn');
  const printSheetBtn = document.getElementById('printSheetBtn');
  const printArea = document.getElementById('printSheetArea');

  const rotSlider = document.getElementById('mockRotate');
  const autoSpinBtn = document.getElementById('mockAutoSpinBtn');

  const PX_PER_MM = 11.811; // 300 DPI exact mm conversion
  const PREVIEW_SCALE = 4;  // crisp interactive canvas scale

  const state = {
    blankId: params.get('blank') || (blanks[0] ? blanks[0].id : 'custom'),
    w: Number(params.get('w')) || 210,
    h: Number(params.get('h')) || 95,
    bleed: params.get('bleed') !== null ? Number(params.get('bleed')) : 3,
    shape: 'rect',
    mirror: true,
    temp: '190°C',
    time: '180s',
    pressure: 'Medium',
    tip: 'Use heat tape and blowout paper.',

    bgColor: '#ffffff',
    bgImage: null,
    layout: '1', // '1', '2', '3', '4'
    slots: [
      { img: null, scale: 1, offsetX: 0, offsetY: 0 },
      { img: null, scale: 1, offsetX: 0, offsetY: 0 },
      { img: null, scale: 1, offsetX: 0, offsetY: 0 },
      { img: null, scale: 1, offsetX: 0, offsetY: 0 }
    ],
    activeSlot: 0,

    text: '',
    font: 'Impact, sans-serif',
    textColor: '#ffffff',
    textStroke: '#000000',
    textSize: 12, // mm
    textX: 0.5,
    textY: 0.85,

    brightness: 100,
    contrast: 100,
    saturate: 100,
    subBoost: false,

    showGuides: true,
    copies: 1,

    mockAngle: -25,
    autoSpin: false
  };

  // 1. Step Tabs (Preserves exact 2-page / tab layout)
  stepTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-step') || tab.dataset.target;
      stepTabs.forEach(t => t.classList.toggle('active', t === tab));
      stepPanels.forEach(panel => {
        const key = panel.getAttribute('data-step-panel');
        if (target) panel.classList.toggle('hidden', key !== target);
      });
    });
  });

  // 2. Populate Blank Presets
  function initPresets() {
    if (blankSelect) {
      blankSelect.innerHTML = '';
      blanks.forEach(b => {
        const opt = document.createElement('option');
        opt.value = b.id;
        opt.textContent = `${b.name} (${b.w}×${b.h}mm)`;
        blankSelect.appendChild(opt);
      });
      const custOpt = document.createElement('option');
      custOpt.value = 'custom';
      custOpt.textContent = '📏 Custom Dimensions (mm)';
      blankSelect.appendChild(custOpt);

      blankSelect.value = blanks.some(b => b.id === state.blankId) ? state.blankId : 'custom';
      blankSelect.addEventListener('change', () => applyBlank(blankSelect.value));
    }
    applyBlank(state.blankId, true);
  }

  function applyBlank(id, initialLoad) {
    state.blankId = id;
    const found = blanks.find(b => b.id === id);
    if (found) {
      state.w = found.w;
      state.h = found.h;
      state.bleed = found.bleed;
      state.mirror = Boolean(found.mirror);
      state.shape = found.shape || (found.name.toLowerCase().includes('round') ? 'circle' : 'rect');
      state.temp = found.temp || '190°C';
      state.time = found.time || '60s';
      state.pressure = found.pressure || 'Medium';
      state.tip = found.tip || '';
      customDimsWrap?.classList.add('hidden');
    } else {
      if (!initialLoad) {
        state.w = Number(custWInput?.value) || state.w;
        state.h = Number(custHInput?.value) || state.h;
        state.bleed = custBleedInput ? Number(custBleedInput.value) : state.bleed;
      }
      state.shape = 'rect';
      customDimsWrap?.classList.remove('hidden');
    }

    if (custWInput) custWInput.value = state.w;
    if (custHInput) custHInput.value = state.h;
    if (custBleedInput) custBleedInput.value = state.bleed;
    if (mirrorOutputChk) mirrorOutputChk.checked = state.mirror;

    updateRecipeCard();
    renderAll();
  }

  [custWInput, custHInput, custBleedInput].forEach(inp => {
    inp?.addEventListener('input', () => {
      state.w = Math.max(10, Number(custWInput?.value) || 100);
      state.h = Math.max(10, Number(custHInput?.value) || 100);
      state.bleed = Math.max(0, Number(custBleedInput?.value) || 0);
      updateRecipeCard();
      renderAll();
    });
  });

  function updateRecipeCard() {
    const cutW = state.w + state.bleed * 2;
    const cutH = state.h + state.bleed * 2;
    if (stageInfoLabel) {
      stageInfoLabel.innerHTML = `Trim: <b>${state.w} × ${state.h} mm</b> • Cut w/ Bleed: <b>${cutW} × ${cutH} mm</b> • Mirror: <b>${state.mirror ? 'ON' : 'OFF'}</b>`;
    }
    if (recipeBox) {
      recipeBox.innerHTML = `
        <div><strong>🌡️ Temp:</strong> ${state.temp} &nbsp;|&nbsp; <strong>⏱️ Time:</strong> ${state.time} &nbsp;|&nbsp; <strong>🗜️ Pressure:</strong> ${state.pressure}</div>
        <div style="margin-top:4px;"><strong>🪞 Mirror Rule:</strong> ${state.mirror ? 'YES — Mirror print enabled' : 'NO — Print right-reading (surface/glass back)'}</div>
        <div style="margin-top:4px;color:#94a3b8;">💡 ${state.tip}</div>
      `;
    }
  }

  // 3. Background & Swatches
  const defaultSwatches = ['#ffffff', '#000000', '#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#1e293b'];
  if (swatchRow && swatchRow.children.length === 0) {
    defaultSwatches.forEach(col => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch-btn';
      b.style.background = col;
      b.addEventListener('click', () => {
        state.bgColor = col;
        if (bgColorInput) bgColorInput.value = col;
        renderAll();
      });
      swatchRow.appendChild(b);
    });
  }

  bgColorInput?.addEventListener('input', () => {
    state.bgColor = bgColorInput.value;
    renderAll();
  });

  bgImgInput?.addEventListener('change', e => {
    const file = e.target.files?.[0];
    if (!file) return;
    loadImageFile(file, img => {
      state.bgImage = img;
      renderAll();
    });
  });

  clearBgImgBtn?.addEventListener('click', () => {
    state.bgImage = null;
    if (bgImgInput) bgImgInput.value = '';
    renderAll();
  });

  // 4. Multi-Photo Slots & Drag-to-Pan
  layoutModeSelect?.addEventListener('change', () => {
    state.layout = layoutModeSelect.value;
    buildSlotEditors();
    renderAll();
  });

  addPhotoInput?.addEventListener('change', e => {
    const files = Array.from(e.target.files || []);
    files.forEach((f, idx) => {
      const targetIdx = (state.activeSlot + idx) % 4;
      loadImageFile(f, img => {
        state.slots[targetIdx] = { img, scale: 1, offsetX: 0, offsetY: 0 };
        buildSlotEditors();
        renderAll();
      });
    });
  });

  function getSlotCount() {
    const n = parseInt(state.layout, 10);
    return [1, 2, 3, 4].includes(n) ? n : 1;
  }

  function getSlotRects(totalW, totalH) {
    const n = getSlotCount();
    if (n === 1) return [{ x: 0, y: 0, w: totalW, h: totalH }];
    if (n === 2) {
      const hw = totalW / 2;
      return [
        { x: 0, y: 0, w: hw, h: totalH },
        { x: hw, y: 0, w: hw, h: totalH }
      ];
    }
    if (n === 3) {
      const tw = totalW / 3;
      return [
        { x: 0, y: 0, w: tw, h: totalH },
        { x: tw, y: 0, w: tw, h: totalH },
        { x: tw * 2, y: 0, w: tw, h: totalH }
      ];
    }
    const hw = totalW / 2;
    const hh = totalH / 2;
    return [
      { x: 0, y: 0, w: hw, h: hh },
      { x: hw, y: 0, w: hw, h: hh },
      { x: 0, y: hh, w: hw, h: hh },
      { x: hw, y: hh, w: hw, h: hh }
    ];
  }

  function buildSlotEditors() {
    if (!slotsContainer) return;
    slotsContainer.innerHTML = '';
    const count = getSlotCount();
    for (let i = 0; i < count; i++) {
      const slot = state.slots[i];
      const card = document.createElement('div');
      card.className = 'slot-editor-card';
      card.innerHTML = `
        <div class="slot-head">
          <strong>Photo Slot ${i + 1} ${slot.img ? '✅' : '(Empty)'}</strong>
          <div style="display:flex;gap:6px;">
            <label class="btn btn-sm file-btn">Upload<input type="file" accept="image/*" hidden data-slot-upload="${i}" /></label>
            ${slot.img ? `<button type="button" class="btn btn-sm" data-slot-clear="${i}">✕</button>` : ''}
          </div>
        </div>
        <label>Zoom (${Math.round(slot.scale * 100)}%)
          <input type="range" min="0.2" max="3.5" step="0.05" value="${slot.scale}" data-slot-zoom="${i}" />
        </label>
      `;
      slotsContainer.appendChild(card);
    }

    slotsContainer.querySelectorAll('[data-slot-upload]').forEach(inp => {
      inp.addEventListener('change', e => {
        const idx = Number(inp.getAttribute('data-slot-upload'));
        const file = e.target.files?.[0];
        if (!file) return;
        loadImageFile(file, img => {
          state.slots[idx] = { img, scale: 1, offsetX: 0, offsetY: 0 };
          state.activeSlot = idx;
          buildSlotEditors();
          renderAll();
        });
      });
    });

    slotsContainer.querySelectorAll('[data-slot-clear]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-slot-clear'));
        state.slots[idx] = { img: null, scale: 1, offsetX: 0, offsetY: 0 };
        buildSlotEditors();
        renderAll();
      });
    });

    slotsContainer.querySelectorAll('[data-slot-zoom]').forEach(rng => {
      rng.addEventListener('input', () => {
        const idx = Number(rng.getAttribute('data-slot-zoom'));
        state.slots[idx].scale = Number(rng.value);
        const lbl = rng.parentElement;
        if (lbl && lbl.firstChild) {
          lbl.firstChild.textContent = `Zoom (${Math.round(state.slots[idx].scale * 100)}%)`;
        }
        renderAll();
      });
    });
  }

  // Interactive Canvas Drag (Pan active photo or text)
  let dragging = null;
  if (canvas) {
    const getPos = e => {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: ((clientX - rect.left) / rect.width) * canvas.width,
        y: ((clientY - rect.top) / rect.height) * canvas.height
      };
    };

    const startDrag = e => {
      const pt = getPos(e);
      if (state.text && Math.abs(pt.y - state.textY * canvas.height) < canvas.height * 0.12) {
        dragging = { type: 'text', startX: pt.x, startY: pt.y, origX: state.textX, origY: state.textY };
        return;
      }
      const rects = getSlotRects(canvas.width, canvas.height);
      const idx = rects.findIndex(r => pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h);
      const slotIdx = idx >= 0 ? idx : 0;
      state.activeSlot = slotIdx;
      dragging = {
        type: 'slot',
        idx: slotIdx,
        startX: pt.x,
        startY: pt.y,
        origX: state.slots[slotIdx].offsetX,
        origY: state.slots[slotIdx].offsetY
      };
    };

    const moveDrag = e => {
      if (!dragging) return;
      if (e.cancelable) e.preventDefault();
      const pt = getPos(e);
      const dx = pt.x - dragging.startX;
      const dy = pt.y - dragging.startY;
      if (dragging.type === 'text') {
        state.textX = Math.min(0.95, Math.max(0.05, dragging.origX + dx / canvas.width));
        state.textY = Math.min(0.95, Math.max(0.05, dragging.origY + dy / canvas.height));
        if (textYInput) textYInput.value = Math.round(state.textY * 100);
      } else {
        state.slots[dragging.idx].offsetX = dragging.origX + dx / canvas.width;
        state.slots[dragging.idx].offsetY = dragging.origY + dy / canvas.height;
      }
      renderAll();
    };

    const endDrag = () => { dragging = null; };

    canvas.addEventListener('mousedown', startDrag);
    window.addEventListener('mousemove', moveDrag);
    window.addEventListener('mouseup', endDrag);

    canvas.addEventListener('touchstart', startDrag, { passive: false });
    window.addEventListener('touchmove', moveDrag, { passive: false });
    window.addEventListener('touchend', endDrag);

    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      const s = state.slots[state.activeSlot];
      if (!s || !s.img) return;
      const delta = e.deltaY < 0 ? 0.06 : -0.06;
      s.scale = Math.min(3.5, Math.max(0.2, s.scale + delta));
      buildSlotEditors();
      renderAll();
    }, { passive: false });
  }

  // 5. Text & Colour Adjustments
  textInput?.addEventListener('input', () => { state.text = textInput.value; renderAll(); });
  textFontSelect?.addEventListener('change', () => { state.font = textFontSelect.value; renderAll(); });
  textColorInput?.addEventListener('input', () => { state.textColor = textColorInput.value; renderAll(); });
  textStrokeInput?.addEventListener('input', () => { state.textStroke = textStrokeInput.value; renderAll(); });
  textSizeInput?.addEventListener('input', () => { state.textSize = Number(textSizeInput.value) || 12; renderAll(); });
  textYInput?.addEventListener('input', () => { state.textY = (Number(textYInput.value) || 85) / 100; renderAll(); });

  function syncAdj() {
    state.brightness = Number(brightnessInput?.value ?? 100);
    state.contrast = Number(contrastInput?.value ?? 100);
    state.saturate = Number(saturateInput?.value ?? 100);
    state.subBoost = Boolean(subBoostChk?.checked);

    const setSpan = (inp, val) => {
      const sp = inp?.parentElement?.querySelector('span');
      if (sp) sp.textContent = `${val}%`;
    };
    setSpan(brightnessInput, state.brightness);
    setSpan(contrastInput, state.contrast);
    setSpan(saturateInput, state.saturate);
    renderAll();
  }

  [brightnessInput, contrastInput, saturateInput, subBoostChk].forEach(el => {
    el?.addEventListener('input', syncAdj);
    el?.addEventListener('change', syncAdj);
  });

  resetAdjBtn?.addEventListener('click', () => {
    if (brightnessInput) brightnessInput.value = 100;
    if (contrastInput) contrastInput.value = 100;
    if (saturateInput) saturateInput.value = 100;
    if (subBoostChk) subBoostChk.checked = false;
    syncAdj();
  });

  showGuidesChk?.addEventListener('change', () => {
    state.showGuides = showGuidesChk.checked;
    renderAll();
  });

  mirrorOutputChk?.addEventListener('change', () => {
    state.mirror = mirrorOutputChk.checked;
    updateRecipeCard();
    renderAll();
  });

  copiesInput?.addEventListener('input', () => {
    state.copies = Math.max(1, Math.min(24, Number(copiesInput.value) || 1));
  });

  // 6. Core Artwork Renderer (Supports both Live Preview & 300 DPI Export)
  function renderArtworkToCanvas(targetCanvas, pxPerMm, options = {}) {
    const { includeGuides = false, applyMirror = false } = options;
    const cutWmm = state.w + state.bleed * 2;
    const cutHmm = state.h + state.bleed * 2;

    const W = Math.max(40, Math.round(cutWmm * pxPerMm));
    const H = Math.max(40, Math.round(cutHmm * pxPerMm));
    targetCanvas.width = W;
    targetCanvas.height = H;

    const c = targetCanvas.getContext('2d');
    c.save();

    if (applyMirror) {
      c.translate(W, 0);
      c.scale(-1, 1);
    }

    // Filter pipeline (with optional Sublimation Vivid Boost)
    const br = state.subBoost ? Math.round(state.brightness * 1.04) : state.brightness;
    const ct = state.subBoost ? Math.round(state.contrast * 1.08) : state.contrast;
    const st = state.subBoost ? Math.round(state.saturate * 1.18) : state.saturate;
    c.filter = `brightness(${br}%) contrast(${ct}%) saturate(${st}%)`;

    // Background fill
    c.fillStyle = state.bgColor;
    c.fillRect(0, 0, W, H);

    if (state.bgImage) {
      drawCoverImage(c, state.bgImage, 0, 0, W, H, 1, 0, 0);
    }

    // Photo Slots
    const rects = getSlotRects(W, H);
    rects.forEach((r, idx) => {
      const slot = state.slots[idx];
      if (!slot || !slot.img) return;
      c.save();
      c.beginPath();
      c.rect(r.x, r.y, r.w, r.h);
      c.clip();
      drawCoverImage(
        c,
        slot.img,
        r.x,
        r.y,
        r.w,
        r.h,
        slot.scale,
        slot.offsetX * W,
        slot.offsetY * H
      );
      c.restore();
    });

    c.filter = 'none';

    // Text Overlay
    if (state.text.trim()) {
      const pxSize = Math.max(12, state.textSize * pxPerMm);
      c.save();
      c.font = `700 ${pxSize}px ${state.font}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.lineJoin = 'round';
      c.lineWidth = Math.max(2, pxSize * 0.12);
      c.strokeStyle = state.textStroke;
      c.fillStyle = state.textColor;
      const tx = state.textX * W;
      const ty = state.textY * H;
      c.strokeText(state.text, tx, ty);
      c.fillText(state.text, tx, ty);
      c.restore();
    }

    c.restore();

    // Non-printing Rulers / Bleed / Trim / Safe Area Guides
    if (includeGuides) {
      const bleedPx = state.bleed * pxPerMm;
      const safeInsetPx = (state.bleed + 4) * pxPerMm;

      c.save();
      // Red outer bleed border
      c.strokeStyle = '#ef4444';
      c.lineWidth = 2;
      c.strokeRect(1, 1, W - 2, H - 2);

      // White dashed Trim Line
      c.strokeStyle = '#f8fafc';
      c.lineWidth = 1.8;
      c.setLineDash([7, 5]);
      if (state.shape === 'circle') {
        c.beginPath();
        c.ellipse(W / 2, H / 2, (W - bleedPx * 2) / 2, (H - bleedPx * 2) / 2, 0, 0, Math.PI * 2);
        c.stroke();
      } else {
        c.strokeRect(bleedPx, bleedPx, W - bleedPx * 2, H - bleedPx * 2);
      }

      // Green Safe Zone
      if (W > safeInsetPx * 2.4 && H > safeInsetPx * 2.4) {
        c.strokeStyle = '#22c55e';
        c.lineWidth = 1.4;
        c.setLineDash([4, 4]);
        if (state.shape === 'circle') {
          c.beginPath();
          c.ellipse(W / 2, H / 2, (W - safeInsetPx * 2) / 2, (H - safeInsetPx * 2) / 2, 0, 0, Math.PI * 2);
          c.stroke();
        } else {
          c.strokeRect(safeInsetPx, safeInsetPx, W - safeInsetPx * 2, H - safeInsetPx * 2);
        }
      }
      c.restore();
    }
  }

  function drawCoverImage(c, img, x, y, w, h, zoom, panX, panY) {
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
    const dx = x + (w - drawW) / 2 + panX;
    const dy = y + (h - drawH) / 2 + panY;
    c.drawImage(img, dx, dy, drawW, drawH);
  }

  // 7. 3D Mockup Renderer (Cylinder drinkware vs Flat/Slate/Coaster blank)
  function render3DMockup() {
    if (!mockCanvas || !mockCtx || !canvas) return;
    const mw = (mockCanvas.width = mockCanvas.clientWidth || 640);
    const mh = (mockCanvas.height = 260);
    mockCtx.clearRect(0, 0, mw, mh);

    // Render clean unguided artwork offscreen for realistic wrap
    const clean = document.createElement('canvas');
    renderArtworkToCanvas(clean, 2.5, { includeGuides: false, applyMirror: false });

    const isDrinkware = state.blankId.includes('mug') ||
      state.blankId.includes('tumbler') ||
      state.blankId.includes('bottle') ||
      (state.w / state.h >= 1.85 && state.h <= 130);

    if (isDrinkware) {
      drawCylinderMockup(mockCtx, clean, mw, mh, state.mockAngle);
    } else {
      drawFlatMockup(mockCtx, clean, mw, mh, state.mockAngle);
    }
  }

  function drawCylinderMockup(mc, art, mw, mh, angleDeg) {
    const cylH = mh * 0.72;
    const cylW = cylH * 0.82;
    const cx = mw / 2;
    const cy = mh / 2 + 6;
    const topY = cy - cylH / 2;

    // Handle (if mug-like aspect)
    if (state.h <= 110) {
      mc.save();
      mc.strokeStyle = '#e2e8f0';
      mc.lineWidth = 14;
      mc.beginPath();
      mc.arc(cx + cylW * 0.48, cy, cylH * 0.28, -Math.PI * 0.45, Math.PI * 0.45);
      mc.stroke();
      mc.restore();
    }

    // Cylinder base body
    mc.fillStyle = '#f8fafc';
    mc.fillRect(cx - cylW / 2, topY, cylW, cylH);

    // Slice wrap
    const strips = 48;
    const normOffset = ((angleDeg % 360) + 360) % 360 / 360;
    for (let i = 0; i < strips; i++) {
      const t0 = i / strips;
      const t1 = (i + 1) / strips;
      const theta0 = (t0 - 0.5) * Math.PI;
      const theta1 = (t1 - 0.5) * Math.PI;

      const x0 = cx + Math.sin(theta0) * (cylW / 2);
      const x1 = cx + Math.sin(theta1) * (cylW / 2);
      const sliceW = Math.max(1, x1 - x0 + 0.8);

      const u = (t0 * 0.55 + normOffset) % 1;
      const sx = Math.floor(u * art.width);
      const sw = Math.max(1, Math.ceil(art.width / (strips * 1.6)));

      mc.drawImage(art, sx, 0, Math.min(sw, art.width - sx), art.height, x0, topY + 6, sliceW, cylH - 12);

      // Specular & edge shading
      const shade = Math.cos((theta0 + theta1) / 2);
      mc.fillStyle = `rgba(0,0,0,${(1 - shade) * 0.38})`;
      mc.fillRect(x0, topY, sliceW, cylH);
    }

    // Gloss highlight
    const grad = mc.createLinearGradient(cx - cylW / 2, 0, cx + cylW / 2, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0.05)');
    grad.addColorStop(0.28, 'rgba(255,255,255,0.28)');
    grad.addColorStop(0.4, 'rgba(255,255,255,0.0)');
    mc.fillStyle = grad;
    mc.fillRect(cx - cylW / 2, topY, cylW, cylH);

    // Top rim ellipse
    mc.beginPath();
    mc.ellipse(cx, topY, cylW / 2, 10, 0, 0, Math.PI * 2);
    mc.fillStyle = '#cbd5e1';
    mc.fill();
    mc.strokeStyle = '#94a3b8';
    mc.stroke();
  }

  function drawFlatMockup(mc, art, mw, mh, angleDeg) {
    const maxW = mw * 0.58;
    const maxH = mh * 0.74;
    const ratio = art.width / art.height;
    let dw = maxW;
    let dh = dw / ratio;
    if (dh > maxH) {
      dh = maxH;
      dw = dh * ratio;
    }

    const rad = (angleDeg * Math.PI) / 180;
    const tiltScaleX = Math.max(0.25, Math.cos(rad * 0.65));

    mc.save();
    mc.translate(mw / 2, mh / 2);
    mc.scale(tiltScaleX, 1);

    mc.shadowColor = 'rgba(0,0,0,0.55)';
    mc.shadowBlur = 22;
    mc.shadowOffsetY = 10;

    if (state.shape === 'circle') {
      mc.beginPath();
      mc.ellipse(0, 0, dw / 2, dh / 2, 0, 0, Math.PI * 2);
      mc.clip();
    } else {
      roundRect(mc, -dw / 2, -dh / 2, dw, dh, 10);
      mc.clip();
    }

    mc.drawImage(art, -dw / 2, -dh / 2, dw, dh);
    mc.restore();
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  rotSlider?.addEventListener('input', () => {
    state.mockAngle = Number(rotSlider.value);
    render3DMockup();
  });

  autoSpinBtn?.addEventListener('click', () => {
    state.autoSpin = !state.autoSpin;
    autoSpinBtn.textContent = state.autoSpin ? '⏸ Pause' : '▶ Spin';
    if (state.autoSpin) tickSpin();
  });

  function tickSpin() {
    if (!state.autoSpin) return;
    state.mockAngle = (state.mockAngle + 1.2) % 360;
    if (rotSlider) rotSlider.value = ((state.mockAngle + 180) % 360) - 180;
    render3DMockup();
    requestAnimationFrame(tickSpin);
  }

  // 8. Exact-MM 300 DPI Export & Direct Multi-Up Print Sheet
  function buildPrintDataUrl() {
    const hiCanvas = document.createElement('canvas');
    renderArtworkToCanvas(hiCanvas, PX_PER_MM, {
      includeGuides: false,
      applyMirror: state.mirror
    });
    return hiCanvas.toDataURL('image/png');
  }

  downloadPngBtn?.addEventListener('click', () => {
    const url = buildPrintDataUrl();
    const cutW = state.w + state.bleed * 2;
    const cutH = state.h + state.bleed * 2;
    const a = document.createElement('a');
    a.href = url;
    a.download = `sublimation-${state.blankId}-${cutW}x${cutH}mm-${state.mirror ? 'MIRRORED' : 'NO-MIRROR'}-300dpi.png`;
    a.click();
  });

  printSheetBtn?.addEventListener('click', () => {
    if (!printArea) {
      window.print();
      return;
    }
    const url = buildPrintDataUrl();
    const cutW = state.w + state.bleed * 2;
    const cutH = state.h + state.bleed * 2;
    printArea.innerHTML = '';
    for (let i = 0; i < state.copies; i++) {
      const img = document.createElement('img');
      img.src = url;
      img.className = 'print-item-img';
      img.style.width = `${cutW}mm`;
      img.style.height = `${cutH}mm`;
      printArea.appendChild(img);
    }
    setTimeout(() => window.print(), 120);
  });

  // Helpers
  function loadImageFile(file, cb) {
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => cb(img);
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function renderAll() {
    if (canvas && ctx) {
      renderArtworkToCanvas(canvas, PREVIEW_SCALE, {
        includeGuides: state.showGuides,
        applyMirror: false
      });
    }
    render3DMockup();
  }

  window.addEventListener('resize', render3DMockup);

  buildSlotEditors();
  initPresets();
})();
