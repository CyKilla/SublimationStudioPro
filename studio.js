(function () {
  const DPI = 300;
  const MM_TO_PX = DPI / 25.4;
  const mm2px = mm => Math.round(mm * MM_TO_PX);

  const FONTS = [
    { name: 'Cinzel', cat: 'Memorial & Classic' },
    { name: 'Cormorant Garamond', cat: 'Memorial & Classic' },
    { name: 'Playfair Display', cat: 'Memorial & Classic' },
    { name: 'Lora', cat: 'Memorial & Classic' },
    { name: 'Merriweather', cat: 'Memorial & Classic' },
    { name: 'EB Garamond', cat: 'Memorial & Classic' },
    { name: 'Great Vibes', cat: 'Script & Calligraphy' },
    { name: 'Alex Brush', cat: 'Script & Calligraphy' },
    { name: 'Dancing Script', cat: 'Script & Calligraphy' },
    { name: 'Pacifico', cat: 'Script & Calligraphy' },
    { name: 'Sacramento', cat: 'Script & Calligraphy' },
    { name: 'Satisfy', cat: 'Script & Calligraphy' },
    { name: 'Caveat', cat: 'Script & Calligraphy' },
    { name: 'Bebas Neue', cat: 'Bold & Apparel' },
    { name: 'Anton', cat: 'Bold & Apparel' },
    { name: 'Oswald', cat: 'Bold & Apparel' },
    { name: 'Montserrat', cat: 'Bold & Apparel' },
    { name: 'Poppins', cat: 'Bold & Apparel' },
    { name: 'Raleway', cat: 'Bold & Apparel' },
    { name: 'Archivo Black', cat: 'Bold & Apparel' },
    { name: 'Righteous', cat: 'Fun, Kids & Pets' },
    { name: 'Fredoka', cat: 'Fun, Kids & Pets' },
    { name: 'Lobster', cat: 'Fun, Kids & Pets' },
    { name: 'Permanent Marker', cat: 'Fun, Kids & Pets' },
    { name: 'Amatic SC', cat: 'Fun, Kids & Pets' },
    { name: 'Special Elite', cat: 'Vintage & Stencil' },
    { name: 'Black Ops One', cat: 'Vintage & Stencil' },
    { name: 'Orbitron', cat: 'Vintage & Stencil' }
  ];

  const PAPERS = {
    A4: { w: 210, h: 297, name: 'A4 (210 × 297 mm)' },
    A3: { w: 297, h: 420, name: 'A3 (297 × 420 mm)' },
    MUG: { w: 240, h: 100, name: 'Pre-Cut Mug Sheet (240 × 100 mm)' }
  };

  const blanks = window.SUB_BLANKS || [];
  let currentBlank = blanks[0] || {
    id: 'mug_11oz', group: 'drinkware', name: '11oz Standard Mug',
    w: 200, h: 85, bleed: 4, safe: 6, shape: 'rect', type3d: 'mug',
    mirror: true, temp: '190°C', time: '180s', pressure: 'Medium', profile: 'mug',
    tip: 'Keep handles clear by 15mm on each side.'
  };

  let bgColor = '#ffffff';
  let bgTransparent = false;
  let showGuides = true;

  let layers = [];
  let selectedId = null;
  let dragState = null;

  // 3D state
  let rotY = 0;
  let autoSpin = false;
  let shirtColor = '#f8fafc';
  let shirtZone = 'front';
  let drag3d = null;

  // DOM Elements
  const blankSel = document.getElementById('blankSelect');
  const editCanvas = document.getElementById('designCanvas');
  const ctx = editCanvas.getContext('2d');
  const preview3d = document.getElementById('preview3dCanvas');
  const ctx3d = preview3d.getContext('2d');
  const sheetCanvas = document.getElementById('sheetCanvas');
  const ctxSheet = sheetCanvas ? sheetCanvas.getContext('2d') : null;

  // Offscreen clean print canvas (no guides, boost applied)
  const cleanCanvas = document.createElement('canvas');
  const cleanCtx = cleanCanvas.getContext('2d');

  function uid() {
    return 'lyr_' + Math.random().toString(36).slice(2, 9);
  }

  function populateBlankDropdown() {
    if (!blankSel) return;
    blankSel.innerHTML = '';
    const groups = window.SUB_GROUPS || [];
    groups.forEach(g => {
      if (g.id === 'all' || g.id === 'custom') return;
      const og = document.createElement('optgroup');
      og.label = `${g.icon} ${g.name}`;
      blanks.filter(b => b.group === g.id).forEach(b => {
        const opt = document.createElement('option');
        opt.value = b.id;
        opt.textContent = `${b.name} (${b.w}×${b.h}mm)`;
        og.appendChild(opt);
      });
      if (og.children.length) blankSel.appendChild(og);
    });
    const custOpt = document.createElement('option');
    custOpt.value = 'custom';
    custOpt.textContent = '📐 Custom Blank Dimensions...';
    blankSel.appendChild(custOpt);
  }

  function populateFontSelect() {
    const sel = document.getElementById('txtFont');
    if (!sel) return;
    sel.innerHTML = '';
    const cats = [...new Set(FONTS.map(f => f.cat))];
    cats.forEach(c => {
      const og = document.createElement('optgroup');
      og.label = c;
      FONTS.filter(f => f.cat === c).forEach(f => {
        const o = document.createElement('option');
        o.value = f.name;
        o.textContent = f.name;
        og.appendChild(o);
      });
      sel.appendChild(og);
    });
  }

  function parseQueryBlank() {
    const p = new URLSearchParams(window.location.search);
    const bid = p.get('blank');
    if (bid === 'custom') {
      const w = Number(p.get('w')) || 180;
      const h = Number(p.get('h')) || 130;
      const bl = Number(p.get('bleed')) || 5;
      currentBlank = {
        id: 'custom', group: 'custom', name: `Custom Blank (${w}×${h}mm)`,
        w, h, bleed: bl, safe: Math.max(5, bl + 4),
        shape: 'rect', type3d: 'metal', mirror: true,
        temp: '190°C', time: '60s', pressure: 'Medium', profile: 'mug',
        tip: 'Verify mirror & coating side on your supplier blank before pressing.'
      };
      if (blankSel) blankSel.value = 'custom';
      document.getElementById('customDimsBar')?.classList.remove('hidden');
      document.getElementById('custW').value = w;
      document.getElementById('custH').value = h;
      document.getElementById('custBleed').value = bl;
    } else if (bid) {
      const found = blanks.find(b => b.id === bid);
      if (found) {
        currentBlank = found;
        if (blankSel) blankSel.value = found.id;
      }
    }
    applyBlankSettings();
  }

  function applyBlankSettings() {
    const totalWmm = currentBlank.w + currentBlank.bleed * 2;
    const totalHmm = currentBlank.h + currentBlank.bleed * 2;
    editCanvas.width = mm2px(totalWmm);
    editCanvas.height = mm2px(totalHmm);
    cleanCanvas.width = editCanvas.width;
    cleanCanvas.height = editCanvas.height;

    const mirChk = document.getElementById('mirrorToggle');
    if (mirChk) mirChk.checked = !!currentBlank.mirror;

    const profSel = document.getElementById('substrateProfile');
    if (profSel && currentBlank.profile) profSel.value = currentBlank.profile;

    const rInfo = document.getElementById('recipeInfo');
    if (rInfo) {
      rInfo.innerHTML =
        `<strong>${currentBlank.name}</strong> • Cut: ${totalWmm}×${totalHmm}mm (Trim ${currentBlank.w}×${currentBlank.h}mm) • ` +
        `<span class="badge-temp">${currentBlank.temp} @ ${currentBlank.time} (${currentBlank.pressure})</span> • ` +
        `Mirror: <strong>${currentBlank.mirror ? 'YES' : 'NO (Back-coated)'}</strong>`;
    }
    const rTip = document.getElementById('recipeTip');
    if (rTip) rTip.textContent = '💡 ' + (currentBlank.tip || '');

    const shirtBar = document.getElementById('tshirt3dBar');
    if (currentBlank.type3d === 'tshirt') {
      shirtBar?.classList.remove('hidden');
      shirtZone = currentBlank.shirtZone || 'front';
      const zSel = document.getElementById('shirtZoneSelect');
      if (zSel) zSel.value = shirtZone;
      jumpCameraForZone(shirtZone);
      bgTransparent = true;
      const tChk = document.getElementById('bgTransparentChk');
      if (tChk) tChk.checked = true;
    } else {
      shirtBar?.classList.add('hidden');
      rotY = 0;
      updateRotSlider();
    }

    // Reposition out-of-bounds layers into canvas center
    layers.forEach(l => {
      if (l.x > editCanvas.width || l.y > editCanvas.height) {
        l.x = editCanvas.width / 2;
        l.y = editCanvas.height / 2;
      }
    });

    renderAll();
  }

  function jumpCameraForZone(zone) {
    autoSpin = false;
    if (zone === 'front' || zone === 'pocket') rotY = 0;
    else if (zone === 'back') rotY = 180;
    else if (zone === 'left_sleeve') rotY = -90;
    else if (zone === 'right_sleeve') rotY = 90;
    updateRotSlider();
  }

  function updateRotSlider() {
    const sl = document.getElementById('rot3dSlider');
    const lbl = document.getElementById('rot3dVal');
    const norm = ((Math.round(rotY) + 540) % 360) - 180;
    if (sl) sl.value = norm;
    if (lbl) lbl.textContent = norm;
  }

  function buildShapePath(c, x, y, w, h, shape) {
    c.beginPath();
    if (shape === 'circle') {
      c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else if (shape === 'rounded') {
      const r = Math.min(w, h) * 0.1;
      if (c.roundRect) c.roundRect(x, y, w, h, r);
      else c.rect(x, y, w, h);
    } else if (shape === 'arch') {
      const r = w / 2;
      c.moveTo(x, y + h);
      c.lineTo(x, Math.max(y, y + r));
      c.arc(x + r, y + r, r, Math.PI, 0, false);
      c.lineTo(x + w, y + h);
      c.closePath();
    } else if (shape === 'heart') {
      const topCurve = h * 0.28;
      c.moveTo(x + w / 2, y + h * 0.95);
      c.bezierCurveTo(x + w * 0.05, y + h * 0.62, x, y + topCurve, x + w * 0.25, y + h * 0.08);
      c.bezierCurveTo(x + w * 0.42, y + h * 0.08, x + w / 2, y + h * 0.22, x + w / 2, y + h * 0.26);
      c.bezierCurveTo(x + w / 2, y + h * 0.22, x + w * 0.58, y + h * 0.08, x + w * 0.75, y + h * 0.08);
      c.bezierCurveTo(x + w, y + topCurve, x + w * 0.95, y + h * 0.62, x + w / 2, y + h * 0.95);
      c.closePath();
    } else {
      c.rect(x, y, w, h);
    }
  }

  function getBoostFilter() {
    const prof = document.getElementById('substrateProfile')?.value || 'mug';
    if (prof === 'mug') return 'contrast(1.06) saturate(1.12)';
    if (prof === 'slate') return 'brightness(1.06) contrast(1.12) saturate(1.18)';
    if (prof === 'glass') return 'brightness(1.04) contrast(1.08) saturate(1.14)';
    if (prof === 'fabric') return 'contrast(1.08) saturate(1.16)';
    return 'none';
  }

  function drawArtworkTo(targetCtx, includeGuides) {
    const W = editCanvas.width;
    const H = editCanvas.height;
    targetCtx.clearRect(0, 0, W, H);

    targetCtx.save();
    if (!includeGuides) targetCtx.filter = getBoostFilter();

    if (!bgTransparent) {
      targetCtx.fillStyle = bgColor;
      targetCtx.fillRect(0, 0, W, H);
    } else if (includeGuides) {
      const sq = 44;
      for (let py = 0; py < H; py += sq) {
        for (let px = 0; px < W; px += sq) {
          targetCtx.fillStyle = (Math.floor(px / sq) + Math.floor(py / sq)) % 2 === 0 ? '#f1f5f9' : '#cbd5e1';
          targetCtx.fillRect(px, py, sq, sq);
        }
      }
    }

    layers.forEach(l => {
      targetCtx.save();
      targetCtx.globalAlpha = l.opacity ?? 1;
      targetCtx.translate(l.x, l.y);
      targetCtx.rotate(((l.rotation || 0) * Math.PI) / 180);

      if (l.type === 'image' && l.img) {
        const iw = l.img.width * l.scale;
        const ih = l.img.height * l.scale;
        if (l.feather > 0) {
          drawFeatheredImage(targetCtx, l.img, -iw / 2, -ih / 2, iw, ih, l.feather);
        } else {
          targetCtx.drawImage(l.img, -iw / 2, -ih / 2, iw, ih);
        }
      } else if (l.type === 'text') {
        drawTextLayer(targetCtx, l);
      }
      targetCtx.restore();
    });
    targetCtx.restore();

    if (includeGuides && showGuides) {
      const bleedPx = mm2px(currentBlank.bleed);
      const safePx = mm2px(currentBlank.bleed + currentBlank.safe);
      const trimW = mm2px(currentBlank.w);
      const trimH = mm2px(currentBlank.h);
      const safeW = mm2px(currentBlank.w - currentBlank.safe * 2);
      const safeH = mm2px(currentBlank.h - currentBlank.safe * 2);

      targetCtx.save();
      targetCtx.strokeStyle = '#ef4444';
      targetCtx.lineWidth = Math.max(3, W * 0.003);
      targetCtx.setLineDash([18, 12]);
      buildShapePath(targetCtx, bleedPx, bleedPx, trimW, trimH, currentBlank.shape);
      targetCtx.stroke();

      if (safeW > 10 && safeH > 10) {
        targetCtx.strokeStyle = '#22c55e';
        targetCtx.lineWidth = Math.max(2, W * 0.0022);
        targetCtx.setLineDash([10, 10]);
        buildShapePath(targetCtx, safePx, safePx, safeW, safeH, currentBlank.shape);
        targetCtx.stroke();
      }

      if (currentBlank.id === 'notebook_wrap' || currentBlank.spineMm) {
        const spineW = mm2px(currentBlank.spineMm || 15);
        targetCtx.strokeStyle = '#38bdf8';
        targetCtx.setLineDash([12, 8]);
        targetCtx.strokeRect(W / 2 - spineW / 2, bleedPx, spineW, trimH);
      }
      targetCtx.restore();

      const sel = layers.find(x => x.id === selectedId);
      if (sel) {
        targetCtx.save();
        targetCtx.translate(sel.x, sel.y);
        targetCtx.rotate(((sel.rotation || 0) * Math.PI) / 180);
        const box = getLayerBox(sel);
        targetCtx.strokeStyle = '#38bdf8';
        targetCtx.lineWidth = Math.max(3, W * 0.003);
        targetCtx.strokeRect(-box.w / 2 - 12, -box.h / 2 - 12, box.w + 24, box.h + 24);
        targetCtx.restore();
      }
    }
  }

  function drawFeatheredImage(c, img, x, y, w, h, featherPct) {
    const tmp = document.createElement('canvas');
    tmp.width = Math.max(1, Math.round(w));
    tmp.height = Math.max(1, Math.round(h));
    const tc = tmp.getContext('2d');
    tc.drawImage(img, 0, 0, tmp.width, tmp.height);
    tc.globalCompositeOperation = 'destination-in';
    const r = Math.min(tmp.width, tmp.height) / 2;
    const inner = r * Math.max(0.08, 1 - featherPct / 100);
    const g = tc.createRadialGradient(tmp.width / 2, tmp.height / 2, inner, tmp.width / 2, tmp.height / 2, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    tc.fillStyle = g;
    tc.fillRect(0, 0, tmp.width, tmp.height);
    c.drawImage(tmp, x, y);
  }

  function drawTextLayer(c, l) {
    const pxSize = mm2px(l.sizeMm || 12);
    const weight = l.bold ? '700' : '400';
    c.font = `${weight} ${pxSize}px "${l.font}", sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const spacingPx = (l.letterSpacing || 0) * (pxSize * 0.04);

    if (l.shadow) {
      c.shadowColor = 'rgba(0,0,0,0.45)';
      c.shadowBlur = pxSize * 0.14;
      c.shadowOffsetX = pxSize * 0.05;
      c.shadowOffsetY = pxSize * 0.05;
    }

    const lines = String(l.text || '').split('\n');
    const curve = Number(l.curve || 0);

    if (Math.abs(curve) < 2) {
      const lineH = pxSize * 1.2;
      const startY = -((lines.length - 1) * lineH) / 2;
      lines.forEach((line, idx) => {
        drawSpacedString(c, line, 0, startY + idx * lineH, spacingPx, l);
      });
    } else {
      const str = lines.join(' ');
      const radius = Math.max(pxSize * 1.6, (110 - Math.abs(curve)) * (pxSize * 0.14) + pxSize * 1.5);
      const chars = [...str];
      const widths = chars.map(ch => c.measureText(ch).width + spacingPx);
      const totalW = widths.reduce((a, b) => a + b, 0) - spacingPx;

      if (curve > 0) {
        let angle = -totalW / (2 * radius);
        c.save();
        c.translate(0, radius);
        chars.forEach((ch, i) => {
          const half = (widths[i] - spacingPx) / (2 * radius);
          angle += half;
          c.save();
          c.rotate(angle);
          c.translate(0, -radius);
          paintGlyph(c, ch, 0, 0, pxSize, l);
          c.restore();
          angle += half + spacingPx / radius;
        });
        c.restore();
      } else {
        let angle = totalW / (2 * radius);
        c.save();
        c.translate(0, -radius);
        chars.forEach((ch, i) => {
          const half = (widths[i] - spacingPx) / (2 * radius);
          angle -= half;
          c.save();
          c.rotate(angle);
          c.translate(0, radius);
          paintGlyph(c, ch, 0, 0, pxSize, l);
          c.restore();
          angle -= half + spacingPx / radius;
        });
        c.restore();
      }
    }
  }

  function drawSpacedString(c, line, cx, cy, spacingPx, l) {
    const pxSize = mm2px(l.sizeMm || 12);
    if (Math.abs(spacingPx) < 0.5) {
      paintGlyph(c, line, cx, cy, pxSize, l);
      return;
    }
    const chars = [...line];
    const widths = chars.map(ch => c.measureText(ch).width);
    const total = widths.reduce((a, b) => a + b, 0) + spacingPx * Math.max(0, chars.length - 1);
    let x = cx - total / 2;
    chars.forEach((ch, i) => {
      paintGlyph(c, ch, x + widths[i] / 2, cy, pxSize, l);
      x += widths[i] + spacingPx;
    });
  }

  function paintGlyph(c, txt, x, y, pxSize, l) {
    if (l.strokeWidth > 0) {
      c.lineJoin = 'round';
      c.lineWidth = l.strokeWidth * (pxSize * 0.04);
      c.strokeStyle = l.strokeColor || '#ffffff';
      c.strokeText(txt, x, y);
    }
    c.fillStyle = l.color || '#111827';
    c.fillText(txt, x, y);
  }

  function getLayerBox(l) {
    if (l.type === 'image' && l.img) {
      return { w: l.img.width * l.scale, h: l.img.height * l.scale };
    }
    const pxSize = mm2px(l.sizeMm || 12);
    cleanCtx.font = `${l.bold ? '700' : '400'} ${pxSize}px "${l.font}", sans-serif`;
    const lines = String(l.text || '').split('\n');
    const maxW = Math.max(...lines.map(s => cleanCtx.measureText(s).width), pxSize * 2);
    return { w: maxW + pxSize, h: lines.length * pxSize * 1.3 + Math.abs(l.curve || 0) * 3 };
  }

  // ================= 3D MOCKUP ENGINE =================
  function render3D() {
    if (!preview3d) return;
    const W = preview3d.width;
    const H = preview3d.height;
    ctx3d.clearRect(0, 0, W, H);

    const bg = ctx3d.createRadialGradient(W / 2, H * 0.42, 20, W / 2, H / 2, W * 0.65);
    bg.addColorStop(0, '#334155');
    bg.addColorStop(1, '#0f172a');
    ctx3d.fillStyle = bg;
    ctx3d.fillRect(0, 0, W, H);

    ctx3d.fillStyle = 'rgba(0,0,0,0.38)';
    ctx3d.beginPath();
    ctx3d.ellipse(W / 2, H * 0.88, W * 0.28, 14, 0, 0, Math.PI * 2);
    ctx3d.fill();

    const t = currentBlank.type3d;
    if (t === 'tshirt') draw3DTShirt(W, H);
    else if (t === 'mug' || t === 'tumbler' || t === 'bottle') draw3DCylinder(W, H, t);
    else if (t === 'glass') draw3DGlassBlock(W, H);
    else if (t === 'slate') draw3DSlate(W, H);
    else draw3DFlatBlank(W, H);
  }

  function draw3DCylinder(W, H, kind) {
    const cylW = kind === 'tumbler' ? 116 : kind === 'bottle' ? 106 : 160;
    const cylH = kind === 'tumbler' ? 225 : kind === 'bottle' ? 215 : 185;
    const cx = W / 2;
    const cy = H * 0.5;
    const left = cx - cylW / 2;
    const top = cy - cylH / 2;
    const rad = (rotY * Math.PI) / 180;

    if (kind === 'mug') {
      const handleX = cx + Math.cos(rad) * (cylW * 0.54);
      ctx3d.save();
      ctx3d.strokeStyle = '#e2e8f0';
      ctx3d.lineWidth = 16;
      ctx3d.beginPath();
      ctx3d.arc(handleX, cy, cylH * 0.28, -Math.PI * 0.48, Math.PI * 0.48, Math.cos(rad) < 0);
      ctx3d.stroke();
      ctx3d.restore();
    }

    ctx3d.fillStyle = '#f8fafc';
    ctx3d.fillRect(left, top, cylW, cylH);

    const slices = 44;
    const srcW = cleanCanvas.width;
    const srcH = cleanCanvas.height;
    for (let i = 0; i < slices; i++) {
      const a0 = -Math.PI / 2 + (i / slices) * Math.PI;
      const a1 = -Math.PI / 2 + ((i + 1) / slices) * Math.PI;
      const x0 = cx + Math.sin(a0) * (cylW / 2);
      const x1 = cx + Math.sin(a1) * (cylW / 2);
      let u = ((a0 + rad) / (Math.PI * 1.65)) + 0.5;
      u = u - Math.floor(u);
      const sx = Math.min(srcW - 2, Math.max(0, u * srcW));
      const sw = Math.max(1, srcW / (slices * 1.6));
      ctx3d.drawImage(cleanCanvas, sx, 0, sw, srcH, x0, top + 10, Math.max(1.5, x1 - x0 + 0.8), cylH - 20);
    }

    const shade = ctx3d.createLinearGradient(left, 0, left + cylW, 0);
    shade.addColorStop(0, 'rgba(0,0,0,0.34)');
    shade.addColorStop(0.22, 'rgba(255,255,255,0.26)');
    shade.addColorStop(0.5, 'rgba(255,255,255,0)');
    shade.addColorStop(0.82, 'rgba(0,0,0,0.12)');
    shade.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx3d.fillStyle = shade;
    ctx3d.fillRect(left, top, cylW, cylH);

    ctx3d.fillStyle = '#cbd5e1';
    ctx3d.beginPath();
    ctx3d.ellipse(cx, top, cylW / 2, 13, 0, 0, Math.PI * 2);
    ctx3d.fill();
    ctx3d.fillStyle = kind === 'bottle' ? '#334155' : '#94a3b8';
    ctx3d.beginPath();
    ctx3d.ellipse(cx, top, cylW / 2 - 6, 9, 0, 0, Math.PI * 2);
    ctx3d.fill();
  }

  function draw3DTShirt(W, H) {
    const cx = W / 2;
    const cy = H * 0.5;
    const rad = (rotY * Math.PI) / 180;
    const cosY = Math.cos(rad);
    const sinY = Math.sin(rad);
    const normDeg = ((rotY % 360) + 540) % 360 - 180; // -180..180

    // Determine dominant view: front, back, left sleeve (-90), right sleeve (+90)
    const absDeg = Math.abs(normDeg);
    const isSide = absDeg > 55 && absDeg < 125;
    const isBack = absDeg >= 125;

    ctx3d.save();
    ctx3d.translate(cx, cy);

    if (!isSide) {
      const scaleX = Math.max(0.35, Math.abs(cosY));
      ctx3d.scale(scaleX, 1);

      // Garment silhouette (Front or Back)
      ctx3d.fillStyle = shirtColor;
      ctx3d.strokeStyle = 'rgba(0,0,0,0.28)';
      ctx3d.lineWidth = 2;
      ctx3d.beginPath();
      ctx3d.moveTo(-42, -108); // left neck
      ctx3d.quadraticCurveTo(0, isBack ? -100 : -86, 42, -108); // collar
      ctx3d.lineTo(82, -96);   // right shoulder
      ctx3d.lineTo(124, -44);  // right sleeve outer
      ctx3d.lineTo(96, -18);   // right sleeve cuff
      ctx3d.lineTo(74, -42);   // right armpit
      ctx3d.lineTo(74, 108);   // right hem
      ctx3d.lineTo(-74, 108);  // left hem
      ctx3d.lineTo(-74, -42);  // left armpit
      ctx3d.lineTo(-96, -18);  // left sleeve cuff
      ctx3d.lineTo(-124, -44); // left sleeve outer
      ctx3d.lineTo(-82, -96);  // left shoulder
      ctx3d.closePath();
      ctx3d.fill();
      ctx3d.stroke();

      // Collar rib
      ctx3d.beginPath();
      ctx3d.strokeStyle = 'rgba(0,0,0,0.15)';
      ctx3d.lineWidth = 4;
      ctx3d.moveTo(-42, -108);
      ctx3d.quadraticCurveTo(0, isBack ? -98 : -82, 42, -108);
      ctx3d.stroke();

      // Print artwork on matching zone
      ctx3d.save();
      ctx3d.globalCompositeOperation = 'multiply';
      const aspect = cleanCanvas.width / Math.max(1, cleanCanvas.height);

      if (!isBack && shirtZone === 'front') {
        const pw = 96;
        const ph = Math.min(130, pw / aspect);
        ctx3d.drawImage(cleanCanvas, -pw / 2, -62, pw, ph);
      } else if (!isBack && shirtZone === 'pocket') {
        const pw = 34;
        const ph = Math.min(40, pw / aspect);
        ctx3d.drawImage(cleanCanvas, 20, -64, pw, ph);
      } else if (isBack && shirtZone === 'back') {
        const pw = 102;
        const ph = Math.min(138, pw / aspect);
        ctx3d.drawImage(cleanCanvas, -pw / 2, -70, pw, ph);
      } else if (!isBack && (shirtZone === 'left_sleeve' || shirtZone === 'right_sleeve')) {
        // Angled sleeve hint on front view
        ctx3d.save();
        const isLeftGarment = shirtZone === 'left_sleeve'; // viewer's right
        ctx3d.translate(isLeftGarment ? 98 : -98, -56);
        ctx3d.rotate(isLeftGarment ? 0.65 : -0.65);
        ctx3d.drawImage(cleanCanvas, -14, -14, 28, 28 / aspect);
        ctx3d.restore();
      }
      ctx3d.restore();

      // Subtle fabric drape gradient
      const fold = ctx3d.createLinearGradient(-110, 0, 110, 0);
      fold.addColorStop(0, 'rgba(0,0,0,0.16)');
      fold.addColorStop(0.3, 'rgba(255,255,255,0.08)');
      fold.addColorStop(0.5, 'rgba(0,0,0,0.04)');
      fold.addColorStop(0.75, 'rgba(255,255,255,0.06)');
      fold.addColorStop(1, 'rgba(0,0,0,0.18)');
      ctx3d.fillStyle = fold;
      ctx3d.fill();
    } else {
      // Dedicated Side / Sleeve Profile View (Left or Right Sleeve close-up)
      const viewingRightSleeve = normDeg > 0; // +90 = right sleeve, -90 = left sleeve
      ctx3d.fillStyle = shirtColor;
      ctx3d.strokeStyle = 'rgba(0,0,0,0.28)';
      ctx3d.lineWidth = 2;

      // Side torso
      ctx3d.beginPath();
      ctx3d.roundRect(-52, -102, 104, 210, 18);
      ctx3d.fill();
      ctx3d.stroke();

      // Prominent Sleeve facing camera
      ctx3d.fillStyle = shirtColor;
      ctx3d.beginPath();
      ctx3d.moveTo(-36, -94);
      ctx3d.lineTo(36, -94);
      ctx3d.lineTo(48, -8);
      ctx3d.lineTo(-48, -8);
      ctx3d.closePath();
      ctx3d.fill();
      ctx3d.stroke();

      const matchSleeve =
        (viewingRightSleeve && shirtZone === 'right_sleeve') ||
        (!viewingRightSleeve && shirtZone === 'left_sleeve');

      if (matchSleeve) {
        ctx3d.save();
        ctx3d.globalCompositeOperation = 'multiply';
        const aspect = cleanCanvas.width / Math.max(1, cleanCanvas.height);
        const pw = 56;
        const ph = Math.min(62, pw / aspect);
        ctx3d.drawImage(cleanCanvas, -pw / 2, -74, pw, ph);
        ctx3d.restore();
      }

      ctx3d.fillStyle = 'rgba(255,255,255,0.75)';
      ctx3d.font = '600 11px system-ui, sans-serif';
      ctx3d.textAlign = 'center';
      ctx3d.fillText(viewingRightSleeve ? 'Right Sleeve View' : 'Left Sleeve View', 0, 126);
    }

    ctx3d.restore();
  }

  function draw3DGlassBlock(W, H) {
    const cx = W / 2, cy = H * 0.5;
    const aspect = currentBlank.w / Math.max(1, currentBlank.h);
    const bw = aspect >= 1 ? 185 : 145 * aspect;
    const bh = aspect >= 1 ? 185 / aspect : 185;
    const scaleX = Math.max(0.25, Math.abs(Math.cos((rotY * Math.PI) / 180)));
    const depth = 22 * Math.sin((rotY * Math.PI) / 180);

    ctx3d.save();
    ctx3d.translate(cx, cy);

    // Crystal side bevel
    ctx3d.fillStyle = 'rgba(186, 230, 253, 0.45)';
    ctx3d.fillRect((-bw * scaleX) / 2 + depth, -bh / 2 - 6, bw * scaleX, bh);

    // Artwork inside glass
    ctx3d.save();
    ctx3d.scale(scaleX, 1);
    buildShapePath(ctx3d, -bw / 2, -bh / 2, bw, bh, currentBlank.shape);
    ctx3d.clip();
    ctx3d.drawImage(cleanCanvas, -bw / 2, -bh / 2, bw, bh);
    const gloss = ctx3d.createLinearGradient(-bw / 2, -bh / 2, bw / 2, bh / 2);
    gloss.addColorStop(0, 'rgba(255,255,255,0.38)');
    gloss.addColorStop(0.45, 'rgba(255,255,255,0.04)');
    gloss.addColorStop(1, 'rgba(56,189,248,0.22)');
    ctx3d.fillStyle = gloss;
    ctx3d.fillRect(-bw / 2, -bh / 2, bw, bh);
    ctx3d.restore();

    ctx3d.strokeStyle = 'rgba(224,242,254,0.85)';
    ctx3d.lineWidth = 3;
    ctx3d.save();
    ctx3d.scale(scaleX, 1);
    buildShapePath(ctx3d, -bw / 2, -bh / 2, bw, bh, currentBlank.shape);
    ctx3d.stroke();
    ctx3d.restore();
    ctx3d.restore();
  }

  function draw3DSlate(W, H) {
    const cx = W / 2, cy = H * 0.5;
    const aspect = currentBlank.w / Math.max(1, currentBlank.h);
    const bw = aspect >= 1 ? 190 : 190 * aspect;
    const bh = aspect >= 1 ? 190 / aspect : 190;
    const scaleX = Math.max(0.25, Math.abs(Math.cos((rotY * Math.PI) / 180)));

    ctx3d.save();
    ctx3d.translate(cx, cy);
    ctx3d.scale(scaleX, 1);

    // Chiseled dark slate bevel
    ctx3d.fillStyle = '#1e293b';
    buildShapePath(ctx3d, -bw / 2 - 7, -bh / 2 - 7, bw + 14, bh + 14, currentBlank.shape);
    ctx3d.fill();
    ctx3d.strokeStyle = '#0f172a';
    ctx3d.lineWidth = 4;
    ctx3d.stroke();

    ctx3d.save();
    buildShapePath(ctx3d, -bw / 2, -bh / 2, bw, bh, currentBlank.shape);
    ctx3d.clip();
    ctx3d.drawImage(cleanCanvas, -bw / 2, -bh / 2, bw, bh);
    ctx3d.restore();

    // Black display feet
    ctx3d.fillStyle = '#090d16';
    ctx3d.fillRect(-bw * 0.32, bh / 2 - 2, 16, 16);
    ctx3d.fillRect(bw * 0.32 - 16, bh / 2 - 2, 16, 16);
    ctx3d.restore();
  }

  function draw3DFlatBlank(W, H) {
    const cx = W / 2, cy = H * 0.5;
    const aspect = currentBlank.w / Math.max(1, currentBlank.h);
    const maxDim = 195;
    const bw = aspect >= 1 ? maxDim : maxDim * aspect;
    const bh = aspect >= 1 ? maxDim / aspect : maxDim;
    const cosY = Math.cos((rotY * Math.PI) / 180);
    const scaleX = Math.max(0.18, Math.abs(cosY));

    ctx3d.save();
    ctx3d.translate(cx, cy);
    ctx3d.scale(scaleX, 1);

    ctx3d.fillStyle = '#cbd5e1';
    buildShapePath(ctx3d, -bw / 2 - 3, -bh / 2 - 3, bw + 6, bh + 6, currentBlank.shape);
    ctx3d.fill();

    ctx3d.save();
    buildShapePath(ctx3d, -bw / 2, -bh / 2, bw, bh, currentBlank.shape);
    ctx3d.clip();
    if (cosY >= 0) {
      ctx3d.drawImage(cleanCanvas, -bw / 2, -bh / 2, bw, bh);
    } else {
      ctx3d.fillStyle = currentBlank.type3d === 'coaster' ? '#78350f' : '#94a3b8';
      ctx3d.fillRect(-bw / 2, -bh / 2, bw, bh);
    }
    ctx3d.restore();
    ctx3d.restore();
  }

  // ================= STEP 2: SHEET IMPOSITION & PRINT EXPORT =================
  function computeSheetLayout() {
    const paperKey = document.getElementById('paperSelect')?.value || 'A4';
    const orient = document.getElementById('paperOrient')?.value || 'portrait';
    const gapMm = Number(document.getElementById('sheetGap')?.value ?? 4);
    const marginMm = 6;
    const p = PAPERS[paperKey] || PAPERS.A4;
    const pw = orient === 'landscape' ? p.h : p.w;
    const ph = orient === 'landscape' ? p.w : p.h;

    const itemW = currentBlank.w + currentBlank.bleed * 2;
    const itemH = currentBlank.h + currentBlank.bleed * 2;
    const cols = Math.max(1, Math.floor((pw - marginMm * 2 + gapMm) / (itemW + gapMm)));
    const rows = Math.max(1, Math.floor((ph - marginMm * 2 + gapMm) / (itemH + gapMm)));
    const maxFit = cols * rows;

    return { pw, ph, itemW, itemH, gapMm, marginMm, cols, rows, maxFit };
  }

  function renderSheet() {
    if (!sheetCanvas || !ctxSheet) return;
    const lay = computeSheetLayout();
    const copyInp = document.getElementById('copyCount');
    const autoChk = document.getElementById('autoMaxCopies');
    if (autoChk && autoChk.checked && copyInp) {
      copyInp.value = lay.maxFit;
    }
    const copies = Math.min(lay.maxFit, Math.max(1, Number(copyInp?.value || 1)));
    const mirror = !!document.getElementById('mirrorToggle')?.checked;
    const cropMarks = !!document.getElementById('cropMarksToggle')?.checked;

    sheetCanvas.width = mm2px(lay.pw);
    sheetCanvas.height = mm2px(lay.ph);

    ctxSheet.fillStyle = '#ffffff';
    ctxSheet.fillRect(0, 0, sheetCanvas.width, sheetCanvas.height);

    const iwPx = mm2px(lay.itemW);
    const ihPx = mm2px(lay.itemH);
    const gapPx = mm2px(lay.gapMm);

    const usedCols = Math.min(lay.cols, copies);
    const usedRows = Math.ceil(copies / lay.cols);
    const gridW = usedCols * iwPx + (usedCols - 1) * gapPx;
    const gridH = usedRows * ihPx + (usedRows - 1) * gapPx;
    const startX = Math.max(mm2px(lay.marginMm), Math.round((sheetCanvas.width - gridW) / 2));
    const startY = Math.max(mm2px(lay.marginMm), Math.round((sheetCanvas.height - gridH) / 2));

    let drawn = 0;
    for (let r = 0; r < lay.rows && drawn < copies; r++) {
      for (let c = 0; c < lay.cols && drawn < copies; c++) {
        const x = startX + c * (iwPx + gapPx);
        const y = startY + r * (ihPx + gapPx);

        ctxSheet.save();
        if (mirror) {
          ctxSheet.translate(x + iwPx, y);
          ctxSheet.scale(-1, 1);
          ctxSheet.drawImage(cleanCanvas, 0, 0, iwPx, ihPx);
        } else {
          ctxSheet.drawImage(cleanCanvas, x, y, iwPx, ihPx);
        }
        ctxSheet.restore();

        if (cropMarks) {
          drawCropMarks(ctxSheet, x, y, iwPx, ihPx, mm2px(currentBlank.bleed));
        }
        drawn++;
      }
    }

    const fitInfo = document.getElementById('sheetFitInfo');
    if (fitInfo) {
      const fits = lay.itemW <= lay.pw && lay.itemH <= lay.ph;
      fitInfo.innerHTML = fits
        ? `Fits up to <strong>${lay.maxFit}</strong> per sheet (${lay.cols} × ${lay.rows}) • Printing <strong>${drawn}</strong> • Mirror: <strong>${mirror ? 'ON' : 'OFF'}</strong>`
        : `<span style="color:#f87171;">⚠️ Blank (${lay.itemW}×${lay.itemH}mm) exceeds ${lay.pw}×${lay.ph}mm sheet — switch to A3 or Landscape!</span>`;
    }
  }

  function drawCropMarks(c, x, y, w, h, bleedPx) {
    const tx = x + bleedPx;
    const ty = y + bleedPx;
    const tw = w - bleedPx * 2;
    const th = h - bleedPx * 2;
    const len = mm2px(4);
    c.save();
    c.strokeStyle = '#0f172a';
    c.lineWidth = 2;
    c.beginPath();
    // Top-left
    c.moveTo(tx - len, ty); c.lineTo(tx + len * 0.4, ty);
    c.moveTo(tx, ty - len); c.lineTo(tx, ty + len * 0.4);
    // Top-right
    c.moveTo(tx + tw - len * 0.4, ty); c.lineTo(tx + tw + len, ty);
    c.moveTo(tx + tw, ty - len); c.lineTo(tx + tw, ty + len * 0.4);
    // Bottom-left
    c.moveTo(tx - len, ty + th); c.lineTo(tx + len * 0.4, ty + th);
    c.moveTo(tx, ty + th - len * 0.4); c.lineTo(tx, ty + th + len);
    // Bottom-right
    c.moveTo(tx + tw - len * 0.4, ty + th); c.lineTo(tx + tw + len, ty + th);
    c.moveTo(tx + tw, ty + th - len * 0.4); c.lineTo(tx + tw, ty + th + len);
    c.stroke();
    c.restore();
  }

  function exportPNG() {
    renderSheet();
    const a = document.createElement('a');
    const mir = document.getElementById('mirrorToggle')?.checked ? 'MIRRORED' : 'UNMIRRORED';
    a.download = `${currentBlank.id}_${mir}_300DPI.png`;
    a.href = sheetCanvas.toDataURL('image/png');
    a.click();
  }

  function exportPDF() {
    renderSheet();
    const lay = computeSheetLayout();
    const jspdfNS = window.jspdf;
    if (!jspdfNS || !jspdfNS.jsPDF) {
      alert('jsPDF library is still loading — please check internet connection or use Export 300 DPI PNG.');
      return;
    }
    const orient = lay.pw > lay.ph ? 'l' : 'p';
    const pdf = new jspdfNS.jsPDF({ orientation: orient, unit: 'mm', format: [lay.pw, lay.ph] });
    const imgData = sheetCanvas.toDataURL('image/jpeg', 0.98);
    pdf.addImage(imgData, 'JPEG', 0, 0, lay.pw, lay.ph);
    const mir = document.getElementById('mirrorToggle')?.checked ? 'MIRRORED' : 'UNMIRRORED';
    pdf.save(`${currentBlank.id}_${lay.pw}x${lay.ph}mm_${mir}_100pct.pdf`);
  }

  // ================= LAYER & UI SYNC =================
  function renderLayerList() {
    const list = document.getElementById('layerList');
    if (!list) return;
    list.innerHTML = '';
    [...layers].reverse().forEach(l => {
      const div = document.createElement('div');
      div.className = 'layer-item' + (l.id === selectedId ? ' active' : '');
      const label = l.type === 'image' ? `🖼️ Photo (${l.name || 'Image'})` : `🔤 "${String(l.text).slice(0, 18)}"`;
      div.innerHTML = `
        <span>${label}</span>
        <span style="display:flex;gap:4px;">
          <button type="button" class="btn btn-xs" data-act="up" data-id="${l.id}">↑</button>
          <button type="button" class="btn btn-xs" data-act="dn" data-id="${l.id}">↓</button>
          <button type="button" class="btn-danger btn-xs" data-act="del" data-id="${l.id}">✕</button>
        </span>`;
      div.addEventListener('click', e => {
        const btn = e.target.closest('button');
        if (btn) {
          e.stopPropagation();
          const act = btn.dataset.act;
          const idx = layers.findIndex(x => x.id === l.id);
          if (act === 'del') {
            layers.splice(idx, 1);
            if (selectedId === l.id) selectedId = layers.length ? layers[layers.length - 1].id : null;
          } else if (act === 'up' && idx < layers.length - 1) {
            [layers[idx], layers[idx + 1]] = [layers[idx + 1], layers[idx]];
          } else if (act === 'dn' && idx > 0) {
            [layers[idx], layers[idx - 1]] = [layers[idx - 1], layers[idx]];
          }
          syncInspector();
          renderAll();
          return;
        }
        selectedId = l.id;
        syncInspector();
        renderAll();
      });
      list.appendChild(div);
    });
  }

  function syncInspector() {
    const sel = layers.find(x => x.id === selectedId);
    const imgBox = document.getElementById('imgControls');
    const txtBox = document.getElementById('txtControls');

    if (!sel) {
      imgBox?.classList.add('hidden');
      txtBox?.classList.add('hidden');
      return;
    }

    if (sel.type === 'image') {
      imgBox?.classList.remove('hidden');
      txtBox?.classList.add('hidden');
      const pct = Math.round(sel.scale * 100);
      document.getElementById('imgScale').value = pct;
      document.getElementById('imgScaleVal').textContent = pct;
      document.getElementById('imgRot').value = sel.rotation || 0;
      document.getElementById('imgRotVal').textContent = Math.round(sel.rotation || 0);
      document.getElementById('imgFeather').value = sel.feather || 0;
      document.getElementById('imgFeatherVal').textContent = sel.feather || 0;
      updateDpiBadge(sel);
    } else {
      txtBox?.classList.remove('hidden');
      imgBox?.classList.add('hidden');
      document.getElementById('txtValue').value = sel.text;
      document.getElementById('txtFont').value = sel.font;
      document.getElementById('txtSize').value = sel.sizeMm;
      document.getElementById('txtSizeVal').textContent = sel.sizeMm;
      document.getElementById('txtRot').value = sel.rotation || 0;
      document.getElementById('txtRotVal').textContent = Math.round(sel.rotation || 0);
      document.getElementById('txtCurve').value = sel.curve || 0;
      document.getElementById('txtCurveVal').textContent = sel.curve || 0;
      document.getElementById('txtSpace').value = sel.letterSpacing || 0;
      document.getElementById('txtSpaceVal').textContent = sel.letterSpacing || 0;
      document.getElementById('txtColor').value = sel.color;
      document.getElementById('txtStrokeColor').value = sel.strokeColor;
      document.getElementById('txtStroke').value = sel.strokeWidth;
      document.getElementById('txtStrokeVal').textContent = sel.strokeWidth;
      document.getElementById('txtBold').checked = !!sel.bold;
      document.getElementById('txtShadow').checked = !!sel.shadow;
    }
  }

  function updateDpiBadge(imgLayer) {
    const badge = document.getElementById('dpiBadge');
    if (!badge || !imgLayer.img) return;
    const effDpi = Math.round(DPI / Math.max(0.05, imgLayer.scale));
    if (effDpi >= 240) {
      badge.className = 'dpi-ok';
      badge.textContent = `✓ Sharp Print Quality (~${effDpi} Effective DPI)`;
    } else {
      badge.className = 'dpi-low';
      badge.textContent = `⚠️ Low Resolution (~${effDpi} DPI — reduce scale or upload larger photo)`;
    }
  }

  function renderAll() {
    drawArtworkTo(cleanCtx, false);
    drawArtworkTo(ctx, true);
    render3D();
    renderLayerList();
    if (!document.getElementById('step2Panel')?.classList.contains('hidden')) {
      renderSheet();
    }
  }

  // ================= INTERACTIVE EVENTS =================
  function bindEvents() {
    blankSel?.addEventListener('change', () => {
      if (blankSel.value === 'custom') {
        document.getElementById('customDimsBar')?.classList.remove('hidden');
        applyCustomDims();
      } else {
        document.getElementById('customDimsBar')?.classList.add('hidden');
        const found = blanks.find(b => b.id === blankSel.value);
        if (found) {
          currentBlank = found;
          applyBlankSettings();
        }
      }
    });

    document.getElementById('applyCustBtn')?.addEventListener('click', applyCustomDims);

    // Step switching
    const t1 = document.getElementById('tabStep1');
    const t2 = document.getElementById('tabStep2');
    const p1 = document.getElementById('step1Panel');
    const p2 = document.getElementById('step2Panel');

    function showStep(n) {
      if (n === 1) {
        t1?.classList.add('active'); t2?.classList.remove('active');
        p1?.classList.remove('hidden'); p2?.classList.add('hidden');
      } else {
        t2?.classList.add('active'); t1?.classList.remove('active');
        p2?.classList.remove('hidden'); p1?.classList.add('hidden');
        renderSheet();
      }
    }
    t1?.addEventListener('click', () => showStep(1));
    t2?.addEventListener('click', () => showStep(2));
    document.getElementById('goStep2Btn')?.addEventListener('click', () => showStep(2));
    document.getElementById('backStep1Btn')?.addEventListener('click', () => showStep(1));

    // Background & Guides
    document.getElementById('bgColorPicker')?.addEventListener('input', e => {
      bgColor = e.target.value;
      bgTransparent = false;
      const chk = document.getElementById('bgTransparentChk');
      if (chk) chk.checked = false;
      renderAll();
    });
    document.getElementById('bgTransparentChk')?.addEventListener('change', e => {
      bgTransparent = e.target.checked;
      renderAll();
    });
    document.getElementById('guidesChk')?.addEventListener('change', e => {
      showGuides = e.target.checked;
      renderAll();
    });
    document.getElementById('substrateProfile')?.addEventListener('change', renderAll);

    // Image upload & controls
    document.getElementById('imgUpload')?.addEventListener('change', e => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        const img = new Image();
        img.onload = () => {
          const fitScale = Math.min(editCanvas.width / img.width, editCanvas.height / img.height);
          const lyr = {
            id: uid(), type: 'image', name: file.name.slice(0, 14),
            img, x: editCanvas.width / 2, y: editCanvas.height / 2,
            scale: Number(fitScale.toFixed(2)), rotation: 0, feather: 0, opacity: 1
          };
          layers.push(lyr);
          selectedId = lyr.id;
          syncInspector();
          renderAll();
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    });

    document.getElementById('imgScale')?.addEventListener('input', e => {
      const sel = layers.find(x => x.id === selectedId && x.type === 'image');
      if (!sel) return;
      sel.scale = Number(e.target.value) / 100;
      document.getElementById('imgScaleVal').textContent = e.target.value;
      updateDpiBadge(sel);
      renderAll();
    });

    document.getElementById('imgRot')?.addEventListener('input', e => {
      const sel = layers.find(x => x.id === selectedId && x.type === 'image');
      if (!sel) return;
      sel.rotation = Number(e.target.value);
      document.getElementById('imgRotVal').textContent = e.target.value;
      renderAll();
    });

    document.querySelectorAll('[data-rotimg]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sel = layers.find(x => x.id === selectedId && x.type === 'image');
        if (!sel) return;
        const v = Number(btn.dataset.rotimg);
        sel.rotation = v === 0 ? 0 : ((sel.rotation || 0) + v);
        if (sel.rotation > 180) sel.rotation -= 360;
        if (sel.rotation < -180) sel.rotation += 360;
        syncInspector();
        renderAll();
      });
    });

    document.getElementById('fitBleedBtn')?.addEventListener('click', () => {
      const sel = layers.find(x => x.id === selectedId && x.type === 'image');
      if (!sel) return;
      sel.scale = Math.max(editCanvas.width / sel.img.width, editCanvas.height / sel.img.height);
      sel.x = editCanvas.width / 2;
      sel.y = editCanvas.height / 2;
      syncInspector();
      renderAll();
    });

    document.getElementById('fitSafeBtn')?.addEventListener('click', () => {
      const sel = layers.find(x => x.id === selectedId && x.type === 'image');
      if (!sel) return;
      const sw = mm2px(currentBlank.w - currentBlank.safe * 2);
      const sh = mm2px(currentBlank.h - currentBlank.safe * 2);
      sel.scale = Math.min(sw / sel.img.width, sh / sel.img.height);
      sel.x = editCanvas.width / 2;
      sel.y = editCanvas.height / 2;
      syncInspector();
      renderAll();
    });

    document.getElementById('imgFeather')?.addEventListener('input', e => {
      const sel = layers.find(x => x.id === selectedId && x.type === 'image');
      if (!sel) return;
      sel.feather = Number(e.target.value);
      document.getElementById('imgFeatherVal').textContent = e.target.value;
      renderAll();
    });

    // Text creation & controls
    document.getElementById('addTextBtn')?.addEventListener('click', () => {
      const defaultMm = Math.max(8, Math.min(24, Math.round(currentBlank.h * 0.12)));
      const lyr = {
        id: uid(), type: 'text', text: 'Your Custom Text',
        font: 'Cinzel', sizeMm: defaultMm, rotation: 0, curve: 0,
        letterSpacing: 0, color: '#111827', strokeColor: '#ffffff',
        strokeWidth: 0, bold: true, shadow: false,
        x: editCanvas.width / 2, y: editCanvas.height / 2
      };
      layers.push(lyr);
      selectedId = lyr.id;
      syncInspector();
      renderAll();
    });

    const bindTxt = (id, prop, xform = v => v, valSpan = null) => {
      document.getElementById(id)?.addEventListener('input', e => {
        const sel = layers.find(x => x.id === selectedId && x.type === 'text');
        if (!sel) return;
        const val = xform(e.target.type === 'checkbox' ? e.target.checked : e.target.value);
        sel[prop] = val;
        if (valSpan) document.getElementById(valSpan).textContent = val;
        renderAll();
      });
    };

    bindTxt('txtValue', 'text');
    bindTxt('txtFont', 'font', v => {
      document.fonts?.load(`700 48px "${v}"`).then(() => renderAll());
      return v;
    });
    bindTxt('txtSize', 'sizeMm', Number, 'txtSizeVal');
    bindTxt('txtRot', 'rotation', Number, 'txtRotVal');
    bindTxt('txtCurve', 'curve', Number, 'txtCurveVal');
    bindTxt('txtSpace', 'letterSpacing', Number, 'txtSpaceVal');
    bindTxt('txtColor', 'color');
    bindTxt('txtStrokeColor', 'strokeColor');
    bindTxt('txtStroke', 'strokeWidth', Number, 'txtStrokeVal');
    bindTxt('txtBold', 'bold');
    bindTxt('txtShadow', 'shadow');

    document.querySelectorAll('[data-rottxt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sel = layers.find(x => x.id === selectedId && x.type === 'text');
        if (!sel) return;
        sel.rotation = Number(btn.dataset.rottxt);
        syncInspector();
        renderAll();
      });
    });

    // Alignment
    document.getElementById('centerHBtn')?.addEventListener('click', () => {
      const sel = layers.find(x => x.id === selectedId);
      if (sel) { sel.x = editCanvas.width / 2; renderAll(); }
    });
    document.getElementById('centerVBtn')?.addEventListener('click', () => {
      const sel = layers.find(x => x.id === selectedId);
      if (sel) { sel.y = editCanvas.height / 2; renderAll(); }
    });

    // Canvas Dragging
    const getCanvasPt = e => {
      const r = editCanvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: ((clientX - r.left) / r.width) * editCanvas.width,
        y: ((clientY - r.top) / r.height) * editCanvas.height
      };
    };

    const onDown = e => {
      const pt = getCanvasPt(e);
      for (let i = layers.length - 1; i >= 0; i--) {
        const l = layers[i];
        const box = getLayerBox(l);
        const dx = pt.x - l.x;
        const dy = pt.y - l.y;
        const rad = (-(l.rotation || 0) * Math.PI) / 180;
        const rx = dx * Math.cos(rad) - dy * Math.sin(rad);
        const ry = dx * Math.sin(rad) + dy * Math.cos(rad);
        if (Math.abs(rx) <= box.w / 2 + 24 && Math.abs(ry) <= box.h / 2 + 24) {
          selectedId = l.id;
          dragState = { id: l.id, ox: pt.x - l.x, oy: pt.y - l.y };
          syncInspector();
          renderAll();
          e.preventDefault();
          return;
        }
      }
      selectedId = null;
      syncInspector();
      renderAll();
    };

    const onMove = e => {
      if (!dragState) return;
      const l = layers.find(x => x.id === dragState.id);
      if (!l) return;
      const pt = getCanvasPt(e);
      l.x = pt.x - dragState.ox;
      l.y = pt.y - dragState.oy;
      renderAll();
      e.preventDefault();
    };

    const onUp = () => { dragState = null; };

    editCanvas.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    editCanvas.addEventListener('touchstart', onDown, { passive: false });
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onUp);

    // 3D Controls
    document.getElementById('rot3dSlider')?.addEventListener('input', e => {
      autoSpin = false;
      rotY = Number(e.target.value);
      document.getElementById('rot3dVal').textContent = rotY;
      render3D();
    });

    document.getElementById('spinBtn')?.addEventListener('click', () => {
      autoSpin = !autoSpin;
    });

    preview3d?.addEventListener('mousedown', e => {
      autoSpin = false;
      drag3d = { startX: e.clientX, startRot: rotY };
    });
    window.addEventListener('mousemove', e => {
      if (!drag3d) return;
      rotY = drag3d.startRot + (e.clientX - drag3d.startX) * 0.9;
      updateRotSlider();
      render3D();
    });
    window.addEventListener('mouseup', () => { drag3d = null; });

    // T-Shirt Placement & Swatches
    document.getElementById('shirtZoneSelect')?.addEventListener('change', e => {
      shirtZone = e.target.value;
      jumpCameraForZone(shirtZone);
      render3D();
    });

    document.querySelectorAll('[data-cam]').forEach(btn => {
      btn.addEventListener('click', () => {
        jumpCameraForZone(btn.dataset.cam);
        render3D();
      });
    });

    document.querySelectorAll('#shirtSwatches .swatch').forEach(sw => {
      sw.addEventListener('click', () => {
        document.querySelectorAll('#shirtSwatches .swatch').forEach(s => s.classList.remove('active'));
        sw.classList.add('active');
        shirtColor = sw.dataset.col;
        render3D();
      });
    });

    // Step 2 Sheet controls
    ['paperSelect', 'paperOrient', 'copyCount', 'sheetGap', 'mirrorToggle', 'cropMarksToggle', 'autoMaxCopies'].forEach(id => {
      document.getElementById(id)?.addEventListener('input', e => {
        if (id === 'copyCount') {
          const ac = document.getElementById('autoMaxCopies');
          if (ac) ac.checked = false;
        }
        renderSheet();
      });
      document.getElementById(id)?.addEventListener('change', renderSheet);
    });

    document.getElementById('exportPngBtn')?.addEventListener('click', exportPNG);
    document.getElementById('exportPdfBtn')?.addEventListener('click', exportPDF);
  }

  function applyCustomDims() {
    const w = Math.max(15, Number(document.getElementById('custW')?.value) || 180);
    const h = Math.max(15, Number(document.getElementById('custH')?.value) || 130);
    const bl = Math.max(0, Number(document.getElementById('custBleed')?.value) ?? 5);
    currentBlank = {
      id: 'custom', group: 'custom', name: `Custom Blank (${w}×${h}mm)`,
      w, h, bleed: bl, safe: Math.max(4, bl + 3),
      shape: 'rect', type3d: 'metal', mirror: true,
      temp: '190°C', time: '60s', pressure: 'Medium', profile: 'mug',
      tip: 'Verify mirror & coating side on your supplier blank before pressing.'
    };
    applyBlankSettings();
  }

  function tick() {
    if (autoSpin) {
      rotY = (rotY + 0.8) % 360;
      updateRotSlider();
      render3D();
    }
    requestAnimationFrame(tick);
  }

  // Boot
  populateBlankDropdown();
  populateFontSelect();
  bindEvents();
  parseQueryBlank();
  requestAnimationFrame(tick);
})();
