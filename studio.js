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
  let currentBlank = blanks[0];
  let bgColor = '#ffffff';
  let bgTransparent = false;
  let showGuides = true;

  let layers = [];
  let selectedId = null;
  let dragState = null;

  // 3D state
  let rotY = 0;
  let rotX = 12;
  let autoSpin = false;
  let shirtColor = '#f8fafc';
  let shirtZone = 'front';
  let animId = null;

  // Elements
  const blankSel = document.getElementById('blankSelect');
  const editCanvas = document.getElementById('designCanvas');
  const ctx = editCanvas.getContext('2d');
  const preview3d = document.getElementById('preview3dCanvas');
  const ctx3d = preview3d.getContext('2d');
  const sheetCanvas = document.getElementById('sheetCanvas');
  const ctxSheet = sheetCanvas.getContext('2d');

  // Offscreen clean print canvas (no guides)
  const cleanCanvas = document.createElement('canvas');
  const cleanCtx = cleanCanvas.getContext('2d');

  function uid() {
    return 'lyr_' + Math.random().toString(36).slice(2, 9);
  }

  function populateBlankDropdown() {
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
      blankSel.appendChild(og);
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
      blankSel.value = 'custom';
      document.getElementById('customDimsBar').classList.remove('hidden');
      document.getElementById('custW').value = w;
      document.getElementById('custH').value = h;
      document.getElementById('custBleed').value = bl;
    } else if (bid) {
      const found = blanks.find(b => b.id === bid);
      if (found) {
        currentBlank = found;
        blankSel.value = found.id;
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

    // Recipe banner
    document.getElementById('recipeInfo').innerHTML =
      `<strong>${currentBlank.name}</strong> • Cut: ${totalWmm}×${totalHmm}mm (Trim ${currentBlank.w}×${currentBlank.h}mm) • ` +
      `<span class="badge-temp">${currentBlank.temp} @ ${currentBlank.time} (${currentBlank.pressure})</span> • ` +
      `Mirror: <strong>${currentBlank.mirror ? 'YES' : 'NO (Back-coated)'}</strong>`;
    document.getElementById('recipeTip').textContent = '💡 ' + currentBlank.tip;

    // T-shirt bar visibility & auto camera jump
    const shirtBar = document.getElementById('tshirt3dBar');
    if (currentBlank.type3d === 'tshirt') {
      shirtBar.classList.remove('hidden');
      shirtZone = currentBlank.shirtZone || 'front';
      document.getElementById('shirtZoneSelect').value = shirtZone;
      jumpCameraForZone(shirtZone);
      if (currentBlank.profile === 'fabric') {
        bgTransparent = true;
        document.getElementById('bgTransparentChk').checked = true;
      }
    } else {
      shirtBar.classList.add('hidden');
      rotY = 0;
    }

    renderAll();
  }

  function jumpCameraForZone(zone) {
    autoSpin = false;
    if (zone === 'front' || zone === 'pocket') rotY = 0;
    else if (zone === 'back') rotY = 180;
    else if (zone === 'left_sleeve') rotY = -90;
    else if (zone === 'right_sleeve') rotY = 90;
  }

  // Shape path helper
  function buildShapePath(c, x, y, w, h, shape) {
    c.beginPath();
    if (shape === 'circle') {
      c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else if (shape === 'rounded') {
      const r = Math.min(w, h) * 0.1;
      c.roundRect(x, y, w, h, r);
    } else if (shape === 'arch') {
      const r = w / 2;
      c.moveTo(x, y + h);
      c.lineTo(x, y + r);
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

  // Substrate Color Boost filter string
  function getBoostFilter() {
    const prof = document.getElementById('substrateProfile').value;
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
    if (!includeGuides) {
      targetCtx.filter = getBoostFilter();
    }

    if (!bgTransparent) {
      targetCtx.fillStyle = bgColor;
      targetCtx.fillRect(0, 0, W, H);
    } else if (includeGuides) {
      // subtle checkerboard for editor only
      const sq = 40;
      for (let py = 0; py < H; py += sq) {
        for (let px = 0; px < W; px += sq) {
          targetCtx.fillStyle = ((px / sq + py / sq) % 2 === 0) ? '#f1f5f9' : '#cbd5e1';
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

      // Dim outside trim slightly
      targetCtx.save();
      targetCtx.strokeStyle = '#ef4444';
      targetCtx.lineWidth = Math.max(3, W * 0.003);
      targetCtx.setLineDash([18, 12]);
      buildShapePath(targetCtx, bleedPx, bleedPx, trimW, trimH, currentBlank.shape);
      targetCtx.stroke();

      targetCtx.strokeStyle = '#22c55e';
      targetCtx.lineWidth = Math.max(2, W * 0.0022);
      targetCtx.setLineDash([10, 10]);
      if (safeW > 10 && safeH > 10) {
        buildShapePath(targetCtx, safePx, safePx, safeW, safeH, currentBlank.shape);
        targetCtx.stroke();
      }

      // Spine guide for notebook wrap
      if (currentBlank.id === 'notebook_wrap') {
        const spineW = mm2px(15);
        targetCtx.strokeStyle = '#38bdf8';
        targetCtx.setLineDash([12, 8]);
        targetCtx.strokeRect(W / 2 - spineW / 2, bleedPx, spineW, trimH);
      }
      targetCtx.restore();

      // Selected highlight box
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
    const inner = r * Math.max(0.1, 1 - featherPct / 100);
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
        const y = startY + idx * lineH;
        drawSpacedString(c, line, 0, y, spacingPx, l);
      });
    } else {
      // Curved / Arched text
      const str = lines.join(' ');
      const radius = Math.max(pxSize * 1.6, (110 - Math.abs(curve)) * (pxSize * 0.14) + pxSize * 1.5);
      const chars = [...str];
      const widths = chars.map(ch => c.measureText(ch).width + spacingPx);
      const totalW = widths.reduce((a, b) => a + b, 0) - spacingPx;

      if (curve > 0) {
        // Smile / Top arch
        let angle = -totalW / (2 * radius);
        c.save();
        c.translate(0, radius);
        chars.forEach((ch, i) => {
          const cw = widths[i];
          const half = (cw - spacingPx) / (2 * radius);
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
        // Bottom arch (upwards smile)
        let angle = totalW / (2 * radius);
        c.save();
        c.translate(0, -radius);
        chars.forEach((ch, i) => {
          const cw = widths[i];
          const half = (cw - spacingPx) / (2 * radius);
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
      const w = widths[i];
      paintGlyph(c, ch, x + w / 2, cy, pxSize, l);
      x += w + spacingPx;
    });
  }

  function paintGlyph(c, txt, x, y, pxSize, l) {
    if (l.strokeWidth > 0) {
      c.lineJoin = 'round';
      c.lineWidth = l.strokeWidth * (pxSize * 0.04);
      c.strokeStyle = l.strokeColor || '#000000';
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
    return { w: maxW + pxSize, h: lines.length * pxSize * 1.3 + (Math.abs(l.curve || 0) * 3) };
  }

  // ================= 3D MOCKUP ENGINE =================
  function render3D() {
    const W = preview3d.width;
    const H = preview3d.height;
    ctx3d.clearRect(0, 0, W, H);

    // Studio backdrop
    const bg = ctx3d.createRadialGradient(W / 2, H * 0.42, 20, W / 2, H / 2, W * 0.65);
    bg.addColorStop(0, '#334155');
    bg.addColorStop(1, '#0f172a');
    ctx3d.fillStyle = bg;
    ctx3d.fillRect(0, 0, W, H);

    // Floor shadow
    ctx3d.fillStyle = 'rgba(0,0,0,0.38)';
    ctx3d.beginPath();
    ctx3d.ellipse(W / 2, H * 0.86, W * 0.28, 16, 0, 0, Math.PI * 2);
    ctx3d.fill();

    const t = currentBlank.type3d;
    if (t === 'tshirt') {
      draw3DTShirt(W, H);
    } else if (t === 'mug' || t === 'tumbler' || t === 'bottle') {
      draw3DCylinder(W, H, t);
    } else if (t === 'glass') {
      draw3DGlassBlock(W, H);
    } else if (t === 'slate') {
      draw3DSlate(W, H);
    } else {
      draw3DFlatBlank(W, H);
    }
  }

  function draw3DCylinder(W, H, kind) {
    const cylW = kind === 'tumbler' ? 120 : kind === 'bottle' ? 110 : 165;
    const cylH = kind === 'tumbler' ? 235 : kind === 'bottle' ? 225 : 195;
    const cx = W / 2;
    const cy = H * 0.48;
    const left = cx - cylW / 2;
    const top = cy - cylH / 2;

    // Handle for mug
    const rad = (rotY * Math.PI) / 180;
    const handleX = cx + Math.cos(rad) * (cylW * 0.56);
    if (kind === 'mug') {
      ctx3d.save();
      ctx3d.strokeStyle = '#e2e8f0';
      ctx3d.lineWidth = 18;
      ctx3d.beginPath();
      ctx3d.arc(handleX, cy, cylH * 0.28, -Math.PI * 0.48, Math.PI * 0.48, Math.cos(rad) < 0);
      ctx3d.stroke();
      ctx3d.restore();
    }

    // White ceramic body
    ctx3d.fillStyle = '#f8fafc';
    ctx3d.fillRect(left, top, cylW, cylH);

    // Wrap slices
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
      if (u >= 0 && u <= 1) {
        const sx = Math.min(srcW - 2, Math.max(0, u * srcW));
        const sw = Math.max(1, srcW / (slices * 1.6));
        ctx3d.drawImage(cleanCanvas, sx, 0, sw, srcH, x0, top + 10, Math.max(1.5, x1 - x0 + 0.8), cylH - 20);
      }
    }

    // Gloss & cylindrical shading
    const shade = ctx3d.createLinearGradient(left, 0, left + cylW, 0);
    shade.addColorStop(0, 'rgba(0,0,0,0.34)');
    shade.addColorStop(0.22, 'rgba(255,255,255,0.28)');
    shade.addColorStop(0.5, 'rgba(255,255,255,0)');
    shade.addColorStop(0.82, 'rgba(0,0,0,0.12)');
    shade.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx3d.fillStyle = shade;
    ctx3d.fillRect(left, top, cylW, cylH);

    // Top rim
    ctx3d.fillStyle = '#cbd5e1';
    ctx3d.beginPath();
    ctx3d.ellipse(cx, top, cylW / 2, 14, 0, 0, Math.PI * 2);
    ctx3d.fill();
    ctx3d.fillStyle = '#94a3b8';
    ctx3d.beginPath();
    ctx3d.ellipse(cx, top, cylW / 2 - 7, 10, 0, 0, Math.PI * 2);
    ctx3d.fill();
  }

  function draw3DTShirt(W, H) {
    // Normalize rotY into -180..180
    let a = ((rotY % 360) + 540) % 360 - 180;
    const cx = W / 2;
    const cy = H * 0.49;

    // Determine dominant view from camera angle
    const absA = Math.abs(a);
    let view = 'front';
    if (absA > 135) view = 'back';
    else if (a <= -45 && a >= -135) view = 'left_sleeve';
    else if (a >= 45 && a <= 135) view = 'right_sleeve';

    ctx3d.save();
    ctx3d.translate(cx, cy);

    if (view === 'front' || view === 'back') {
      const turnScale = Math.max(0.55, Math.abs(Math.cos((a * Math.PI) / 180)));
      ctx3d.scale(turnScale, 1);

      // Draw T-Shirt Torso + Both Sleeves Silhouette
      ctx3d.fillStyle = shirtColor;
      ctx3d.strokeStyle = 'rgba(15,23,42,0.35)';
      ctx3d.lineWidth = 2.5;

      ctx3d.beginPath();
      ctx3d.moveTo(-42, -118); // left neck
      ctx3d.lineTo(-92, -104); // left shoulder
      ctx3d.lineTo(-142, -46); // left sleeve outer
      ctx3d.lineTo(-112, -16); // left sleeve cuff
      ctx3d.lineTo(-82, -44);  // left armpit
      ctx3d.lineTo(-82, 122);  // bottom left hem
      ctx3d.lineTo(82, 122);   // bottom right hem
      ctx3d.lineTo(82, -44);   // right armpit
      ctx3d.lineTo(112, -16);  // right sleeve cuff
      ctx3d.lineTo(142, -46);  // right sleeve outer
      ctx3d.lineTo(92, -104);  // right shoulder
      ctx3d.lineTo(42, -118);  // right neck
      if (view === 'front') {
        ctx3d.quadraticCurveTo(0, -88, -42, -118); // deeper front crew collar
      } else {
        ctx3d.quadraticCurveTo(0, -108, -42, -118); // higher back collar
      }
      ctx3d.closePath();
      ctx3d.fill();
      ctx3d.stroke();

      // Collar rib seam
      ctx3d.beginPath();
      if (view === 'front') {
        ctx3d.moveTo(-45, -115);
        ctx3d.quadraticCurveTo(0, -82, 45, -115);
      } else {
        ctx3d.moveTo(-44, -116);
        ctx3d.quadraticCurveTo(0, -103, 44, -116);
      }
      ctx3d.strokeStyle = 'rgba(0,0,0,0.16)';
      ctx3d.lineWidth = 4;
      ctx3d.stroke();

      // Draw Artwork if placed on this side
      const aspect = cleanCanvas.width / cleanCanvas.height;
      ctx3d.save();
      ctx3d.globalCompositeOperation = shirtColor === '#1e293b' ? 'source-over' : 'multiply';
      if (view === 'front' && shirtZone === 'front') {
        const pw = 96;
        const ph = pw / aspect;
        ctx3d.drawImage(cleanCanvas, -pw / 2, -68, pw, Math.min(145, ph));
      } else if (view === 'front' && shirtZone === 'pocket') {
        // Wearer's left chest = viewer's right side (+X)
        const pw = 38;
        const ph = pw / aspect;
        ctx3d.drawImage(cleanCanvas, 20, -68, pw, ph);
      } else if (view === 'back' && shirtZone === 'back') {
        const pw = 108;
        const ph = pw / aspect;
        ctx3d.drawImage(cleanCanvas, -pw / 2, -78, pw, Math.min(158, ph));
      }
      ctx3d.restore();

      // Subtle fabric drape folds
      const fold = ctx3d.createLinearGradient(-90, 0, 90, 0);
      fold.addColorStop(0, 'rgba(0,0,0,0.12)');
      fold.addColorStop(0.25, 'rgba(255,255,255,0.08)');
      fold.addColorStop(0.5, 'rgba(0,0,0,0.03)');
      fold.addColorStop(0.75, 'rgba(255,255,255,0.08)');
      fold.addColorStop(1, 'rgba(0,0,0,0.14)');
      ctx3d.fillStyle = fold;
      ctx3d.fillRect(-82, -100, 164, 222);

    } else {
      // Side / Close-Up Sleeve Profile View (Left Sleeve or Right Sleeve)
      const isLeft = view === 'left_sleeve';
      ctx3d.fillStyle = shirtColor;
      ctx3d.strokeStyle = 'rgba(15,23,42,0.35)';
      ctx3d.lineWidth = 2.5;

      // Side torso silhouette
      ctx3d.beginPath();
      ctx3d.roundRect(-62, -112, 124, 232, [34, 34, 8, 8]);
      ctx3d.fill();
      ctx3d.stroke();

      // Prominent Side Sleeve Panel facing viewer
      ctx3d.fillStyle = shirtColor;
      ctx3d.beginPath();
      ctx3d.moveTo(-46, -102);
      ctx3d.lineTo(46, -102);
      ctx3d.lineTo(58, 12);
      ctx3d.lineTo(-58, 12);
      ctx3d.closePath();
      ctx3d.fill();
      ctx3d.stroke();

      // Sleeve hem stitch line
      ctx3d.beginPath();
      ctx3d.moveTo(-56, 3);
      ctx3d.lineTo(56, 3);
      ctx3d.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx3d.setLineDash([5, 4]);
      ctx3d.stroke();
      ctx3d.setLineDash([]);

      // Render sleeve print if active on this sleeve
      if ((isLeft && shirtZone === 'left_sleeve') || (!isLeft && shirtZone === 'right_sleeve')) {
        const aspect = cleanCanvas.width / cleanCanvas.height;
        const pw = 62;
        const ph = Math.min(68, pw / aspect);
        ctx3d.save();
        ctx3d.globalCompositeOperation = shirtColor === '#1e293b' ? 'source-over' : 'multiply';
        ctx3d.drawImage(cleanCanvas, -pw / 2, -68, pw, ph);
        ctx3d.restore();
      }
    }
    ctx3d.restore();

    // View badge overlay
    const labels = {
      front: '👕 Front View',
      back: '👕 Back View',
      left_sleeve: '👕 Left Sleeve View',
      right_sleeve: '👕 Right Sleeve View'
    };
    ctx3d.fillStyle = 'rgba(15,23,42,0.78)';
    ctx3d.fillRect(10, 10, 148, 26);
    ctx3d.fillStyle = '#38bdf8';
    ctx3d.font = '600 12px system-ui, sans-serif';
    ctx3d.fillText(labels[view], 18, 27);
  }

  function draw3DGlassBlock(W, H) {
    const aspect = currentBlank.w / currentBlank.h;
    let bw = 220;
    let bh = bw / aspect;
    if (bh > 190) { bh = 190; bw = bh * aspect; }
    const cx = W / 2;
    const cy = H * 0.48;
    const tilt = Math.sin((rotY * Math.PI) / 180) * 26;

    // 3D Crystal thickness back slab
    ctx3d.fillStyle = 'rgba(186, 230, 253, 0.35)';
    ctx3d.fillRect(cx - bw / 2 + tilt * 0.5 + 10, cy - bh / 2 - 8, bw, bh);

    // Artwork visible through crystal
    ctx3d.save();
    ctx3d.drawImage(cleanCanvas, cx - bw / 2, cy - bh / 2, bw, bh);

    // Diamond bevel borders
    ctx3d.strokeStyle = 'rgba(224, 242, 254, 0.85)';
    ctx3d.lineWidth = 8;
    ctx3d.strokeRect(cx - bw / 2 + 4, cy - bh / 2 + 4, bw - 8, bh - 8);

    // Diagonal glass reflection
    const gl = ctx3d.createLinearGradient(cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2);
    gl.addColorStop(0, 'rgba(255,255,255,0.32)');
    gl.addColorStop(0.45, 'rgba(255,255,255,0.03)');
    gl.addColorStop(0.55, 'rgba(255,255,255,0.22)');
    gl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx3d.fillStyle = gl;
    ctx3d.fillRect(cx - bw / 2, cy - bh / 2, bw, bh);
    ctx3d.restore();
  }

  function draw3DSlate(W, H) {
    const aspect = currentBlank.w / currentBlank.h;
    let bw = 215;
    let bh = bw / aspect;
    if (bh > 195) { bh = 195; bw = bh * aspect; }
    const x = W / 2 - bw / 2;
    const y = H * 0.47 - bh / 2;

    // Dark chiseled stone bevel rim
    ctx3d.save();
    ctx3d.fillStyle = '#1e293b';
    buildShapePath(ctx3d, x - 9, y - 9, bw + 18, bh + 18, currentBlank.shape);
    ctx3d.fill();
    ctx3d.strokeStyle = '#0f172a';
    ctx3d.lineWidth = 4;
    ctx3d.stroke();

    // Clipped artwork face
    buildShapePath(ctx3d, x, y, bw, bh, currentBlank.shape);
    ctx3d.clip();
    ctx3d.drawImage(cleanCanvas, x, y, bw, bh);
    ctx3d.restore();

    // Two black display feet
    ctx3d.fillStyle = '#090d16';
    ctx3d.fillRect(W / 2 - bw * 0.3, y + bh + 4, 16, 18);
    ctx3d.fillRect(W / 2 + bw * 0.3 - 16, y + bh + 4, 16, 18);
  }

  function draw3DFlatBlank(W, H) {
    const aspect = currentBlank.w / currentBlank.h;
    let bw = 210;
    let bh = bw / aspect;
    if (bh > 195) { bh = 195; bw = bh * aspect; }
    const x = W / 2 - bw / 2;
    const y = H * 0.48 - bh / 2;

    ctx3d.save();
    ctx3d.shadowColor = 'rgba(0,0,0,0.45)';
    ctx3d.shadowBlur = 18;
    buildShapePath(ctx3d, x, y, bw, bh, currentBlank.shape);
    ctx3d.clip();
    ctx3d.drawImage(cleanCanvas, x, y, bw, bh);
    ctx3d.restore();
  }

  // ================= STEP 2: PRINT SHEET IMPOSITION =================
  function renderPrintSheet() {
    const paperKey = document.getElementById('paperSize').value;
    const orient = document.getElementById('paperOrient').value;
    const copiesMode = document.getElementById('sheetCopies').value;
    const mirrorOn = document.getElementById('mirrorToggle').checked;
    const cropOn = document.getElementById('cropMarksToggle').checked;

    const base = PAPERS[paperKey] || PAPERS.A4;
    const pwMm = orient === 'landscape' ? Math.max(base.w, base.h) : Math.min(base.w, base.h);
    const phMm = orient === 'landscape' ? Math.min(base.w, base.h) : Math.max(base.w, base.h);

    sheetCanvas.width = mm2px(pwMm);
    sheetCanvas.height = mm2px(phMm);

    ctxSheet.fillStyle = '#ffffff';
    ctxSheet.fillRect(0, 0, sheetCanvas.width, sheetCanvas.height);

    const itemWmm = currentBlank.w + currentBlank.bleed * 2;
    const itemHmm = currentBlank.h + currentBlank.bleed * 2;
    const marginMm = 6;
    const gapMm = 5;

    const cols = Math.max(1, Math.floor((pwMm - marginMm * 2 + gapMm) / (itemWmm + gapMm)));
    const rows = Math.max(1, Math.floor((phMm - marginMm * 2 + gapMm) / (itemHmm + gapMm)));
    const maxFit = cols * rows;
    const totalCopies = copiesMode === 'auto' ? maxFit : Math.min(maxFit, Number(copiesMode) || 1);

    const actualCols = Math.min(cols, totalCopies);
    const actualRows = Math.ceil(totalCopies / actualCols);

    const gridWpx = actualCols * cleanCanvas.width + (actualCols - 1) * mm2px(gapMm);
    const gridHpx = actualRows * cleanCanvas.height + (actualRows - 1) * mm2px(gapMm);
    const startX = Math.round((sheetCanvas.width - gridWpx) / 2);
    const startY = Math.round((sheetCanvas.height - gridHpx) / 2);

    let drawn = 0;
    for (let r = 0; r < actualRows; r++) {
      for (let c = 0; c < actualCols; c++) {
        if (drawn >= totalCopies) break;
        const dx = startX + c * (cleanCanvas.width + mm2px(gapMm));
        const dy = startY + r * (cleanCanvas.height + mm2px(gapMm));

        ctxSheet.save();
        if (mirrorOn) {
          ctxSheet.translate(dx + cleanCanvas.width, dy);
          ctxSheet.scale(-1, 1);
          ctxSheet.drawImage(cleanCanvas, 0, 0);
        } else {
          ctxSheet.drawImage(cleanCanvas, dx, dy);
        }
        ctxSheet.restore();

        if (cropOn) {
          drawCropMarks(ctxSheet, dx, dy, cleanCanvas.width, cleanCanvas.height, mm2px(currentBlank.bleed));
        }
        drawn++;
      }
    }

    // Small job ticket footer in bottom margin
    ctxSheet.fillStyle = '#64748b';
    ctxSheet.font = `${mm2px(2.7)}px sans-serif`;
    const ticket = `${currentBlank.name} | Cut: ${itemWmm}×${itemHmm}mm | Mirror: ${mirrorOn ? 'ON' : 'OFF'} | Press: ${currentBlank.temp} for ${currentBlank.time} (${currentBlank.pressure})`;
    ctxSheet.fillText(ticket, mm2px(6), sheetCanvas.height - mm2px(2.5));

    const warnEl = document.getElementById('sheetFitNotice');
    if (itemWmm > pwMm - 8 || itemHmm > phMm - 8) {
      warnEl.textContent = `⚠️ Blank (${itemWmm}×${itemHmm}mm) is larger than ${paperKey} (${pwMm}×${phMm}mm) — switch Paper to A3 or Landscape!`;
      warnEl.style.color = '#f59e0b';
    } else {
      warnEl.textContent = `✅ Fitting ${drawn} cop${drawn === 1 ? 'y' : 'ies'} on ${pwMm}×${phMm}mm @ exact 300 DPI (${sheetCanvas.width}×${sheetCanvas.height} px)`;
      warnEl.style.color = '#22c55e';
    }
  }

  function drawCropMarks(c, x, y, w, h, bleedPx) {
    const tx = x + bleedPx;
    const ty = y + bleedPx;
    const tw = w - bleedPx * 2;
    const th = h - bleedPx * 2;
    const len = mm2px(4);
    c.save();
    c.strokeStyle = '#334155';
    c.lineWidth = 2;
    c.beginPath();
    // Top-left
    c.moveTo(tx - len, ty); c.lineTo(tx - 4, ty);
    c.moveTo(tx, ty - len); c.lineTo(tx, ty - 4);
    // Top-right
    c.moveTo(tx + tw + 4, ty); c.lineTo(tx + tw + len, ty);
    c.moveTo(tx + tw, ty - len); c.lineTo(tx + tw, ty - 4);
    // Bottom-left
    c.moveTo(tx - len, ty + th); c.lineTo(tx - 4, ty + th);
    c.moveTo(tx, ty + th + 4); c.lineTo(tx, ty + th + len);
    // Bottom-right
    c.moveTo(tx + tw + 4, ty + th); c.lineTo(tx + tw + len, ty + th);
    c.moveTo(tx + tw, ty + th + 4); c.lineTo(tx + tw, ty + th + len);
    c.stroke();
    c.restore();
  }

  // ================= UI & LAYER CONTROLS =================
  function renderLayerList() {
    const ul = document.getElementById('layerList');
    ul.innerHTML = '';
    [...layers].reverse().forEach(l => {
      const li = document.createElement('li');
      li.className = 'layer-item' + (l.id === selectedId ? ' active' : '');
      const label = l.type === 'text' ? `🔤 "${(l.text || '').slice(0, 18)}" (${l.rotation || 0}°)` : `🖼 ${l.name || 'Photo'}`;
      li.innerHTML = `
        <span>${label}</span>
        <div class="l-btns">
          <button type="button" data-act="up" title="Bring Forward">↑</button>
          <button type="button" data-act="down" title="Send Backward">↓</button>
          <button type="button" data-act="del" title="Delete">✕</button>
        </div>
      `;
      li.addEventListener('click', e => {
        const act = e.target.getAttribute('data-act');
        if (act === 'del') {
          layers = layers.filter(x => x.id !== l.id);
          if (selectedId === l.id) selectedId = layers.length ? layers[layers.length - 1].id : null;
          syncInspector();
          renderAll();
          return;
        }
        if (act === 'up' || act === 'down') {
          const idx = layers.findIndex(x => x.id === l.id);
          const swap = act === 'up' ? idx + 1 : idx - 1;
          if (swap >= 0 && swap < layers.length) {
            [layers[idx], layers[swap]] = [layers[swap], layers[idx]];
            renderAll();
          }
          return;
        }
        selectedId = l.id;
        syncInspector();
        renderAll();
      });
      ul.appendChild(li);
    });
  }

  function syncInspector() {
    const sel = layers.find(x => x.id === selectedId);
    const imgPanel = document.getElementById('imgInspector');
    const txtPanel = document.getElementById('txtInspector');

    if (!sel) {
      imgPanel.classList.add('hidden');
      txtPanel.classList.add('hidden');
      return;
    }

    if (sel.type === 'image') {
      imgPanel.classList.remove('hidden');
      txtPanel.classList.add('hidden');
      document.getElementById('imgScale').value = Math.round(sel.scale * 100);
      document.getElementById('imgScaleVal').textContent = Math.round(sel.scale * 100) + '%';
      document.getElementById('imgRot').value = sel.rotation || 0;
      document.getElementById('imgRotVal').textContent = (sel.rotation || 0) + '°';
      document.getElementById('imgFeather').value = sel.feather || 0;
      document.getElementById('imgOpacity').value = Math.round((sel.opacity ?? 1) * 100);
      updateDpiCheck(sel);
    } else {
      txtPanel.classList.remove('hidden');
      imgPanel.classList.add('hidden');
      document.getElementById('txtContent').value = sel.text;
      document.getElementById('txtFont').value = sel.font;
      document.getElementById('txtSize').value = sel.sizeMm;
      document.getElementById('txtSizeVal').textContent = sel.sizeMm + ' mm';
      document.getElementById('txtColor').value = sel.color;
      document.getElementById('txtStrokeColor').value = sel.strokeColor;
      document.getElementById('txtStrokeW').value = sel.strokeWidth;
      document.getElementById('txtCurve').value = sel.curve || 0;
      document.getElementById('txtCurveVal').textContent = sel.curve || 0;
      document.getElementById('txtRot').value = sel.rotation || 0;
      document.getElementById('txtRotVal').textContent = (sel.rotation || 0) + '°';
      document.getElementById('txtSpacing').value = sel.letterSpacing || 0;
      document.getElementById('txtBold').checked = !!sel.bold;
      document.getElementById('txtShadow').checked = !!sel.shadow;
    }
  }

  function updateDpiCheck(imgLayer) {
    const el = document.getElementById('dpiBadge');
    if (!imgLayer || !imgLayer.img) return;
    const effDpi = Math.round(DPI / imgLayer.scale);
    if (effDpi >= 240) {
      el.textContent = `✅ Crisp Print Quality (~${effDpi} effective DPI)`;
      el.style.color = '#22c55e';
    } else if (effDpi >= 150) {
      el.textContent = `⚠️ Acceptable Quality (~${effDpi} DPI — fine on slate/fabric)`;
      el.style.color = '#f59e0b';
    } else {
      el.textContent = `❌ Low Res Photo (~${effDpi} DPI — may look soft)`;
      el.style.color = '#ef4444';
    }
  }

  function renderAll() {
    drawArtworkTo(cleanCtx, false);
    drawArtworkTo(ctx, true);
    renderLayerList();
    render3D();
    if (!document.getElementById('step2View').classList.contains('hidden')) {
      renderPrintSheet();
    }
  }

  // ================= EVENT LISTENERS =================
  function bindEvents() {
    // Step switcher
    document.getElementById('btnStep1').addEventListener('click', () => {
      document.getElementById('step1View').classList.remove('hidden');
      document.getElementById('step2View').classList.add('hidden');
      document.getElementById('btnStep1').classList.add('active');
      document.getElementById('btnStep2').classList.remove('active');
    });
    document.getElementById('btnStep2').addEventListener('click', () => {
      document.getElementById('step1View').classList.add('hidden');
      document.getElementById('step2View').classList.remove('hidden');
      document.getElementById('btnStep2').classList.add('active');
      document.getElementById('btnStep1').classList.remove('active');
      renderPrintSheet();
    });

    blankSel.addEventListener('change', () => {
      if (blankSel.value === 'custom') {
        document.getElementById('customDimsBar').classList.remove('hidden');
        applyCustomDims();
      } else {
        document.getElementById('customDimsBar').classList.add('hidden');
        const found = blanks.find(b => b.id === blankSel.value);
        if (found) {
          currentBlank = found;
          applyBlankSettings();
        }
      }
    });

    function applyCustomDims() {
      const w = Number(document.getElementById('custW').value) || 180;
      const h = Number(document.getElementById('custH').value) || 130;
      const bl = Number(document.getElementById('custBleed').value) || 5;
      currentBlank = {
        id: 'custom', group: 'custom', name: `Custom Blank (${w}×${h}mm)`,
        w, h, bleed: bl, safe: Math.max(5, bl + 4),
        shape: 'rect', type3d: 'metal', mirror: true,
        temp: '190°C', time: '60s', pressure: 'Medium', profile: 'mug',
        tip: 'Custom dimensions active at true 300 DPI.'
      };
      applyBlankSettings();
    }
    ['custW', 'custH', 'custBleed'].forEach(id => {
      document.getElementById(id).addEventListener('input', applyCustomDims);
    });

    // Upload Photo
    document.getElementById('photoUpload').addEventListener('change', e => {
      const files = [...(e.target.files || [])];
      files.forEach(file => {
        const reader = new FileReader();
        reader.onload = ev => {
          const im = new Image();
          im.onload = () => {
            const fitScale = Math.min(editCanvas.width / im.width, editCanvas.height / im.height);
            const lyr = {
              id: uid(), type: 'image', name: file.name, img: im,
              x: editCanvas.width / 2, y: editCanvas.height / 2,
              scale: fitScale, rotation: 0, feather: 0, opacity: 1
            };
            layers.push(lyr);
            selectedId = lyr.id;
            syncInspector();
            renderAll();
          };
          im.src = ev.target.result;
        };
        reader.readAsDataURL(file);
      });
      e.target.value = '';
    });

    // Add Text
    document.getElementById('addTextBtn').addEventListener('click', () => {
      const defaultMm = Math.max(6, Math.round(Math.min(currentBlank.w, currentBlank.h) * 0.11));
      const lyr = {
        id: uid(), type: 'text', text: 'Your Custom Text',
        font: 'Cinzel', sizeMm: defaultMm, color: '#111827',
        strokeColor: '#ffffff', strokeWidth: 0,
        curve: 0, rotation: 0, letterSpacing: 0,
        bold: true, shadow: false, opacity: 1,
        x: editCanvas.width / 2, y: editCanvas.height / 2
      };
      layers.push(lyr);
      selectedId = lyr.id;
      syncInspector();
      renderAll();
    });

    // Quick Add Vertical Spine Text Button
    document.getElementById('addSpineTextBtn').addEventListener('click', () => {
      const lyr = {
        id: uid(), type: 'text', text: 'SPINE TITLE',
        font: 'Montserrat', sizeMm: 7, color: '#111827',
        strokeColor: '#ffffff', strokeWidth: 0,
        curve: 0, rotation: 90, letterSpacing: 2,
        bold: true, shadow: false, opacity: 1,
        x: editCanvas.width / 2, y: editCanvas.height / 2
      };
      layers.push(lyr);
      selectedId = lyr.id;
      syncInspector();
      renderAll();
    });

    // Background & Guides
    document.getElementById('bgColorPicker').addEventListener('input', e => {
      bgColor = e.target.value;
      renderAll();
    });
    document.getElementById('bgTransparentChk').addEventListener('change', e => {
      bgTransparent = e.target.checked;
      renderAll();
    });
    document.getElementById('guidesToggle').addEventListener('change', e => {
      showGuides = e.target.checked;
      renderAll();
    });
    document.getElementById('substrateProfile').addEventListener('change', renderAll);

    // Image Inspector Controls
    document.getElementById('imgScale').addEventListener('input', e => {
      const sel = layers.find(x => x.id === selectedId);
      if (sel && sel.type === 'image') {
        sel.scale = Number(e.target.value) / 100;
        document.getElementById('imgScaleVal').textContent = e.target.value + '%';
        updateDpiCheck(sel);
        renderAll();
      }
    });
    document.getElementById('imgRot').addEventListener('input', e => {
      const sel = layers.find(x => x.id === selectedId);
      if (sel && sel.type === 'image') {
        sel.rotation = Number(e.target.value);
        document.getElementById('imgRotVal').textContent = sel.rotation + '°';
        renderAll();
      }
    });
    document.getElementById('imgFeather').addEventListener('input', e => {
      const sel = layers.find(x => x.id === selectedId);
      if (sel && sel.type === 'image') {
        sel.feather = Number(e.target.value);
        renderAll();
      }
    });
    document.getElementById('imgOpacity').addEventListener('input', e => {
      const sel = layers.find(x => x.id === selectedId);
      if (sel) {
        sel.opacity = Number(e.target.value) / 100;
        renderAll();
      }
    });
    document.getElementById('fitBleedBtn').addEventListener('click', () => {
      const sel = layers.find(x => x.id === selectedId);
      if (sel && sel.type === 'image') {
        sel.scale = Math.max(editCanvas.width / sel.img.width, editCanvas.height / sel.img.height);
        sel.x = editCanvas.width / 2;
        sel.y = editCanvas.height / 2;
        syncInspector();
        renderAll();
      }
    });
    document.getElementById('centreLayerBtn').addEventListener('click', () => {
      const sel = layers.find(x => x.id === selectedId);
      if (sel) {
        sel.x = editCanvas.width / 2;
        sel.y = editCanvas.height / 2;
        renderAll();
      }
    });

    // Text Inspector Controls (including 360° Rotation & Spine Quick Presets)
    const bindTxt = (id, fn) => document.getElementById(id).addEventListener('input', () => {
      const sel = layers.find(x => x.id === selectedId);
      if (sel && sel.type === 'text') { fn(sel, document.getElementById(id)); renderAll(); }
    });
    bindTxt('txtContent', (s, el) => s.text = el.value);
    bindTxt('txtFont', (s, el) => {
      s.font = el.value;
      if (document.fonts) document.fonts.load(`700 48px "${s.font}"`).then(renderAll);
    });
    bindTxt('txtSize', (s, el) => { s.sizeMm = Number(el.value); document.getElementById('txtSizeVal').textContent = s.sizeMm + ' mm'; });
    bindTxt('txtColor', (s, el) => s.color = el.value);
    bindTxt('txtStrokeColor', (s, el) => s.strokeColor = el.value);
    bindTxt('txtStrokeW', (s, el) => s.strokeWidth = Number(el.value));
    bindTxt('txtCurve', (s, el) => { s.curve = Number(el.value); document.getElementById('txtCurveVal').textContent = s.curve; });
    bindTxt('txtRot', (s, el) => { s.rotation = Number(el.value); document.getElementById('txtRotVal').textContent = s.rotation + '°'; });
    bindTxt('txtSpacing', (s, el) => s.letterSpacing = Number(el.value));
    document.getElementById('txtBold').addEventListener('change', e => {
      const sel = layers.find(x => x.id === selectedId);
      if (sel) { sel.bold = e.target.checked; renderAll(); }
    });
    document.getElementById('txtShadow').addEventListener('change', e => {
      const sel = layers.find(x => x.id === selectedId);
      if (sel) { sel.shadow = e.target.checked; renderAll(); }
    });

    // Quick Angle / Spine Preset Buttons
    document.querySelectorAll('.rot-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const sel = layers.find(x => x.id === selectedId);
        if (sel && sel.type === 'text') {
          sel.rotation = Number(btn.getAttribute('data-deg'));
          document.getElementById('txtRot').value = sel.rotation;
          document.getElementById('txtRotVal').textContent = sel.rotation + '°';
          renderAll();
        }
      });
    });

    document.getElementById('centreTxtBtn').addEventListener('click', () => {
      const sel = layers.find(x => x.id === selectedId);
      if (sel) {
        sel.x = editCanvas.width / 2;
        sel.y = editCanvas.height / 2;
        renderAll();
      }
    });

    // Dragging on Design Canvas
    function canvasCoords(ev) {
      const r = editCanvas.getBoundingClientRect();
      const clientX = ev.touches ? ev.touches[0].clientX : ev.clientX;
      const clientY = ev.touches ? ev.touches[0].clientY : ev.clientY;
      return {
        x: (clientX - r.left) * (editCanvas.width / r.width),
        y: (clientY - r.top) * (editCanvas.height / r.height)
      };
    }

    editCanvas.addEventListener('mousedown', startDrag);
    editCanvas.addEventListener('touchstart', startDrag, { passive: false });

    function startDrag(ev) {
      const pt = canvasCoords(ev);
      for (let i = layers.length - 1; i >= 0; i--) {
        const l = layers[i];
        const dx = pt.x - l.x;
        const dy = pt.y - l.y;
        const rad = -((l.rotation || 0) * Math.PI) / 180;
        const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
        const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
        const box = getLayerBox(l);
        if (Math.abs(lx) <= box.w / 2 + 25 && Math.abs(ly) <= box.h / 2 + 25) {
          selectedId = l.id;
          dragState = { id: l.id, offX: pt.x - l.x, offY: pt.y - l.y };
          syncInspector();
          renderAll();
          if (ev.cancelable) ev.preventDefault();
          return;
        }
      }
    }

    window.addEventListener('mousemove', moveDrag);
    window.addEventListener('touchmove', moveDrag, { passive: false });
    function moveDrag(ev) {
      if (!dragState) return;
      const pt = canvasCoords(ev);
      const l = layers.find(x => x.id === dragState.id);
      if (l) {
        // Snap gently to centre lines
        let nx = pt.x - dragState.offX;
        let ny = pt.y - dragState.offY;
        if (Math.abs(nx - editCanvas.width / 2) < 18) nx = editCanvas.width / 2;
        if (Math.abs(ny - editCanvas.height / 2) < 18) ny = editCanvas.height / 2;
        l.x = nx;
        l.y = ny;
        renderAll();
      }
      if (ev.cancelable) ev.preventDefault();
    }
    window.addEventListener('mouseup', () => dragState = null);
    window.addEventListener('touchend', () => dragState = null);

    // 3D Preview Spin & T-Shirt View Buttons
    let dragging3d = false;
    let last3dX = 0;
    preview3d.addEventListener('mousedown', e => { dragging3d = true; autoSpin = false; last3dX = e.clientX; });
    window.addEventListener('mousemove', e => {
      if (!dragging3d) return;
      rotY += (e.clientX - last3dX) * 0.9;
      last3dX = e.clientX;
      render3D();
    });
    window.addEventListener('mouseup', () => dragging3d = false);

    document.getElementById('spin3dToggle').addEventListener('click', () => {
      autoSpin = !autoSpin;
    });

    // T-Shirt Camera View & Placement Controls
    document.querySelectorAll('.shirt-cam-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const v = btn.getAttribute('data-cam');
        if (v === 'spin') {
          autoSpin = !autoSpin;
        } else {
          jumpCameraForZone(v);
          render3D();
        }
      });
    });

    document.getElementById('shirtZoneSelect').addEventListener('change', e => {
      shirtZone = e.target.value;
      jumpCameraForZone(shirtZone);
      render3D();
    });

    document.querySelectorAll('.swatch-btn').forEach(sw => {
      sw.addEventListener('click', () => {
        shirtColor = sw.getAttribute('data-col');
        render3D();
      });
    });

    // Step 2 Sheet & Downloads
    ['paperSize', 'paperOrient', 'sheetCopies', 'mirrorToggle', 'cropMarksToggle'].forEach(id => {
      document.getElementById(id).addEventListener('change', renderPrintSheet);
    });

    document.getElementById('downloadSingleBtn').addEventListener('click', () => {
      const mir = document.getElementById('mirrorToggle').checked;
      const out = document.createElement('canvas');
      out.width = cleanCanvas.width;
      out.height = cleanCanvas.height;
      const oc = out.getContext('2d');
      if (mir) {
        oc.translate(out.width, 0);
        oc.scale(-1, 1);
      }
      oc.drawImage(cleanCanvas, 0, 0);
      downloadCanvas(out, `${currentBlank.id}_300DPI_${mir ? 'MIRRORED' : 'UNMIRRORED'}.png`);
    });

    document.getElementById('downloadSheetBtn').addEventListener('click', () => {
      renderPrintSheet();
      const pk = document.getElementById('paperSize').value;
      downloadCanvas(sheetCanvas, `PrintSheet_${pk}_${currentBlank.id}_300DPI.png`);
    });

    document.getElementById('printBrowserBtn').addEventListener('click', () => {
      renderPrintSheet();
      const dataUrl = sheetCanvas.toDataURL('image/png');
      const pk = document.getElementById('paperSize').value;
      const orient = document.getElementById('paperOrient').value;
      const base = PAPERS[pk] || PAPERS.A4;
      const pw = orient === 'landscape' ? Math.max(base.w, base.h) : Math.min(base.w, base.h);
      const ph = orient === 'landscape' ? Math.min(base.w, base.h) : Math.max(base.w, base.h);
      const w = window.open('', '_blank');
      w.document.write(`<!DOCTYPE html><html><head><title>Print 100% Scale</title>
        <style>@page{size:${pw}mm ${ph}mm;margin:0;}html,body{margin:0;padding:0;}img{width:${pw}mm;height:${ph}mm;display:block;}</style>
        </head><body><img src="${dataUrl}" onload="window.print();"></body></html>`);
      w.document.close();
    });
  }

  function downloadCanvas(cnv, filename) {
    cnv.toBlob(blob => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }, 'image/png');
  }

  function startAnimLoop() {
    function tick() {
      if (autoSpin) {
        rotY = (rotY + 0.9) % 360;
        render3D();
      }
      animId = requestAnimationFrame(tick);
    }
    if (!animId) tick();
  }

  // Boot
  populateBlankDropdown();
  populateFontSelect();
  bindEvents();
  parseQueryBlank();
  startAnimLoop();
})();
