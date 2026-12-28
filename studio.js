(function () {
  var groups = window.SUB_GROUPS || [];
  var presets = window.SUB_PRESETS || [];
  var canvas = document.getElementById("previewCanvas");
  var ctx = canvas.getContext("2d");

  var SWATCHES = [
    "#ffffff", "#fef3c7", "#fce7f3", "#dbeafe", "#dcfce7", "#ede9fe",
    "#fee2e2", "#f1f5f9", "#fde68a", "#99f6e4", "#fed7aa", "#cbd5e1",
    "#1e293b", "#0f172a", "#1e3a8a", "#064e3b", "#7f1d1d", "#4c1d95"
  ];

  var state = {
    presetId: "mug-11oz",
    w: 210, h: 95, bleed: 3, safe: 6,
    mirror: true, guides: true, mugOverlay: true, shape: "rect",
    bg1: "#ffffff", bg2: "#dbeafe", bgStyle: "solid",
    separateSpine: false, spineCol: "#1e293b",
    layout: "2-spine", mask: "rect", padPct: 4,
    borderPx: 0, borderCol: "#ffffff",
    slots: [], activeSlot: 0,
    texts: [], activeText: -1,
    sat: 0, shd: 0, con: 0, bri: 0
  };

  function mmToPx(mm) { return Math.round((mm * 300) / 25.4); }

  // Populate grouped blank select
  var presetSelect = document.getElementById("presetSelect");
  groups.forEach(function (g) {
    var og = document.createElement("optgroup");
    og.label = g.icon + " " + g.name;
    presets.filter(function (p) { return p.group === g.id; }).forEach(function (p) {
      var opt = document.createElement("option");
      opt.value = p.id;
      opt.textContent = p.name + " (" + p.w + "×" + p.h + "mm)";
      og.appendChild(opt);
    });
    presetSelect.appendChild(og);
  });

  // Populate full-wrap background colour swatches
  var swatchWrap = document.getElementById("bgSwatches");
  SWATCHES.forEach(function (hex) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "color-swatch" + (hex === state.bg1 ? " active" : "");
    b.style.background = hex;
    b.title = hex;
    b.addEventListener("click", function () {
      state.bg1 = hex;
      document.getElementById("bgCol1").value = hex;
      Array.from(swatchWrap.children).forEach(function (el) { el.classList.remove("active"); });
      b.classList.add("active");
      render(false);
    });
    swatchWrap.appendChild(b);
  });

  function getLayoutRects(layout, W, H, bleedPx, padPct) {
    var ix = bleedPx, iy = bleedPx, iw = W - bleedPx * 2, ih = H - bleedPx * 2;
    var pad = Math.round(Math.min(iw, ih) * (padPct / 100));
    function inset(x, y, w, h) {
      return { x: x + pad, y: y + pad, w: Math.max(20, w - pad * 2), h: Math.max(20, h - pad * 2) };
    }
    if (layout === "1-full") {
      return pad === 0 ? [{ x: 0, y: 0, w: W, h: H, label: "Full Wrap" }] : [ Object.assign(inset(ix, iy, iw, ih), { label: "Full" }) ];
    }
    if (layout === "1-left") return [ Object.assign(inset(ix, iy, iw * 0.44, ih), { label: "Left Side" }) ];
    if (layout === "1-right") return [ Object.assign(inset(ix + iw * 0.56, iy, iw * 0.44, ih), { label: "Right Side" }) ];
    if (layout === "2-sides") return [
      Object.assign(inset(ix, iy, iw * 0.46, ih), { label: "Left Photo" }),
      Object.assign(inset(ix + iw * 0.54, iy, iw * 0.46, ih), { label: "Right Photo" })
    ];
    if (layout === "2-spine") return [
      Object.assign(inset(ix, iy, iw * 0.41, ih), { label: "Left Photo" }),
      Object.assign(inset(ix + iw * 0.59, iy, iw * 0.41, ih), { label: "Right Photo" })
    ];
    if (layout === "3-wrap") return [
      Object.assign(inset(ix, iy, iw / 3, ih), { label: "Left" }),
      Object.assign(inset(ix + iw / 3, iy, iw / 3, ih), { label: "Centre Spine" }),
      Object.assign(inset(ix + (iw * 2) / 3, iy, iw / 3, ih), { label: "Right" })
    ];
    if (layout === "2x2-over") return [
      Object.assign(inset(ix, iy, iw / 2, ih / 2), { label: "Top Left" }),
      Object.assign(inset(ix + iw / 2, iy, iw / 2, ih / 2), { label: "Top Right" }),
      Object.assign(inset(ix, iy + ih / 2, iw / 2, ih / 2), { label: "Bot Left" }),
      Object.assign(inset(ix + iw / 2, iy + ih / 2, iw / 2, ih / 2), { label: "Bot Right" })
    ];
    if (layout === "4-row") {
      var arr = [];
      for (var i = 0; i < 4; i++) arr.push(Object.assign(inset(ix + (iw * i) / 4, iy, iw / 4, ih), { label: "Slot " + (i + 1) }));
      return arr;
    }
    if (layout === "4-block") {
      var side = Math.min(iw * 0.7, ih * 0.92), bx = ix + (iw - side) / 2, by = iy + (ih - side) / 2;
      return [
        Object.assign(inset(bx, by, side / 2, side / 2), { label: "TL" }),
        Object.assign(inset(bx + side / 2, by, side / 2, side / 2), { label: "TR" }),
        Object.assign(inset(bx, by + side / 2, side / 2, side / 2), { label: "BL" }),
        Object.assign(inset(bx + side / 2, by + side / 2, side / 2, side / 2), { label: "BR" })
      ];
    }
    if (layout === "8-mug") {
      var res = [], lw = iw * 0.43, rx = ix + iw * 0.57;
      for (var r = 0; r < 2; r++) for (var c = 0; c < 2; c++)
        res.push(Object.assign(inset(ix + (lw * c) / 2, iy + (ih * r) / 2, lw / 2, ih / 2), { label: "L" + (r * 2 + c + 1) }));
      for (var r2 = 0; r2 < 2; r2++) for (var c2 = 0; c2 < 2; c2++)
        res.push(Object.assign(inset(rx + (lw * c2) / 2, iy + (ih * r2) / 2, lw / 2, ih / 2), { label: "R" + (r2 * 2 + c2 + 1) }));
      return res;
    }
    return [{ x: 0, y: 0, w: W, h: H, label: "Full" }];
  }

  function ensureSlots(count) {
    while (state.slots.length < count) {
      state.slots.push({ img: null, panX: 0, panY: 0, zoom: 100 });
    }
    if (state.activeSlot >= count) state.activeSlot = 0;
    renderSlotPills(count);
  }

  function renderSlotPills(count) {
    var bar = document.getElementById("slotPills");
    bar.innerHTML = "";
    var W = mmToPx(state.w + state.bleed * 2), H = mmToPx(state.h + state.bleed * 2);
    var rects = getLayoutRects(state.layout, W, H, mmToPx(state.bleed), state.padPct);
    for (var i = 0; i < count; i++) {
      (function (idx) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "slot-pill" + (idx === state.activeSlot ? " active" : "");
        btn.textContent = (rects[idx] ? rects[idx].label : "Slot " + (idx + 1)) + (state.slots[idx] && state.slots[idx].img ? " ✓" : "");
        btn.addEventListener("click", function () {
          state.activeSlot = idx;
          document.getElementById("slotZoom").value = state.slots[idx].zoom;
          document.getElementById("zoomVal").textContent = state.slots[idx].zoom;
          renderSlotPills(count);
          render(false);
        });
        bar.appendChild(btn);
      })(i);
    }
  }

  function applyShapePath(c, shape, x, y, w, h) {
    c.beginPath();
    if (shape === "circle") {
      c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else if (shape === "roundrect") {
      var r = Math.min(w, h) * 0.12;
      c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
    } else if (shape === "heart") {
      var top = y + h * 0.28;
      c.moveTo(x + w / 2, y + h * 0.96);
      c.bezierCurveTo(x + w * 0.06, y + h * 0.68, x, y + h * 0.34, x + w * 0.25, y + h * 0.1);
      c.bezierCurveTo(x + w * 0.42, y - h * 0.02, x + w / 2, y + h * 0.14, x + w / 2, top);
      c.bezierCurveTo(x + w / 2, y + h * 0.14, x + w * 0.58, y - h * 0.02, x + w * 0.75, y + h * 0.1);
      c.bezierCurveTo(x + w, y + h * 0.34, x + w * 0.94, y + h * 0.68, x + w / 2, y + h * 0.96);
    } else if (shape === "arch") {
      var rad = w / 2;
      c.moveTo(x, y + h);
      c.lineTo(x, y + Math.min(rad, h * 0.45));
      c.quadraticCurveTo(x, y, x + w / 2, y);
      c.quadraticCurveTo(x + w, y, x + w, y + Math.min(rad, h * 0.45));
      c.lineTo(x + w, y + h);
      c.closePath();
    } else {
      c.rect(x, y, w, h);
    }
  }

  // Draw full-bleed background across ENTIRE space including spine and outer bleed
  function drawFullBackground(c, W, H) {
    if (state.bgStyle === "solid") {
      c.fillStyle = state.bg1;
      c.fillRect(0, 0, W, H);
    } else if (state.bgStyle === "ombre") {
      var g = c.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, state.bg1); g.addColorStop(0.5, state.bg2); g.addColorStop(1, state.bg1);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    } else if (state.bgStyle === "gradV") {
      var gv = c.createLinearGradient(0, 0, 0, H);
      gv.addColorStop(0, state.bg1); gv.addColorStop(1, state.bg2);
      c.fillStyle = gv; c.fillRect(0, 0, W, H);
    } else if (state.bgStyle === "radial") {
      var gr = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.1, W / 2, H / 2, Math.max(W, H) * 0.65);
      gr.addColorStop(0, state.bg2); gr.addColorStop(1, state.bg1);
      c.fillStyle = gr; c.fillRect(0, 0, W, H);
    } else if (state.bgStyle === "dots") {
      c.fillStyle = state.bg1; c.fillRect(0, 0, W, H);
      c.fillStyle = state.bg2;
      var step = Math.max(36, Math.round(Math.min(W, H) / 10));
      for (var y = step / 2; y < H; y += step) {
        for (var x = step / 2; x < W; x += step) {
          c.beginPath(); c.arc(x, y, step * 0.18, 0, Math.PI * 2); c.fill();
        }
      }
    } else if (state.bgStyle === "stripes") {
      c.fillStyle = state.bg1; c.fillRect(0, 0, W, H);
      c.strokeStyle = state.bg2;
      var sw = Math.max(30, Math.round(Math.min(W, H) / 14));
      c.lineWidth = sw * 0.45;
      for (var d = -H; d < W + H; d += sw) {
        c.beginPath(); c.moveTo(d, 0); c.lineTo(d - H, H); c.stroke();
      }
    }
    // Optional separate spine strip (OFF by default so chosen colour covers entire mug & spine seamlessly)
    if (state.separateSpine) {
      var spW = W * 0.16;
      c.fillStyle = state.spineCol;
      c.fillRect((W - spW) / 2, 0, spW, H);
    }
  }

  function buildFilterString() {
    var sat = 100 + Number(state.sat) + Math.round(Number(state.shd) * 0.25);
    var con = 100 + Number(state.con) - Math.round(Number(state.shd) * 0.15);
    var bri = 100 + Number(state.bri) + Math.round(Number(state.shd) * 0.45);
    return "saturate(" + sat + "%) contrast(" + con + "%) brightness(" + bri + "%)";
  }

  function render(isExport) {
    var totalWmm = state.w + state.bleed * 2;
    var totalHmm = state.h + state.bleed * 2;
    var W = mmToPx(totalWmm), H = mmToPx(totalHmm);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W; canvas.height = H;
    }
    var bleedPx = mmToPx(state.bleed), safePx = mmToPx(state.safe);
    var rects = getLayoutRects(state.layout, W, H, bleedPx, state.padPct);
    ensureSlots(rects.length);

    ctx.save();
    ctx.clearRect(0, 0, W, H);

    if (state.mirror) {
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
    }

    // 1. Full-space background covering bleed, sides AND centre spine
    drawFullBackground(ctx, W, H);

    // 2. Photo slots with per-slot shape masks & sublimation colour filter
    var filterStr = buildFilterString();
    rects.forEach(function (r, idx) {
      var sl = state.slots[idx];
      ctx.save();
      applyShapePath(ctx, state.mask, r.x, r.y, r.w, r.h);
      ctx.clip();
      if (sl && sl.img) {
        ctx.filter = filterStr;
        var baseScale = Math.max(r.w / sl.img.width, r.h / sl.img.height);
        var scale = baseScale * (sl.zoom / 100);
        var dw = sl.img.width * scale, dh = sl.img.height * scale;
        var dx = r.x + (r.w - dw) / 2 + sl.panX;
        var dy = r.y + (r.h - dh) / 2 + sl.panY;
        ctx.drawImage(sl.img, dx, dy, dw, dh);
        ctx.filter = "none";
      } else if (!isExport && state.guides) {
        ctx.fillStyle = "rgba(15,23,42,0.14)";
        ctx.fillRect(r.x, r.y, r.w, r.h);
      }
      ctx.restore();

      if (state.borderPx > 0 && (sl && sl.img)) {
        ctx.save();
        applyShapePath(ctx, state.mask, r.x, r.y, r.w, r.h);
        ctx.lineWidth = state.borderPx * 3;
        ctx.strokeStyle = state.borderCol;
        ctx.stroke();
        ctx.restore();
      }

      if (!isExport && state.guides) {
        ctx.save();
        applyShapePath(ctx, state.mask, r.x, r.y, r.w, r.h);
        ctx.lineWidth = idx === state.activeSlot ? 6 : 3;
        ctx.setLineDash([14, 10]);
        ctx.strokeStyle = idx === state.activeSlot ? "#0284c7" : "rgba(100,116,139,0.7)";
        ctx.stroke();
        ctx.setLineDash([]);
        if (!sl || !sl.img) {
          ctx.fillStyle = "rgba(15,23,42,0.75)";
          ctx.font = "bold " + Math.max(24, Math.round(H * 0.032)) + "px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("+ " + r.label, r.x + r.w / 2, r.y + r.h / 2);
        }
        ctx.restore();
      }
    });

    // 3. Draggable Text Layers
    state.texts.forEach(function (t, idx) {
      ctx.save();
      ctx.translate(t.x * W, t.y * H);
      ctx.rotate(((t.rot || 0) * Math.PI) / 180);
      var pxSize = Math.round((t.size * 300) / 72);
      ctx.font = "bold " + pxSize + "px " + t.font;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = Math.max(4, Math.round(pxSize * 0.12));
      ctx.strokeStyle = t.stroke;
      ctx.lineJoin = "round";
      ctx.strokeText(t.str, 0, 0);
      ctx.fillStyle = t.col;
      ctx.fillText(t.str, 0, 0);
      if (!isExport && state.guides && idx === state.activeText) {
        var tw = ctx.measureText(t.str).width + 30;
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 8]);
        ctx.strokeRect(-tw / 2, -pxSize * 0.65, tw, pxSize * 1.3);
      }
      ctx.restore();
    });

    ctx.restore(); // end mirror transform so guide labels stay readable!

    // 4. Non-printing Cut, Safe & Mug Position Overlay
    if (!isExport) {
      if (state.guides) {
        // Cut line
        ctx.save();
        applyShapePath(ctx, state.shape, bleedPx, bleedPx, W - bleedPx * 2, H - bleedPx * 2);
        ctx.strokeStyle = "rgba(239,68,68,0.9)";
        ctx.lineWidth = 4;
        ctx.setLineDash([18, 12]);
        ctx.stroke();

        // Safe zone
        var insetSafe = bleedPx + safePx;
        applyShapePath(ctx, state.shape, insetSafe, insetSafe, W - insetSafe * 2, H - insetSafe * 2);
        ctx.strokeStyle = "rgba(34,197,94,0.9)";
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
      }

      if (state.mugOverlay) {
        ctx.save();
        var ix = bleedPx, iw = W - bleedPx * 2;
        var leftC = ix + iw * 0.23, midC = W / 2, rightC = ix + iw * 0.77;
        ctx.strokeStyle = "rgba(245,158,11,0.9)";
        ctx.fillStyle = "rgba(15,23,42,0.82)";
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 10]);
        // Centre spine boundaries
        ctx.beginPath();
        ctx.moveTo(W * 0.42, 0); ctx.lineTo(W * 0.42, H);
        ctx.moveTo(W * 0.58, 0); ctx.lineTo(W * 0.58, H);
        ctx.moveTo(midC, 0); ctx.lineTo(midC, H);
        ctx.stroke();
        // Side crosshairs
        [leftC, rightC].forEach(function (cx) {
          ctx.beginPath();
          ctx.moveTo(cx - 45, H / 2); ctx.lineTo(cx + 45, H / 2);
          ctx.moveTo(cx, H / 2 - 45); ctx.lineTo(cx, H / 2 + 45);
          ctx.stroke();
        });
        ctx.setLineDash([]);
        ctx.font = "bold " + Math.max(22, Math.round(H * 0.028)) + "px sans-serif";
        ctx.textAlign = "center";
        var lblL = state.mirror ? "RIGHT MUG SIDE (Mirrored)" : "LEFT MUG SIDE";
        var lblR = state.mirror ? "LEFT MUG SIDE (Mirrored)" : "RIGHT MUG SIDE";
        [ [leftC, lblL], [midC, "CENTRE SPINE"], [rightC, lblR] ].forEach(function (pair) {
          var tw = ctx.measureText(pair[1]).width + 24;
          ctx.fillStyle = "rgba(15,23,42,0.8)";
          ctx.fillRect(pair[0] - tw / 2, bleedPx + 12, tw, 38);
          ctx.fillStyle = "#fbbf24";
          ctx.fillText(pair[1], pair[0], bleedPx + 39);
        });
        ctx.restore();
      }
    }

    document.getElementById("pxReadout").textContent =
      "Total Print w/ Bleed: " + totalWmm + " × " + totalHmm + " mm (" + W + " × " + H + " px @ 300 DPI)";
  }

  function applyPreset(id) {
    var p = presets.find(function (x) { return x.id === id; }) || presets[0];
    state.presetId = p.id;
    presetSelect.value = p.id;
    state.w = p.w; state.h = p.h; state.bleed = p.bleed; state.safe = p.safe;
    state.mirror = p.mirror; state.mugOverlay = !!p.mug; state.shape = p.shape || "rect";
    if (p.mug && state.layout === "1-full") state.layout = "2-spine";
    if (!p.mug && (state.layout === "2-spine" || state.layout === "8-mug")) state.layout = "1-full";

    document.getElementById("wMm").value = state.w;
    document.getElementById("hMm").value = state.h;
    document.getElementById("bleedMm").value = state.bleed;
    document.getElementById("safeMm").value = state.safe;
    document.getElementById("blankShape").value = state.shape;
    document.getElementById("mirrorChk").checked = state.mirror;
    document.getElementById("mugOverlayChk").checked = state.mugOverlay;
    document.getElementById("layoutMode").value = state.layout;
    document.getElementById("activeBlankHeading").textContent = p.name;
    document.getElementById("activeDimSub").textContent =
      p.w + " × " + p.h + " mm Blank (+" + p.bleed + "mm Bleed) • " + (p.mirror ? "Auto-Mirror ON" : "Mirror OFF");

    document.getElementById("pressInfoBox").innerHTML =
      "<strong>" + p.name + "</strong><br>" +
      "Temp: <strong>" + p.temp + "</strong> • Time: <strong>" + p.time + "</strong> • Pressure: <strong>" + p.press + "</strong><br>" +
      "Mirror: <strong>" + (p.mirror ? "YES" : "NO") + "</strong><br>" +
      "<span style='color:#cbd5e1;'>Tip: " + p.tip + "</span>";

    applyColorProfile(p.profile || "neutral");
    render(false);
  }

  function applyColorProfile(prof) {
    document.getElementById("colorProfile").value = prof;
    var map = {
      neutral: { sat: 0, shd: 0, con: 0, bri: 0 },
      glass: { sat: 26, shd: 24, con: 14, bri: 4 },
      mug: { sat: 18, shd: 10, con: 10, bri: 2 },
      slate: { sat: 22, shd: 18, con: 18, bri: 5 },
      fabric: { sat: 24, shd: 8, con: 12, bri: 3 }
    };
    var v = map[prof] || map.neutral;
    state.sat = v.sat; state.shd = v.shd; state.con = v.con; state.bri = v.bri;
    ["sat", "shd", "con", "bri"].forEach(function (k) {
      document.getElementById(k + "R").value = state[k];
      document.getElementById(k + "V").textContent = state[k];
    });
  }

  // Page 1 / Page 2 switching
  function setPage(n) {
    document.getElementById("page1Panel").classList.toggle("hidden", n !== 1);
    document.getElementById("page2Panel").classList.toggle("hidden", n !== 2);
    document.getElementById("tabPage1").classList.toggle("active", n === 1);
    document.getElementById("tabPage2").classList.toggle("active", n === 2);
  }
  document.getElementById("tabPage1").onclick = function () { setPage(1); };
  document.getElementById("tabPage2").onclick = function () { setPage(2); };
  document.getElementById("goPage2Btn").onclick = function () { setPage(2); };
  document.getElementById("backPage1Btn").onclick = function () { setPage(1); };
  document.getElementById("quickGroupSwitchBtn").onclick = function () { setPage(1); presetSelect.focus(); };

  // Bindings
  presetSelect.onchange = function () { applyPreset(this.value); };
  ["wMm", "hMm", "bleedMm", "safeMm"].forEach(function (id) {
    document.getElementById(id).oninput = function () {
      state.w = Math.max(10, Number(document.getElementById("wMm").value) || 100);
      state.h = Math.max(10, Number(document.getElementById("hMm").value) || 100);
      state.bleed = Math.max(0, Number(document.getElementById("bleedMm").value) || 0);
      state.safe = Math.max(0, Number(document.getElementById("safeMm").value) || 0);
      render(false);
    };
  });
  document.getElementById("blankShape").onchange = function () { state.shape = this.value; render(false); };
  document.getElementById("mirrorChk").onchange = function () { state.mirror = this.checked; render(false); };
  document.getElementById("guidesChk").onchange = function () { state.guides = this.checked; render(false); };
  document.getElementById("mugOverlayChk").onchange = function () { state.mugOverlay = this.checked; render(false); };

  document.getElementById("bgCol1").oninput = function () { state.bg1 = this.value; render(false); };
  document.getElementById("bgCol2").oninput = function () { state.bg2 = this.value; render(false); };
  document.getElementById("bgStyle").onchange = function () { state.bgStyle = this.value; render(false); };
  document.getElementById("separateSpineChk").onchange = function () {
    state.separateSpine = this.checked;
    document.getElementById("spineColorWrap").classList.toggle("hidden", !this.checked);
    render(false);
  };
  document.getElementById("spineCol").oninput = function () { state.spineCol = this.value; render(false); };

  document.getElementById("layoutMode").onchange = function () { state.layout = this.value; render(false); };
  document.getElementById("slotMask").onchange = function () { state.mask = this.value; render(false); };
  document.getElementById("slotPad").oninput = function () { state.padPct = Number(this.value) || 0; render(false); };
  document.getElementById("slotZoom").oninput = function () {
    var sl = state.slots[state.activeSlot];
    if (sl) { sl.zoom = Number(this.value); document.getElementById("zoomVal").textContent = sl.zoom; render(false); }
  };
  document.getElementById("slotBorder").oninput = function () {
    state.borderPx = Number(this.value);
    document.getElementById("borderVal").textContent = state.borderPx;
    render(false);
  };
  document.getElementById("slotBorderCol").oninput = function () { state.borderCol = this.value; render(false); };

  document.getElementById("photoInput").onchange = function (e) {
    var files = Array.from(e.target.files || []);
    files.forEach(function (file, i) {
      var targetIdx = (state.activeSlot + i) % state.slots.length;
      var reader = new FileReader();
      reader.onload = function (ev) {
        var im = new Image();
        im.onload = function () {
          state.slots[targetIdx] = { img: im, panX: 0, panY: 0, zoom: 100 };
          renderSlotPills(state.slots.length);
          render(false);
        };
        im.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };
  document.getElementById("clearSlotBtn").onclick = function () {
    if (state.slots[state.activeSlot]) {
      state.slots[state.activeSlot] = { img: null, panX: 0, panY: 0, zoom: 100 };
      renderSlotPills(state.slots.length);
      render(false);
    }
  };

  // Draggable Text Controls
  function syncTextUI() {
    var box = document.getElementById("textControls");
    if (state.activeText < 0 || !state.texts[state.activeText]) { box.classList.add("hidden"); return; }
    box.classList.remove("hidden");
    var t = state.texts[state.activeText];
    document.getElementById("editTextStr").value = t.str;
    document.getElementById("textFont").value = t.font;
    document.getElementById("textSize").value = t.size;
    document.getElementById("textRot").value = t.rot || 0;
    document.getElementById("textCol").value = t.col;
    document.getElementById("textStroke").value = t.stroke;
  }
  document.getElementById("addTextBtn").onclick = function () {
    var s = document.getElementById("newTextStr").value.trim() || "Your Text";
    state.texts.push({ str: s, x: 0.5, y: 0.5, size: 26, font: "Georgia, serif", col: "#111827", stroke: "#ffffff", rot: 0 });
    state.activeText = state.texts.length - 1;
    document.getElementById("newTextStr").value = "";
    syncTextUI(); render(false);
  };
  document.getElementById("snapTextLeft").onclick = function () {
    if (state.activeText >= 0) { state.texts[state.activeText].x = 0.23; render(false); }
  };
  document.getElementById("snapTextSpine").onclick = function () {
    if (state.activeText >= 0) { state.texts[state.activeText].x = 0.5; render(false); }
  };
  document.getElementById("snapTextRight").onclick = function () {
    if (state.activeText >= 0) { state.texts[state.activeText].x = 0.77; render(false); }
  };
  document.getElementById("editTextStr").oninput = function () {
    if (state.activeText >= 0) { state.texts[state.activeText].str = this.value; render(false); }
  };
  document.getElementById("textFont").onchange = function () {
    if (state.activeText >= 0) { state.texts[state.activeText].font = this.value; render(false); }
  };
  document.getElementById("textSize").oninput = function () {
    if (state.activeText >= 0) { state.texts[state.activeText].size = Number(this.value) || 24; render(false); }
  };
  document.getElementById("textRot").oninput = function () {
    if (state.activeText >= 0) { state.texts[state.activeText].rot = Number(this.value) || 0; render(false); }
  };
  document.getElementById("textCol").oninput = function () {
    if (state.activeText >= 0) { state.texts[state.activeText].col = this.value; render(false); }
  };
  document.getElementById("textStroke").oninput = function () {
    if (state.activeText >= 0) { state.texts[state.activeText].stroke = this.value; render(false); }
  };
  document.getElementById("delTextBtn").onclick = function () {
    if (state.activeText >= 0) { state.texts.splice(state.activeText, 1); state.activeText = state.texts.length - 1; syncTextUI(); render(false); }
  };

  // Mouse Dragging for Text & Slot Photos (handles Mirror Mode seamlessly)
  var drag = null;
  function getCanvasCoords(e) {
    var rect = canvas.getBoundingClientRect();
    var cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
    var cy = ((e.clientY - rect.top) / rect.height) * canvas.height;
    if (state.mirror) cx = canvas.width - cx;
    return { x: cx, y: cy, rawX: e.clientX, rawY: e.clientY, scale: canvas.width / rect.width };
  }
  canvas.addEventListener("pointerdown", function (e) {
    var pt = getCanvasCoords(e);
    // Check texts first (topmost)
    for (var i = state.texts.length - 1; i >= 0; i--) {
      var t = state.texts[i];
      var tx = t.x * canvas.width, ty = t.y * canvas.height;
      var hitR = Math.max(80, (t.size * 300) / 72);
      if (Math.abs(pt.x - tx) < hitR * 1.6 && Math.abs(pt.y - ty) < hitR * 0.8) {
        state.activeText = i; syncTextUI();
        drag = { mode: "text", idx: i, startX: pt.rawX, startY: pt.rawY, origX: t.x, origY: t.y, scale: pt.scale };
        canvas.setPointerCapture(e.pointerId); render(false); return;
      }
    }
    // Check photo slots
    var rects = getLayoutRects(state.layout, canvas.width, canvas.height, mmToPx(state.bleed), state.padPct);
    for (var s = 0; s < rects.length; s++) {
      var r = rects[s];
      if (pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h) {
        state.activeSlot = s;
        document.getElementById("slotZoom").value = state.slots[s].zoom;
        document.getElementById("zoomVal").textContent = state.slots[s].zoom;
        renderSlotPills(rects.length);
        drag = { mode: "slot", idx: s, startX: pt.rawX, startY: pt.rawY, origX: state.slots[s].panX, origY: state.slots[s].panY, scale: pt.scale };
        canvas.setPointerCapture(e.pointerId); render(false); return;
      }
    }
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!drag) return;
    var dx = (e.clientX - drag.startX) * drag.scale * (state.mirror ? -1 : 1);
    var dy = (e.clientY - drag.startY) * drag.scale;
    if (drag.mode === "text") {
      var t = state.texts[drag.idx];
      t.x = Math.max(0.02, Math.min(0.98, drag.origX + dx / canvas.width));
      t.y = Math.max(0.04, Math.min(0.96, drag.origY + dy / canvas.height));
    } else if (drag.mode === "slot") {
      var sl = state.slots[drag.idx];
      sl.panX = drag.origX + dx; sl.panY = drag.origY + dy;
    }
    render(false);
  });
  canvas.addEventListener("pointerup", function () { drag = null; });

  // Colour sliders
  document.getElementById("colorProfile").onchange = function () { applyColorProfile(this.value); render(false); };
  ["sat", "shd", "con", "bri"].forEach(function (k) {
    document.getElementById(k + "R").oninput = function () {
      state[k] = Number(this.value);
      document.getElementById(k + "V").textContent = state[k];
      render(false);
    };
  });
  document.getElementById("resetColBtn").onclick = function () { applyColorProfile("neutral"); render(false); };

  // Inject genuine 300 DPI pHYs chunk into PNG (11811 pixels per metre)
  function inject300DpiPhys(dataUrl) {
    var bin = atob(dataUrl.split(",")[1]);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    var ppm = 11811; // 300 DPI
    var phys = new Uint8Array([
      0, 0, 0, 9, 112, 72, 89, 115,
      (ppm >> 24) & 255, (ppm >> 16) & 255, (ppm >> 8) & 255, ppm & 255,
      (ppm >> 24) & 255, (ppm >> 16) & 255, (ppm >> 8) & 255, ppm & 255,
      1, 0, 0, 0, 0
    ]);
    // CRC32 for pHYs chunk
    var crcTable = [];
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      crcTable[n] = c;
    }
    var crc = 0xffffffff;
    for (var j = 4; j < 17; j++) crc = crcTable[(crc ^ phys[j]) & 0xff] ^ (crc >>> 8);
    crc = (crc ^ 0xffffffff) >>> 0;
    phys[17] = (crc >> 24) & 255; phys[18] = (crc >> 16) & 255; phys[19] = (crc >> 8) & 255; phys[20] = crc & 255;

    var out = new Uint8Array(bytes.length + phys.length);
    out.set(bytes.subarray(0, 33), 0);
    out.set(phys, 33);
    out.set(bytes.subarray(33), 33 + phys.length);
    return new Blob([out], { type: "image/png" });
  }

  document.getElementById("downloadPngBtn").onclick = function () {
    render(true);
    var url = canvas.toDataURL("image/png");
    render(false);
    var blob = inject300DpiPhys(url);
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = state.presetId + "-300dpi-" + (state.w + state.bleed * 2) + "x" + (state.h + state.bleed * 2) + "mm.png";
    a.click();
  };

  document.getElementById("printExactBtn").onclick = function () {
    render(true);
    var url = canvas.toDataURL("image/png");
    render(false);
    var copies = Math.max(1, Math.min(12, Number(document.getElementById("printCopies").value) || 1));
    var area = document.getElementById("printArea");
    area.innerHTML = "";
    var wMmStr = (state.w + state.bleed * 2) + "mm";
    var hMmStr = (state.h + state.bleed * 2) + "mm";
    for (var i = 0; i < copies; i++) {
      var im = document.createElement("img");
      im.src = url;
      im.style.width = wMmStr;
      im.style.height = hMmStr;
      area.appendChild(im);
    }
    setTimeout(function () { window.print(); }, 150);
  };

  // Read ?blank= query param from Home Page buttons
  var params = new URLSearchParams(window.location.search);
  var initialBlank = params.get("blank") || "mug-11oz";
  applyPreset(initialBlank);
})();
