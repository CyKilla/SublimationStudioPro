(function () {
  const DPI = 300;
  const MM_PER_INCH = 25.4;
  const pxFromMm = mm => Math.max(1, Math.round((mm / MM_PER_INCH) * DPI));

  const canvas = document.getElementById('studioCanvas');
  const ctx = canvas.getContext('2d');
  const el = id => document.getElementById(id);

  const state = {
    presetId: 'glass-15x10',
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
    const maxSide = 1600;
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

      d[i] = Math.min(255, Math.max(0, gray + (r - gray) * totalSat));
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
    const prevW = canvas.width || 1890;
    const prevH = canvas.height || 1299;
    const fullW = state.widthMm + state.bleedMm * 2;
    const fullH = state.heightMm + state.bleedMm * 2;
    canvas.width = pxFromMm(fullW);
    canvas.height = pxFromMm(fullH);

    const rx = canvas.width / prevW;
    const ry = canvas.height / prevH;
    state.photos.forEach(p => {
      p.cx *= rx; p.cy *= ry;
      p.baseW *= rx; p.baseH *= ry;
    });
    state.texts.forEach(t => { t.x *= rx; t.y *= ry; });

    el('exportDimensionsInfo').textContent =
      'Full Export w/ Bleed: ' + fullW.toFixed(1) + ' × ' + fullH.toFixed(1) + ' mm (' +
      canvas.width + ' × ' + canvas.height + ' px @ 300 DPI)';
  }

  function applyPreset(id) {
    const p = window.SUBLIMATION_PRESETS.find(x => x.id === id) || window.SUBLIMATION_PRESETS[0];
    state.presetId = p.id;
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
    if (state.photos.length === 1) fitSingleLayer(state.photos[0], 'cover');
    render();
  }

  function buildMaskPath(targetCtx, mask, w, h) {
    const hw = w / 2, hh = h / 2;
    targetCtx.beginPath();
    if (mask === 'circle') {
      const r = Math.min(hw, hh);
      targetCtx.arc(0, 0, r, 0, Math.PI * 2);
    } else if (mask === 'rounded') {
      const r = Math.min(hw, hh) * 0.22;
      targetCtx.moveTo(-hw + r, -hh);
      targetCtx.arcTo(hw, -hh, hw, hh, r);
      targetCtx.arcTo(hw, hh, -hw, hh, r);
      targetCtx.arcTo(-hw, hh, -hw, -hh, r);
      targetCtx.arcTo(-hw, -hh, hw, -hh, r);
      targetCtx.closePath();
    } else if (mask === 'heart') {
      const s = Math.min(w, h);
      const topY = -s * 0.22;
      const botY = s * 0.46;
      targetCtx.moveTo(0, topY);
      targetCtx.bezierCurveTo(0, -s * 0.48, -s * 0.50, -s * 0.48, -s * 0.50, -s * 0.12);
      targetCtx.bezierCurveTo(-s * 0.50, s * 0.16, -s * 0.16, s * 0.30, 0, botY);
      targetCtx.bezierCurveTo(s * 0.16, s * 0.30, s * 0.50, s * 0.16, s * 0.50, -s * 0.12);
      targetCtx.bezierCurveTo(s * 0.50, -s * 0.48, 0, -s * 0.48, 0, topY);
      targetCtx.closePath();
    } else if (mask === 'arch') {
      const r = Math.min(hw, hh * 0.95);
      const archCenterY = -hh + r;
      targetCtx.arc(0, archCenterY, r, Math.PI, 0, false);
      targetCtx.lineTo(r, hh);
      targetCtx.lineTo(-r, hh);
      targetCtx.closePath();
    } else {
      targetCtx.rect(-hw, -hh, w, h);
    }
  }

  function getLayerFrameSize(p) {
    const scale = p.frameScale || 1;
    if (p.mask === 'circle' || p.mask === 'heart') {
      const side = Math.min(p.baseW, p.baseH) * scale;
      return { w: side, h: side };
    }
    if (p.mask === 'arch') {
      const aw = Math.min(p.baseW, p.baseH * 0.85) * scale;
      const ah = Math.min(p.baseH, aw * 1.32);
      return { w: aw, h: ah };
    }
    return { w: p.baseW * scale, h: p.baseH * scale };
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

    if (state.photos.length === 0) {
      targetCtx.fillStyle = '#e2e8f0';
      targetCtx.fillRect(0, 0, W, H);
      targetCtx.fillStyle = '#475569';
      targetCtx.font = 'bold ' + Math.round(W * 0.03) + 'px sans-serif';
      targetCtx.textAlign = 'center';
      targetCtx.fillText('Click "+ Add Photo(s)" on the left to build a single print or masked collage', W / 2, H / 2);
    } else {
      state.photos.forEach(p => {
        const src = state.compareOrig ? p.img : (p.gradedCanvas || p.img);
        const frame = getLayerFrameSize(p);
        p._drawW = frame.w;
        p._drawH = frame.h;

        targetCtx.save();
        targetCtx.translate(p.cx, p.cy);
        targetCtx.rotate((p.rot * Math.PI) / 180);

        targetCtx.save();
        buildMaskPath(targetCtx, p.mask, frame.w, frame.h);
        targetCtx.clip();

        const coverScale = Math.max(frame.w / src.width, frame.h / src.height) * p.zoom;
        const imgW = src.width * coverScale;
        const imgH = src.height * coverScale;
        targetCtx.drawImage(src, -imgW / 2 + p.panX, -imgH / 2 + p.panY, imgW, imgH);
        targetCtx.restore();

        if (p.borderPx > 0) {
          buildMaskPath(targetCtx, p.mask, frame.w, frame.h);
          targetCtx.lineWidth = p.borderPx * 3;
          targetCtx.strokeStyle = p.borderColor;
          targetCtx.lineJoin = 'round';
          targetCtx.stroke();
        }

        if (includeGuides && p.id === state.activePhotoId) {
          buildMaskPath(targetCtx, p.mask, frame.w, frame.h);
          targetCtx.lineWidth = Math.max(4, W * 0.003);
          targetCtx.setLineDash([14, 10]);
          targetCtx.strokeStyle = '#38bdf8';
          targetCtx.stroke();
        }
        targetCtx.restore();
      });
    }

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
        targetCtx.strokeStyle = '#f59e0b';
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

  function fitSingleLayer(p, mode) {
    if (!p) return;
    const W = canvas.width, H = canvas.height;
    const inset = mode === 'safe' ? pxFromMm(state.bleedMm + state.safeMm) * 2 : 0;
    p.cx = W / 2;
    p.cy = H / 2;
    p.baseW = Math.max(60, W - inset);
    p.baseH = Math.max(60, H - inset);
    p.frameScale = 1;
    p.panX = 0;
    p.panY = 0;
    syncPhotoControls();
    render();
  }

  function applyCollageLayout(type) {
    if (!state.photos.length) return;
    const W = canvas.width, H = canvas.height;
    const gap = pxFromMm(state.collageGapMm);
    const pad = type === 'single' ? 0 : pxFromMm(state.bleedMm);
    const availW = W - pad * 2;
    const availH = H - pad * 2;

    let cells = [];
    if (type === 'single') {
      cells = [{ x: W / 2, y: H / 2, w: W, h: H }];
    } else if (type === 'split2h') {
      const cw = (availW - gap) / 2;
      cells = [
        { x: pad + cw / 2, y: H / 2, w: cw, h: availH },
        { x: pad + cw + gap + cw / 2, y: H / 2, w: cw, h: availH }
      ];
    } else if (type === 'split2v') {
      const ch = (availH - gap) / 2;
      cells = [
        { x: W / 2, y: pad + ch / 2, w: availW, h: ch },
        { x: W / 2, y: pad + ch + gap + ch / 2, w: availW, h: ch }
      ];
    } else if (type === 'wrap3') {
      const cw = (availW - gap * 2) / 3;
      for (let i = 0; i < 3; i++) {
        cells.push({ x: pad + i * (cw + gap) + cw / 2, y: H / 2, w: cw, h: availH });
      }
    } else if (type === 'grid4') {
      const cw = (availW - gap) / 2;
      const ch = (availH - gap) / 2;
      cells = [
        { x: pad + cw / 2, y: pad + ch / 2, w: cw, h: ch },
        { x: pad + cw + gap + cw / 2, y: pad + ch / 2, w: cw, h: ch },
        { x: pad + cw / 2, y: pad + ch + gap + ch / 2, w: cw, h: ch },
        { x: pad + cw + gap + cw / 2, y: pad + ch + gap + ch / 2, w: cw, h: ch }
      ];
    }

    state.photos.forEach((p, idx) => {
      const cell = cells[idx % cells.length];
      p.cx = cell.x;
      p.cy = cell.y;
      p.baseW = cell.w;
      p.baseH = cell.h;
      p.frameScale = 1;
      p.rot = 0;
      p.panX = 0;
      p.panY = 0;
    });
    syncPhotoControls();
    render();
  }

  document.querySelectorAll('[data-layout]').forEach(btn => {
    btn.onclick = () => applyCollageLayout(btn.dataset.layout);
  });

  function renderPhotoLayersList() {
    const box = el('photoLayersList');
    box.innerHTML = '';
    state.photos.forEach((p, i) => {
      const div = document.createElement('div');
      div.className = 'layer-item' + (p.id === state.activePhotoId ? ' active' : '');
      div.innerHTML = '<span>Photo ' + (i + 1) + ': ' + p.name.slice(0, 18) + '</span><span>' + p.mask.toUpperCase() + '</span>';
      div.onclick = () => selectPhoto(p.id);
      box.appendChild(div);
    });
    el('photoEditorBox').classList.toggle('hidden', !state.activePhotoId);
  }

  function syncPhotoControls() {
    const p = state.photos.find(x => x.id === state.activePhotoId);
    renderPhotoLayersList();
    if (!p) return;
    el('maskSelect').value = p.mask;
    el('frameSizeSlider').value = Math.round(p.frameScale * 100);
    el('frameSizeVal').textContent = Math.round(p.frameScale * 100) + '%';
    el('zoomSlider').value = Math.round(p.zoom * 100);
    el('zoomVal').textContent = Math.round(p.zoom * 100) + '%';
    el('rotSlider').value = p.rot;
    el('rotVal').textContent = p.rot + '°';
    el('borderSlider').value = p.borderPx;
    el('borderVal').textContent = p.borderPx;
    el('borderColorInput').value = p.borderColor;
  }

  function selectPhoto(id) {
    state.activePhotoId = id;
    state.activeTextId = null;
    renderTextLayersList();
    syncPhotoControls();
    render();
  }

  el('photoInput').addEventListener('change', e => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    let loaded = 0;
    files.forEach(file => {
      const img = new Image();
      img.onload = () => {
        const id = 'ph_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
        const layer = {
          id,
          name: file.name || 'Image',
          img,
          gradedCanvas: null,
          cx: canvas.width / 2,
          cy: canvas.height / 2,
          baseW: canvas.width,
          baseH: canvas.height,
          frameScale: 1,
          zoom: 1,
          panX: 0,
          panY: 0,
          rot: 0,
          mask: 'rect',
          borderPx: 0,
          borderColor: '#ffffff'
        };
        gradeSinglePhoto(layer);
        state.photos.push(layer);
        state.activePhotoId = id;
        loaded++;
        if (loaded === files.length) {
          if (state.photos.length === 1) applyCollageLayout('single');
          else if (state.photos.length === 2) applyCollageLayout('split2h');
          else if (state.photos.length === 3) applyCollageLayout('wrap3');
          else applyCollageLayout('grid4');
        }
      };
      img.src = URL.createObjectURL(file);
    });
    e.target.value = '';
  });

  el('maskSelect').onchange = e => {
    const p = state.photos.find(x => x.id === state.activePhotoId);
    if (!p) return;
    p.mask = e.target.value;
    if (p.mask !== 'rect' && p.frameScale === 1 && state.photos.length === 1) {
      p.frameScale = 0.82;
    }
    syncPhotoControls();
    render();
  };

  el('frameSizeSlider').oninput = e => {
    const p = state.photos.find(x => x.id === state.activePhotoId);
    if (!p) return;
    p.frameScale = Number(e.target.value) / 100;
    el('frameSizeVal').textContent = e.target.value + '%';
    render();
  };

  el('zoomSlider').oninput = e => {
    const p = state.photos.find(x => x.id === state.activePhotoId);
    if (!p) return;
    p.zoom = Number(e.target.value) / 100;
    el('zoomVal').textContent = e.target.value + '%';
    render();
  };

  el('rotSlider').oninput = e => {
    const p = state.photos.find(x => x.id === state.activePhotoId);
    if (!p) return;
    p.rot = Number(e.target.value);
    el('rotVal').textContent = p.rot + '°';
    render();
  };

  el('borderSlider').oninput = e => {
    const p = state.photos.find(x => x.id === state.activePhotoId);
    if (!p) return;
    p.borderPx = Number(e.target.value);
    el('borderVal').textContent = p.borderPx;
    render();
  };

  el('borderColorInput').oninput = e => {
    const p = state.photos.find(x => x.id === state.activePhotoId);
    if (!p) return;
    p.borderColor = e.target.value;
    render();
  };

  el('bgColorInput').oninput = e => { state.bgColor = e.target.value; render(); };
  el('collageGapMm').oninput = e => { state.collageGapMm = Math.max(0, Number(e.target.value) || 0); };

  el('fitCoverBtn').onclick = () => {
    const p = state.photos.find(x => x.id === state.activePhotoId);
    fitSingleLayer(p, 'cover');
  };
  el('fitSafeBtn').onclick = () => {
    const p = state.photos.find(x => x.id === state.activePhotoId);
    fitSingleLayer(p, 'safe');
  };

  el('photoUpBtn').onclick = () => {
    const idx = state.photos.findIndex(x => x.id === state.activePhotoId);
    if (idx >= 0 && idx < state.photos.length - 1) {
      const tmp = state.photos[idx];
      state.photos[idx] = state.photos[idx + 1];
      state.photos[idx + 1] = tmp;
      syncPhotoControls();
      render();
    }
  };

  el('photoDownBtn').onclick = () => {
    const idx = state.photos.findIndex(x => x.id === state.activePhotoId);
    if (idx > 0) {
      const tmp = state.photos[idx];
      state.photos[idx] = state.photos[idx - 1];
      state.photos[idx - 1] = tmp;
      syncPhotoControls();
      render();
    }
  };

  el('deletePhotoBtn').onclick = () => {
    state.photos = state.photos.filter(x => x.id !== state.activePhotoId);
    state.activePhotoId = state.photos.length ? state.photos[state.photos.length - 1].id : null;
    syncPhotoControls();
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
      const hw = (t._w || 200) / 2, hh = (t._h || 80) / 2;
      if (x >= t.x - hw && x <= t.x + hw && y >= t.y - hh && y <= t.y + hh) return t;
    }
    return null;
  }

  function hitTestPhoto(x, y) {
    for (let i = state.photos.length - 1; i >= 0; i--) {
      const p = state.photos[i];
      const hw = (p._drawW || p.baseW) / 2, hh = (p._drawH || p.baseH) / 2;
      if (x >= p.cx - hw && x <= p.cx + hw && y >= p.cy - hh && y <= p.cy + hh) return p;
    }
    return null;
  }

  function onPointerDown(evt) {
    const pt = toSceneCoords(evt);
    const hitT = hitTestText(pt.x, pt.y);
    if (hitT) {
      selectText(hitT.id);
      state.dragMode = 'text';
      state.dragStartX = pt.x; state.dragStartY = pt.y;
      state.origX = hitT.x; state.origY = hitT.y;
      render();
      return;
    }
    const hitP = hitTestPhoto(pt.x, pt.y) || state.photos.find(x => x.id === state.activePhotoId);
    if (hitP) {
      selectPhoto(hitP.id);
      state.dragMode = evt.shiftKey ? 'panInside' : 'photoMove';
      state.dragStartX = pt.x; state.dragStartY = pt.y;
      state.origX = evt.shiftKey ? hitP.panX : hitP.cx;
      state.origY = evt.shiftKey ? hitP.panY : hitP.cy;
    }
    render();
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
    } else if (state.dragMode === 'photoMove') {
      const p = state.photos.find(x => x.id === state.activePhotoId);
      if (p) { p.cx = state.origX + dx; p.cy = state.origY + dy; }
    } else if (state.dragMode === 'panInside') {
      const p = state.photos.find(x => x.id === state.activePhotoId);
      if (p) { p.panX = state.origX + dx; p.panY = state.origY + dy; }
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
      div.innerHTML = '<span>' + (t.text || '(Empty)') + '</span><span>TEXT</span>';
      div.onclick = () => selectText(t.id);
      box.appendChild(div);
    });
    el('textEditorBox').classList.toggle('hidden', !state.activeTextId);
  }

  function selectText(id) {
    state.activeTextId = id;
    state.activePhotoId = null;
    renderPhotoLayersList();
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
    renderTextLayersList();
    render();
  }

  el('addTextBtn').onclick = () => {
    const id = 'txt_' + Date.now();
    state.texts.push({
      id,
      text: 'Forever Loved',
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

  function getCleanDataURL() {
    const expCanvas = document.createElement('canvas');
    expCanvas.width = canvas.width;
    expCanvas.height = canvas.height;
    const expCtx = expCanvas.getContext('2d');
    drawScene(expCtx, false);
    return expCanvas.toDataURL('image/png');
  }

  el('downloadPngBtn').onclick = () => {
    const fullW = (state.widthMm + state.bleedMm * 2).toFixed(0);
    const fullH = (state.heightMm + state.bleedMm * 2).toFixed(0);
    const link = document.createElement('a');
    link.download = 'sublimation-' + state.presetId + '-' + fullW + 'x' + fullH + 'mm-300dpi.png';
    link.href = getCleanDataURL();
    link.click();
  };

  el('printSheetBtn').onclick = () => {
    const dataUrl = getCleanDataURL();
    const copies = Number(el('copiesSelect').value) || 1;
    const showTrim = el('cropMarksToggle').checked;
    const fullW = state.widthMm + state.bleedMm * 2;
    const fullH = state.heightMm + state.bleedMm * 2;

    const printBox = el('printContainer');
    printBox.innerHTML = '';
    const sheet = document.createElement('div');
    sheet.style.display = 'flex';
    sheet.style.flexWrap = 'wrap';
    sheet.style.gap = '6mm';
    sheet.style.padding = '6mm';

    for (let i = 0; i < copies; i++) {
      const item = document.createElement('div');
      item.style.width = fullW + 'mm';
      item.style.height = fullH + 'mm';
      if (showTrim) item.style.outline = '0.35mm dashed #64748b';
      const img = document.createElement('img');
      img.src = dataUrl;
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.display = 'block';
      item.appendChild(img);
      sheet.appendChild(item);
    }
    printBox.appendChild(sheet);
    setTimeout(() => window.print(), 150);
  };

  const urlBlank = new URLSearchParams(window.location.search).get('blank');
  applyPreset(urlBlank || 'glass-15x10');
})();
