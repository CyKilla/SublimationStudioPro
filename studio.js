(function () {
  const DPI = 300;
  const MM2PX = DPI / 25.4;
  const mm2px = mm => Math.max(1, Math.round(mm * MM2PX));

  const SWATCHES = [
    ['#ffffff', '#e2e8f0'], ['#fef3c7', '#fde68a'], ['#fce7f3', '#fbcfe8'],
    ['#e0f2fe', '#bae6fd'], ['#dcfce7', '#bbf7d0'], ['#ede9fe', '#ddd6fe'],
    ['#1e293b', '#d4af37'], ['#0f172a', '#94a3b8'], ['#451a03', '#f59e0b'], ['#111827', '#ef4444']
  ];

  const COLOR_PRESETS = {
    none: { sat: 0, vib: 0, shad: 0, high: 0, con: 0, bri: 0, warm: 0, vig: 0 },
    glass: { sat: 24, vib: 22, shad: 22, high: 12, con: 14, bri: 4, warm: 6, vig: 0 },
    mug: { sat: 12, vib: 10, shad: 8, high: 5, con: 8, bri: 2, warm: 0, vig: 0 },
    slate: { sat: 18, vib: 16, shad: 20, high: 10, con: 15, bri: 6, warm: 4, vig: 8 },
    fabric: { sat: 20, vib: 16, shad: 10, high: 6, con: 10, bri: 3, warm: 2, vig: 0 }
  };

  const blanks = window.SUB_BLANKS || [];
  const groups = window.SUB_GROUPS || [];
  let curBlank = blanks[0] || {
    id: 'mug_11oz', group: 'drinkware', name: '11oz Standard Mug',
    w: 200, h: 85, bleed: 3, safe: 6, shape: 'rect', type3d: 'mug',
    mirror: true, profile: 'mug', temp: '190°C', time: '180s', pressure: 'Medium', tip: ''
  };

  let state = {
    w: 200, h: 85, bleed: 3, safe: 6,
    mirror: true, guides: true, mugOverlay: true,
    bgTemplate: 'solid', bgCol1: '#ffffff', bgCol2: '#dbeafe',
    bgImg: null, bgZoom: 100, bgAlpha: 100, bgPanX: 0, bgPanY: 0,
    layout: 'full_1', spineRibbon: false, spineCol: '#e2e8f0',
    slots: [], activeSlot: 0,
    texts: [], activeTextId: null,
    grade: { ...COLOR_PRESETS.mug }, compareOrig: false,
    rot3d: 0, autoSpin: false
  };

  const canvas = document.getElementById('studioCanvas');
  const ctx = canvas.getContext('2d');
  const cleanCanvas = document.createElement('canvas');
  const cleanCtx = cleanCanvas.getContext('2d');
  const c3d = document.getElementById('mockup3dCanvas');
  const ctx3d = c3d.getContext('2d');

  function makeSlotDef() {
    return { img: null, panX: 0, panY: 0, zoom: 100, rot: 0, mask: 'rect', frameScale: 94, borderW: 0, borderCol: '#ffffff' };
  }
  for (let i = 0; i < 8; i++) state.slots.push(makeSlotDef());

  function initDropdowns() {
    const sel = document.getElementById('blankSelect');
    sel.innerHTML = '';
    groups.forEach(g => {
      if (g.id === 'custom') return;
      const og = document.createElement('optgroup');
      og.label = `${g.icon} ${g.name}`;
      blanks.filter(b => b.group === g.id).forEach(b => {
        const o = document.createElement('option');
        o.value = b.id;
        o.textContent = `${b.name} (${b.w}×${b.h}mm)`;
        og.appendChild(o);
      });
      if (og.children.length) sel.appendChild(og);
    });
    const co = document.createElement('option');
    co.value = 'custom';
    co.textContent = '📐 Custom Blank Dimensions...';
    sel.appendChild(co);

    const swRow = document.getElementById('bgSwatches');
    SWATCHES.forEach(([c1, c2]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch-btn';
      b.style.background = c1;
      b.title = c1;
      b.onclick = () => {
        state.bgCol1 = c1;
        state.bgCol2 = c2;
        document.getElementById('bgCol1').value = c1;
        document.getElementById('bgCol2').value = c2;
        render();
      };
      swRow.appendChild(b);
    });
  }

  function loadUrlParams() {
    const p = new URLSearchParams(window.location.search);
    const bid = p.get('blank');
    if (bid === 'custom') {
      const w = Number(p.get('w')) || 180;
      const h = Number(p.get('h')) || 130;
      const bl = Number(p.get('bleed')) || 5;
      curBlank = {
        id: 'custom', group: 'custom', name: `Custom Blank (${w}×${h}mm)`,
        w, h, bleed: bl, safe: Math.max(5, bl + 4), shape: 'rect', type3d: 'metal',
        mirror: true, profile: 'mug', temp: '190°C', time: '60s', pressure: 'Medium',
        tip: 'Check protective peel film and polymer coating side before pressing.'
      };
      document.getElementById('blankSelect').value = 'custom';
    } else if (bid) {
      const f = blanks.find(x => x.id === bid);
      if (f) {
        curBlank = f;
        document.getElementById('blankSelect').value = f.id;
      }
    }
    applyBlank(curBlank);
  }

  function applyBlank(b) {
    state.w = b.w;
    state.h = b.h;
    state.bleed = b.bleed;
    state.safe = b.safe || 6;
    state.mirror = !!b.mirror;
    state.mugOverlay = b.type3d === 'mug';

    document.getElementById('inpW').value = state.w;
    document.getElementById('inpH').value = state.h;
    document.getElementById('inpBleed').value = state.bleed;
    document.getElementById('chkMirror').checked = state.mirror;
    document.getElementById('chkMugOverlay').checked = state.mugOverlay;

    const prof = b.profile && COLOR_PRESETS[b.profile] ? b.profile : 'mug';
    document.getElementById('colorPresetSelect').value = prof;
    applyColorPreset(prof);
    resizeCanvases();
    updateRecipeUI();
    render();
  }

  function resizeCanvases() {
    const totW = state.w + state.bleed * 2;
    const totH = state.h + state.bleed * 2;
    canvas.width = mm2px(totW);
    canvas.height = mm2px(totH);
    cleanCanvas.width = canvas.width;
    cleanCanvas.height = canvas.height;
    document.getElementById('stageInfoText').textContent =
      `${curBlank.name} • Trim: ${state.w}×${state.h}mm • Full Bleed Print: ${totW}×${totH}mm (${canvas.width}×${canvas.height}px @ 300 DPI) • Mirror: ${state.mirror ? 'ON' : 'OFF'}`;
  }

  function updateRecipeUI() {
    const totW = state.w + state.bleed * 2;
    const totH = state.h + state.bleed * 2;
    document.getElementById('pressRecipeCard').innerHTML = `
      <div><strong>${curBlank.name}</strong></div>
      <div>📏 Cut/Print w/ Bleed: <b>${totW} × ${totH} mm</b> (Blank: ${state.w} × ${state.h} mm)</div>
      <div>🌡️ Temp: <b>${curBlank.temp}</b> • ⏱️ Time: <b>${curBlank.time}</b> • 🗜️ Pressure: <b>${curBlank.pressure}</b></div>
      <div>🪞 Mirror Print: <b>${state.mirror ? 'YES (Mirrored)' : 'NO — Back-Coated Glass/Acrylic'}</b></div>
      <div style="margin-top:6px;color:#fbbf24;">💡 ${curBlank.tip || 'Peel any clear protective film before pressing.'}</div>
    `;
  }

  function getSlotRects(W, H) {
    const pad = mm2px(state.bleed + Math.max(3, state.safe * 0.65));
    const ix = pad, iy = pad, iw = W - pad * 2, ih = H - pad * 2;
    const gap = Math.max(12, Math.round(Math.min(iw, ih) * 0.035));
    const L = state.layout;

    if (L === 'full_1') {
      return [{ x: 0, y: 0, w: W, h: H, fullBleed: true }];
    }
    if (L === 'left_1') return [{ x: ix, y: iy, w: iw * 0.42, h: ih }];
    if (L === 'right_1') return [{ x: ix + iw * 0.58, y: iy, w: iw * 0.42, h: ih }];
    if (L === 'lr_2') {
      const sw = (iw - iw * 0.12) / 2;
      return [{ x: ix, y: iy, w: sw, h: ih }, { x: ix + iw - sw, y: iy, w: sw, h: ih }];
    }
    if (L === 'spine_2') {
      const spineW = iw * 0.18;
      const sw = (iw - spineW - gap * 2) / 2;
      return [{ x: ix, y: iy, w: sw, h: ih }, { x: ix + sw + spineW + gap * 2, y: iy, w: sw, h: ih }];
    }
    if (L === 'wrap_3') {
      const sw = (iw - gap * 2) / 3;
      return [0, 1, 2].map(i => ({ x: ix + i * (sw + gap), y: iy, w: sw, h: ih }));
    }
    if (L === 'grid_2x2_wide') {
      const sw = (iw - gap) / 2, sh = (ih - gap) / 2;
      return [
        { x: ix, y: iy, w: sw, h: sh }, { x: ix + sw + gap, y: iy, w: sw, h: sh },
        { x: ix, y: iy + sh + gap, w: sw, h: sh }, { x: ix + sw + gap, y: iy + sh + gap, w: sw, h: sh }
      ];
    }
    if (L === 'row_4_sq') {
      const s = Math.min(ih, (iw - gap * 3) / 4);
      const startX = ix + (iw - (s * 4 + gap * 3)) / 2;
      const startY = iy + (ih - s) / 2;
      return [0, 1, 2, 3].map(i => ({ x: startX + i * (s + gap), y: startY, w: s, h: s }));
    }
    if (L === 'block_4_sq') {
      const s = Math.min((iw - gap) / 2, (ih - gap) / 2);
      const sx = ix + (iw - (s * 2 + gap)) / 2, sy = iy + (ih - (s * 2 + gap)) / 2;
      return [
        { x: sx, y: sy, w: s, h: s }, { x: sx + s + gap, y: sy, w: s, h: s },
        { x: sx, y: sy + s + gap, w: s, h: s }, { x: sx + s + gap, y: sy + s + gap, w: s, h: s }
      ];
    }
    if (L === 'mug_8_sq') {
      const sideW = iw * 0.43;
      const s = Math.min((sideW - gap) / 2, (ih - gap) / 2);
      const out = [];
      [ix, ix + iw - sideW].forEach(bx => {
        const ox = bx + (sideW - (s * 2 + gap)) / 2;
        const oy = iy + (ih - (s * 2 + gap)) / 2;
        out.push({ x: ox, y: oy, w: s, h: s }, { x: ox + s + gap, y: oy, w: s, h: s },
                 { x: ox, y: oy + s + gap, w: s, h: s }, { x: ox + s + gap, y: oy + s + gap, w: s, h: s });
      });
      return out;
    }
    return [{ x: 0, y: 0, w: W, h: H, fullBleed: true }];
  }

  function shapePath(c, x, y, w, h, kind) {
    c.beginPath();
    if (kind === 'circle') {
      c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else if (kind === 'rounded') {
      const r = Math.min(w, h) * 0.12;
      if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h);
    } else if (kind === 'arch') {
      const r = w / 2;
      c.moveTo(x, y + h);
      c.lineTo(x, y + Math.min(h * 0.55, r));
      c.arc(x + r, y + Math.min(h * 0.55, r), r, Math.PI, 0, false);
      c.lineTo(x + w, y + h);
      c.closePath();
    } else if (kind === 'heart') {
      const tc = h * 0.28;
      c.moveTo(x + w / 2, y + h * 0.94);
      c.bezierCurveTo(x + w * 0.04, y + h * 0.62, x, y + tc, x + w * 0.25, y + h * 0.08);
      c.bezierCurveTo(x + w * 0.42, y + h * 0.08, x + w / 2, y + h * 0.22, x + w / 2, y + h * 0.27);
      c.bezierCurveTo(x + w / 2, y + h * 0.22, x + w * 0.58, y + h * 0.08, x + w * 0.75, y + h * 0.08);
      c.bezierCurveTo(x + w, y + tc, x + w * 0.96, y + h * 0.62, x + w / 2, y + h * 0.94);
      c.closePath();
    } else {
      c.rect(x, y, w, h);
    }
  }

  function drawBackgroundFullWrap(c, W, H) {
    const t = state.bgTemplate;
    let c1 = state.bgCol1, c2 = state.bgCol2;
    const presets = {
      cream: ['#fdf8ee', '#f3e5ab'], blush: ['#fdf2f8', '#fbcfe8'], sky: ['#f0f9ff', '#bae6fd'],
      sage: ['#f0fdf4', '#bbf7d0'], navy_gold: ['#0f172a', '#d4af37'], charcoal: ['#1f2937', '#374151'],
      sunset: ['#ffedd5', '#fda4af'], gold_foil: ['#fef08a', '#ca8a04']
    };
    if (presets[t] && c1 === '#ffffff') { c1 = presets[t][0]; c2 = presets[t][1]; }

    if (t === 'sunset' || t === 'sage' || t === 'gold_foil') {
      const g = c.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, c1); g.addColorStop(1, c2);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    } else if (t === 'spotlight') {
      const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.1, W / 2, H / 2, Math.max(W, H) * 0.65);
      g.addColorStop(0, '#ffffff'); g.addColorStop(1, c2);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    } else {
      c.fillStyle = presets[t] ? presets[t][0] : c1;
      c.fillRect(0, 0, W, H);
    }

    if (t === 'dots') {
      c.fillStyle = c2;
      const step = Math.max(36, Math.round(Math.min(W, H) * 0.08));
      for (let y = step / 2; y < H; y += step) {
        for (let x = step / 2; x < W; x += step) {
          c.beginPath(); c.arc(x, y, step * 0.18, 0, Math.PI * 2); c.fill();
        }
      }
    } else if (t === 'stripes') {
      c.save(); c.strokeStyle = c2; c.lineWidth = Math.max(18, Math.round(Math.min(W, H) * 0.04));
      for (let x = -H; x < W + H; x += c.lineWidth * 2.4) {
        c.beginPath(); c.moveTo(x, 0); c.lineTo(x + H, H); c.stroke();
      }
      c.restore();
    } else if (t === 'navy_gold') {
      c.fillStyle = 'rgba(212,175,55,0.28)';
      for (let i = 0; i < 90; i++) {
        const px = ((i * 97) % 100) / 100 * W;
        const py = ((i * 53 + 19) % 100) / 100 * H;
        c.beginPath(); c.arc(px, py, (i % 4) + 2, 0, Math.PI * 2); c.fill();
      }
    }

    if (state.bgImg) {
      c.save();
      c.globalAlpha = state.bgAlpha / 100;
      const sc = Math.max(W / state.bgImg.width, H / state.bgImg.height) * (state.bgZoom / 100);
      const dw = state.bgImg.width * sc, dh = state.bgImg.height * sc;
      c.drawImage(state.bgImg, (W - dw) / 2 + state.bgPanX, (H - dh) / 2 + state.bgPanY, dw, dh);
      c.restore();
    }

    if (state.layout === 'spine_2' && state.spineRibbon) {
      const sw = W * 0.15;
      c.fillStyle = state.spineCol;
      c.fillRect(W / 2 - sw / 2, 0, sw, H);
    }
  }

  function buildGradeFilter() {
    if (state.compareOrig) return 'none';
    const g = state.grade;
    const sat = Math.max(0, 100 + g.sat + Math.round(g.vib * 0.65));
    const con = Math.max(40, 100 + g.con - Math.round(g.shad * 0.18));
    const bri = Math.max(50, 100 + g.bri + Math.round(g.shad * 0.28) - Math.round(g.high * 0.2));
    const sep = g.warm > 0 ? Math.round(g.warm * 0.45) : 0;
    const hue = g.warm < 0 ? Math.round(g.warm * 0.35) : 0;
    return `brightness(${bri}%) contrast(${con}%) saturate(${sat}%) sepia(${sep}%) hue-rotate(${hue}deg)`;
  }

  function renderDesign(targetCtx, withGuides, mirrored) {
    const W = canvas.width, H = canvas.height;
    targetCtx.clearRect(0, 0, W, H);
    targetCtx.save();
    if (mirrored) {
      targetCtx.translate(W, 0);
      targetCtx.scale(-1, 1);
    }

    drawBackgroundFullWrap(targetCtx, W, H);

    const rects = getSlotRects(W, H);
    const flt = buildGradeFilter();

    rects.forEach((r, idx) => {
      const sl = state.slots[idx] || makeSlotDef();
      const scale = r.fullBleed && sl.mask === 'rect' && sl.frameScale >= 94 ? 1 : sl.frameScale / 100;
      const fw = r.w * scale, fh = r.h * scale;
      const fx = r.x + (r.w - fw) / 2, fy = r.y + (r.h - fh) / 2;

      if (sl.img) {
        targetCtx.save();
        shapePath(targetCtx, fx, fy, fw, fh, sl.mask);
        targetCtx.clip();
        targetCtx.filter = flt;
        const baseScale = Math.max(fw / sl.img.width, fh / sl.img.height) * (sl.zoom / 100);
        const iw = sl.img.width * baseScale, ih = sl.img.height * baseScale;
        targetCtx.translate(fx + fw / 2 + sl.panX, fy + fh / 2 + sl.panY);
        targetCtx.rotate((sl.rot * Math.PI) / 180);
        targetCtx.drawImage(sl.img, -iw / 2, -ih / 2, iw, ih);
        targetCtx.restore();

        if (sl.borderW > 0) {
          targetCtx.save();
          shapePath(targetCtx, fx, fy, fw, fh, sl.mask);
          targetCtx.strokeStyle = sl.borderCol;
          targetCtx.lineWidth = sl.borderW * 2.5;
          targetCtx.stroke();
          targetCtx.restore();
        }
      } else if (withGuides) {
        targetCtx.save();
        shapePath(targetCtx, fx, fy, fw, fh, sl.mask);
        targetCtx.fillStyle = 'rgba(15,23,42,0.12)';
        targetCtx.fill();
        targetCtx.strokeStyle = idx === state.activeSlot ? '#38bdf8' : 'rgba(100,116,139,0.65)';
        targetCtx.lineWidth = Math.max(3, W * 0.0025);
        targetCtx.setLineDash([14, 10]);
        targetCtx.stroke();
        targetCtx.fillStyle = '#334155';
        targetCtx.font = `700 ${Math.max(22, Math.round(Math.min(fw, fh) * 0.1))}px Montserrat, sans-serif`;
        targetCtx.textAlign = 'center';
        targetCtx.textBaseline = 'middle';
        targetCtx.fillText(`Slot #${idx + 1}`, fx + fw / 2, fy + fh / 2);
        targetCtx.restore();
      }
    });

    if (state.grade.vig > 0 && !state.compareOrig) {
      const v = state.grade.vig / 100;
      const rg = targetCtx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * (0.48 - v * 0.3), W / 2, H / 2, Math.max(W, H) * 0.56);
      rg.addColorStop(0, 'rgba(255,255,255,0)');
      rg.addColorStop(1, `rgba(255,255,255,${Math.min(0.95, v * 2.2)})`);
      targetCtx.fillStyle = rg;
      targetCtx.fillRect(0, 0, W, H);
    }

    state.texts.forEach(t => {
      targetCtx.save();
      const px = mm2px(t.sizeMm || 12);
      targetCtx.font = `${t.bold ? '700' : '500'} ${px}px "${t.font}", sans-serif`;
      targetCtx.textAlign = 'center';
      targetCtx.textBaseline = 'middle';
      if (t.shadow) {
        targetCtx.shadowColor = 'rgba(0,0,0,0.45)';
        targetCtx.shadowBlur = px * 0.14;
        targetCtx.shadowOffsetY = px * 0.05;
      }
      if (t.strokeW > 0) {
        targetCtx.lineJoin = 'round';
        targetCtx.lineWidth = t.strokeW * (px * 0.035);
        targetCtx.strokeStyle = t.strokeCol;
        targetCtx.strokeText(t.text, t.x, t.y);
      }
      targetCtx.fillStyle = t.color;
      targetCtx.fillText(t.text, t.x, t.y);

      if (withGuides && t.id === state.activeTextId) {
        const mw = targetCtx.measureText(t.text).width;
        targetCtx.shadowBlur = 0;
        targetCtx.strokeStyle = '#38bdf8';
        targetCtx.lineWidth = Math.max(3, W * 0.002);
        targetCtx.setLineDash([10, 8]);
        targetCtx.strokeRect(t.x - mw / 2 - 16, t.y - px * 0.65, mw + 32, px * 1.3);
      }
      targetCtx.restore();
    });

    if (withGuides && state.mugOverlay) {
      drawPositionOverlay(targetCtx, W, H, rects);
    }

    if (withGuides && state.guides) {
      const bp = mm2px(state.bleed);
      const sp = mm2px(state.bleed + state.safe);
      const tw = mm2px(state.w), th = mm2px(state.h);
      const sw = mm2px(state.w - state.safe * 2), sh = mm2px(state.h - state.safe * 2);

      if (bp > 0) {
        targetCtx.save();
        targetCtx.fillStyle = 'rgba(239,68,68,0.18)';
        targetCtx.beginPath();
        targetCtx.rect(0, 0, W, H);
        shapePath(targetCtx, bp, bp, tw, th, curBlank.shape);
        targetCtx.fill('evenodd');
        targetCtx.restore();
      }

      targetCtx.save();
      targetCtx.strokeStyle = '#ffffff';
      targetCtx.lineWidth = Math.max(3, W * 0.0028);
      targetCtx.setLineDash([18, 12]);
      shapePath(targetCtx, bp, bp, tw, th, curBlank.shape);
      targetCtx.stroke();

      if (sw > 10 && sh > 10) {
        targetCtx.strokeStyle = '#22c55e';
        targetCtx.lineWidth = Math.max(3, W * 0.0024);
        targetCtx.setLineDash([12, 10]);
        shapePath(targetCtx, sp, sp, sw, sh, curBlank.shape);
        targetCtx.stroke();
      }
      targetCtx.restore();
    }
    targetCtx.restore();
  }

  function drawPositionOverlay(c, W, H, rects) {
    c.save();
    if (curBlank.type3d === 'mug') {
      const lx = W * 0.25, cx = W * 0.5, rx = W * 0.75;
      c.strokeStyle = 'rgba(56,189,248,0.75)';
      c.lineWidth = Math.max(2, W * 0.002);
      c.setLineDash([10, 10]);
      [lx, cx, rx].forEach(x => {
        c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke();
      });
      const fs = Math.max(20, Math.round(H * 0.036));
      c.font = `700 ${fs}px Montserrat, sans-serif`;
      c.textAlign = 'center';
      [
        [lx, 'LEFT SIDE'], [cx, 'CENTRE SPINE'], [rx, 'RIGHT SIDE']
      ].forEach(([x, lbl]) => {
        c.fillStyle = 'rgba(15,23,42,0.72)';
        c.fillRect(x - fs * 3.4, mm2px(state.bleed) + 10, fs * 6.8, fs * 1.5);
        c.fillStyle = '#38bdf8';
        c.fillText(lbl, x, mm2px(state.bleed) + 10 + fs * 1.05);
      });
    }
    const ar = rects[state.activeSlot];
    if (ar) {
      c.strokeStyle = '#38bdf8';
      c.lineWidth = Math.max(4, W * 0.003);
      c.setLineDash([]);
      c.strokeRect(ar.x + 2, ar.y + 2, ar.w - 4, ar.h - 4);
    }
    c.restore();
  }

  function render3D() {
    const W = c3d.width, H = c3d.height;
    ctx3d.clearRect(0, 0, W, H);
    const bg = ctx3d.createRadialGradient(W / 2, H * 0.45, 20, W / 2, H / 2, W * 0.6);
    bg.addColorStop(0, '#334155'); bg.addColorStop(1, '#0f172a');
    ctx3d.fillStyle = bg; ctx3d.fillRect(0, 0, W, H);

    ctx3d.fillStyle = 'rgba(0,0,0,0.38)';
    ctx3d.beginPath(); ctx3d.ellipse(W / 2, H * 0.89, 130, 14, 0, 0, Math.PI * 2); ctx3d.fill();

    const kind = curBlank.type3d || 'metal';
    const rad = (state.rot3d * Math.PI) / 180;

    if (kind === 'mug' || kind === 'tumbler' || kind === 'bottle') {
      const cw = kind === 'mug' ? 175 : 118;
      const ch = kind === 'mug' ? 195 : 230;
      const cx = W / 2, cy = H * 0.48, left = cx - cw / 2, top = cy - ch / 2;

      if (kind === 'mug') {
        const hx = cx + Math.sin(rad + Math.PI) * (cw * 0.52);
        ctx3d.save();
        ctx3d.strokeStyle = '#e2e8f0'; ctx3d.lineWidth = 17;
        ctx3d.beginPath();
        ctx3d.arc(hx, cy, ch * 0.29, -Math.PI * 0.48, Math.PI * 0.48, Math.sin(rad + Math.PI) < 0);
        ctx3d.stroke();
        ctx3d.restore();
      }
      ctx3d.fillStyle = '#f8fafc';
      ctx3d.fillRect(left, top, cw, ch);

      const slices = 44, sw = cleanCanvas.width, sh = cleanCanvas.height;
      for (let i = 0; i < slices; i++) {
        const a0 = -Math.PI / 2 + (i / slices) * Math.PI;
        const a1 = -Math.PI / 2 + ((i + 1) / slices) * Math.PI;
        const x0 = cx + Math.sin(a0) * (cw / 2), x1 = cx + Math.sin(a1) * (cw / 2);
        let u = (a0 + rad) / (Math.PI * 1.72) + 0.5;
        if (u >= 0 && u <= 1) {
          const sx = Math.min(sw - 2, Math.max(0, u * sw));
          ctx3d.drawImage(cleanCanvas, sx, 0, Math.max(1, sw / 50), sh, x0, top + 8, Math.max(1.5, x1 - x0 + 0.8), ch - 16);
        }
      }
      const shd = ctx3d.createLinearGradient(left, 0, left + cw, 0);
      shd.addColorStop(0, 'rgba(0,0,0,0.36)'); shd.addColorStop(0.28, 'rgba(255,255,255,0.22)');
      shd.addColorStop(0.7, 'rgba(0,0,0,0.04)'); shd.addColorStop(1, 'rgba(0,0,0,0.42)');
      ctx3d.fillStyle = shd; ctx3d.fillRect(left, top, cw, ch);
      if (kind === 'bottle') {
        ctx3d.fillStyle = '#94a3b8'; ctx3d.fillRect(cx - 22, top - 24, 44, 24);
      }
    } else {
      const maxH = 205, maxW = 340;
      const asp = state.w / state.h;
      let dw = maxH * asp, dh = maxH;
      if (dw > maxW) { dw = maxW; dh = dw / asp; }
      const tilt = Math.max(0.28, Math.cos(rad * 0.65));
      const pw = dw * tilt, px = W / 2 - pw / 2, py = H * 0.47 - dh / 2;
      const depth = kind === 'glass' ? 16 : kind === 'slate' ? 12 : kind === 'cushion' ? 14 : 5;
      const sideShift = Math.sin(rad * 0.65) * depth;

      ctx3d.save();
      ctx3d.fillStyle = kind === 'glass' ? 'rgba(186,230,253,0.55)' : kind === 'slate' ? '#334155' : kind === 'coaster' ? '#92400e' : '#cbd5e1';
      shapePath(ctx3d, px + sideShift, py + 4, pw, dh, curBlank.shape);
      ctx3d.fill();

      shapePath(ctx3d, px, py, pw, dh, curBlank.shape);
      ctx3d.clip();
      ctx3d.drawImage(cleanCanvas, px, py, pw, dh);

      if (kind === 'glass') {
        ctx3d.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx3d.lineWidth = 12;
        shapePath(ctx3d, px + 5, py + 5, pw - 10, dh - 10, curBlank.shape);
        ctx3d.stroke();
      } else if (kind === 'slate') {
        ctx3d.strokeStyle = '#1e293b';
        ctx3d.lineWidth = 10;
        shapePath(ctx3d, px + 2, py + 2, pw - 4, dh - 4, curBlank.shape);
        ctx3d.stroke();
      }
      ctx3d.restore();

      if (kind === 'keyring') {
        ctx3d.strokeStyle = '#cbd5e1'; ctx3d.lineWidth = 4;
        ctx3d.beginPath(); ctx3d.arc(W / 2, py - 14, 14, 0, Math.PI * 2); ctx3d.stroke();
      }
    }
  }

  function render() {
    renderDesign(cleanCtx, false, false);
    renderDesign(ctx, true, state.mirror);
    render3D();
  }

  function syncSlotUI() {
    const sl = state.slots[state.activeSlot] || state.slots[0];
    document.getElementById('activeSlotLabel').textContent = `Selected Slot #${state.activeSlot + 1}`;
    document.getElementById('slotMask').value = sl.mask;
    document.getElementById('slotFrameScale').value = sl.frameScale;
    document.getElementById('slotZoom').value = sl.zoom;
    document.getElementById('slotRot').value = sl.rot;
    document.getElementById('slotBorderW').value = sl.borderW;
    document.getElementById('slotBorderCol').value = sl.borderCol;
  }

  function syncTextUI() {
    const box = document.getElementById('textEditBox');
    const t = state.texts.find(x => x.id === state.activeTextId);
    if (!t) { box.classList.add('hidden'); return; }
    box.classList.remove('hidden');
    document.getElementById('txtContent').value = t.text;
    document.getElementById('txtFont').value = t.font;
    document.getElementById('txtSize').value = t.sizeMm;
    document.getElementById('txtColor').value = t.color;
    document.getElementById('txtStrokeCol').value = t.strokeCol;
    document.getElementById('txtStrokeW').value = t.strokeW;
    document.getElementById('txtBold').checked = t.bold;
    document.getElementById('txtShadow').checked = t.shadow;
  }

  function applyColorPreset(key) {
    const p = COLOR_PRESETS[key] || COLOR_PRESETS.none;
    state.grade = { ...p };
    const map = [['Sat', 'sat'], ['Vib', 'vib'], ['Shad', 'shad'], ['High', 'high'], ['Con', 'con'], ['Bri', 'bri'], ['Warm', 'warm'], ['Vig', 'vig']];
    map.forEach(([ui, prop]) => {
      document.getElementById('sl' + ui).value = state.grade[prop];
      document.getElementById('v' + ui).textContent = state.grade[prop];
    });
  }

  // Canvas Pointer Dragging (Natural direction even when Mirror Mode is ON!)
  let dragMode = null;
  function getCanvasCoords(e) {
    const r = canvas.getBoundingClientRect();
    let cx = ((e.clientX - r.left) / r.width) * canvas.width;
    const cy = ((e.clientY - r.top) / r.height) * canvas.height;
    if (state.mirror) cx = canvas.width - cx;
    return { x: cx, y: cy, rawX: e.clientX, rawY: e.clientY, scale: canvas.width / r.width };
  }

  canvas.addEventListener('pointerdown', e => {
    const pt = getCanvasCoords(e);
    canvas.setPointerCapture(e.pointerId);

    for (let i = state.texts.length - 1; i >= 0; i--) {
      const t = state.texts[i];
      const px = mm2px(t.sizeMm || 12);
      ctx.font = `700 ${px}px "${t.font}", sans-serif`;
      const hw = Math.max(40, ctx.measureText(t.text).width / 2 + 20);
      if (Math.abs(pt.x - t.x) <= hw && Math.abs(pt.y - t.y) <= px * 0.75) {
        state.activeTextId = t.id;
        syncTextUI();
        dragMode = { kind: 'text', item: t, sx: pt.rawX, sy: pt.rawY, ox: t.x, oy: t.y, sc: pt.scale };
        render();
        return;
      }
    }

    const rects = getSlotRects(canvas.width, canvas.height);
    const hitIdx = rects.findIndex(r => pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h);
    if (hitIdx >= 0) {
      state.activeSlot = hitIdx;
      state.activeTextId = null;
      syncSlotUI();
      syncTextUI();
      const sl = state.slots[hitIdx];
      if (sl.img) {
        dragMode = { kind: 'slot', sl, sx: pt.rawX, sy: pt.rawY, ox: sl.panX, oy: sl.panY, sc: pt.scale };
      } else if (state.bgImg) {
        dragMode = { kind: 'bg', sx: pt.rawX, sy: pt.rawY, ox: state.bgPanX, oy: state.bgPanY, sc: pt.scale };
      }
      render();
    }
  });

  canvas.addEventListener('pointermove', e => {
    if (!dragMode) return;
    const dir = state.mirror ? -1 : 1;
    const dx = (e.clientX - dragMode.sx) * dragMode.sc * dir;
    const dy = (e.clientY - dragMode.sy) * dragMode.sc;
    if (dragMode.kind === 'text') {
      dragMode.item.x = dragMode.ox + dx;
      dragMode.item.y = dragMode.oy + dy;
    } else if (dragMode.kind === 'slot') {
      dragMode.sl.panX = dragMode.ox + dx;
      dragMode.sl.panY = dragMode.oy + dy;
    } else if (dragMode.kind === 'bg') {
      state.bgPanX = dragMode.ox + dx;
      state.bgPanY = dragMode.oy + dy;
    }
    render();
  });
  window.addEventListener('pointerup', () => { dragMode = null; });

  // True 300 DPI pHYs Chunk PNG Injector
  function inject300DpiPng(dataUrl) {
    const bin = atob(dataUrl.split(',')[1]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const ppm = Math.round(DPI / 0.0254); // 11811 px/m
    const chunk = new Uint8Array(21);
    chunk[3] = 9;
    chunk.set([112, 72, 89, 115], 4); // pHYs
    const dv = new DataView(chunk.buffer);
    dv.setUint32(8, ppm);
    dv.setUint32(12, ppm);
    chunk[16] = 1;

    let crc = 0xffffffff;
    for (let i = 4; i < 17; i++) {
      crc ^= chunk[i];
      for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    dv.setUint32(17, (crc ^ 0xffffffff) >>> 0);

    const out = new Uint8Array(bytes.length + 21);
    out.set(bytes.subarray(0, 33), 0);
    out.set(chunk, 33);
    out.set(bytes.subarray(33), 54);
    return new Blob([out], { type: 'image/png' });
  }

  // Event Bindings
  function setPage(n) {
    document.getElementById('tabPage1').classList.toggle('active', n === 1);
    document.getElementById('tabPage2').classList.toggle('active', n === 2);
    document.getElementById('controlsPage1').classList.toggle('hidden', n !== 1);
    document.getElementById('controlsPage2').classList.toggle('hidden', n !== 2);
  }
  document.getElementById('tabPage1').onclick = () => setPage(1);
  document.getElementById('tabPage2').onclick = () => setPage(2);
  document.getElementById('goPage2Btn').onclick = () => setPage(2);
  document.getElementById('backPage1Btn').onclick = () => setPage(1);

  document.getElementById('blankSelect').onchange = e => {
    const f = blanks.find(b => b.id === e.target.value);
    if (f) { curBlank = f; applyBlank(f); }
  };

  ['inpW', 'inpH', 'inpBleed'].forEach(id => {
    document.getElementById(id).onchange = () => {
      state.w = Math.max(20, Number(document.getElementById('inpW').value) || 100);
      state.h = Math.max(20, Number(document.getElementById('inpH').value) || 100);
      state.bleed = Math.max(0, Number(document.getElementById('inpBleed').value) || 0);
      resizeCanvases(); updateRecipeUI(); render();
    };
  });

  document.getElementById('chkMirror').onchange = e => { state.mirror = e.target.checked; resizeCanvases(); updateRecipeUI(); render(); };
  document.getElementById('chkGuides').onchange = e => { state.guides = e.target.checked; render(); };
  document.getElementById('chkMugOverlay').onchange = e => { state.mugOverlay = e.target.checked; render(); };

  document.getElementById('bgTemplateSelect').onchange = e => { state.bgTemplate = e.target.value; render(); };
  document.getElementById('bgCol1').oninput = e => { state.bgCol1 = e.target.value; render(); };
  document.getElementById('bgCol2').oninput = e => { state.bgCol2 = e.target.value; render(); };

  document.getElementById('bgImgInput').onchange = e => {
    const file = e.target.files[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      state.bgImg = img; state.bgPanX = 0; state.bgPanY = 0;
      document.getElementById('bgImgSliders').classList.remove('hidden');
      render();
    };
    img.src = URL.createObjectURL(file);
  };
  document.getElementById('clearBgImgBtn').onclick = () => {
    state.bgImg = null;
    document.getElementById('bgImgSliders').classList.add('hidden');
    render();
  };
  document.getElementById('bgImgZoom').oninput = e => { state.bgZoom = Number(e.target.value); render(); };
  document.getElementById('bgImgAlpha').oninput = e => { state.bgAlpha = Number(e.target.value); render(); };

  document.getElementById('layoutSelect').onchange = e => {
    state.layout = e.target.value;
    state.activeSlot = 0;
    document.getElementById('spineRibbonRow').classList.toggle('hidden', state.layout !== 'spine_2');
    syncSlotUI(); render();
  };
  document.getElementById('chkSpineRibbon').onchange = e => { state.spineRibbon = e.target.checked; render(); };
  document.getElementById('spineRibbonCol').oninput = e => { state.spineCol = e.target.value; render(); };

  document.getElementById('slotFilesInput').onchange = e => {
    const files = [...e.target.files];
    files.forEach((f, idx) => {
      const targetIdx = (state.activeSlot + idx) % state.slots.length;
      const img = new Image();
      img.onload = () => {
        state.slots[targetIdx].img = img;
        state.slots[targetIdx].panX = 0;
        state.slots[targetIdx].panY = 0;
        state.slots[targetIdx].zoom = 100;
        render();
      };
      img.src = URL.createObjectURL(f);
    });
    e.target.value = '';
  };

  document.getElementById('replaceSlotInput').onchange = e => {
    const f = e.target.files[0];
    if (!f) return;
    const img = new Image();
    img.onload = () => {
      const sl = state.slots[state.activeSlot];
      sl.img = img; sl.panX = 0; sl.panY = 0; sl.zoom = 100;
      render();
    };
    img.src = URL.createObjectURL(f);
    e.target.value = '';
  };

  document.getElementById('clearSlotBtn').onclick = () => { state.slots[state.activeSlot].img = null; render(); };
  document.getElementById('slotMask').onchange = e => { state.slots[state.activeSlot].mask = e.target.value; render(); };
  document.getElementById('slotFrameScale').oninput = e => { state.slots[state.activeSlot].frameScale = Number(e.target.value); render(); };
  document.getElementById('slotZoom').oninput = e => { state.slots[state.activeSlot].zoom = Number(e.target.value); render(); };
  document.getElementById('slotRot').oninput = e => { state.slots[state.activeSlot].rot = Number(e.target.value); render(); };
  document.getElementById('slotBorderW').oninput = e => { state.slots[state.activeSlot].borderW = Number(e.target.value); render(); };
  document.getElementById('slotBorderCol').oninput = e => { state.slots[state.activeSlot].borderCol = e.target.value; render(); };
  document.getElementById('centerPhotoInSlotBtn').onclick = () => {
    const sl = state.slots[state.activeSlot];
    sl.panX = 0; sl.panY = 0; sl.zoom = 100; sl.rot = 0;
    syncSlotUI(); render();
  };

  document.getElementById('addTextBtn').onclick = () => {
    const inp = document.getElementById('newTextInp');
    const txt = inp.value.trim() || 'Your Text Here';
    const item = {
      id: 'txt_' + Date.now(), text: txt, font: 'Cinzel', sizeMm: Math.max(8, Math.round(state.h * 0.12)),
      color: '#111827', strokeCol: '#ffffff', strokeW: 3, bold: true, shadow: false,
      x: canvas.width / 2, y: canvas.height / 2
    };
    state.texts.push(item);
    state.activeTextId = item.id;
    inp.value = '';
    syncTextUI(); render();
  };

  ['txtContent', 'txtFont', 'txtSize', 'txtColor', 'txtStrokeCol', 'txtStrokeW', 'txtBold', 'txtShadow'].forEach(id => {
    document.getElementById(id).addEventListener('input', () => {
      const t = state.texts.find(x => x.id === state.activeTextId);
      if (!t) return;
      t.text = document.getElementById('txtContent').value;
      t.font = document.getElementById('txtFont').value;
      t.sizeMm = Number(document.getElementById('txtSize').value) || 12;
      t.color = document.getElementById('txtColor').value;
      t.strokeCol = document.getElementById('txtStrokeCol').value;
      t.strokeW = Number(document.getElementById('txtStrokeW').value) || 0;
      t.bold = document.getElementById('txtBold').checked;
      t.shadow = document.getElementById('txtShadow').checked;
      render();
    });
  });

  document.getElementById('snapTextSpineBtn').onclick = () => {
    const t = state.texts.find(x => x.id === state.activeTextId);
    if (t) { t.x = canvas.width / 2; render(); }
  };
  document.getElementById('delTextBtn').onclick = () => {
    state.texts = state.texts.filter(x => x.id !== state.activeTextId);
    state.activeTextId = null;
    syncTextUI(); render();
  };

  document.getElementById('colorPresetSelect').onchange = e => { applyColorPreset(e.target.value); render(); };
  [['Sat', 'sat'], ['Vib', 'vib'], ['Shad', 'shad'], ['High', 'high'], ['Con', 'con'], ['Bri', 'bri'], ['Warm', 'warm'], ['Vig', 'vig']].forEach(([ui, prop]) => {
    document.getElementById('sl' + ui).oninput = e => {
      state.grade[prop] = Number(e.target.value);
      document.getElementById('v' + ui).textContent = state.grade[prop];
      render();
    };
  });
  document.getElementById('resetColoursBtn').onclick = () => {
    document.getElementById('colorPresetSelect').value = 'none';
    applyColorPreset('none'); render();
  };

  const cmpBtn = document.getElementById('holdCompareBtn');
  cmpBtn.onpointerdown = () => { state.compareOrig = true; render(); };
  window.addEventListener('pointerup', () => { if (state.compareOrig) { state.compareOrig = false; render(); } });

  document.getElementById('rot3d').oninput = e => { state.autoSpin = false; state.rot3d = Number(e.target.value); render3D(); };
  document.querySelectorAll('.snap3d').forEach(b => {
    b.onclick = () => {
      state.autoSpin = false;
      state.rot3d = Number(b.dataset.ang);
      document.getElementById('rot3d').value = state.rot3d;
      render3D();
    };
  });
  document.getElementById('spin3dBtn').onclick = () => { state.autoSpin = !state.autoSpin; };
  setInterval(() => {
    if (!state.autoSpin) return;
    state.rot3d = ((state.rot3d + 182) % 360) - 180;
    document.getElementById('rot3d').value = state.rot3d;
    render3D();
  }, 45);

  document.getElementById('downloadPngBtn').onclick = () => {
    const exp = document.createElement('canvas');
    exp.width = canvas.width; exp.height = canvas.height;
    renderDesign(exp.getContext('2d'), false, state.mirror);
    const blob = inject300DpiPng(exp.toDataURL('image/png'));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    const totW = state.w + state.bleed * 2, totH = state.h + state.bleed * 2;
    a.download = `${curBlank.id}-${totW}x${totH}mm-300dpi${state.mirror ? '-mirrored' : ''}.png`;
    a.click();
  };

  document.getElementById('printExactBtn').onclick = () => {
    const exp = document.createElement('canvas');
    exp.width = canvas.width; exp.height = canvas.height;
    renderDesign(exp.getContext('2d'), false, state.mirror);
    const url = exp.toDataURL('image/png');
    const copies = Number(document.getElementById('printCopies').value) || 1;
    const orient = document.getElementById('printOrient').value;
    const totW = state.w + state.bleed * 2, totH = state.h + state.bleed * 2;

    let styleTag = document.getElementById('dynPrintPageStyle');
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = 'dynPrintPageStyle';
      document.head.appendChild(styleTag);
    }
    styleTag.textContent = `@media print { @page { size: ${orient}; margin: 5mm; } }`;

    const mount = document.getElementById('printMount');
    mount.innerHTML = '';
    for (let i = 0; i < copies; i++) {
      const im = document.createElement('img');
      im.src = url;
      im.style.width = `${totW}mm`;
      im.style.height = `${totH}mm`;
      im.className = 'exact-print-item';
      mount.appendChild(im);
    }
    setTimeout(() => window.print(), 150);
  };

  initDropdowns();
  loadUrlParams();
  syncSlotUI();
})();
