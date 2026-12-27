(function () {
  const DPI = 300;
  const MM_PER_INCH = 25.4;
  const mmToPx = mm => Math.round((mm / MM_PER_INCH) * DPI);

  const canvas = document.getElementById('studioCanvas');
  const ctx = canvas.getContext('2d');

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
    photoX: 0,
    photoY: 0,
    colours: { sat: 26, vib: 24, shad: 24, high: -12, con: 12, bri: 4, warm: 8, sharp: 22 },
    texts: [],
    selectedTextId: null,
    dragMode: null,
    dragStartX: 0,
    dragStartY: 0,
    origX: 0,
    origY: 0
  };

  const els = {
    tab1: document.getElementById('tabPage1'),
    tab2: document.getElementById('tabPage2'),
    panel1: document.getElementById('panelPage1'),
    panel2: document.getElementById('panelPage2'),
    goTo2: document.getElementById('goToPage2Btn'),
    backTo1: document.getElementById('backToPage1Btn'),
    title: document.getElementById('activeBlankTitle'),
    subtitle: document.getElementById('activeBlankSubtitle'),
    photoInput: document.getElementById('photoInput'),
    presetSelect: document.getElementById('presetSelect'),
    widthMm: document.getElementById('widthMm'),
    heightMm: document.getElementById('heightMm'),
    bleedMm: document.getElementById('bleedMm'),
    safeMm: document.getElementById('safeMm'),
    shapeSelect: document.getElementById('shapeSelect'),
    mirrorToggle: document.getElementById('mirrorToggle'),
    guidesToggle: document.getElementById('guidesToggle'),
    zoomSlider: document.getElementById('zoomSlider'),
    zoomVal: document.getElementById('zoomVal'),
    fitCoverBtn: document.getElementById('fitCoverBtn'),
    fitSafeBtn: document.getElementById('fitSafeBtn'),
    centerPhotoBtn: document.getElementById('centerPhotoBtn'),
    addTextBtn: document.getElementById('addTextBtn'),
    textLayersList: document.getElementById('textLayersList'),
    textEditorBox: document.getElementById('textEditorBox'),
    textContent: document.getElementById('textContent'),
    textFont: document.getElementById('textFont'),
    textSize: document.getElementById('textSize'),
    textColor: document.getElementById('textColor'),
    strokeColor: document.getElementById('strokeColor'),
    strokeWidth: document.getElementById('strokeWidth'),
    textBold: document.getElementById('textBold'),
    textShadow: document.getElementById('textShadow'),
    deleteTextBtn: document.getElementById('deleteTextBtn'),
    sat: document.getElementById('satSlider'),
    vib: document.getElementById('vibSlider'),
    shad: document.getElementById('shadSlider'),
    high: document.getElementById('highSlider'),
    con: document.getElementById('conSlider'),
    bri: document.getElementById('briSlider'),
    warm: document.getElementById('warmSlider'),
    sharp: document.getElementById('sharpSlider'),
    pressTemp: document.getElementById('pressTemp'),
    pressTime: document.getElementById('pressTime'),
    pressPressure: document.getElementById('pressPressure'),
    pressMirrorNote: document.getElementById('pressMirrorNote'),
    pressTip: document.getElementById('pressTip'),
    exportDimInfo: document.getElementById('exportDimensionsInfo'),
    printCopies: document.getElementById('printCopies'),
    cropMarksToggle: document.getElementById('cropMarksToggle'),
    downloadPngBtn: document.getElementById('downloadPngBtn'),
    printExactBtn: document.getElementById('printExactBtn'),
    compareBtn: document.getElementById('compareBtn'),
    printArea: document.getElementById('printArea')
  };

  function setStep(step) {
    const isOne = step === 1;
    els.tab1.classList.toggle('active', isOne);
    els.tab2.classList.toggle('active', !isOne);
    els.panel1.classList.toggle('active', isOne);
    els.panel2.classList.toggle('active', !isOne);
  }
  els.tab1.addEventListener('click', () => setStep(1));
  els.tab2.addEventListener('click', () => setStep(2));
  els.goTo2.addEventListener('click', () => setStep(2));
  els.backTo1.addEventListener('click', () => setStep(1));

  function populatePresets() {
    els.presetSelect.innerHTML = '';
    window.SUBLIMATION_PRESETS.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      els.presetSelect.appendChild(opt);
    });
  }

  function applyColourProfile(profileKey) {
    const prof = window.COLOUR_PROFILES[profileKey] || window.COLOUR_PROFILES.neutral;
    Object.assign(state.colours, prof);
    syncColourSliders();
    render();
  }

  function syncColourSliders() {
    const map = [
      ['sat', 'satVal'], ['vib', 'vibVal'], ['shad', 'shadVal'], ['high', 'highVal'],
      ['con', 'conVal'], ['bri', 'briVal'], ['warm', 'warmVal'], ['sharp', 'sharpVal']
    ];
    map.forEach(([key, labelId]) => {
      els[key].value = state.colours[key];
      document.getElementById(labelId).textContent = state.colours[key];
    });
  }

  function loadPreset(id) {
    const p = window.SUBLIMATION_PRESETS.find(x => x.id === id) || window.SUBLIMATION_PRESETS[0];
    state.presetId = p.id;
    state.widthMm = p.widthMm;
    state.heightMm = p.heightMm;
    state.bleedMm = p.bleedMm;
    state.safeMm = p.safeMm;
    state.shape = p.shape;
    state.mirror = p.mirror;

    els.presetSelect.value = p.id;
    els.widthMm.value = p.widthMm;
    els.heightMm.value = p.heightMm;
    els.bleedMm.value = p.bleedMm;
    els.safeMm.value = p.safeMm;
    els.shapeSelect.value = p.shape;
    els.mirrorToggle.checked = p.mirror;

    els.title.textContent = p.name;
    els.pressTemp.textContent = p.tempC + ' °C';
    els.pressTime.textContent = p.timeSec + ' sec';
    els.pressPressure.textContent = p.pressure;
    els.pressMirrorNote.textContent = p.mirror ? 'YES — Mirror ON' : 'NO (Back-coated)';
    els.pressTip.textContent = p.tip;

    applyColourProfile(p.colourProfile);
    updateCanvasSize();
    if (state.img) fitPhoto('cover');
    render();
  }

  function updateCanvasSize() {
    const fullWmm = state.widthMm + state.bleedMm * 2;
    const fullHmm = state.heightMm + state.bleedMm * 2;
    canvas.width = mmToPx(fullWmm);
    canvas.height = mmToPx(fullHmm);
    els.subtitle.textContent = `Blank: ${state.widthMm}×${state.heightMm} mm | Full Bleed Print: ${fullWmm}×${fullHmm} mm`;
    els.exportDimInfo.textContent = `Output: ${fullWmm} × ${fullHmm} mm (${canvas.width} × ${canvas.height} px @ 300 DPI)`;
  }

  function fitPhoto(mode) {
    if (!state.img) return;
    let targetW = canvas.width;
    let targetH = canvas.height;
    if (mode === 'safe') {
      const insetPx = mmToPx(state.bleedMm + state.safeMm) * 2;
      targetW = Math.max(100, canvas.width - insetPx);
      targetH = Math.max(100, canvas.height - insetPx);
    }
    const scaleX = targetW / state.img.width;
    const scaleY = targetH / state.img.height;
    const baseScale = mode === 'safe' ? Math.min(scaleX, scaleY) : Math.max(scaleX, scaleY);
    state.photoZoom = Math.round((baseScale / Math.max(canvas.width / state.img.width, canvas.height / state.img.height)) * 100);
    state.photoZoom = Math.max(20, Math.min(300, state.photoZoom));
    els.zoomSlider.value = state.photoZoom;
    els.zoomVal.textContent = state.photoZoom + '%';
    state.photoX = 0;
    state.photoY = 0;
  }

  const offCanvas = document.createElement('canvas');
  const offCtx = offCanvas.getContext('2d', { willReadFrequently: true });

  function getProcessedPhotoCanvas(drawW, drawH) {
    offCanvas.width = Math.max(1, Math.round(drawW));
    offCanvas.height = Math.max(1, Math.round(drawH));
    offCtx.drawImage(state.img, 0, 0, offCanvas.width, offCanvas.height);

    if (state.compareOriginal) return offCanvas;
    const c = state.colours;
    if (!c.sat && !c.vib && !c.shad && !c.high && !c.con && !c.bri && !c.warm && !c.sharp) {
      return offCanvas;
    }

    const imgData = offCtx.getImageData(0, 0, offCanvas.width, offCanvas.height);
    const d = imgData.data;
    const satF = 1 + c.sat / 100;
    const vibF = c.vib / 100;
    const shadF = c.shad / 100;
    const highF = c.high / 100;
    const conF = (259 * (c.con * 2 + 255)) / (255 * (259 - c.con * 2));
    const briAdd = c.bri * 1.8;
    const warmR = c.warm * 0.9;
    const warmB = -c.warm * 0.9;

    for (let i = 0; i < d.length; i += 4) {
      let r = d[i], g = d[i + 1], b = d[i + 2];

      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      if (shadF !== 0 && lum < 0.55) {
        const lift = shadF * Math.pow(1 - lum / 0.55, 1.5) * 85;
        r += lift; g += lift; b += lift;
      }
      if (highF !== 0 && lum > 0.6) {
        const pull = highF * ((lum - 0.6) / 0.4) * 75;
        r += pull; g += pull; b += pull;
      }

      r = conF * (r - 128) + 128 + briAdd + warmR;
      g = conF * (g - 128) + 128 + briAdd;
      b = conF * (b - 128) + 128 + briAdd + warmB;

      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      const maxC = Math.max(r, g, b), minC = Math.min(r, g, b);
      const curSat = maxC === 0 ? 0 : (maxC - minC) / 255;
      const effSat = satF + vibF * (1 - curSat);

      r = gray + (r - gray) * effSat;
      g = gray + (g - gray) * effSat;
      b = gray + (b - gray) * effSat;

      d[i]     = r < 0 ? 0 : r > 255 ? 255 : r;
      d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }

    if (c.sharp > 0) {
      const w = offCanvas.width, h = offCanvas.height;
      const src = new Uint8ClampedArray(d);
      const amt = c.sharp / 140;
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = (y * w + x) * 4;
          for (let ch = 0; ch < 3; ch++) {
            const val = src[idx + ch] * 5
              - src[idx - 4 + ch] - src[idx + 4 + ch]
              - src[idx - w * 4 + ch] - src[idx + w * 4 + ch];
            const res = src[idx + ch] + (val - src[idx + ch]) * amt;
            d[idx + ch] = res < 0 ? 0 : res > 255 ? 255 : res;
          }
        }
      }
    }

    offCtx.putImageData(imgData, 0, 0);
    return offCanvas;
  }

  function render(forExport = false) {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (state.mirror && (!state.compareOriginal || forExport)) {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }

    if (state.img) {
      const coverScale = Math.max(canvas.width / state.img.width, canvas.height / state.img.height);
      const scale = coverScale * (state.photoZoom / 100);
      const drawW = state.img.width * scale;
      const drawH = state.img.height * scale;
      const x = (canvas.width - drawW) / 2 + state.photoX;
      const y = (canvas.height - drawH) / 2 + state.photoY;

      const procW = Math.min(drawW, 2400);
      const procH = Math.round(procW * (state.img.height / state.img.width));
      const processed = getProcessedPhotoCanvas(procW, procH);
      ctx.drawImage(processed, x, y, drawW, drawH);
    } else if (!forExport) {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#334155';
      ctx.font = `bold ${Math.round(canvas.width * 0.032)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('Click "Load / Replace Photo" on the left (or drop an image here)', canvas.width / 2, canvas.height / 2);
    }

    state.texts.forEach(t => {
      const pxSize = Math.round((t.sizePt / 72) * DPI);
      ctx.save();
      ctx.font = `${t.bold ? 'bold ' : ''}${pxSize}px ${t.font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (t.shadow) {
        ctx.shadowColor = 'rgba(0,0,0,0.55)';
        ctx.shadowBlur = Math.round(pxSize * 0.18);
        ctx.shadowOffsetY = Math.round(pxSize * 0.06);
      }
      if (t.strokeWidth > 0) {
        ctx.lineWidth = t.strokeWidth * 3;
        ctx.strokeStyle = t.strokeColor;
        ctx.lineJoin = 'round';
        ctx.strokeText(t.text, t.x, t.y);
      }
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);

      const metrics = ctx.measureText(t.text);
      t._w = metrics.width + 24;
      t._h = pxSize * 1.25;

      if (!forExport && t.id === state.selectedTextId && state.showGuides) {
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 8]);
        ctx.strokeRect(t.x - t._w / 2, t.y - t._h / 2, t._w, t._h);
      }
      ctx.restore();
    });

    ctx.restore();

    if (!forExport && state.showGuides) {
      drawGuides();
    }
  }

  function drawGuides() {
    const bPx = mmToPx(state.bleedMm);
    const sPx = mmToPx(state.bleedMm + state.safeMm);
    const w = canvas.width, h = canvas.height;
    ctx.save();

    if (state.shape === 'circle') {
      const cx = w / 2, cy = h / 2;
      const rCut = Math.min(w, h) / 2 - bPx;
      const rSafe = Math.max(10, rCut - mmToPx(state.safeMm));

      ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.arc(cx, cy, rCut, 0, Math.PI * 2, true);
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.arc(cx, cy, rCut, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(cx, cy, rSafe, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      if (bPx > 0) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
        ctx.fillRect(0, 0, w, bPx);
        ctx.fillRect(0, h - bPx, w, bPx);
        ctx.fillRect(0, bPx, bPx, h - bPx * 2);
        ctx.fillRect(w - bPx, bPx, bPx, h - bPx * 2);
      }
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.setLineDash([16, 10]);
      ctx.strokeRect(bPx, bPx, w - bPx * 2, h - bPx * 2);

      ctx.strokeStyle = '#22c55e';
      ctx.strokeRect(sPx, sPx, w - sPx * 2, h - sPx * 2);
    }
    ctx.restore();
  }

  function clientToCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    let cx = (e.clientX - rect.left) * scaleX;
    const cy = (e.clientY - rect.top) * scaleY;
    if (state.mirror && !state.compareOriginal) {
      cx = canvas.width - cx;
    }
    return { x: cx, y: cy };
  }

  canvas.addEventListener('pointerdown', e => {
    const pt = clientToCanvasCoords(e);
    canvas.setPointerCapture(e.pointerId);

    for (let i = state.texts.length - 1; i >= 0; i--) {
      const t = state.texts[i];
      const hw = (t._w || 200) / 2;
      const hh = (t._h || 80) / 2;
      if (pt.x >= t.x - hw && pt.x <= t.x + hw && pt.y >= t.y - hh && pt.y <= t.y + hh) {
        selectText(t.id);
        state.dragMode = 'text';
        state.dragStartX = pt.x;
        state.dragStartY = pt.y;
        state.origX = t.x;
        state.origY = t.y;
        render();
        return;
      }
    }

    state.dragMode = 'photo';
    state.dragStartX = pt.x;
    state.dragStartY = pt.y;
    state.origX = state.photoX;
    state.origY = state.photoY;
  });

  canvas.addEventListener('pointermove', e => {
    if (!state.dragMode) return;
    const pt = clientToCanvasCoords(e);
    const dx = pt.x - state.dragStartX;
    const dy = pt.y - state.dragStartY;

    if (state.dragMode === 'text') {
      const t = state.texts.find(x => x.id === state.selectedTextId);
      if (t) {
        t.x = state.origX + dx;
        t.y = state.origY + dy;
        render();
      }
    } else if (state.dragMode === 'photo' && state.img) {
      state.photoX = state.origX + dx;
      state.photoY = state.origY + dy;
      render();
    }
  });

  window.addEventListener('pointerup', () => { state.dragMode = null; });

  function renderTextLayersList() {
    els.textLayersList.innerHTML = '';
    state.texts.forEach((t, idx) => {
      const div = document.createElement('div');
      div.className = 'layer-item' + (t.id === state.selectedTextId ? ' active' : '');
      div.innerHTML = `<span>${idx + 1}. ${t.text || '(Empty)'}</span><span>Drag on canvas</span>`;
      div.addEventListener('click', () => selectText(t.id));
      els.textLayersList.appendChild(div);
    });
    els.textEditorBox.classList.toggle('hidden', !state.selectedTextId);
  }

  function selectText(id) {
    state.selectedTextId = id;
    const t = state.texts.find(x => x.id === id);
    if (t) {
      els.textContent.value = t.text;
      els.textFont.value = t.font;
      els.textSize.value = t.sizePt;
      els.textColor.value = t.color;
      els.strokeColor.value = t.strokeColor;
      els.strokeWidth.value = t.strokeWidth;
      els.textBold.checked = t.bold;
      els.textShadow.checked = t.shadow;
    }
    renderTextLayersList();
    render();
  }

  els.addTextBtn.addEventListener('click', () => {
    const id = 'txt_' + Date.now();
    state.texts.push({
      id,
      text: 'Your Custom Text',
      x: canvas.width / 2,
      y: canvas.height * 0.82,
      font: 'Georgia, serif',
      sizePt: 26,
      color: '#ffffff',
      strokeColor: '#1f2937',
      strokeWidth: 3,
      bold: true,
      shadow: true
    });
    selectText(id);
  });

  ['textContent', 'textFont', 'textSize', 'textColor', 'strokeColor', 'strokeWidth', 'textBold', 'textShadow'].forEach(key => {
    els[key].addEventListener('input', () => {
      const t = state.texts.find(x => x.id === state.selectedTextId);
      if (!t) return;
      t.text = els.textContent.value;
      t.font = els.textFont.value;
      t.sizePt = Number(els.textSize.value) || 24;
      t.color = els.textColor.value;
      t.strokeColor = els.strokeColor.value;
      t.strokeWidth = Number(els.strokeWidth.value) || 0;
      t.bold = els.textBold.checked;
      t.shadow = els.textShadow.checked;
      renderTextLayersList();
      render();
    });
  });

  els.deleteTextBtn.addEventListener('click', () => {
    state.texts = state.texts.filter(x => x.id !== state.selectedTextId);
    state.selectedTextId = state.texts.length ? state.texts[state.texts.length - 1].id : null;
    if (state.selectedTextId) selectText(state.selectedTextId);
    else { renderTextLayersList(); render(); }
  });

  function loadImageFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        state.img = img;
        fitPhoto('cover');
        render();
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  els.photoInput.addEventListener('change', e => loadImageFile(e.target.files[0]));
  document.body.addEventListener('dragover', e => e.preventDefault());
  document.body.addEventListener('drop', e => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) loadImageFile(e.dataTransfer.files[0]);
  });

  els.presetSelect.addEventListener('change', e => loadPreset(e.target.value));
  ['widthMm', 'heightMm', 'bleedMm', 'safeMm'].forEach(k => {
    els[k].addEventListener('input', () => {
      state[k] = Math.max(0, Number(els[k].value) || 0);
      updateCanvasSize();
      render();
    });
  });
  els.shapeSelect.addEventListener('change', e => { state.shape = e.target.value; render(); });
  els.mirrorToggle.addEventListener('change', e => { state.mirror = e.target.checked; render(); });
  els.guidesToggle.addEventListener('change', e => { state.showGuides = e.target.checked; render(); });

  els.zoomSlider.addEventListener('input', e => {
    state.photoZoom = Number(e.target.value);
    els.zoomVal.textContent = state.photoZoom + '%';
    render();
  });
  els.fitCoverBtn.addEventListener('click', () => { fitPhoto('cover'); render(); });
  els.fitSafeBtn.addEventListener('click', () => { fitPhoto('safe'); render(); });
  els.centerPhotoBtn.addEventListener('click', () => { state.photoX = 0; state.photoY = 0; render(); });

  document.querySelectorAll('[data-colpreset]').forEach(btn => {
    btn.addEventListener('click', () => applyColourProfile(btn.dataset.colpreset));
  });

  ['sat', 'vib', 'shad', 'high', 'con', 'bri', 'warm', 'sharp'].forEach(k => {
    els[k].addEventListener('input', e => {
      state.colours[k] = Number(e.target.value);
      syncColourSliders();
      render();
    });
  });

  const stopCompare = () => { state.compareOriginal = false; render(); };
  els.compareBtn.addEventListener('pointerdown', () => { state.compareOriginal = true; render(); });
  els.compareBtn.addEventListener('pointerup', stopCompare);
  els.compareBtn.addEventListener('pointerleave', stopCompare);

  function inject300DpiPng(uint8) {
    const ppm = 11811; // 300 DPI in pixels per metre
    const data = new Uint8Array(9);
    const dv = new DataView(data.buffer);
    dv.setUint32(0, ppm);
    dv.setUint32(4, ppm);
    data[8] = 1;

    const typeBytes = [112, 72, 89, 115]; // "pHYs"
    const crcBuf = new Uint8Array(13);
    crcBuf.set(typeBytes, 0);
    crcBuf.set(data, 4);

    let crc = 0xffffffff;
    for (let i = 0; i < crcBuf.length; i++) {
      crc ^= crcBuf[i];
      for (let k = 0; k < 8; k++) crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : (crc >>> 1);
    }
    crc = (crc ^ 0xffffffff) >>> 0;

    const chunk = new Uint8Array(21);
    const cdv = new DataView(chunk.buffer);
    cdv.setUint32(0, 9);
    chunk.set(typeBytes, 4);
    chunk.set(data, 8);
    cdv.setUint32(17, crc);

    const out = new Uint8Array(uint8.length + 21);
    out.set(uint8.subarray(0, 33), 0);
    out.set(chunk, 33);
    out.set(uint8.subarray(33), 54);
    return out;
  }

  els.downloadPngBtn.addEventListener('click', () => {
    render(true);
    canvas.toBlob(async blob => {
      const buf = new Uint8Array(await blob.arrayBuffer());
      const dpiBytes = inject300DpiPng(buf);
      const outBlob = new Blob([dpiBytes], { type: 'image/png' });
      const a = document.createElement('a');
      const fullW = state.widthMm + state.bleedMm * 2;
      const fullH = state.heightMm + state.bleedMm * 2;
      a.href = URL.createObjectURL(outBlob);
      a.download = `sublimation-${state.presetId}-${fullW}x${fullH}mm-300dpi.png`;
      a.click();
      URL.revokeObjectURL(a.href);
      render(false);
    }, 'image/png');
  });

  els.printExactBtn.addEventListener('click', () => {
    render(true);
    const dataUrl = canvas.toDataURL('image/png');
    render(false);

    const fullW = state.widthMm + state.bleedMm * 2;
    const fullH = state.heightMm + state.bleedMm * 2;
    const copies = Number(els.printCopies.value) || 1;
    const marks = els.cropMarksToggle.checked;

    els.printArea.innerHTML = '';
    for (let i = 0; i < copies; i++) {
      const wrap = document.createElement('div');
      wrap.className = 'print-item' + (marks ? ' with-marks' : '');
      const img = document.createElement('img');
      img.src = dataUrl;
      img.style.width = fullW + 'mm';
      img.style.height = fullH + 'mm';
      img.style.display = 'block';
      wrap.appendChild(img);
      els.printArea.appendChild(wrap);
    }
    setTimeout(() => window.print(), 120);
  });

  populatePresets();
  const params = new URLSearchParams(window.location.search);
  loadPreset(params.get('blank') || 'glass-150x100');
})();
