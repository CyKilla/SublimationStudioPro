(function () {
  const DPI = 300;
  const MM_PER_INCH = 25.4;

  const canvas = document.getElementById('studioCanvas');
  const ctx = canvas.getContext('2d');

  // State
  const state = {
    presetId: 'glass-150x100',
    widthMm: 150,
    heightMm: 100,
    bleedMm: 5,
    safeMm: 12,
    shape: 'rect',
    mirror: false,
    showGuides: true,
    compareOriginal: false,

    img: null,
    photoZoom: 100,
    photoPanX: 0, // normalized offset relative to canvas width
    photoPanY: 0,

    colors: { sat: 26, vib: 24, shad: 24, high: -12, con: 12, bri: 4, warm: 8, sharp: 22 },

    texts: [],
    selectedTextId: null,
    dragging: null // { type: 'text' | 'photo', startX, startY, origX, origY }
  };

  // Elements
  const presetSelect = document.getElementById('presetSelect');
  const widthInput = document.getElementById('widthMm');
  const heightInput = document.getElementById('heightMm');
  const bleedInput = document.getElementById('bleedMm');
  const safeInput = document.getElementById('safeMm');
  const shapeSelect = document.getElementById('shapeSelect');
  const mirrorToggle = document.getElementById('mirrorToggle');
  const guidesToggle = document.getElementById('guidesToggle');
  const zoomSlider = document.getElementById('zoomSlider');
  const zoomVal = document.getElementById('zoomVal');

  // Populate presets dropdown
  function populateSelect() {
    presetSelect.innerHTML = '';
    window.SUBLIMATION_CATEGORIES.forEach(cat => {
      const group = document.createElement('optgroup');
      group.label = `${cat.icon} ${cat.title}`;
      window.SUBLIMATION_PRESETS.filter(p => p.category === cat.id).forEach(p => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.name;
        group.appendChild(opt);
      });
      presetSelect.appendChild(group);
    });
  }

  // Page 1 / Page 2 navigation
  function setStep(stepNum) {
    document.getElementById('tabPage1').classList.toggle('active', stepNum === 1);
    document.getElementById('tabPage2').classList.toggle('active', stepNum === 2);
    document.getElementById('panelPage1').classList.toggle('active', stepNum === 1);
    document.getElementById('panelPage2').classList.toggle('active', stepNum === 2);
  }

  document.getElementById('tabPage1').addEventListener('click', () => setStep(1));
  document.getElementById('tabPage2').addEventListener('click', () => setStep(2));
  document.getElementById('goToPage2Btn').addEventListener('click', () => setStep(2));
  document.getElementById('backToPage1Btn').addEventListener('click', () => setStep(1));

  // Apply Preset
  function applyPreset(id) {
    const p = window.SUBLIMATION_PRESETS.find(item => item.id === id) || window.SUBLIMATION_PRESETS[0];
    state.presetId = p.id;
    state.widthMm = p.widthMm;
    state.heightMm = p.heightMm;
    state.bleedMm = p.bleedMm;
    state.safeMm = p.safeMm;
    state.shape = p.shape;
    state.mirror = p.mirror;

    presetSelect.value = p.id;
    widthInput.value = p.widthMm;
    heightInput.value = p.heightMm;
    bleedInput.value = p.bleedMm;
    safeInput.value = p.safeMm;
    shapeSelect.value = p.shape;
    mirrorToggle.checked = p.mirror;

    document.getElementById('activeBlankTitle').textContent = p.name;
    document.getElementById('pressTemp').textContent = `${p.tempC} °C`;
    document.getElementById('pressTime').textContent = `${p.timeSec} sec`;
    document.getElementById('pressPressure').textContent = p.pressure;
    document.getElementById('pressMirrorNote').textContent = p.mirror ? 'YES (Mirrored)' : 'NO (Do Not Mirror)';
    document.getElementById('pressTip').textContent = p.tip;

    applyColorPreset(p.colorPreset || 'neutral');
    updateExportBadge();
    renderPreview();
  }

  function applyColorPreset(key) {
    const preset = window.COLOUR_PRESETS[key] || window.COLOUR_PRESETS.neutral;
    Object.assign(state.colors, preset);
    syncColorSliders();
    renderPreview();
  }

  function syncColorSliders() {
    const map = [
      ['satSlider', 'satVal', 'sat'],
      ['vibSlider', 'vibVal', 'vib'],
      ['shadSlider', 'shadVal', 'shad'],
      ['highSlider', 'highVal', 'high'],
      ['conSlider', 'conVal', 'con'],
      ['briSlider', 'briVal', 'bri'],
      ['warmSlider', 'warmVal', 'warm'],
      ['sharpSlider', 'sharpVal', 'sharp']
    ];
    map.forEach(([sliderId, valId, key]) => {
      const v = state.colors[key];
      document.getElementById(sliderId).value = v;
      document.getElementById(valId).textContent = (v > 0 ? '+' : '') + v;
    });
  }

  function mmToPx300(mm) {
    return Math.round((mm / MM_PER_INCH) * DPI);
  }

  function getFullMm() {
    return {
      fullW: state.widthMm + state.bleedMm * 2,
      fullH: state.heightMm + state.bleedMm * 2
    };
  }

  function updateExportBadge() {
    const { fullW, fullH } = getFullMm();
    const pxW = mmToPx300(fullW);
    const pxH = mmToPx300(fullH);
    document.getElementById('exportDimensionsInfo').textContent =
      `Full Print Size: ${fullW} × ${fullH} mm (${pxW} × ${pxH} px @ 300 DPI)`;
  }

  // Pixel colour grading + mild unsharp mask
  function processImagePixels(targetCtx, w, h) {
    if (state.compareOriginal) return;
    const c = state.colors;
    if (!c.sat && !c.vib && !c.shad && !c.high && !c.con && !c.bri && !c.warm && !c.sharp) return;

    const imgData = targetCtx.getImageData(0, 0, w, h);
    const d = imgData.data;

    const satMul = 1 + c.sat / 100;
    const vibAmt = c.vib / 100;
    const shadAmt = c.shad / 100;
    const highAmt = c.high / 100;
    const conFactor = (259 * (c.con * 2 + 255)) / (255 * (259 - c.con * 2));
    const briOffset = c.bri * 1.8;
    const warmR = c.warm * 0.9;
    const warmB = -c.warm * 0.9;

    for (let i = 0; i < d.length; i += 4) {
      let r = d[i];
      let g = d[i + 1];
      let b = d[i + 2];

      // Brightness & Warmth
      r += briOffset + warmR;
      g += briOffset;
      b += briOffset + warmB;

      // Shadow Lift & Highlight Protection
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      if (shadAmt !== 0 && lum < 0.55) {
        const lift = (1 - lum / 0.55) * shadAmt * 65;
        r += lift; g += lift; b += lift;
      }
      if (highAmt !== 0 && lum > 0.6) {
        const pull = ((lum - 0.6) / 0.4) * highAmt * 55;
        r += pull; g += pull; b += pull;
      }

      // Contrast
      if (c.con !== 0) {
        r = conFactor * (r - 128) + 128;
        g = conFactor * (g - 128) + 128;
        b = conFactor * (b - 128) + 128;
      }

      // Saturation & Vibrance
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const curSat = (maxC - minC) / 255;
      const dynSat = satMul + vibAmt * (1 - curSat);

      r = gray + (r - gray) * dynSat;
      g = gray + (g - gray) * dynSat;
      b = gray + (b - gray) * dynSat;

      d[i]     = r < 0 ? 0 : r > 255 ? 255 : r;
      d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }

    // Optional crispness pass
    if (c.sharp > 0) {
      const copy = new Uint8ClampedArray(d);
      const amt = (c.sharp / 100) * 0.75;
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = (y * w + x) * 4;
          for (let ch = 0; ch < 3; ch++) {
            const center = copy[idx + ch] * 5;
            const neighbors =
              copy[idx - 4 + ch] +
              copy[idx + 4 + ch] +
              copy[idx - w * 4 + ch] +
              copy[idx + w * 4 + ch];
            const val = copy[idx + ch] + (center - neighbors) * amt * 0.25;
            d[idx + ch] = val < 0 ? 0 : val > 255 ? 255 : val;
          }
        }
      }
    }

    targetCtx.putImageData(imgData, 0, 0);
  }

  // Core renderer (used for both live preview and 300 DPI export)
  function renderScene(targetCanvas, includeGuides) {
    const tCtx = targetCanvas.getContext('2d');
    const W = targetCanvas.width;
    const H = targetCanvas.height;
    const { fullW, fullH } = getFullMm();

    tCtx.save();
    tCtx.fillStyle = '#ffffff';
    tCtx.fillRect(0, 0, W, H);

    // Mirror artwork if enabled
    if (state.mirror) {
      tCtx.translate(W, 0);
      tCtx.scale(-1, 1);
    }

    // 1. Draw Photo
    if (state.img) {
      const imgAspect = state.img.width / state.img.height;
      const canvasAspect = W / H;
      let baseW, baseH;
      if (imgAspect > canvasAspect) {
        baseH = H;
        baseW = H * imgAspect;
      } else {
        baseW = W;
        baseH = W / imgAspect;
      }
      const scale = state.photoZoom / 100;
      const drawW = baseW * scale;
      const drawH = baseH * scale;
      const drawX = (W - drawW) / 2 + state.photoPanX * W;
      const drawY = (H - drawH) / 2 + state.photoPanY * H;

      tCtx.drawImage(state.img, drawX, drawY, drawW, drawH);
      processImagePixels(tCtx, W, H);
    } else if (includeGuides) {
      // Friendly placeholder on live screen only
      tCtx.fillStyle = '#e2e8f0';
      tCtx.fillRect(0, 0, W, H);
      tCtx.fillStyle = '#475569';
      tCtx.textAlign = 'center';
      tCtx.font = `600 ${Math.round(H * 0.05)}px sans-serif`;
      tCtx.fillText('Click "Load / Replace Photo" on Page 1', W / 2, H / 2 - H * 0.02);
      tCtx.font = `${Math.round(H * 0.034)}px sans-serif`;
      tCtx.fillText('or drag an image file straight onto this canvas', W / 2, H / 2 + H * 0.045);
    }

    // 2. Draw Free-Draggable Text Layers (scaled proportionally to mm height)
    const pxPerMm = H / fullH;
    state.texts.forEach(layer => {
      const fontPx = Math.max(8, layer.sizePt * 0.3528 * pxPerMm * 1.4);
      const x = layer.xNorm * W;
      const y = layer.yNorm * H;

      tCtx.save();
      tCtx.font = `${layer.bold ? 'bold ' : ''}${fontPx}px ${layer.font}`;
      tCtx.textAlign = 'center';
      tCtx.textBaseline = 'middle';

      if (layer.shadow) {
        tCtx.shadowColor = 'rgba(0,0,0,0.55)';
        tCtx.shadowBlur = fontPx * 0.16;
        tCtx.shadowOffsetY = fontPx * 0.06;
      }

      if (layer.strokeWidth > 0) {
        tCtx.lineJoin = 'round';
        tCtx.lineWidth = (layer.strokeWidth * 0.35) * pxPerMm;
        tCtx.strokeStyle = layer.strokeColor;
        tCtx.strokeText(layer.text, x, y);
      }

      tCtx.fillStyle = layer.color;
      tCtx.fillText(layer.text, x, y);

      // Selection box on preview only
      if (includeGuides && layer.id === state.selectedTextId) {
        const metrics = tCtx.measureText(layer.text || ' ');
        const boxW = metrics.width + fontPx * 0.6;
        const boxH = fontPx * 1.3;
        tCtx.shadowColor = 'transparent';
        tCtx.strokeStyle = '#38bdf8';
        tCtx.lineWidth = 2;
        tCtx.setLineDash([5, 4]);
        tCtx.strokeRect(x - boxW / 2, y - boxH / 2, boxW, boxH);
      }
      tCtx.restore();
    });

    tCtx.restore();

    // 3. Draw Bleed / Cut / Safe Guides on top (unmirrored coordinates, symmetric)
    if (includeGuides && state.showGuides) {
      const bleedPxX = (state.bleedMm / fullW) * W;
      const bleedPxY = (state.bleedMm / fullH) * H;
      const safePxX = ((state.bleedMm + state.safeMm) / fullW) * W;
      const safePxY = ((state.bleedMm + state.safeMm) / fullH) * H;

      tCtx.save();
      // Shaded red bleed overhang
      tCtx.fillStyle = 'rgba(239, 68, 68, 0.22)';
      if (state.shape === 'circle') {
        tCtx.beginPath();
        tCtx.rect(0, 0, W, H);
        tCtx.ellipse(W / 2, H / 2, W / 2 - bleedPxX, H / 2 - bleedPxY, 0, 0, Math.PI * 2, true);
        tCtx.fill();

        // Cut circle
        tCtx.strokeStyle = '#ffffff';
        tCtx.lineWidth = 2;
        tCtx.setLineDash([7, 5]);
        tCtx.beginPath();
        tCtx.ellipse(W / 2, H / 2, W / 2 - bleedPxX, H / 2 - bleedPxY, 0, 0, Math.PI * 2);
        tCtx.stroke();

        // Safe circle
        tCtx.strokeStyle = '#10b981';
        tCtx.beginPath();
        tCtx.ellipse(W / 2, H / 2, Math.max(4, W / 2 - safePxX), Math.max(4, H / 2 - safePxY), 0, 0, Math.PI * 2);
        tCtx.stroke();
      } else {
        // Top, bottom, left, right bleed bands
        tCtx.fillRect(0, 0, W, bleedPxY);
        tCtx.fillRect(0, H - bleedPxY, W, bleedPxY);
        tCtx.fillRect(0, bleedPxY, bleedPxX, H - bleedPxY * 2);
        tCtx.fillRect(W - bleedPxX, bleedPxY, bleedPxX, H - bleedPxY * 2);

        // Blank cut line
        tCtx.strokeStyle = '#ffffff';
        tCtx.lineWidth = 2;
        tCtx.setLineDash([8, 5]);
        tCtx.strokeRect(bleedPxX, bleedPxY, W - bleedPxX * 2, H - bleedPxY * 2);

        // Safe zone
        if (state.safeMm > 0) {
          tCtx.strokeStyle = '#10b981';
          tCtx.lineWidth = 2;
          tCtx.setLineDash([5, 5]);
          tCtx.strokeRect(safePxX, safePxY, W - safePxX * 2, H - safePxY * 2);
        }
      }
      tCtx.restore();
    }
  }

  function renderPreview() {
    const { fullW, fullH } = getFullMm();
    const maxDim = 920;
    if (fullW >= fullH) {
      canvas.width = maxDim;
      canvas.height = Math.max(120, Math.round((fullH / fullW) * maxDim));
    } else {
      canvas.height = maxDim;
      canvas.width = Math.max(120, Math.round((fullW / fullH) * maxDim));
    }
    renderScene(canvas, true);
  }

  // TEXT LAYER MANAGEMENT + FREE MOUSE DRAGGING
  function renderTextLayerList() {
    const listEl = document.getElementById('textLayersList');
    const editorEl = document.getElementById('textEditorBox');
    listEl.innerHTML = '';

    state.texts.forEach((t, idx) => {
      const item = document.createElement('div');
      item.className = 'layer-item' + (t.id === state.selectedTextId ? ' active' : '');
      item.innerHTML = `<span>${t.text || '(Empty text)'}</span><small>Drag on canvas</small>`;
      item.addEventListener('click', () => {
        state.selectedTextId = t.id;
        syncTextEditor();
        renderTextLayerList();
        renderPreview();
      });
      listEl.appendChild(item);
    });

    const active = state.texts.find(t => t.id === state.selectedTextId);
    editorEl.classList.toggle('hidden', !active);
  }

  function syncTextEditor() {
    const active = state.texts.find(t => t.id === state.selectedTextId);
    if (!active) return;
    document.getElementById('textContent').value = active.text;
    document.getElementById('textFont').value = active.font;
    document.getElementById('textSize').value = active.sizePt;
    document.getElementById('textColor').value = active.color;
    document.getElementById('strokeColor').value = active.strokeColor;
    document.getElementById('strokeWidth').value = active.strokeWidth;
    document.getElementById('textBold').checked = active.bold;
    document.getElementById('textShadow').checked = active.shadow;
  }

  document.getElementById('addTextBtn').addEventListener('click', () => {
    const id = 'txt_' + Date.now();
    state.texts.push({
      id,
      text: 'Your Custom Text',
      font: 'Georgia, serif',
      sizePt: 26,
      color: '#ffffff',
      strokeColor: '#1f2937',
      strokeWidth: 3,
      bold: true,
      shadow: true,
      xNorm: 0.5,
      yNorm: 0.82
    });
    state.selectedTextId = id;
    renderTextLayerList();
    syncTextEditor();
    renderPreview();
  });

  ['textContent', 'textFont', 'textSize', 'textColor', 'strokeColor', 'strokeWidth', 'textBold', 'textShadow'].forEach(elId => {
    document.getElementById(elId).addEventListener('input', () => {
      const active = state.texts.find(t => t.id === state.selectedTextId);
      if (!active) return;
      active.text = document.getElementById('textContent').value;
      active.font = document.getElementById('textFont').value;
      active.sizePt = Number(document.getElementById('textSize').value) || 24;
      active.color = document.getElementById('textColor').value;
      active.strokeColor = document.getElementById('strokeColor').value;
      active.strokeWidth = Number(document.getElementById('strokeWidth').value) || 0;
      active.bold = document.getElementById('textBold').checked;
      active.shadow = document.getElementById('textShadow').checked;
      renderTextLayerList();
      renderPreview();
    });
  });

  document.getElementById('deleteTextBtn').addEventListener('click', () => {
    state.texts = state.texts.filter(t => t.id !== state.selectedTextId);
    state.selectedTextId = state.texts.length ? state.texts[state.texts.length - 1].id : null;
    renderTextLayerList();
    syncTextEditor();
    renderPreview();
  });

  // Canvas Pointer Hit-Testing (Supports Mirror Mode seamlessly!)
  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    let xNorm = (clientX - rect.left) / rect.width;
    const yNorm = (clientY - rect.top) / rect.height;
    if (state.mirror) xNorm = 1 - xNorm;
    return { xNorm, yNorm, rawX: (clientX - rect.left) / rect.width, rawY: yNorm };
  }

  function hitTestText(xNorm, yNorm) {
    const { fullH } = getFullMm();
    const pxPerMm = canvas.height / fullH;
    for (let i = state.texts.length - 1; i >= 0; i--) {
      const layer = state.texts[i];
      const fontPx = Math.max(8, layer.sizePt * 0.3528 * pxPerMm * 1.4);
      ctx.font = `${layer.bold ? 'bold ' : ''}${fontPx}px ${layer.font}`;
      const halfW = (ctx.measureText(layer.text || ' ').width / 2 + fontPx * 0.4) / canvas.width;
      const halfH = (fontPx * 0.75) / canvas.height;
      if (Math.abs(xNorm - layer.xNorm) <= halfW && Math.abs(yNorm - layer.yNorm) <= halfH) {
        return layer;
      }
    }
    return null;
  }

  function onPointerDown(e) {
    const pos = getCanvasCoords(e);
    const hit = hitTestText(pos.xNorm, pos.yNorm);
    if (hit) {
      state.selectedTextId = hit.id;
      state.dragging = {
        type: 'text',
        layer: hit,
        startX: pos.xNorm,
        startY: pos.yNorm,
        origX: hit.xNorm,
        origY: hit.yNorm
      };
      renderTextLayerList();
      syncTextEditor();
      renderPreview();
    } else {
      state.dragging = {
        type: 'photo',
        startX: pos.xNorm,
        startY: pos.yNorm,
        origX: state.photoPanX,
        origY: state.photoPanY
      };
    }
  }

  function onPointerMove(e) {
    if (!state.dragging) return;
    e.preventDefault();
    const pos = getCanvasCoords(e);
    const dx = pos.xNorm - state.dragging.startX;
    const dy = pos.yNorm - state.dragging.startY;

    if (state.dragging.type === 'text') {
      state.dragging.layer.xNorm = Math.max(0.02, Math.min(0.98, state.dragging.origX + dx));
      state.dragging.layer.yNorm = Math.max(0.02, Math.min(0.98, state.dragging.origY + dy));
    } else if (state.dragging.type === 'photo') {
      state.photoPanX = state.dragging.origX + dx;
      state.photoPanY = state.dragging.origY + dy;
    }
    renderPreview();
  }

  function onPointerUp() {
    state.dragging = null;
  }

  canvas.addEventListener('mousedown', onPointerDown);
  window.addEventListener('mousemove', onPointerMove);
  window.addEventListener('mouseup', onPointerUp);
  canvas.addEventListener('touchstart', onPointerDown, { passive: false });
  window.addEventListener('touchmove', onPointerMove, { passive: false });
  window.addEventListener('touchend', onPointerUp);

  // Photo loading + drag-and-drop
  function loadFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        state.img = img;
        state.photoPanX = 0;
        state.photoPanY = 0;
        state.photoZoom = 100;
        zoomSlider.value = 100;
        zoomVal.textContent = '100%';
        renderPreview();
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  document.getElementById('photoInput').addEventListener('change', e => loadFile(e.target.files[0]));
  canvas.addEventListener('dragover', e => e.preventDefault());
  canvas.addEventListener('drop', e => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]);
  });

  // Dimension & framing listeners
  presetSelect.addEventListener('change', e => applyPreset(e.target.value));

  [widthInput, heightInput, bleedInput, safeInput].forEach(inp => {
    inp.addEventListener('input', () => {
      state.widthMm = Math.max(10, Number(widthInput.value) || 100);
      state.heightMm = Math.max(10, Number(heightInput.value) || 100);
      state.bleedMm = Math.max(0, Number(bleedInput.value) || 0);
      state.safeMm = Math.max(0, Number(safeInput.value) || 0);
      updateExportBadge();
      renderPreview();
    });
  });

  shapeSelect.addEventListener('change', e => { state.shape = e.target.value; renderPreview(); });
  mirrorToggle.addEventListener('change', e => { state.mirror = e.target.checked; renderPreview(); });
  guidesToggle.addEventListener('change', e => { state.showGuides = e.target.checked; renderPreview(); });

  zoomSlider.addEventListener('input', e => {
    state.photoZoom = Number(e.target.value);
    zoomVal.textContent = `${state.photoZoom}%`;
    renderPreview();
  });

  document.getElementById('fitCoverBtn').addEventListener('click', () => {
    state.photoZoom = 100;
    state.photoPanX = 0;
    state.photoPanY = 0;
    zoomSlider.value = 100;
    zoomVal.textContent = '100%';
    renderPreview();
  });

  document.getElementById('fitSafeBtn').addEventListener('click', () => {
    const { fullW, fullH } = getFullMm();
    const safeRatio = Math.max(0.4, (fullW - (state.bleedMm + state.safeMm) * 2) / fullW);
    state.photoZoom = Math.round(safeRatio * 100);
    state.photoPanX = 0;
    state.photoPanY = 0;
    zoomSlider.value = state.photoZoom;
    zoomVal.textContent = `${state.photoZoom}%`;
    renderPreview();
  });

  document.getElementById('centerPhotoBtn').addEventListener('click', () => {
    state.photoPanX = 0;
    state.photoPanY = 0;
    renderPreview();
  });

  // Colour sliders & preset pills
  document.querySelectorAll('.pill-btn').forEach(btn => {
    btn.addEventListener('click', () => applyColorPreset(btn.dataset.colpreset));
  });

  [
    ['satSlider', 'satVal', 'sat'],
    ['vibSlider', 'vibVal', 'vib'],
    ['shadSlider', 'shadVal', 'shad'],
    ['highSlider', 'highVal', 'high'],
    ['conSlider', 'conVal', 'con'],
    ['briSlider', 'briVal', 'bri'],
    ['warmSlider', 'warmVal', 'warm'],
    ['sharpSlider', 'sharpVal', 'sharp']
  ].forEach(([sliderId, valId, key]) => {
    document.getElementById(sliderId).addEventListener('input', e => {
      const v = Number(e.target.value);
      state.colors[key] = v;
      document.getElementById(valId).textContent = (v > 0 ? '+' : '') + v;
      renderPreview();
    });
  });

  // Compare button
  const compareBtn = document.getElementById('compareBtn');
  compareBtn.addEventListener('mousedown', () => { state.compareOriginal = true; renderPreview(); });
  compareBtn.addEventListener('mouseup', () => { state.compareOriginal = false; renderPreview(); });
  compareBtn.addEventListener('mouseleave', () => { state.compareOriginal = false; renderPreview(); });

  // TRUE 300 DPI PNG HEADER INJECTION (pHYs chunk: 11811 pixels/meter)
  function crc32(buf) {
    let c = -1;
    for (let i = 0; i < buf.length; i++) {
      c ^= buf[i];
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
    return (c ^ -1) >>> 0;
  }

  function inject300DpiPng(dataUrl) {
    const bin = atob(dataUrl.split(',')[1]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

    // 300 DPI = 11811 px per meter
    const ppm = 11811;
    const phys = new Uint8Array(21);
    const dv = new DataView(phys.buffer);
    dv.setUint32(0, 9); // length
    phys.set([112, 72, 89, 115], 4); // "pHYs"
    dv.setUint32(8, ppm);
    dv.setUint32(12, ppm);
    phys[16] = 1; // meter unit
    const crc = crc32(phys.subarray(4, 17));
    dv.setUint32(17, crc);

    // Insert right after IHDR chunk (offset 33)
    const out = new Uint8Array(bytes.length + phys.length);
    out.set(bytes.subarray(0, 33), 0);
    out.set(phys, 33);
    out.set(bytes.subarray(33), 33 + phys.length);
    return new Blob([out], { type: 'image/png' });
  }

  function buildHighResDataUrl() {
    const { fullW, fullH } = getFullMm();
    const outCanvas = document.createElement('canvas');
    outCanvas.width = mmToPx300(fullW);
    outCanvas.height = mmToPx300(fullH);
    renderScene(outCanvas, false);
    return outCanvas.toDataURL('image/png');
  }

  document.getElementById('downloadPngBtn').addEventListener('click', () => {
    const { fullW, fullH } = getFullMm();
    const dataUrl = buildHighResDataUrl();
    const blob = inject300DpiPng(dataUrl);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sublimation-${state.presetId}-${fullW}x${fullH}mm-300dpi.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  });

  document.getElementById('printExactBtn').addEventListener('click', () => {
    const { fullW, fullH } = getFullMm();
    const copies = Number(document.getElementById('printCopies').value) || 1;
    const cropMarks = document.getElementById('cropMarksToggle').checked;
    const dataUrl = buildHighResDataUrl();

    const printArea = document.getElementById('printArea');
    printArea.innerHTML = '';

    for (let i = 0; i < copies; i++) {
      const imgEl = document.createElement('img');
      imgEl.src = dataUrl;
      imgEl.className = 'print-item' + (cropMarks ? ' crop-marks' : '');
      imgEl.style.width = `${fullW}mm`;
      imgEl.style.height = `${fullH}mm`;
      printArea.appendChild(imgEl);
    }

    setTimeout(() => window.print(), 200);
  });

  // Initialise from URL ?blank=...
  populateSelect();
  const params = new URLSearchParams(window.location.search);
  applyPreset(params.get('blank') || 'glass-150x100');
})();
