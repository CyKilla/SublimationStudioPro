(function () {
  const DPI = 300;
  const MM_PER_INCH = 25.4;
  const pxFromMm = mm => Math.max(1, Math.round((mm / MM_PER_INCH) * DPI));

  const canvas = document.getElementById('studioCanvas');
  const ctx = canvas.getContext('2d');
  const el = id => document.getElementById(id);

  const state = {
    widthMm: 150,
    heightMm: 100,
    bleedMm: 5,
    safeMm: 12,
    shape: 'rect',
    mirror: false,
    showGuides: true,
    bgColor: '#ffffff',
    collageGapMm: 3,
    compareOrig: false,
    col: { sat: 0, vib: 0, shad: 0, high: 0, con: 0, bri: 0, warm: 0, sharp: 0 },
    photos: [],
    activePhotoId: null,
    texts: [],
    activeTextId: null,
    dragMode: null,
    dragStartX: 0,
    dragStartY: 0,
    origX: 0,
    origY: 0
  };

  function setStep(step) {
    el('tabPage1').classList.toggle('active', step === 1);
    el('tabPage2').classList.toggle('active', step === 2);
    el('panelPage1').classList.toggle('active', step === 1);
    el('panelPage2').classList.toggle('active', step === 2);
  }
  el('tabPage1').onclick = () => setStep(1);
  el('tabPage2').onclick = () => setStep(2);
  el('goToPage2Btn').onclick = () => setStep(2);
  el('backToPage1Btn').onclick = () => setStep(1);

  const presetSelect = el('presetSelect');
  window.SUBLIMATION_PRESETS.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.name;
    presetSelect.appendChild(opt);
  });

  function gradeSinglePhoto(layer) {
    const img = layer.img;
    const maxSide = 1800;
    const ratio = Math.min(1, maxSide / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * ratio));
    const h = Math.max(1, Math.round(img.height * ratio));

    if (!layer.gradedCanvas) layer.gradedCanvas = document.createElement('canvas');
    layer.gradedCanvas.width = w;
    layer.gradedCanvas.height = h;
    const gCtx = layer.gradedCanvas.getContext('2d', { willReadFrequently: true });
    gCtx.drawImage(img, 0, 0, w, h);

    const c = state.col;
    if (!c.sat && !c.vib && !c.shad && !c.high && !c.con && !c.bri && !c.warm && !c.sharp) return;

    const imgData = gCtx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const satF = 1 + c.sat / 100;
    const vibF = c.vib / 100;
    const shadF = c.shad / 100;
    const highF = c.high / 100;
    const conF = Math.pow((100 + c.con) / 100, 2);
    const briAdd = c.bri * 2.2;
    const warmAdd = c.warm * 0.9;

    for (let i = 0; i < d.length; i += 4) {
      let r = d[i], g = d[i + 1], b = d[i + 2];
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      if (shadF !== 0 && lum < 0.55) {
        const lift = shadF * Math.pow(1 - lum / 0.55, 1.5) * 75;
        r += lift; g += lift; b += lift;
      }
      if (highF !== 0 && lum > 0.55) {
        const pull = highF * Math.pow((lum - 0.55) / 0.45, 1.4) * 65;
        r += pull; g += pull; b += pull;
      }

      r += briAdd + warmAdd;
      g += briAdd + warmAdd * 0.25;
      b += briAdd - warmAdd;

      r = ((r / 255 - 0.5) * conF + 0.5) * 255;
      g = ((g / 255 - 0.5) * conF + 0.5) * 255;
      b = ((b / 255 - 0.5) * conF + 0.5) * 255;

      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      const maxC = Math.max(r, g, b), minC = Math.min(r, g, b);
      const curSat = maxC === 0 ? 0 : (maxC - minC) / maxC;
      const totalSat = satF + vibF * (1 - curSat);

      d[i]     = Math.min(255, Math.max(0, gray + (r - gray) * totalSat));
      d[i + 1] = Math.min(255, Math.max(0, gray + (g - gray) * totalSat));
      d[i + 2] = Math.min(255, Math.max(0, gray + (b - gray) * totalSat));
    }

    if (c.sharp > 0) {
      const src = new Uint8ClampedArray(d);
      const amt = c.sharp / 100;
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = (y * w + x) * 4;
          for (let ch = 0; ch < 3; ch++) {
            const center = src[idx + ch] * 5 -
              src[idx - 4 + ch] - src[idx + 4 + ch] -
              src[idx - w * 4 + ch] - src[idx + w * 4 + ch];
            d[idx + ch] = Math.min(255, Math.max(0, src[idx + ch] * (1 - amt) + center * amt));
          }
        }
      }
    }
    gCtx.putImageData(imgData, 0, 0);
  }

  function rebuildAllGradedPhotos() {
    state.photos.forEach(gradeSinglePhoto);
  }

  function applyColourProfile(key) {
    const prof = window.COLOUR_PROFILES[key] || window.COLOUR_PROFILES.neutral;
    Object.assign(state.col, prof);
    ['sat', 'vib', 'shad', 'high', 'con', 'bri', 'warm', 'sharp'].forEach(k => {
      el(k + 'Slider').value = state.col[k];
      el(k + 'Val').textContent = state.col[k];
    });
    rebuildAllGradedPhotos();
    render();
  }

  function resizeCanvas() {
    const prevW = canvas.width || 1;
    const prevH = canvas.height || 1;
    const fullW = state.widthMm + state.bleedMm * 2;
    const fullH = state.heightMm + state.bleedMm * 2;
    canvas.width = pxFromMm(fullW);
    canvas.height = pxFromMm(fullH);

    const rx = canvas.width / prevW;
    const ry = canvas.height / prevH;
    state.photos.forEach(p => {
      p.x *= rx;
      p.y *= ry;
      if (p.clipBox) {
        p.clipBox.x *= rx; p.clipBox.y *= ry;
        p.clipBox.w *= rx; p.clipBox.h *= ry;
      }
    });
    state.texts.forEach(t => { t.x *= rx; t.y *= ry; });

    el('exportDimensionsInfo').textContent =
      'Full Export w/ Bleed: ' + fullW.toFixed(1) + ' × ' + fullH.toFixed(1) + ' mm (' +
      canvas.width + ' × ' + canvas.height + ' px @ 300 DPI)';
  }

  function applyPreset(id) {
    const p = window.SUBLIMATION_PRESETS.find(x => x.id === id) || window.SUBLIMATION_PRESETS[0];
    presetSelect.value = p.id;
    state.widthMm = p.widthMm;
    state.heightMm = p.heightMm;
    state.bleedMm = p.bleedMm;
    state.safeMm = p.safeMm;
    state.shape = p.shape;
    state.mirror = p.mirror;

    el('widthMm').value = p.widthMm;
    el('heightMm').value = p.heightMm;
    el('bleedMm').value = p.bleedMm;
    el('safeMm').value = p.safeMm;
    el('shapeSelect').value = p.shape;
    el('mirrorToggle').checked = p.mirror;

    el('activeBlankTitle').textContent = p.name;
    el('pressTemp').textContent = p.tempC + ' °C';
    el('pressTime').textContent = p.timeSec + ' sec';
    el('pressPressure').textContent = p.pressure;
    el('pressMirrorNote').textContent = p.mirror ? 'YES (Mirrored)' : 'NO (Check back coating)';
    el('pressTip').textContent = p.tip;

    resizeCanvas();
    applyColourProfile(p.colourProfile);
    if (state.photos.length === 1 && !state.photos[0].clipBox) fitLayerToZone(state.photos[0], 'cover');
    render();
  }

  function fitLayerToZone(layer, mode, box) {
    layer.clipBox = box || null;
    const targetW = box ? box.w : (mode === 'safe'
      ? Math.max(40, canvas.width - pxFromMm(state.bleedMm + state.safeMm) * 2)
      : canvas.width);
    const targetH = box ? box.h : (mode === 'safe'
      ? Math.max(40, canvas.height - pxFromMm(state.bleedMm + state.safeMm) * 2)
      : canvas.height);

    layer.baseScale = mode === 'safe'
      ? Math.min(targetW / layer.img.width, targetH / layer.img.height)
      : Math.max(targetW / layer.img.width, targetH / layer.img.height);
    layer.scale = 1;
    layer.rotDeg = 0;
    layer.x = box ? box.x + box.w / 2 : canvas.width / 2;
    layer.y = box ? box.y + box.h / 2 : canvas.height / 2;
    syncPhotoControls();
  }

  function applyCollageLayout(layoutName) {
    if (!state.photos.length) return;
    const W = canvas.width;
    const H = canvas.height;
    const pad = pxFromMm(state.bleedMm + state.collageGapMm);
    const gap = pxFromMm(state.collageGapMm);
    const innerW = Math.max(60, W - pad * 2);
    const innerH = Math.max(60, H - pad * 2);

    let cells = [];
    if (layoutName === 'single') {
      cells = [{ x: 0, y: 0, w: W, h: H }];
    } else if (layoutName === 'split2h') {
      const cw = (innerW - gap) / 2;
      cells = [
        { x: pad, y: pad, w: cw, h: innerH },
        { x: pad + cw + gap, y: pad, w: cw, h: innerH }
      ];
    } else if (layoutName === 'split2v') {
      const ch = (innerH - gap) / 2;
      cells = [
        { x: pad, y: pad, w: innerW, h: ch },
        { x: pad, y: pad + ch + gap, w: innerW, h: ch }
      ];
    } else if (layoutName === 'wrap3') {
      const cw = (innerW - gap * 2) / 3;
      cells = [
        { x: pad, y: pad, w: cw, h: innerH },
        { x: pad + cw + gap, y: pad, w: cw, h: innerH },
        { x: pad + (cw + gap) * 2, y: pad, w: cw, h: innerH }
      ];
    } else if (layoutName === 'grid4') {
      const cw = (innerW - gap) / 2;
      const ch = (innerH - gap) / 2;
      cells = [
        { x: pad, y: pad, w: cw, h: ch },
        { x: pad + cw + gap, y: pad, w: cw, h: ch },
        { x: pad, y: pad + ch + gap, w: cw, h: ch },
        { x: pad + cw + gap, y: pad + ch + gap, w: cw, h: ch }
      ];
    }

    state.photos.forEach((layer, idx) => {
      if (layoutName === 'single') {
        fitLayerToZone(layer, 'cover', null);
      } else {
        const cell = cells[idx % cells.length];
        fitLayerToZone(layer, 'cover', { x: cell.x, y: cell.y, w: cell.w, h: cell.h });
      }
    });
    render();
  }

  function drawScene(targetCtx, includeGuides) {
    const W = canvas.width, H = canvas.height;
    targetCtx.save();
    targetCtx.fillStyle = state.bgColor;
    targetCtx.fillRect(0, 0, W, H);

    if (state.mirror) {
      targetCtx.translate(W, 0);
      targetCtx.scale(-1, 1);
    }

    if (!state.photos.length) {
      targetCtx.fillStyle = '#e2e8f0';
      targetCtx.fillRect(0, 0, W, H);
      targetCtx.fillStyle = '#475569';
      targetCtx.font = 'bold ' + Math.round(W * 0.03) + 'px sans-serif';
      targetCtx.textAlign = 'center';
      targetCtx.fillText('Click "+ Add Photo(s)" on the left to build single prints or multi-photo collages', W / 2, H / 2);
    }

    state.photos.forEach(p => {
      const source = (state.compareOrig || !p.gradedCanvas) ? p.img : p.gradedCanvas;
      const scaleRatio = p.baseScale * p.scale * (p.img.width / source.width);
      const drawW = source.width * scaleRatio;
      const drawH = source.height * scaleRatio;

      targetCtx.save();
      if (p.clipBox) {
        targetCtx.beginPath();
        targetCtx.rect(p.clipBox.x, p.clipBox.y, p.clipBox.w, p.clipBox.h);
        targetCtx.clip();
      }

      targetCtx.translate(p.x, p.y);
      if (p.rotDeg) targetCtx.rotate((p.rotDeg * Math.PI) / 180);

      if (p.borderPx > 0 && !p.clipBox) {
        const b = p.borderPx * 3;
        targetCtx.fillStyle = '#ffffff';
        targetCtx.shadowColor = 'rgba(0,0,0,0.28)';
        targetCtx.shadowBlur = b * 0.8;
        targetCtx.fillRect(-drawW / 2 - b, -drawH / 2 - b, drawW + b * 2, drawH + b * 2);
        targetCtx.shadowColor = 'transparent';
      }

      targetCtx.drawImage(source, -drawW / 2, -drawH / 2, drawW, drawH);
      targetCtx.restore();

      if (p.clipBox && p.borderPx > 0) {
        targetCtx.save();
        targetCtx.strokeStyle = '#ffffff';
        targetCtx.lineWidth = p.borderPx * 2;
        targetCtx.strokeRect(p.clipBox.x, p.clipBox.y, p.clipBox.w, p.clipBox.h);
        targetCtx.restore();
      }

      p._hitBox = p.clipBox
        ? { x: p.clipBox.x, y: p.clipBox.y, w: p.clipBox.w, h: p.clipBox.h }
        : { x: p.x - drawW / 2, y: p.y - drawH / 2, w: drawW, h: drawH };

      if (includeGuides && p.id === state.activePhotoId && !state.activeTextId) {
        targetCtx.save();
        targetCtx.strokeStyle = '#38bdf8';
        targetCtx.lineWidth = Math.max(4, W * 0.003);
        targetCtx.setLineDash([14, 10]);
        const hb = p._hitBox;
        targetCtx.strokeRect(hb.x, hb.y, hb.w, hb.h);
        targetCtx.restore();
      }
    });

    state.texts.forEach(t => {
      const pxSize = Math.round((t.sizePt / 72) * DPI);
      targetCtx.save();
      targetCtx.font = (t.bold ? 'bold ' : '') + pxSize + 'px ' + t.font;
      targetCtx.textAlign = 'center';
      targetCtx.textBaseline = 'middle';
      if (t.shadow) {
        targetCtx.shadowColor = 'rgba(0,0,0,0.55)';
        targetCtx.shadowBlur = Math.round(pxSize * 0.18);
        targetCtx.shadowOffsetY = Math.round(pxSize * 0.06);
      }
      if (t.strokeWidth > 0) {
        targetCtx.lineWidth = t.strokeWidth * 3;
        targetCtx.strokeStyle = t.strokeColor;
        targetCtx.lineJoin = 'round';
        targetCtx.strokeText(t.text, t.x, t.y);
      }
      targetCtx.fillStyle = t.color;
      targetCtx.fillText(t.text, t.x, t.y);

      const metrics = targetCtx.measureText(t.text);
      t._w = Math.max(80, metrics.width + 24);
      t._h = pxSize * 1.3;

      if (includeGuides && t.id === state.activeTextId) {
        targetCtx.shadowColor = 'transparent';
        targetCtx.strokeStyle = '#38bdf8';
        targetCtx.lineWidth = Math.max(3, W * 0.003);
        targetCtx.setLineDash([12, 8]);
        targetCtx.strokeRect(t.x - t._w / 2, t.y - t._h / 2, t._w, t._h);
      }
      targetCtx.restore();
    });

    targetCtx.restore();

    if (includeGuides && state.showGuides) {
      const bleedPx = pxFromMm(state.bleedMm);
      const safePx = bleedPx + pxFromMm(state.safeMm);
      const lw = Math.max(3, Math.round(W * 0.0028));

      targetCtx.save();
      if (bleedPx > 0) {
        targetCtx.fillStyle = 'rgba(239, 68, 68, 0.24)';
        targetCtx.beginPath();
        targetCtx.rect(0, 0, W, H);
        if (state.shape === 'circle') {
          targetCtx.arc(W / 2, H / 2, Math.min(W, H) / 2 - bleedPx, 0, Math.PI * 2, true);
        } else {
          targetCtx.rect(W - bleedPx, bleedPx, -(W - bleedPx * 2), H - bleedPx * 2);
        }
        targetCtx.fill();
      }

      targetCtx.lineWidth = lw;
      targetCtx.setLineDash([18, 12]);
      targetCtx.strokeStyle = '#ffffff';
      if (state.shape === 'circle') {
        targetCtx.beginPath();
        targetCtx.arc(W / 2, H / 2, Math.min(W, H) / 2 - bleedPx, 0, Math.PI * 2);
        targetCtx.stroke();
      } else {
        targetCtx.strokeRect(bleedPx, bleedPx, W - bleedPx * 2, H - bleedPx * 2);
      }

      targetCtx.strokeStyle = '#22c55e';
      if (state.shape === 'circle') {
        const rSafe = Math.max(10, Math.min(W, H) / 2 - safePx);
        targetCtx.beginPath();
        targetCtx.arc(W / 2, H / 2, rSafe, 0, Math.PI * 2);
        targetCtx.stroke();
      } else {
        targetCtx.strokeRect(safePx, safePx, W - safePx * 2, H - safePx * 2);
      }
      targetCtx.restore();
    }
  }

  function render() {
    drawScene(ctx, true);
  }

  function renderPhotoLayersList() {
    const box = el('photoLayersList');
    box.innerHTML = '';
    state.photos.slice().reverse().forEach((p, revIdx) => {
      const num = state.photos.length - revIdx;
      const div = document.createElement('div');
      div.className = 'layer-item' + (p.id === state.activePhotoId && !state.activeTextId ? ' active' : '');
      div.innerHTML = '<span>Photo ' + num + ': ' + p.name + '</span><span>Select</span>';
      div.onclick = () => selectPhoto(p.id);
      box.appendChild(div);
    });
    el('photoEditorBox').classList.toggle('hidden', !state.activePhotoId);
  }

  function syncPhotoControls() {
    const p = state.photos.find(x => x.id === state.activePhotoId);
    if (!p) return;
    const zPct = Math.round(p.scale * 100);
    el('zoomSlider').value = zPct;
    el('zoomVal').textContent = zPct + '%';
    el('rotSlider').value = p.rotDeg;
    el('rotVal').textContent = p.rotDeg + '°';
    el('borderSlider').value = p.borderPx;
    el('borderVal').textContent = p.borderPx + ' px';
  }

  function selectPhoto(id) {
    state.activePhotoId = id;
    state.activeTextId = null;
    syncPhotoControls();
    renderPhotoLayersList();
    renderTextLayersList();
    render();
  }

  el('photoInput').addEventListener('change', e => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    let loaded = 0;
    files.forEach((file, idx) => {
      const img = new Image();
      img.onload = () => {
        const layer = {
          id: 'ph_' + Date.now() + '_' + idx + '_' + Math.random().toString(36).slice(2, 6),
          name: file.name.length > 20 ? file.name.slice(0, 18) + '…' : file.name,
          img,
          gradedCanvas: null,
          baseScale: 1,
          scale: 1,
          rotDeg: 0,
          borderPx: state.photos.length > 0 || files.length > 1 ? 4 : 0,
          x: canvas.width / 2,
          y: canvas.height / 2,
          clipBox: null
        };
        gradeSinglePhoto(layer);
        state.photos.push(layer);
        fitLayerToZone(layer, state.photos.length > 1 ? 'safe' : 'cover', null);
        if (state.photos.length > 1 && files.length === 1) {
          layer.scale = 0.55;
          layer.x = canvas.width * (0.35 + (state.photos.length % 3) * 0.15);
          layer.y = canvas.height * (0.35 + (state.photos.length % 2) * 0.25);
        }
        state.activePhotoId = layer.id;
        state.activeTextId = null;
        loaded++;
        if (loaded === files.length) {
          if (files.length === 2 && state.photos.length === 2) applyCollageLayout('split2h');
          else if (files.length === 3 && state.photos.length === 3) applyCollageLayout('wrap3');
          else if (files.length >= 4 && state.photos.length === files.length) applyCollageLayout('grid4');
          syncPhotoControls();
          renderPhotoLayersList();
          render();
        }
      };
      img.src = URL.createObjectURL(file);
    });
    e.target.value = '';
  });

  document.querySelectorAll('[data-layout]').forEach(btn => {
    btn.onclick = () => applyCollageLayout(btn.dataset.layout);
  });

  el('bgColorInput').oninput = e => { state.bgColor = e.target.value; render(); };
  el('collageGapMm').oninput = e => { state.collageGapMm = Math.max(0, Number(e.target.value) || 0); };

  el('zoomSlider').oninput = e => {
    const p = state.photos.find(x => x.id === state.activePhotoId);
    if (!p) return;
    p.scale = Number(e.target.value) / 100;
    el('zoomVal').textContent = e.target.value + '%';
    render();
  };

  el('rotSlider').oninput = e => {
    const p = state.photos.find(x => x.id === state.activePhotoId);
    if (!p) return;
    p.rotDeg = Number(e.target.value);
    el('rotVal').textContent = p.rotDeg + '°';
    render();
  };

  el('borderSlider').oninput = e => {
    const p = state.photos.find(x => x.id === state.activePhotoId);
    if (!p) return;
    p.borderPx = Number(e.target.value);
    el('borderVal').textContent = p.borderPx + ' px';
    render();
  };

  el('fitCoverBtn').onclick = () => {
    const p = state.photos.find(x => x.id === state.activePhotoId);
    if (p) { fitLayerToZone(p, 'cover', null); render(); }
  };
  el('fitSafeBtn').onclick = () => {
    const p = state.photos.find(x => x.id === state.activePhotoId);
    if (p) { fitLayerToZone(p, 'safe', null); render(); }
  };

  el('photoUpBtn').onclick = () => {
    const idx = state.photos.findIndex(x => x.id === state.activePhotoId);
    if (idx >= 0 && idx < state.photos.length - 1) {
      const tmp = state.photos[idx];
      state.photos[idx] = state.photos[idx + 1];
      state.photos[idx + 1] = tmp;
      renderPhotoLayersList();
      render();
    }
  };

  el('photoDownBtn').onclick = () => {
    const idx = state.photos.findIndex(x => x.id === state.activePhotoId);
    if (idx > 0) {
      const tmp = state.photos[idx];
      state.photos[idx] = state.photos[idx - 1];
      state.photos[idx - 1] = tmp;
      renderPhotoLayersList();
      render();
    }
  };

  el('deletePhotoBtn').onclick = () => {
    state.photos = state.photos.filter(x => x.id !== state.activePhotoId);
    state.activePhotoId = state.photos.length ? state.photos[state.photos.length - 1].id : null;
    syncPhotoControls();
    renderPhotoLayersList();
    render();
  };

  function toSceneCoords(evt) {
    const rect = canvas.getBoundingClientRect();
    const clientX = evt.touches ? evt.touches[0].clientX : evt.clientX;
    const clientY = evt.touches ? evt.touches[0].clientY : evt.clientY;
    let x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    if (state.mirror) x = canvas.width - x;
    return { x, y };
  }

  function hitTestText(x, y) {
    for (let i = state.texts.length - 1; i >= 0; i--) {
      const t = state.texts[i];
      const hw = (t._w || 200) / 2;
      const hh = (t._h || 80) / 2;
      if (x >= t.x - hw && x <= t.x + hw && y >= t.y - hh && y <= t.y + hh) return t;
    }
    return null;
  }

  function hitTestPhoto(x, y) {
    for (let i = state.photos.length - 1; i >= 0; i--) {
      const p = state.photos[i];
      const hb = p._hitBox;
      if (hb && x >= hb.x && x <= hb.x + hb.w && y >= hb.y && y <= hb.y + hb.h) return p;
    }
    return state.photos.length ? state.photos[state.photos.length - 1] : null;
  }

  function onPointerDown(evt) {
    const pt = toSceneCoords(evt);
    const hitT = hitTestText(pt.x, pt.y);
    if (hitT) {
      selectText(hitT.id);
      state.dragMode = 'text';
      state.dragStartX = pt.x;
      state.dragStartY = pt.y;
      state.origX = hitT.x;
      state.origY = hitT.y;
      render();
      return;
    }
    const hitP = hitTestPhoto(pt.x, pt.y);
    if (hitP) {
      selectPhoto(hitP.id);
      state.dragMode = 'photo';
      state.dragStartX = pt.x;
      state.dragStartY = pt.y;
      state.origX = hitP.x;
      state.origY = hitP.y;
      render();
    }
  }

  function onPointerMove(evt) {
    if (!state.dragMode) return;
    evt.preventDefault();
    const pt = toSceneCoords(evt);
    const dx = pt.x - state.dragStartX;
    const dy = pt.y - state.dragStartY;
    if (state.dragMode === 'text') {
      const t = state.texts.find(x => x.id === state.activeTextId);
      if (t) { t.x = state.origX + dx; t.y = state.origY + dy; }
    } else if (state.dragMode === 'photo') {
      const p = state.photos.find(x => x.id === state.activePhotoId);
      if (p) { p.x = state.origX + dx; p.y = state.origY + dy; }
    }
    render();
  }

  function onPointerUp() { state.dragMode = null; }

  canvas.addEventListener('mousedown', onPointerDown);
  window.addEventListener('mousemove', onPointerMove);
  window.addEventListener('mouseup', onPointerUp);
  canvas.addEventListener('touchstart', onPointerDown, { passive: false });
  window.addEventListener('touchmove', onPointerMove, { passive: false });
  window.addEventListener('touchend', onPointerUp);

  function renderTextLayersList() {
    const box = el('textLayersList');
    box.innerHTML = '';
    state.texts.forEach(t => {
      const div = document.createElement('div');
      div.className = 'layer-item' + (t.id === state.activeTextId ? ' active' : '');
      div.innerHTML = '<span>' + (t.text || '(Empty text)') + '</span><span>Edit</span>';
      div.onclick = () => selectText(t.id);
      box.appendChild(div);
    });
    el('textEditorBox').classList.toggle('hidden', !state.activeTextId);
  }

  function selectText(id) {
    state.activeTextId = id;
    const t = state.texts.find(x => x.id === id);
    if (t) {
      el('textContent').value = t.text;
      el('textFont').value = t.font;
      el('textSize').value = t.sizePt;
      el('textColor').value = t.color;
      el('strokeColor').value = t.strokeColor;
      el('strokeWidth').value = t.strokeWidth;
      el('textBold').checked = t.bold;
      el('textShadow').checked = t.shadow;
    }
    renderPhotoLayersList();
    renderTextLayersList();
    render();
  }

  el('addTextBtn').onclick = () => {
    const id = 'txt_' + Date.now();
    state.texts.push({
      id,
      text: 'Always in Our Hearts',
      x: canvas.width / 2,
      y: canvas.height * 0.84,
      font: 'Georgia, serif',
      sizePt: 26,
      color: '#ffffff',
      strokeColor: '#1f2937',
      strokeWidth: 3,
      bold: true,
      shadow: true
    });
    selectText(id);
  };

  function updateActiveText() {
    const t = state.texts.find(x => x.id === state.activeTextId);
    if (!t) return;
    t.text = el('textContent').value;
    t.font = el('textFont').value;
    t.sizePt = Number(el('textSize').value) || 24;
    t.color = el('textColor').value;
    t.strokeColor = el('strokeColor').value;
    t.strokeWidth = Number(el('strokeWidth').value) || 0;
    t.bold = el('textBold').checked;
    t.shadow = el('textShadow').checked;
    renderTextLayersList();
    render();
  }
  ['textContent', 'textFont', 'textSize', 'textColor', 'strokeColor', 'strokeWidth', 'textBold', 'textShadow']
    .forEach(id => el(id).addEventListener('input', updateActiveText));

  el('deleteTextBtn').onclick = () => {
    state.texts = state.texts.filter(x => x.id !== state.activeTextId);
    state.activeTextId = state.texts.length ? state.texts[state.texts.length - 1].id : null;
    if (state.activeTextId) selectText(state.activeTextId);
    else { renderTextLayersList(); render(); }
  };

  presetSelect.addEventListener('change', e => applyPreset(e.target.value));
  ['widthMm', 'heightMm', 'bleedMm', 'safeMm'].forEach(id => {
    el(id).addEventListener('input', () => {
      state.widthMm = Math.max(10, Number(el('widthMm').value) || 100);
      state.heightMm = Math.max(10, Number(el('heightMm').value) || 100);
      state.bleedMm = Math.max(0, Number(el('bleedMm').value) || 0);
      state.safeMm = Math.max(0, Number(el('safeMm').value) || 0);
      resizeCanvas();
      render();
    });
  });

  el('shapeSelect').onchange = e => { state.shape = e.target.value; render(); };
  el('mirrorToggle').onchange = e => { state.mirror = e.target.checked; render(); };
  el('guidesToggle').onchange = e => { state.showGuides = e.target.checked; render(); };

  document.querySelectorAll('[data-colpreset]').forEach(btn => {
    btn.onclick = () => applyColourProfile(btn.dataset.colpreset);
  });

  ['sat', 'vib', 'shad', 'high', 'con', 'bri', 'warm', 'sharp'].forEach(k => {
    el(k + 'Slider').addEventListener('input', e => {
      state.col[k] = Number(e.target.value);
      el(k + 'Val').textContent = state.col[k];
      rebuildAllGradedPhotos();
      render();
    });
  });

  const cmpBtn = el('compareBtn');
  cmpBtn.onmousedown = cmpBtn.ontouchstart = () => { state.compareOrig = true; render(); };
  window.addEventListener('mouseup', () => { if (state.compareOrig) { state.compareOrig = false; render(); } });
  window.addEventListener('touchend', () => { if (state.compareOrig) { state.compareOrig = false; render(); } });

  function getCleanExportDataUrl() {
    const expCanvas = document.createElement('canvas');
    expCanvas.width = canvas.width;
    expCanvas.height = canvas.height;
    drawScene(expCanvas.getContext('2d'), false);
    return expCanvas.toDataURL('image/png');
  }

  el('downloadPngBtn').onclick = () => {
    const dataUrl = getCleanExportDataUrl();
    const fullW = (state.widthMm + state.bleedMm * 2).toFixed(0);
    const fullH = (state.heightMm + state.bleedMm * 2).toFixed(0);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'sublimation-' + presetSelect.value + '-' + fullW + 'x' + fullH + 'mm-300dpi.png';
    a.click();
  };

  el('printSheetBtn').onclick = () => {
    const dataUrl = getCleanExportDataUrl();
    const copies = Number(el('copiesSelect').value) || 1;
    const withMarks = el('cropMarksToggle').checked;
    const fullW = state.widthMm + state.bleedMm * 2;
    const fullH = state.heightMm + state.bleedMm * 2;
    const printBox = el('printContainer');
    printBox.innerHTML = '';

    for (let i = 0; i < copies; i++) {
      const wrap = document.createElement('div');
      wrap.className = 'print-item' + (withMarks ? ' with-marks' : '');
      wrap.style.width = fullW + 'mm';
      wrap.style.height = fullH + 'mm';
      const img = document.createElement('img');
      img.src = dataUrl;
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.display = 'block';
      wrap.appendChild(img);
      printBox.appendChild(wrap);
    }
    setTimeout(() => window.print(), 150);
  };

  const urlBlank = new URLSearchParams(window.location.search).get('blank');
  applyPreset(urlBlank || 'glass-150x100');
})();
