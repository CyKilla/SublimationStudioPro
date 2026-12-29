(function () {
  const DPMM = 300 / 25.4; // 11.8110236 px per mm at 300 DPI
  const blanks = window.SUB_BLANKS || [];

  const canvas = document.getElementById('designCanvas');
  const ctx = canvas.getContext('2d');

  let state = {
    blankId: 'mug11_full',
    w: 210,
    h: 95,
    bleed: 2,
    safe: 6,
    shape: 'rect',
    type3d: 'mug',
    shirtZone: 'front',
    shirtColor: '#f8fafc',
    mugTrim: '#ffffff',
    mirror: true,
    bgMode: 'solid',
    bgCol1: '#ffffff',
    bgCol2: '#dbeafe',
    bgScale: 28,
    profile: 'mug',
    bright: 0,
    contrast: 0,
    sat: 0,
    showGuides: true,
    showSpine: false,
    layers: [],
    selectedId: null
  };

  function uid() {
    return 'ly_' + Math.random().toString(36).slice(2, 9);
  }

  function totalWmm() { return state.w + state.bleed * 2; }
  function totalHmm() { return state.h + state.bleed * 2; }

  // Populate blank dropdown
  const blankSel = document.getElementById('blankSelect');
  blanks.forEach(b => {
    const opt = document.createElement('option');
    opt.value = b.id;
    opt.textContent = `${b.name} (${b.w}×${b.h}mm)`;
    blankSel.appendChild(opt);
  });
  const custOpt = document.createElement('option');
  custOpt.value = 'custom';
  custOpt.textContent = 'Custom Blank Dimensions (mm)';
  blankSel.appendChild(custOpt);

  function applyBlank(id, customDims) {
    const b = blanks.find(x => x.id === id);
    if (b) {
      state.blankId = b.id;
      state.w = b.w;
      state.h = b.h;
      state.bleed = b.bleed;
      state.safe = b.safe;
      state.shape = b.shape || 'rect';
      state.type3d = b.type3d || 'mug';
      if (b.shirtZone) state.shirtZone = b.shirtZone;
      state.mirror = b.mirror;
      state.profile = b.profile || 'mug';
      document.getElementById('activeBlankHeader').textContent =
        `${b.name} — Cut ${b.w}×${b.h}mm (+${b.bleed}mm bleed)`;
      document.getElementById('pressRecipeBox').innerHTML =
        `<strong>Press:</strong> ${b.temp} for ${b.time} (${b.pressure})<br>${b.tip}`;
    } else {
      state.blankId = 'custom';
      state.w = (customDims && customDims.w) || Number(document.getElementById('inpW').value) || 180;
      state.h = (customDims && customDims.h) || Number(document.getElementById('inpH').value) || 130;
      state.bleed = (customDims && customDims.bleed !== undefined) ? customDims.bleed : 5;
      state.safe = 10;
      state.shape = 'rect';
      state.type3d = 'metal';
      state.mirror = true;
      document.getElementById('activeBlankHeader').textContent =
        `Custom Blank — ${state.w}×${state.h}mm (+${state.bleed}mm bleed)`;
      document.getElementById('pressRecipeBox').innerHTML =
        `<strong>Custom Blank:</strong> Check supplier film & mirror setting before pressing.`;
    }

    blankSel.value = state.blankId;
    document.getElementById('inpW').value = state.w;
    document.getElementById('inpH').value = state.h;
    document.getElementById('inpBleed').value = state.bleed;
    document.getElementById('subProfile').value = state.profile;
    document.getElementById('mirrorExportChk').checked = state.mirror;

    const mirEl = document.getElementById('mirrorNotice');
    if (state.mirror) {
      mirEl.textContent = '✓ Surface Transfer: Mirror ON automatically for printing.';
      mirEl.style.borderColor = '#22c55e';
      mirEl.style.color = '#bbf7d0';
    } else {
      mirEl.textContent = '⚠ Back-Coated Glass/Acrylic: Mirror OFF (viewed through front!).';
      mirEl.style.borderColor = '#f59e0b';
      mirEl.style.color = '#fde68a';
    }

    // Show/hide T-Shirt vs Mug 3D toolbars
    const tsCtrl = document.getElementById('tshirtControls');
    const mugCtrl = document.getElementById('mugControls');
    if (state.type3d === 'tshirt') {
      tsCtrl.classList.remove('hidden');
      mugCtrl.classList.add('hidden');
      document.getElementById('shirtZoneSelect').value = state.shirtZone;
      setShirtCamera(state.shirtZone);
    } else {
      tsCtrl.classList.add('hidden');
      if (state.type3d === 'mug') mugCtrl.classList.remove('hidden');
      else mugCtrl.classList.add('hidden');
    }

    resizeCanvas();
    rebuild3DMesh();
    renderAll();
  }

  function resizeCanvas() {
    canvas.width = Math.round(totalWmm() * DPMM);
    canvas.height = Math.round(totalHmm() * DPMM);
    document.getElementById('canvasDimReadout').textContent =
      `Print File: ${totalWmm()}×${totalHmm()}mm (${canvas.width}×${canvas.height}px @ 300 DPI)`;
  }

  // Shape paths
  function traceMaskPath(c, shape, x, y, w, h) {
    c.beginPath();
    if (shape === 'circle') {
      c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else if (shape === 'rounded') {
      const r = Math.min(w, h) * 0.12;
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
    } else if (shape === 'heart') {
      const topCurve = h * 0.28;
      c.moveTo(x + w / 2, y + h * 0.94);
      c.bezierCurveTo(x + w * 0.05, y + h * 0.62, x, y + topCurve, x + w * 0.26, y + h * 0.08);
      c.bezierCurveTo(x + w * 0.42, y + h * 0.08, x + w / 2, y + h * 0.22, x + w / 2, y + h * 0.26);
      c.bezierCurveTo(x + w / 2, y + h * 0.22, x + w * 0.58, y + h * 0.08, x + w * 0.74, y + h * 0.08);
      c.bezierCurveTo(x + w, y + topCurve, x + w * 0.95, y + h * 0.62, x + w / 2, y + h * 0.94);
    } else if (shape === 'arch') {
      const r = w / 2;
      c.moveTo(x, y + h);
      c.lineTo(x, y + Math.min(r, h * 0.45));
      c.quadraticCurveTo(x, y, x + w / 2, y);
      c.quadraticCurveTo(x + w, y, x + w, y + Math.min(r, h * 0.45));
      c.lineTo(x + w, y + h);
      c.closePath();
    } else if (shape === 'diamond') {
      c.moveTo(x + w / 2, y);
      c.lineTo(x + w, y + h / 2);
      c.lineTo(x + w / 2, y + h);
      c.lineTo(x, y + h / 2);
      c.closePath();
    } else if (shape === 'star') {
      const cx = x + w / 2, cy = y + h / 2, outer = Math.min(w, h) / 2, inner = outer * 0.44;
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? outer : inner;
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath();
    } else {
      c.rect(x, y, w, h);
    }
  }

  function getFilterString() {
    let b = 100 + Number(state.bright);
    let ct = 100 + Number(state.contrast);
    let s = 100 + Number(state.sat);
    if (state.profile === 'mug') { ct += 6; s += 14; }
    else if (state.profile === 'glass') { b += 8; ct -= 4; s += 10; }
    else if (state.profile === 'slate') { b += 4; ct += 10; s += 15; }
    else if (state.profile === 'fabric') { ct += 5; s += 18; }
    return `brightness(${b}%) contrast(${ct}%) saturate(${s}%)`;
  }

  function drawBackground(c, W, H) {
    c.save();
    if (state.bgMode === 'solid') {
      c.fillStyle = state.bgCol1;
      c.fillRect(0, 0, W, H);
    } else if (state.bgMode === 'linear') {
      const g = c.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, state.bgCol1);
      g.addColorStop(1, state.bgCol2);
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    } else if (state.bgMode === 'radial') {
      const g = c.createRadialGradient(W / 2, H / 2, W * 0.05, W / 2, H / 2, Math.max(W, H) * 0.65);
      g.addColorStop(0, state.bgCol1);
      g.addColorStop(1, state.bgCol2);
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    } else {
      c.fillStyle = state.bgCol1;
      c.fillRect(0, 0, W, H);
      const step = state.bgScale * 3.5;
      c.fillStyle = state.bgCol2;
      if (state.bgMode === 'stripes') {
        for (let x = 0; x < W; x += step * 2) c.fillRect(x, 0, step, H);
      } else if (state.bgMode === 'check') {
        c.globalAlpha = 0.55;
        for (let x = 0; x < W; x += step * 2) c.fillRect(x, 0, step, H);
        for (let y = 0; y < H; y += step * 2) c.fillRect(0, y, W, step);
      } else if (state.bgMode === 'dots') {
        for (let y = step / 2; y < H; y += step) {
          for (let x = step / 2; x < W; x += step) {
            c.beginPath();
            c.arc(x, y, step * 0.24, 0, Math.PI * 2);
            c.fill();
          }
        }
      }
    }
    c.restore();
  }

  function drawLayers(c, W, H, includeSelection) {
    const filterCss = getFilterString();

    state.layers.forEach(ly => {
      c.save();
      const cx = ly.x * W;
      const cy = ly.y * H;
      c.translate(cx, cy);
      c.rotate(((ly.rot || 0) * Math.PI) / 180);

      if (ly.type === 'photo' && ly.img) {
        const baseScale = Math.min(W / ly.img.width, H / ly.img.height);
        const dw = ly.img.width * baseScale * (ly.scale / 100);
        const dh = ly.img.height * baseScale * (ly.scale / 100);

        const off = document.createElement('canvas');
        off.width = Math.max(2, Math.round(dw));
        off.height = Math.max(2, Math.round(dh));
        const oc = off.getContext('2d');

        if (ly.feather > 0) {
          const pad = ly.feather * 2.5;
          oc.save();
          oc.filter = `blur(${ly.feather}px)`;
          traceMaskPath(oc, ly.mask === 'none' ? 'rect' : ly.mask, pad, pad, off.width - pad * 2, off.height - pad * 2);
          oc.fillStyle = '#000';
          oc.fill();
          oc.restore();
          oc.globalCompositeOperation = 'source-in';
        } else if (ly.mask && ly.mask !== 'none') {
          traceMaskPath(oc, ly.mask, 0, 0, off.width, off.height);
          oc.clip();
        }

        oc.filter = filterCss;
        oc.drawImage(ly.img, 0, 0, off.width, off.height);
        c.drawImage(off, -dw / 2, -dh / 2, dw, dh);

        if (ly.borderW > 0 && ly.feather === 0) {
          c.strokeStyle = ly.borderCol || '#ffffff';
          c.lineWidth = ly.borderW * 2;
          traceMaskPath(c, ly.mask === 'none' ? 'rect' : ly.mask, -dw / 2, -dh / 2, dw, dh);
          c.stroke();
        }

        if (includeSelection && ly.id === state.selectedId) {
          c.strokeStyle = '#38bdf8';
          c.lineWidth = 4;
          c.setLineDash([12, 8]);
          c.strokeRect(-dw / 2, -dh / 2, dw, dh);
        }
      } else if (ly.type === 'text') {
        const pxSize = Math.round(ly.size * (DPMM * 0.42));
        c.font = `700 ${pxSize}px ${ly.font}`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';

        if (ly.shadow) {
          c.shadowColor = 'rgba(0,0,0,0.48)';
          c.shadowBlur = pxSize * 0.16;
          c.shadowOffsetX = pxSize * 0.06;
          c.shadowOffsetY = pxSize * 0.06;
        }

        const lines = (ly.text || '').split('\n');
        const track = (ly.track || 0) * 2;
        const curveDeg = Number(ly.curve) || 0;

        if (Math.abs(curveDeg) < 2) {
          const lineH = pxSize * 1.22;
          const startY = -((lines.length - 1) * lineH) / 2;
          lines.forEach((ln, idx) => {
            const yy = startY + idx * lineH;
            drawTrackedLine(c, ln, 0, yy, track, ly.fill, ly.stroke, ly.strokeW * 2.2);
          });
        } else {
          // Curved / arched text (combines with outer rotation!)
          const txt = lines.join(' ');
          const chars = Array.from(txt);
          const widths = chars.map(ch => c.measureText(ch).width + track);
          const totalAdv = widths.reduce((a, b) => a + b, 0);
          const sweepRad = (Math.abs(curveDeg) * Math.PI) / 180;
          const radius = Math.max(pxSize * 1.2, totalAdv / sweepRad);
          const topArch = curveDeg < 0;

          c.save();
          if (topArch) {
            c.translate(0, radius);
            let ang = -sweepRad / 2;
            chars.forEach((ch, i) => {
              const half = (widths[i] / totalAdv) * (sweepRad / 2);
              ang += half;
              c.save();
              c.rotate(ang);
              if (ly.strokeW > 0) {
                c.lineWidth = ly.strokeW * 2.2;
                c.strokeStyle = ly.stroke;
                c.lineJoin = 'round';
                c.strokeText(ch, 0, -radius);
              }
              c.fillStyle = ly.fill;
              c.fillText(ch, 0, -radius);
              c.restore();
              ang += half;
            });
          } else {
            c.translate(0, -radius);
            let ang = sweepRad / 2;
            chars.forEach((ch, i) => {
              const half = (widths[i] / totalAdv) * (sweepRad / 2);
              ang -= half;
              c.save();
              c.rotate(ang);
              if (ly.strokeW > 0) {
                c.lineWidth = ly.strokeW * 2.2;
                c.strokeStyle = ly.stroke;
                c.lineJoin = 'round';
                c.strokeText(ch, 0, radius);
              }
              c.fillStyle = ly.fill;
              c.fillText(ch, 0, radius);
              c.restore();
              ang -= half;
            });
          }
          c.restore();
        }

        if (includeSelection && ly.id === state.selectedId) {
          c.shadowColor = 'transparent';
          c.strokeStyle = '#38bdf8';
          c.lineWidth = 3;
          c.setLineDash([10, 6]);
          const approxW = Math.max(140, c.measureText(lines[0] || 'Text').width + 50);
          const approxH = pxSize * lines.length * 1.35 + 30;
          c.strokeRect(-approxW / 2, -approxH / 2, approxW, approxH);
        }
      }
      c.restore();
    });
  }

  function drawTrackedLine(c, text, x, y, track, fill, stroke, strokeW) {
    if (!track) {
      if (strokeW > 0) {
        c.lineWidth = strokeW;
        c.strokeStyle = stroke;
        c.lineJoin = 'round';
        c.strokeText(text, x, y);
      }
      c.fillStyle = fill;
      c.fillText(text, x, y);
      return;
    }
    const chars = Array.from(text);
    const widths = chars.map(ch => c.measureText(ch).width);
    const total = widths.reduce((a, b) => a + b, 0) + track * Math.max(0, chars.length - 1);
    let curX = x - total / 2;
    c.textAlign = 'left';
    chars.forEach((ch, i) => {
      if (strokeW > 0) {
        c.lineWidth = strokeW;
        c.strokeStyle = stroke;
        c.lineJoin = 'round';
        c.strokeText(ch, curX, y);
      }
      c.fillStyle = fill;
      c.fillText(ch, curX, y);
      curX += widths[i] + track;
    });
    c.textAlign = 'center';
  }

  function drawGuides(c, W, H) {
    const blPx = state.bleed * DPMM;
    const sfPx = (state.bleed + state.safe) * DPMM;

    c.save();
    // Red outer bleed border
    c.strokeStyle = '#ef4444';
    c.lineWidth = Math.max(3, W * 0.0025);
    c.strokeRect(2, 2, W - 4, H - 4);

    // Cyan blank cut line
    c.strokeStyle = '#38bdf8';
    c.lineWidth = Math.max(3, W * 0.0025);
    c.setLineDash([16, 10]);
    traceMaskPath(c, state.shape, blPx, blPx, W - blPx * 2, H - blPx * 2);
    c.stroke();

    // Green safe zone
    c.strokeStyle = '#22c55e';
    c.setLineDash([8, 8]);
    traceMaskPath(c, state.shape, sfPx, sfPx, W - sfPx * 2, H - sfPx * 2);
    c.stroke();

    // Optional Centre Spine Guide (15mm spine band + centre line)
    if (state.showSpine) {
      const spineW = 15 * DPMM;
      c.fillStyle = 'rgba(245, 158, 11, 0.14)';
      c.fillRect(W / 2 - spineW / 2, 0, spineW, H);
      c.strokeStyle = '#f59e0b';
      c.setLineDash([12, 6]);
      c.beginPath();
      c.moveTo(W / 2 - spineW / 2, 0); c.lineTo(W / 2 - spineW / 2, H);
      c.moveTo(W / 2, 0); c.lineTo(W / 2, H);
      c.moveTo(W / 2 + spineW / 2, 0); c.lineTo(W / 2 + spineW / 2, H);
      c.stroke();
    }
    c.restore();
  }

  // Clean artwork canvas (no guides) for 3D texture & 300 DPI export
  const cleanCanvas = document.createElement('canvas');
  function buildCleanArtwork(mirrored) {
    cleanCanvas.width = canvas.width;
    cleanCanvas.height = canvas.height;
    const cc = cleanCanvas.getContext('2d');
    cc.save();
    if (mirrored) {
      cc.translate(cleanCanvas.width, 0);
      cc.scale(-1, 1);
    }
    drawBackground(cc, cleanCanvas.width, cleanCanvas.height);
    drawLayers(cc, cleanCanvas.width, cleanCanvas.height, false);
    cc.restore();
    return cleanCanvas;
  }

  function renderAll() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackground(ctx, canvas.width, canvas.height);
    drawLayers(ctx, canvas.width, canvas.height, true);
    if (state.showGuides) drawGuides(ctx, canvas.width, canvas.height);
    update3DTexture();
  }

  // Layer UI & Selection
  function renderLayerList() {
    const list = document.getElementById('layerList');
    list.innerHTML = '';
    [...state.layers].reverse().forEach(ly => {
      const div = document.createElement('div');
      div.className = 'layer-item' + (ly.id === state.selectedId ? ' active' : '');
      const label = ly.type === 'photo'
        ? `📷 Photo (${ly.mask})`
        : `🔤 "${(ly.text || '').slice(0, 18)}" (${ly.rot || 0}°)`;
      div.innerHTML = `<span>${label}</span><span>Select</span>`;
      div.addEventListener('click', () => {
        state.selectedId = ly.id;
        syncInspector();
        renderLayerList();
        renderAll();
      });
      list.appendChild(div);
    });
    syncInspector();
  }

  function getSelectedLayer() {
    return state.layers.find(l => l.id === state.selectedId) || null;
  }

  function syncInspector() {
    const ly = getSelectedLayer();
    const pBox = document.getElementById('photoInspector');
    const tBox = document.getElementById('textInspector');
    pBox.classList.add('hidden');
    tBox.classList.add('hidden');
    if (!ly) return;

    if (ly.type === 'photo') {
      pBox.classList.remove('hidden');
      document.getElementById('phScale').value = ly.scale;
      document.getElementById('phRot').value = ly.rot || 0;
      document.getElementById('phMask').value = ly.mask || 'none';
      document.getElementById('phFeather').value = ly.feather || 0;
      document.getElementById('phBorderW').value = ly.borderW || 0;
      document.getElementById('phBorderCol').value = ly.borderCol || '#ffffff';
    } else if (ly.type === 'text') {
      tBox.classList.remove('hidden');
      document.getElementById('txContent').value = ly.text;
      document.getElementById('txFont').value = ly.font;
      document.getElementById('txSize').value = ly.size;
      document.getElementById('txTrack').value = ly.track || 0;
      document.getElementById('txRot').value = ly.rot || 0;
      document.getElementById('txRotVal').textContent = `${ly.rot || 0}°`;
      document.getElementById('txCurve').value = ly.curve || 0;
      document.getElementById('txCurveVal').textContent = `${ly.curve || 0}°`;
      document.getElementById('txFill').value = ly.fill;
      document.getElementById('txStroke').value = ly.stroke;
      document.getElementById('txStrokeW').value = ly.strokeW || 0;
      document.getElementById('txShadow').checked = !!ly.shadow;
    }
  }

  // Add Photos
  document.getElementById('addPhotoBtn').addEventListener('click', () => {
    document.getElementById('photoInput').click();
  });
  document.getElementById('photoInput').addEventListener('change', e => {
    const files = Array.from(e.target.files || []);
    files.forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = ev => {
        const img = new Image();
        img.onload = () => {
          const offset = (files.length > 1) ? (idx - (files.length - 1) / 2) * 0.22 : 0;
          const id = uid();
          state.layers.push({
            id,
            type: 'photo',
            src: ev.target.result,
            img,
            x: 0.5 + offset,
            y: 0.5,
            scale: files.length > 1 ? 52 : 95,
            rot: 0,
            mask: 'none',
            feather: 0,
            borderW: 0,
            borderCol: '#ffffff'
          });
          state.selectedId = id;
          renderLayerList();
          renderAll();
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  });

  // Add Text
  document.getElementById('addTextBtn').addEventListener('click', () => {
    const id = uid();
    state.layers.push({
      id,
      type: 'text',
      text: 'Your Custom Text',
      font: "'Great Vibes', cursive",
      size: 36,
      track: 0,
      rot: 0,
      curve: 0,
      fill: '#111827',
      stroke: '#ffffff',
      strokeW: 3,
      shadow: false,
      x: 0.5,
      y: 0.5
    });
    state.selectedId = id;
    renderLayerList();
    renderAll();
  });

  // Layer Up/Down/Delete
  document.getElementById('layerUpBtn').addEventListener('click', () => {
    const i = state.layers.findIndex(l => l.id === state.selectedId);
    if (i >= 0 && i < state.layers.length - 1) {
      [state.layers[i], state.layers[i + 1]] = [state.layers[i + 1], state.layers[i]];
      renderLayerList(); renderAll();
    }
  });
  document.getElementById('layerDownBtn').addEventListener('click', () => {
    const i = state.layers.findIndex(l => l.id === state.selectedId);
    if (i > 0) {
      [state.layers[i], state.layers[i - 1]] = [state.layers[i - 1], state.layers[i]];
      renderLayerList(); renderAll();
    }
  });
  document.getElementById('layerDelBtn').addEventListener('click', () => {
    state.layers = state.layers.filter(l => l.id !== state.selectedId);
    state.selectedId = state.layers.length ? state.layers[state.layers.length - 1].id : null;
    renderLayerList(); renderAll();
  });

  // Collage Quick Layouts
  document.querySelectorAll('[data-collage]').forEach(btn => {
    btn.addEventListener('click', () => {
      const photos = state.layers.filter(l => l.type === 'photo');
      if (!photos.length) return;
      const mode = btn.dataset.collage;
      if (mode === 'single') {
        photos[0].x = 0.5; photos[0].y = 0.5; photos[0].scale = 105;
      } else if (mode === 'split2') {
        photos.slice(0, 2).forEach((p, i) => { p.x = i === 0 ? 0.27 : 0.73; p.y = 0.5; p.scale = 68; });
      } else if (mode === 'split3') {
        photos.slice(0, 3).forEach((p, i) => { p.x = 0.2 + i * 0.3; p.y = 0.5; p.scale = 54; });
      } else if (mode === 'grid4') {
        const pos = [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]];
        photos.slice(0, 4).forEach((p, i) => { p.x = pos[i][0]; p.y = pos[i][1]; p.scale = 50; });
      }
      syncInspector();
      renderAll();
    });
  });

  // Drag layers on canvas
  let dragging = false;
  canvas.addEventListener('pointerdown', e => {
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    let best = null, bestDist = 0.22;
    for (let i = state.layers.length - 1; i >= 0; i--) {
      const l = state.layers[i];
      const d = Math.hypot(l.x - nx, l.y - ny);
      if (d < bestDist) { bestDist = d; best = l; break; }
    }
    if (best) {
      state.selectedId = best.id;
      dragging = true;
      canvas.setPointerCapture(e.pointerId);
      renderLayerList();
      renderAll();
    }
  });
  canvas.addEventListener('pointermove', e => {
    if (!dragging) return;
    const ly = getSelectedLayer();
    if (!ly) return;
    const rect = canvas.getBoundingClientRect();
    ly.x = Math.max(0.02, Math.min(0.98, (e.clientX - rect.left) / rect.width));
    ly.y = Math.max(0.02, Math.min(0.98, (e.clientY - rect.top) / rect.height));
    renderAll();
  });
  canvas.addEventListener('pointerup', () => { dragging = false; });

  // Bind Photo Controls
  ['phScale', 'phRot', 'phMask', 'phFeather', 'phBorderW', 'phBorderCol'].forEach(id => {
    document.getElementById(id).addEventListener('input', e => {
      const ly = getSelectedLayer();
      if (!ly || ly.type !== 'photo') return;
      if (id === 'phScale') ly.scale = Number(e.target.value);
      if (id === 'phRot') ly.rot = Number(e.target.value);
      if (id === 'phMask') ly.mask = e.target.value;
      if (id === 'phFeather') ly.feather = Number(e.target.value);
      if (id === 'phBorderW') ly.borderW = Number(e.target.value);
      if (id === 'phBorderCol') ly.borderCol = e.target.value;
      renderLayerList();
      renderAll();
    });
  });

  document.getElementById('fitSafeBtn').addEventListener('click', () => {
    const ly = getSelectedLayer();
    if (ly && ly.type === 'photo') { ly.x = 0.5; ly.y = 0.5; ly.scale = 82; syncInspector(); renderAll(); }
  });
  document.getElementById('fillBleedBtn').addEventListener('click', () => {
    const ly = getSelectedLayer();
    if (ly && ly.type === 'photo') { ly.x = 0.5; ly.y = 0.5; ly.scale = 128; syncInspector(); renderAll(); }
  });

  // Bind Text Controls (including Spine & Angled Rotation)
  ['txContent', 'txFont', 'txSize', 'txTrack', 'txRot', 'txCurve', 'txFill', 'txStroke', 'txStrokeW', 'txShadow'].forEach(id => {
    document.getElementById(id).addEventListener('input', e => {
      const ly = getSelectedLayer();
      if (!ly || ly.type !== 'text') return;
      if (id === 'txContent') ly.text = e.target.value;
      if (id === 'txFont') ly.font = e.target.value;
      if (id === 'txSize') ly.size = Number(e.target.value);
      if (id === 'txTrack') ly.track = Number(e.target.value);
      if (id === 'txRot') {
        ly.rot = Number(e.target.value);
        document.getElementById('txRotVal').textContent = `${ly.rot}°`;
      }
      if (id === 'txCurve') {
        ly.curve = Number(e.target.value);
        document.getElementById('txCurveVal').textContent = `${ly.curve}°`;
      }
      if (id === 'txFill') ly.fill = e.target.value;
      if (id === 'txStroke') ly.stroke = e.target.value;
      if (id === 'txStrokeW') ly.strokeW = Number(e.target.value);
      if (id === 'txShadow') ly.shadow = e.target.checked;
      renderLayerList();
      renderAll();
    });
  });

  // Quick Spine & Angle Preset Chips
  document.querySelectorAll('.tx-angle').forEach(btn => {
    btn.addEventListener('click', () => {
      const ly = getSelectedLayer();
      if (!ly || ly.type !== 'text') return;
      ly.rot = Number(btn.dataset.angle);
      syncInspector();
      renderLayerList();
      renderAll();
    });
  });

  document.getElementById('centerSpineBtn').addEventListener('click', () => {
    const ly = getSelectedLayer();
    if (!ly) return;
    ly.x = 0.5;
    ly.y = 0.5;
    state.showSpine = true;
    document.getElementById('showSpineChk').checked = true;
    renderAll();
  });

  // Blank, Background & Colour Boost controls
  blankSel.addEventListener('change', () => applyBlank(blankSel.value));
  ['inpW', 'inpH', 'inpBleed'].forEach(id => {
    document.getElementById(id).addEventListener('change', () => {
      state.w = Number(document.getElementById('inpW').value) || 100;
      state.h = Number(document.getElementById('inpH').value) || 100;
      state.bleed = Number(document.getElementById('inpBleed').value) || 0;
      resizeCanvas();
      rebuild3DMesh();
      renderAll();
    });
  });
  document.getElementById('swapOrientBtn').addEventListener('click', () => {
    [state.w, state.h] = [state.h, state.w];
    document.getElementById('inpW').value = state.w;
    document.getElementById('inpH').value = state.h;
    resizeCanvas();
    rebuild3DMesh();
    renderAll();
  });

  ['bgMode', 'bgScale', 'bgCol1', 'bgCol2'].forEach(id => {
    document.getElementById(id).addEventListener('input', e => {
      if (id === 'bgMode') state.bgMode = e.target.value;
      if (id === 'bgScale') state.bgScale = Number(e.target.value);
      if (id === 'bgCol1') state.bgCol1 = e.target.value;
      if (id === 'bgCol2') state.bgCol2 = e.target.value;
      renderAll();
    });
  });

  ['subProfile', 'adjBright', 'adjContrast', 'adjSat'].forEach(id => {
    document.getElementById(id).addEventListener('input', e => {
      if (id === 'subProfile') state.profile = e.target.value;
      if (id === 'adjBright') state.bright = Number(e.target.value);
      if (id === 'adjContrast') state.contrast = Number(e.target.value);
      if (id === 'adjSat') state.sat = Number(e.target.value);
      renderAll();
    });
  });

  document.getElementById('showGuidesChk').addEventListener('change', e => {
    state.showGuides = e.target.checked;
    renderAll();
  });
  document.getElementById('showSpineChk').addEventListener('change', e => {
    state.showSpine = e.target.checked;
    renderAll();
  });

  // =========================================================================
  // 3D MOCKUP ENGINE (Mugs, Glass, Slates, Coasters + T-Shirt Front/Back/Both Sleeves)
  // =========================================================================
  const p3dCanvas = document.getElementById('preview3d');
  const renderer = new THREE.WebGLRenderer({ canvas: p3dCanvas, antialias: true, preserveDrawingBuffer: true, alpha: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1.3, 0.1, 100);
  camera.position.set(0, 0.35, 4.3);

  scene.add(new THREE.AmbientLight(0xffffff, 0.78));
  const dir1 = new THREE.DirectionalLight(0xffffff, 0.75);
  dir1.position.set(3, 5, 4);
  scene.add(dir1);
  const dir2 = new THREE.DirectionalLight(0xdbeafe, 0.35);
  dir2.position.set(-4, -2, -3);
  scene.add(dir2);

  let rootGroup = new THREE.Group();
  scene.add(rootGroup);
  let artTexture = new THREE.CanvasTexture(cleanCanvas);
  artTexture.encoding = THREE.sRGBEncoding;

  let targetRotY = 0;
  let targetRotX = 0.08;
  let autoSpin = true;

  function resize3D() {
    const box = p3dCanvas.parentElement.getBoundingClientRect();
    renderer.setSize(box.width, box.height, false);
    camera.aspect = box.width / box.height;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize3D);

  function update3DTexture() {
    buildCleanArtwork(false); // 3D shows final un-mirrored appearance on product
    artTexture.needsUpdate = true;
    if (state.type3d === 'tshirt') updateTShirtDecals();
  }

  // Dedicated T-Shirt Print Decal Meshes (Front, Pocket, Back, Left Sleeve, Right Sleeve)
  let shirtRefs = null;

  function buildTShirt3D() {
    shirtRefs = {};
    const fabricMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(state.shirtColor),
      roughness: 0.86,
      metalness: 0.02
    });
    const collarMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(state.shirtColor).multiplyScalar(0.94),
      roughness: 0.9
    });

    const g = new THREE.Group();

    // Torso (slightly flattened rounded box/cylinder feel)
    const torsoGeo = new THREE.BoxGeometry(1.52, 1.95, 0.56);
    const torso = new THREE.Mesh(torsoGeo, fabricMat);
    torso.position.y = -0.08;
    g.add(torso);

    // Shoulder bridge
    const shoulderGeo = new THREE.CylinderGeometry(0.28, 0.28, 1.52, 20);
    shoulderGeo.rotateZ(Math.PI / 2);
    shoulderGeo.scale(1, 0.5, 1);
    const shoulders = new THREE.Mesh(shoulderGeo, fabricMat);
    shoulders.position.y = 0.88;
    g.add(shoulders);

    // Crew Neck Collar
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.055, 14, 32), collarMat);
    collar.rotation.x = Math.PI / 2.15;
    collar.position.set(0, 0.95, 0.03);
    g.add(collar);

    const neckHole = new THREE.Mesh(
      new THREE.CircleGeometry(0.27, 24),
      new THREE.MeshBasicMaterial({ color: 0x1e293b })
    );
    neckHole.rotation.x = -Math.PI / 2.15;
    neckHole.position.set(0, 0.955, 0.03);
    g.add(neckHole);

    // Wearer's LEFT Sleeve (+X side when viewing front)
    const leftPivot = new THREE.Group();
    leftPivot.position.set(0.74, 0.74, 0);
    leftPivot.rotation.z = -0.58; // angled naturally down-outward
    const sleeveGeo = new THREE.CylinderGeometry(0.25, 0.22, 0.72, 28, 1, false);
    const leftSleeveMesh = new THREE.Mesh(sleeveGeo, fabricMat);
    leftSleeveMesh.position.y = -0.28;
    leftPivot.add(leftSleeveMesh);

    // Curved decal patch on outer Left Sleeve
    const lsPatchGeo = new THREE.CylinderGeometry(0.238, 0.226, 0.34, 24, 1, true, -0.65, 1.3);
    lsPatchGeo.rotateY(Math.PI / 2); // face outward (+X)
    const lsMat = new THREE.MeshStandardMaterial({ map: artTexture, roughness: 0.82, transparent: true });
    const leftSleevePatch = new THREE.Mesh(lsPatchGeo, lsMat);
    leftSleevePatch.position.y = -0.30;
    leftPivot.add(leftSleevePatch);
    g.add(leftPivot);

    // Wearer's RIGHT Sleeve (-X side when viewing front)
    const rightPivot = new THREE.Group();
    rightPivot.position.set(-0.74, 0.74, 0);
    rightPivot.rotation.z = 0.58;
    const rightSleeveMesh = new THREE.Mesh(sleeveGeo, fabricMat);
    rightSleeveMesh.position.y = -0.28;
    rightPivot.add(rightSleeveMesh);

    // Curved decal patch on outer Right Sleeve
    const rsPatchGeo = new THREE.CylinderGeometry(0.238, 0.226, 0.34, 24, 1, true, -0.65, 1.3);
    rsPatchGeo.rotateY(-Math.PI / 2); // face outward (-X)
    const rsMat = new THREE.MeshStandardMaterial({ map: artTexture, roughness: 0.82, transparent: true });
    const rightSleevePatch = new THREE.Mesh(rsPatchGeo, rsMat);
    rightSleevePatch.position.y = -0.30;
    rightPivot.add(rightSleevePatch);
    g.add(rightPivot);

    // Front Chest Print Plane
    const aspect = state.w / state.h;
    const frontW = Math.min(1.05, 0.95 * aspect);
    const frontH = Math.min(1.25, frontW / aspect);
    const printMat = new THREE.MeshStandardMaterial({ map: artTexture, roughness: 0.82 });

    const frontPatch = new THREE.Mesh(new THREE.PlaneGeometry(frontW, frontH), printMat);
    frontPatch.position.set(0, 0.14, 0.284);
    g.add(frontPatch);

    // Front Left Pocket Print Plane (wearer's left chest = +X)
    const pocketPatch = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36 / aspect), printMat);
    pocketPatch.position.set(0.34, 0.44, 0.284);
    g.add(pocketPatch);

    // Back Full Print Plane
    const backPatch = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(1.12, 1.0 * aspect), Math.min(1.32, (1.0 * aspect) / aspect)), printMat);
    backPatch.rotation.y = Math.PI;
    backPatch.position.set(0, 0.14, -0.284);
    g.add(backPatch);

    shirtRefs = { fabricMat, frontPatch, pocketPatch, backPatch, leftSleevePatch, rightSleevePatch };
    updateTShirtDecals();
    return g;
  }

  function updateTShirtDecals() {
    if (!shirtRefs) return;
    shirtRefs.fabricMat.color.set(state.shirtColor);
    shirtRefs.frontPatch.visible = state.shirtZone === 'front';
    shirtRefs.pocketPatch.visible = state.shirtZone === 'pocket';
    shirtRefs.backPatch.visible = state.shirtZone === 'back';
    shirtRefs.leftSleevePatch.visible = state.shirtZone === 'left_sleeve';
    shirtRefs.rightSleevePatch.visible = state.shirtZone === 'right_sleeve';
  }

  function setShirtCamera(view) {
    document.querySelectorAll('.shirt-cam').forEach(b => b.classList.toggle('active', b.dataset.cam === view));
    if (view === 'spin') {
      autoSpin = true;
      document.getElementById('autoSpinChk').checked = true;
      return;
    }
    autoSpin = false;
    document.getElementById('autoSpinChk').checked = false;
    targetRotX = 0.06;
    if (view === 'front' || view === 'pocket') targetRotY = 0;
    else if (view === 'back') targetRotY = Math.PI;
    else if (view === 'left_sleeve') targetRotY = -Math.PI / 2.2;
    else if (view === 'right_sleeve') targetRotY = Math.PI / 2.2;
  }

  function rebuild3DMesh() {
    while (rootGroup.children.length) rootGroup.remove(rootGroup.children[0]);
    shirtRefs = null;

    const t = state.type3d;
    const aspect = state.w / state.h;

    if (t === 'tshirt') {
      rootGroup.add(buildTShirt3D());
      camera.position.set(0, 0.1, 3.65);
    } else if (t === 'mug' || t === 'tumbler' || t === 'bottle') {
      const radius = t === 'tumbler' ? 0.56 : 0.72;
      const height = t === 'tumbler' ? 2.05 : 1.65;
      const trimCol = new THREE.Color(state.mugTrim);
      const ceramicMat = new THREE.MeshStandardMaterial({ color: trimCol, roughness: 0.2, metalness: 0.05 });
      const wrapMat = new THREE.MeshStandardMaterial({ map: artTexture, roughness: 0.18 });

      // Outer wrapped cylinder (with clean gap near handle for mugs)
      const wrapArc = t === 'mug' ? Math.PI * 1.72 : Math.PI * 2;
      const outerWrap = new THREE.Mesh(
        new THREE.CylinderGeometry(radius + 0.004, radius + 0.004, height * 0.9, 48, 1, true, -wrapArc / 2 + Math.PI, wrapArc),
        wrapMat
      );
      const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 48), ceramicMat);
      rootGroup.add(body);
      rootGroup.add(outerWrap);

      if (t === 'mug') {
        const handle = new THREE.Mesh(new THREE.TorusGeometry(height * 0.34, 0.09, 16, 36, Math.PI), ceramicMat);
        handle.rotation.z = -Math.PI / 2;
        handle.position.set(radius - 0.02, 0, 0);
        handle.rotation.y = Math.PI / 2;
        outerWrap.rotation.y = -Math.PI / 2;
        rootGroup.add(handle);
      }
      camera.position.set(0, 0.35, 3.8);
    } else if (t === 'glass') {
      const w3 = Math.min(2.2, 1.5 * aspect);
      const h3 = Math.min(1.8, w3 / aspect);
      const backPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(w3, h3),
        new THREE.MeshStandardMaterial({ map: artTexture, roughness: 0.25 })
      );
      backPlane.position.z = -0.18;
      const crystal = new THREE.Mesh(
        new THREE.BoxGeometry(w3 + 0.06, h3 + 0.06, 0.38),
        new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, roughness: 0.05, reflectivity: 0.95 })
      );
      rootGroup.add(backPlane);
      rootGroup.add(crystal);
      camera.position.set(0, 0.15, 3.4);
    } else {
      // Slate, Coaster, Metal, Cushion, Keyring
      const w3 = Math.min(2.2, 1.55 * aspect);
      const h3 = Math.min(1.85, w3 / aspect);
      const depth = t === 'slate' ? 0.14 : (t === 'cushion' ? 0.32 : 0.05);
      const sideCol = t === 'slate' ? 0x334155 : 0xe2e8f0;
      const sideMat = new THREE.MeshStandardMaterial({ color: sideCol, roughness: 0.85 });
      const frontMat = new THREE.MeshStandardMaterial({ map: artTexture, roughness: t === 'metal' ? 0.18 : 0.5 });
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(w3, h3, depth),
        [sideMat, sideMat, sideMat, sideMat, frontMat, sideMat]
      );
      rootGroup.add(box);
      camera.position.set(0, 0.15, 3.3);
    }
    resize3D();
  }

  // Interactive 3D drag orbit
  let drag3d = false, lastX = 0, lastY = 0;
  p3dCanvas.addEventListener('pointerdown', e => {
    drag3d = true; lastX = e.clientX; lastY = e.clientY;
    p3dCanvas.setPointerCapture(e.pointerId);
  });
  p3dCanvas.addEventListener('pointermove', e => {
    if (!drag3d) return;
    targetRotY += (e.clientX - lastX) * 0.012;
    targetRotX = Math.max(-0.6, Math.min(0.6, targetRotX + (e.clientY - lastY) * 0.01));
    lastX = e.clientX; lastY = e.clientY;
  });
  p3dCanvas.addEventListener('pointerup', () => { drag3d = false; });

  document.getElementById('autoSpinChk').addEventListener('change', e => { autoSpin = e.target.checked; });

  // T-Shirt UI Controls
  document.getElementById('shirtZoneSelect').addEventListener('change', e => {
    state.shirtZone = e.target.value;
    updateTShirtDecals();
    setShirtCamera(state.shirtZone);
  });
  document.querySelectorAll('.shirt-cam').forEach(btn => {
    btn.addEventListener('click', () => setShirtCamera(btn.dataset.cam));
  });
  document.querySelectorAll('.shirt-col').forEach(sw => {
    sw.addEventListener('click', () => {
      document.querySelectorAll('.shirt-col').forEach(s => s.classList.remove('active'));
      sw.classList.add('active');
      state.shirtColor = sw.dataset.col;
      updateTShirtDecals();
    });
  });

  // Mug Rim/Handle Swatches
  document.querySelectorAll('.mug-col').forEach(sw => {
    sw.addEventListener('click', () => {
      document.querySelectorAll('.mug-col').forEach(s => s.classList.remove('active'));
      sw.classList.add('active');
      state.mugTrim = sw.dataset.col;
      rebuild3DMesh();
    });
  });

  function animate3D() {
    requestAnimationFrame(animate3D);
    if (autoSpin && !drag3d) targetRotY += 0.008;
    rootGroup.rotation.y += (targetRotY - rootGroup.rotation.y) * 0.14;
    rootGroup.rotation.x += (targetRotX - rootGroup.rotation.x) * 0.14;
    renderer.render(scene, camera);
  }
  animate3D();

  // Save 3D Proof Mockup PNG
  document.getElementById('dlMockupBtn').addEventListener('click', () => {
    renderer.render(scene, camera);
    const a = document.createElement('a');
    a.download = `${state.blankId}_3D_proof.png`;
    a.href = p3dCanvas.toDataURL('image/png');
    a.click();
  });

  // =========================================================================
  // SAVE / LOAD PROJECT JSON & 300 DPI EXPORTS
  // =========================================================================
  document.getElementById('saveProjBtn').addEventListener('click', () => {
    const payload = {
      ...state,
      layers: state.layers.map(l => {
        const copy = { ...l };
        delete copy.img;
        return copy;
      })
    };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const a = document.createElement('a');
    a.download = `sublimation_${state.blankId}.json`;
    a.href = URL.createObjectURL(blob);
    a.click();
  });

  document.getElementById('loadProjBtn').addEventListener('click', () => {
    document.getElementById('loadProjInput').click();
  });
  document.getElementById('loadProjInput').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = ev => {
      try {
        const data = JSON.parse(ev.target.result);
        Object.assign(state, data);
        let pending = 0;
        state.layers.forEach(l => {
          if (l.type === 'photo' && l.src) {
            pending++;
            const img = new Image();
            img.onload = () => {
              l.img = img;
              pending--;
              if (pending === 0) { renderLayerList(); renderAll(); }
            };
            img.src = l.src;
          }
        });
        applyBlank(state.blankId, { w: state.w, h: state.h, bleed: state.bleed });
        renderLayerList();
      } catch (err) {
        alert('Could not read project JSON file.');
      }
    };
    r.readAsText(file);
  });

  // Single 300 DPI PNG Download
  document.getElementById('dlSinglePngBtn').addEventListener('click', () => {
    const mir = document.getElementById('mirrorExportChk').checked;
    const out = buildCleanArtwork(mir);
    const a = document.createElement('a');
    a.download = `${state.blankId}_${totalWmm()}x${totalHmm()}mm_300DPI${mir ? '_MIRRORED' : ''}.png`;
    a.href = out.toDataURL('image/png');
    a.click();
  });

  // =========================================================================
  // STEP 2: A4 / A3 MULTI-COPY PRINT SHEET BUILDER
  // =========================================================================
  const sheetModal = document.getElementById('sheetModal');
  const sheetCanvas = document.getElementById('sheetCanvas');
  const sCtx = sheetCanvas.getContext('2d');

  const PAPERS = {
    A4P: { w: 210, h: 297 },
    A4L: { w: 297, h: 210 },
    A3P: { w: 297, h: 420 },
    A3L: { w: 420, h: 297 }
  };

  function renderSheet() {
    const p = PAPERS[document.getElementById('sheetPaper').value] || PAPERS.A4P;
    sheetCanvas.width = Math.round(p.w * DPMM);
    sheetCanvas.height = Math.round(p.h * DPMM);

    sCtx.fillStyle = '#ffffff';
    sCtx.fillRect(0, 0, sheetCanvas.width, sheetCanvas.height);

    const mir = document.getElementById('mirrorExportChk').checked;
    const art = buildCleanArtwork(mir);
    const rotFit = document.getElementById('sheetRotateFit').checked;
    const itemW = rotFit ? art.height : art.width;
    const itemH = rotFit ? art.width : art.height;

    const margin = Math.round(6 * DPMM);
    const gap = Math.round(4 * DPMM);
    const availW = sheetCanvas.width - margin * 2;
    const availH = sheetCanvas.height - margin * 2 - Math.round(8 * DPMM);

    const cols = Math.max(1, Math.floor((availW + gap) / (itemW + gap)));
    const rows = Math.max(1, Math.floor((availH + gap) / (itemH + gap)));
    const maxCap = cols * rows;
    const req = document.getElementById('sheetCopies').value;
    const count = req === 'auto' ? maxCap : Math.min(maxCap, Number(req));

    const usedCols = Math.min(cols, count);
    const usedRows = Math.ceil(count / usedCols);
    const gridW = usedCols * itemW + (usedCols - 1) * gap;
    const gridH = usedRows * itemH + (usedRows - 1) * gap;
    const startX = Math.round((sheetCanvas.width - gridW) / 2);
    const startY = Math.round((sheetCanvas.height - gridH) / 2);

    let drawn = 0;
    for (let r = 0; r < usedRows; r++) {
      for (let c = 0; c < usedCols; c++) {
        if (drawn >= count) break;
        const x = startX + c * (itemW + gap);
        const y = startY + r * (itemH + gap);

        sCtx.save();
        if (rotFit) {
          sCtx.translate(x + itemW / 2, y + itemH / 2);
          sCtx.rotate(Math.PI / 2);
          sCtx.drawImage(art, -art.width / 2, -art.height / 2);
        } else {
          sCtx.drawImage(art, x, y);
        }
        sCtx.restore();

        if (document.getElementById('sheetCropMarks').checked) {
          sCtx.strokeStyle = '#334155';
          sCtx.lineWidth = 2;
          const m = Math.round(3 * DPMM);
          sCtx.beginPath();
          sCtx.moveTo(x - m, y); sCtx.lineTo(x, y); sCtx.moveTo(x, y - m); sCtx.lineTo(x, y);
          sCtx.moveTo(x + itemW + m, y); sCtx.lineTo(x + itemW, y); sCtx.moveTo(x + itemW, y - m); sCtx.lineTo(x + itemW, y);
          sCtx.moveTo(x - m, y + itemH); sCtx.lineTo(x, y + itemH); sCtx.moveTo(x, y + itemH + m); sCtx.lineTo(x, y + itemH);
          sCtx.moveTo(x + itemW + m, y + itemH); sCtx.lineTo(x + itemW, y + itemH); sCtx.moveTo(x + itemW, y + itemH + m); sCtx.lineTo(x + itemW, y + itemH);
          sCtx.stroke();
        }
        drawn++;
      }
    }

    if (document.getElementById('sheetCropMarks').checked) {
      sCtx.fillStyle = '#475569';
      sCtx.font = `${Math.round(3.1 * DPMM)}px sans-serif`;
      sCtx.fillText(
        `Sublimation Studio Pro • ${state.w}×${state.h}mm (+${state.bleed}mm bleed) • ${mir ? 'MIRRORED' : 'NOT MIRRORED'} • Print @ 100% Actual Size`,
        margin,
        sheetCanvas.height - Math.round(3.5 * DPMM)
      );
    }
  }

  document.getElementById('openSheetModalBtn').addEventListener('click', () => {
    sheetModal.classList.remove('hidden');
    renderSheet();
  });
  document.getElementById('closeSheetBtn').addEventListener('click', () => sheetModal.classList.add('hidden'));
  ['sheetPaper', 'sheetCopies', 'sheetCropMarks', 'sheetRotateFit'].forEach(id => {
    document.getElementById(id).addEventListener('change', renderSheet);
  });

  document.getElementById('dlSheetPngBtn').addEventListener('click', () => {
    const pKey = document.getElementById('sheetPaper').value;
    const a = document.createElement('a');
    a.download = `PrintSheet_${pKey}_${state.blankId}_300DPI.png`;
    a.href = sheetCanvas.toDataURL('image/png');
    a.click();
  });

  document.getElementById('printSheetNowBtn').addEventListener('click', () => {
    const p = PAPERS[document.getElementById('sheetPaper').value] || PAPERS.A4P;
    const dataUrl = sheetCanvas.toDataURL('image/png');
    const w = window.open('', '_blank');
    w.document.write(`<!DOCTYPE html><html><head><title>Print 100% Scale</title>
      <style>@page { size: ${p.w}mm ${p.h}mm; margin: 0; } html,body { margin:0; padding:0; } img { width:${p.w}mm; height:${p.h}mm; display:block; }</style>
      </head><body><img src="${dataUrl}" onload="window.print();"></body></html>`);
    w.document.close();
  });

  // Boot from URL Query (from Home Page Selection Buttons)
  const params = new URLSearchParams(window.location.search);
  const qBlank = params.get('blank') || 'mug11_full';
  if (qBlank === 'custom') {
    applyBlank('custom', {
      w: Number(params.get('w')) || 180,
      h: Number(params.get('h')) || 130,
      bleed: Number(params.get('bleed')) || 5
    });
  } else {
    applyBlank(qBlank);
  }
})();
