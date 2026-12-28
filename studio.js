(function () {
  var groups = window.SUB_GROUPS || [];
  var presets = window.SUB_PRESETS || [];
  var DPI = 300;
  var MM_TO_PX = DPI / 25.4;

  var canvas = document.getElementById("studioCanvas");
  var ctx = canvas.getContext("2d");
  var presetSelect = document.getElementById("presetSelect");
  var wInput = document.getElementById("wInput");
  var hInput = document.getElementById("hInput");
  var bleedInput = document.getElementById("bleedInput");
  var safeInput = document.getElementById("safeInput");
  var guideCheck = document.getElementById("guideCheck");
  var mugOverlayCheck = document.getElementById("mugOverlayCheck");
  var mirrorCheck = document.getElementById("mirrorCheck");
  var liveFlipCheck = document.getElementById("liveFlipCheck");

  var bgStyleSelect = document.getElementById("bgStyleSelect");
  var bgColor1 = document.getElementById("bgColor1");
  var bgColor2 = document.getElementById("bgColor2");
  var slotInsetRange = document.getElementById("slotInsetRange");
  var layoutSelect = document.getElementById("layoutSelect");
  var slotSelect = document.getElementById("slotSelect");
  var slotMask = document.getElementById("slotMask");
  var slotZoom = document.getElementById("slotZoom");
  var slotRot = document.getElementById("slotRot");
  var slotBorderW = document.getElementById("slotBorderW");
  var slotBorderCol = document.getElementById("slotBorderCol");
  var spineText = document.getElementById("spineText");

  var cSat = document.getElementById("cSat");
  var cCon = document.getElementById("cCon");
  var cBri = document.getElementById("cBri");
  var cSha = document.getElementById("cSha");
  var cWarm = document.getElementById("cWarm");

  var SWATCHES = [
    { name: "Pure White", c1: "#ffffff", c2: "#e2e8f0" },
    { name: "Jet Black", c1: "#111827", c2: "#374151" },
    { name: "Royal Navy", c1: "#1e3a8a", c2: "#93c5fd" },
    { name: "Sage Green", c1: "#d1fae5", c2: "#6ee7b7" },
    { name: "Blush Pink", c1: "#fce7f3", c2: "#f9a8d4" },
    { name: "Baby Sky", c1: "#e0f2fe", c2: "#7dd3fc" },
    { name: "Warm Cream", c1: "#fef3c7", c2: "#fde68a" },
    { name: "Deep Burgundy", c1: "#7f1d1d", c2: "#fca5a5" },
    { name: "Forest Emerald", c1: "#064e3b", c2: "#6ee7b7" },
    { name: "Charcoal Slate", c1: "#334155", c2: "#94a3b8" }
  ];

  var PROFILES = {
    neutral: { sat: 100, con: 100, bri: 100, sha: 0, warm: 0 },
    mug:     { sat: 114, con: 108, bri: 102, sha: 10, warm: 4 },
    glass:   { sat: 126, con: 112, bri: 104, sha: 22, warm: 6 },
    slate:   { sat: 122, con: 115, bri: 106, sha: 20, warm: 5 },
    fabric:  { sat: 118, con: 110, bri: 103, sha: 12, warm: 3 }
  };

  var state = {
    preset: presets[0],
    slots: [],
    activeSlot: 0,
    texts: [],
    activeText: -1,
    drag: null
  };

  function ensureSlot(i) {
    while (state.slots.length <= i) {
      state.slots.push({ img: null, panX: 0, panY: 0, zoom: 100, rot: 0, mask: "rect", bw: 0, bc: "#ffffff" });
    }
    return state.slots[i];
  }

  // Build Swatches (Full Mug & Spine Coverage)
  var swatchWrap = document.getElementById("bgSwatches");
  SWATCHES.forEach(function (sw, idx) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "swatch" + (idx === 0 ? " active" : "");
    b.title = sw.name + " (Covers full wrap & spine)";
    b.style.background = sw.c1;
    b.addEventListener("click", function () {
      bgColor1.value = sw.c1;
      bgColor2.value = sw.c2;
      Array.prototype.forEach.call(swatchWrap.children, function (el) { el.classList.remove("active"); });
      b.classList.add("active");
      render();
    });
    swatchWrap.appendChild(b);
  });

  // Populate Grouped Blanks
  function initPresets() {
    presetSelect.innerHTML = "";
    groups.forEach(function (g) {
      var list = presets.filter(function (p) { return p.group === g.id; });
      if (!list.length) return;
      var og = document.createElement("optgroup");
      og.label = g.icon + " " + g.name;
      list.forEach(function (p) {
        var opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = p.name + " (" + p.w + "×" + p.h + "mm)";
        og.appendChild(opt);
      });
      presetSelect.appendChild(og);
    });

    var params = new URLSearchParams(window.location.search);
    var pid = params.get("blank");
    var found = presets.find(function (p) { return p.id === pid; }) || presets[0];
    if (found) applyPreset(found.id);
  }

  function applyPreset(id) {
    var p = presets.find(function (x) { return x.id === id; }) || presets[0];
    state.preset = p;
    presetSelect.value = p.id;
    wInput.value = p.w;
    hInput.value = p.h;
    bleedInput.value = p.bleed;
    safeInput.value = p.safe;
    mirrorCheck.checked = !!p.mirror;
    mugOverlayCheck.checked = !!p.mug;
    document.getElementById("activeBlankSub").textContent = p.name + " — " + p.w + "×" + p.h + "mm (+" + p.bleed + "mm bleed)";
    applyProfile(p.profile || "neutral");
    document.getElementById("pressInfoBox").innerHTML =
      "<strong>" + p.name + "</strong><br>" +
      "Temp: <b>" + p.temp + "</b> | Time: <b>" + p.time + "</b> | Pressure: <b>" + p.press + "</b><br>" +
      "Mirror Rule: <b>" + (p.mirror ? "MIRROR ON" : "DO NOT MIRROR") + "</b><br>" +
      "<span style='color:#94a3b8'>" + p.tip + "</span>";
    syncSlotsUI();
    render();
  }

  function applyProfile(key) {
    var pr = PROFILES[key] || PROFILES.neutral;
    cSat.value = pr.sat; cCon.value = pr.con; cBri.value = pr.bri; cSha.value = pr.sha; cWarm.value = pr.warm;
    Array.prototype.forEach.call(document.querySelectorAll("#profileBtns .pill-btn"), function (b) {
      b.classList.toggle("active", b.getAttribute("data-profile") === key);
    });
  }

  // Compute Slot Boxes in Pixels (Inside Cut Box or Full Bleed)
  function getSlotRects(W, H, bleedPx) {
    var mode = layoutSelect.value;
    var pad = Number(slotInsetRange.value) * MM_TO_PX;
    var cx = bleedPx, cy = bleedPx, cw = W - bleedPx * 2, ch = H - bleedPx * 2;
    if (mode === "1-full") {
      return [{ x: 0, y: 0, w: W, h: H, label: "Slot 1: Full Wrap" }];
    }
    if (mode === "1-inset") {
      var p1 = Math.max(pad, 4 * MM_TO_PX);
      return [{ x: cx + p1, y: cy + p1, w: cw - p1 * 2, h: ch - p1 * 2, label: "Slot 1: Framed Photo" }];
    }
    if (mode === "1-left") {
      return [{ x: cx + pad, y: cy + pad, w: cw * 0.44 - pad * 1.5, h: ch - pad * 2, label: "Slot 1: Left Mug Side" }];
    }
    if (mode === "1-right") {
      return [{ x: cx + cw * 0.56 + pad * 0.5, y: cy + pad, w: cw * 0.44 - pad * 1.5, h: ch - pad * 2, label: "Slot 1: Right Mug Side" }];
    }
    if (mode === "2-sides") {
      var sw2 = (cw - pad * 3) / 2;
      return [
        { x: cx + pad, y: cy + pad, w: sw2, h: ch - pad * 2, label: "Slot 1: Left Side" },
        { x: cx + pad * 2 + sw2, y: cy + pad, w: sw2, h: ch - pad * 2, label: "Slot 2: Right Side" }
      ];
    }
    if (mode === "2-spine") {
      var spineW = Math.max(cw * 0.16, 26 * MM_TO_PX);
      var sideW = (cw - spineW - pad * 4) / 2;
      return [
        { x: cx + pad, y: cy + pad, w: sideW, h: ch - pad * 2, label: "Slot 1: Left Mug Side" },
        { x: cx + cw - pad - sideW, y: cy + pad, w: sideW, h: ch - pad * 2, label: "Slot 2: Right Mug Side" }
      ];
    }
    if (mode === "3-wrap") {
      var w3 = (cw - pad * 4) / 3;
      return [0, 1, 2].map(function (i) {
        return { x: cx + pad + i * (w3 + pad), y: cy + pad, w: w3, h: ch - pad * 2, label: "Slot " + (i + 1) + (i === 0 ? ": Left" : i === 1 ? ": Centre/Spine" : ": Right") };
      });
    }
    if (mode === "2x2-grid") {
      var gw = (cw - pad * 3) / 2, gh = (ch - pad * 3) / 2;
      return [
        { x: cx + pad, y: cy + pad, w: gw, h: gh, label: "Slot 1: Top Left" },
        { x: cx + pad * 2 + gw, y: cy + pad, w: gw, h: gh, label: "Slot 2: Top Right" },
        { x: cx + pad, y: cy + pad * 2 + gh, w: gw, h: gh, label: "Slot 3: Bottom Left" },
        { x: cx + pad * 2 + gw, y: cy + pad * 2 + gh, w: gw, h: gh, label: "Slot 4: Bottom Right" }
      ];
    }
    if (mode === "4-row") {
      var sq = Math.min((cw - pad * 5) / 4, ch - pad * 2);
      var startX = cx + (cw - (sq * 4 + pad * 3)) / 2;
      var startY = cy + (ch - sq) / 2;
      return [0, 1, 2, 3].map(function (i) {
        return { x: startX + i * (sq + pad), y: startY, w: sq, h: sq, label: "Square " + (i + 1) };
      });
    }
    if (mode === "4-sq-center") {
      var s2 = Math.min((cw - pad * 3) / 2, (ch - pad * 3) / 2);
      var sx = cx + (cw - (s2 * 2 + pad)) / 2;
      var sy = cy + (ch - (s2 * 2 + pad)) / 2;
      return [
        { x: sx, y: sy, w: s2, h: s2, label: "Square 1: Top Left" },
        { x: sx + s2 + pad, y: sy, w: s2, h: s2, label: "Square 2: Top Right" },
        { x: sx, y: sy + s2 + pad, w: s2, h: s2, label: "Square 3: Bottom Left" },
        { x: sx + s2 + pad, y: sy + s2 + pad, w: s2, h: s2, label: "Square 4: Bottom Right" }
      ];
    }
    if (mode === "8-mug") {
      var out = [];
      var centers = [cx + cw * 0.24, cx + cw * 0.76];
      var cell = Math.min((cw * 0.42 - pad * 2) / 2, (ch - pad * 3) / 2);
      centers.forEach(function (mc, side) {
        var bx = mc - (cell * 2 + pad) / 2;
        var by = cy + (ch - (cell * 2 + pad)) / 2;
        for (var r = 0; r < 2; r++) {
          for (var c = 0; c < 2; c++) {
            out.push({ x: bx + c * (cell + pad), y: by + r * (cell + pad), w: cell, h: cell, label: (side === 0 ? "Left " : "Right ") + "Sq " + (r * 2 + c + 1) });
          }
        }
      });
      return out;
    }
    return [{ x: 0, y: 0, w: W, h: H, label: "Slot 1" }];
  }

  function syncSlotsUI() {
    var rects = getSlotRects(1000, 500, 20);
    slotSelect.innerHTML = "";
    rects.forEach(function (r, idx) {
      ensureSlot(idx);
      var opt = document.createElement("option");
      opt.value = idx;
      opt.textContent = r.label + (state.slots[idx].img ? " ✓" : " (Empty)");
      slotSelect.appendChild(opt);
    });
    if (state.activeSlot >= rects.length) state.activeSlot = 0;
    slotSelect.value = state.activeSlot;
    loadSlotControls();
  }

  function loadSlotControls() {
    var s = ensureSlot(state.activeSlot);
    slotMask.value = s.mask;
    slotZoom.value = s.zoom;
    slotRot.value = s.rot;
    slotBorderW.value = s.bw;
    slotBorderCol.value = s.bc;
  }

  // Draw Full-Space Background (Covers Whole Wrap, Bleed & Centre Spine!)
  function drawFullBackground(g, W, H) {
    var style = bgStyleSelect.value;
    var c1 = bgColor1.value;
    var c2 = bgColor2.value;
    g.save();
    if (style === "gradient") {
      var grad = g.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, c1);
      grad.addColorStop(1, c2);
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);
    } else if (style === "vignette") {
      var rg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.12, W / 2, H / 2, Math.max(W, H) * 0.7);
      rg.addColorStop(0, "#ffffff");
      rg.addColorStop(1, c1);
      g.fillStyle = rg;
      g.fillRect(0, 0, W, H);
    } else {
      g.fillStyle = c1;
      g.fillRect(0, 0, W, H);
    }

    if (style === "dots") {
      var step = Math.round(8 * MM_TO_PX);
      var rad = Math.round(1.6 * MM_TO_PX);
      g.fillStyle = c2;
      for (var y = step / 2; y < H + step; y += step) {
        var rowOff = (Math.round(y / step) % 2) * (step / 2);
        for (var x = step / 2 - rowOff; x < W + step; x += step) {
          g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
        }
      }
    } else if (style === "stripes") {
      var sw = Math.round(6 * MM_TO_PX);
      g.fillStyle = c2;
      g.translate(W / 2, H / 2);
      g.rotate(-Math.PI / 4);
      var diag = Math.hypot(W, H);
      for (var sx = -diag; sx < diag; sx += sw * 2) {
        g.fillRect(sx, -diag, sw, diag * 2);
      }
    }
    g.restore();
  }

  function traceMaskPath(g, r, mask) {
    var x = r.x, y = r.y, w = r.w, h = r.h;
    g.beginPath();
    if (mask === "circle") {
      g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else if (mask === "round") {
      var cr = Math.min(w, h) * 0.12;
      g.moveTo(x + cr, y);
      g.arcTo(x + w, y, x + w, y + h, cr);
      g.arcTo(x + w, y + h, x, y + h, cr);
      g.arcTo(x, y + h, x, y, cr);
      g.arcTo(x, y, x + w, y, cr);
      g.closePath();
    } else if (mask === "arch") {
      var ar = w / 2;
      var topCy = y + Math.min(ar, h * 0.45);
      g.moveTo(x, y + h);
      g.lineTo(x, topCy);
      g.ellipse(x + w / 2, topCy, w / 2, topCy - y, 0, Math.PI, 0, false);
      g.lineTo(x + w, y + h);
      g.closePath();
    } else if (mask === "heart") {
      var topY = y + h * 0.28;
      g.moveTo(x + w / 2, y + h * 0.96);
      g.bezierCurveTo(x + w * 0.05, y + h * 0.68, x, y + h * 0.36, x, topY);
      g.bezierCurveTo(x, y + h * 0.04, x + w * 0.36, y + h * 0.02, x + w / 2, y + h * 0.24);
      g.bezierCurveTo(x + w * 0.64, y + h * 0.02, x + w, y + h * 0.04, x + w, topY);
      g.bezierCurveTo(x + w, y + h * 0.36, x + w * 0.95, y + h * 0.68, x + w / 2, y + h * 0.96);
      g.closePath();
    } else {
      g.rect(x, y, w, h);
    }
  }

  function renderToCanvas(targetCanvas, includeGuides, forceMirror) {
    var wMm = Math.max(20, Number(wInput.value) || 210);
    var hMm = Math.max(20, Number(hInput.value) || 95);
    var bleedMm = Math.max(0, Number(bleedInput.value) || 0);
    var safeMm = Math.max(0, Number(safeInput.value) || 0);

    var totalWMm = wMm + bleedMm * 2;
    var totalHMm = hMm + bleedMm * 2;
    var W = Math.round(totalWMm * MM_TO_PX);
    var H = Math.round(totalHMm * MM_TO_PX);
    var bleedPx = bleedMm * MM_TO_PX;
    var safePx = (bleedMm + safeMm) * MM_TO_PX;

    if (targetCanvas.width !== W || targetCanvas.height !== H) {
      targetCanvas.width = W;
      targetCanvas.height = H;
    }
    var g = targetCanvas.getContext("2d");
    g.save();
    g.clearRect(0, 0, W, H);

    if (forceMirror) {
      g.translate(W, 0);
      g.scale(-1, 1);
    }

    // 1. Full-Bleed & Full-Spine Background
    drawFullBackground(g, W, H);

    // 2. Photo Collage Slots + Colour Booster
    var rects = getSlotRects(W, H, bleedPx);
    var sat = Number(cSat.value), con = Number(cCon.value), bri = Number(cBri.value);
    var sha = Number(cSha.value), warm = Number(cWarm.value);
    var filterStr = "saturate(" + sat + "%) contrast(" + con + "%) brightness(" + (bri + sha * 0.25) + "%)";

    rects.forEach(function (r, idx) {
      var s = ensureSlot(idx);
      if (!s.img) return;
      g.save();
      traceMaskPath(g, r, s.mask);
      g.clip();
      g.filter = filterStr;

      var baseScale = Math.max(r.w / s.img.width, r.h / s.img.height);
      var sc = baseScale * (s.zoom / 100);
      g.translate(r.x + r.w / 2 + s.panX, r.y + r.h / 2 + s.panY);
      g.rotate((s.rot * Math.PI) / 180);
      g.drawImage(s.img, (-s.img.width * sc) / 2, (-s.img.height * sc) / 2, s.img.width * sc, s.img.height * sc);
      g.filter = "none";

      if (sha > 0) {
        g.globalCompositeOperation = "screen";
        g.fillStyle = "rgba(40,40,40," + (sha / 180).toFixed(3) + ")";
        g.fillRect(-W, -H, W * 2, H * 2);
      }
      if (warm !== 0) {
        g.globalCompositeOperation = "soft-light";
        g.fillStyle = warm > 0 ? "rgba(255,160,60," + (warm / 130).toFixed(3) + ")" : "rgba(70,150,255," + (-warm / 130).toFixed(3) + ")";
        g.fillRect(-W, -H, W * 2, H * 2);
      }
      g.restore();

      if (s.bw > 0) {
        g.save();
        traceMaskPath(g, r, s.mask);
        g.lineWidth = s.bw * (MM_TO_PX * 0.25);
        g.strokeStyle = s.bc;
        g.stroke();
        g.restore();
      }
    });

    // 3. Optional Centre Spine Text (over full background colour)
    var sp = (spineText.value || "").trim();
    if (sp) {
      g.save();
      g.font = "bold " + Math.round(16 * (DPI / 72)) + "px " + document.getElementById("txtFont").value;
      g.fillStyle = document.getElementById("txtColor").value;
      g.strokeStyle = document.getElementById("txtStrokeCol").value;
      g.lineWidth = Number(document.getElementById("txtStrokeW").value) * 3;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.translate(W / 2, H / 2);
      g.rotate(-Math.PI / 2);
      if (g.lineWidth > 0) g.strokeText(sp, 0, 0);
      g.fillText(sp, 0, 0);
      g.restore();
    }

    // 4. Draggable Text Layers
    state.texts.forEach(function (t, ti) {
      g.save();
      var pxSize = Math.round(t.size * (DPI / 72));
      g.font = "bold " + pxSize + "px " + t.font;
      g.textAlign = "center";
      g.textBaseline = "middle";
      var tx = t.x * W, ty = t.y * H;
      if (t.sw > 0) {
        g.lineJoin = "round";
        g.lineWidth = t.sw * 3;
        g.strokeStyle = t.sc;
        g.strokeText(t.text, tx, ty);
      }
      g.fillStyle = t.color;
      g.fillText(t.text, tx, ty);

      if (includeGuides && ti === state.activeText) {
        var mw = g.measureText(t.text).width + 36;
        g.strokeStyle = "#38bdf8";
        g.lineWidth = 5;
        g.setLineDash([12, 8]);
        g.strokeRect(tx - mw / 2, ty - pxSize * 0.65, mw, pxSize * 1.3);
      }
      g.restore();
    });

    // 5. Visual Guides & Mug Position Overlay (Never Exported!)
    if (includeGuides) {
      if (mugOverlayCheck.checked) {
        rects.forEach(function (r, idx) {
          var s = ensureSlot(idx);
          g.save();
          traceMaskPath(g, r, s.mask);
          g.strokeStyle = idx === state.activeSlot ? "#38bdf8" : "rgba(56,189,248,0.55)";
          g.lineWidth = idx === state.activeSlot ? 7 : 4;
          g.setLineDash([16, 10]);
          g.stroke();
          if (!s.img) {
            g.fillStyle = "rgba(15,23,42,0.55)";
            g.fillRect(r.x + r.w / 2 - 170, r.y + r.h / 2 - 36, 340, 72);
            g.fillStyle = "#f8fafc";
            g.font = "bold 30px sans-serif";
            g.textAlign = "center";
            g.textBaseline = "middle";
            g.fillText(r.label, r.x + r.w / 2, r.y + r.h / 2);
          }
          g.restore();
        });

        // Mug Left / Centre Spine / Right Zone Markers
        var cw = W - bleedPx * 2;
        var zones = [
          { x: bleedPx + cw * 0.24, lbl: "LEFT MUG SIDE" },
          { x: W / 2, lbl: "CENTRE SPINE" },
          { x: bleedPx + cw * 0.76, lbl: "RIGHT MUG SIDE" }
        ];
        zones.forEach(function (z, zi) {
          g.save();
          g.strokeStyle = zi === 1 ? "rgba(250,204,21,0.85)" : "rgba(56,189,248,0.65)";
          g.lineWidth = 4;
          g.setLineDash([14, 10]);
          g.beginPath(); g.moveTo(z.x, bleedPx); g.lineTo(z.x, H - bleedPx); g.stroke();
          g.setLineDash([]);
          g.fillStyle = "rgba(15,23,42,0.78)";
          g.fillRect(z.x - 135, bleedPx + 14, 270, 42);
          g.fillStyle = zi === 1 ? "#fde047" : "#7dd3fc";
          g.font = "bold 24px sans-serif";
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.fillText(z.lbl, z.x, bleedPx + 35);
          g.restore();
        });
      }

      if (guideCheck.checked) {
        if (bleedPx > 0) {
          g.save();
          g.fillStyle = "rgba(239,68,68,0.18)";
          g.fillRect(0, 0, W, bleedPx);
          g.fillRect(0, H - bleedPx, W, bleedPx);
          g.fillRect(0, bleedPx, bleedPx, H - bleedPx * 2);
          g.fillRect(W - bleedPx, bleedPx, bleedPx, H - bleedPx * 2);
          g.strokeStyle = "#ffffff";
          g.lineWidth = 4;
          g.setLineDash([18, 12]);
          g.strokeRect(bleedPx, bleedPx, W - bleedPx * 2, H - bleedPx * 2);
          g.restore();
        }
        var shape = state.preset ? state.preset.shape : "rect";
        g.save();
        g.strokeStyle = "#22c55e";
        g.lineWidth = 4;
        g.setLineDash([14, 10]);
        traceMaskPath(g, { x: safePx, y: safePx, w: W - safePx * 2, h: H - safePx * 2 }, shape === "rect" ? "rect" : shape);
        g.stroke();
        g.restore();
      }
    }
    g.restore();

    if (targetCanvas === canvas) {
      document.getElementById("canvasMeta").textContent =
        "Full Print Size w/ Bleed: " + totalWMm.toFixed(0) + " × " + totalHMm.toFixed(0) + " mm (" +
        W + " × " + H + " px @ 300 DPI) | Export Mirror: " + (mirrorCheck.checked ? "ON" : "OFF");
    }
  }

  function render() {
    renderToCanvas(canvas, true, liveFlipCheck.checked);
  }

  // Canvas Mouse Dragging (Text Layers & Photo Slots)
  function toCanvasCoords(e) {
    var rect = canvas.getBoundingClientRect();
    var x = (e.clientX - rect.left) * (canvas.width / rect.width);
    var y = (e.clientY - rect.top) * (canvas.height / rect.height);
    if (liveFlipCheck.checked) x = canvas.width - x;
    return { x: x, y: y };
  }

  canvas.addEventListener("pointerdown", function (e) {
    var pt = toCanvasCoords(e);
    canvas.setPointerCapture(e.pointerId);

    // Check Text Hit First (Top-most first)
    for (var ti = state.texts.length - 1; ti >= 0; ti--) {
      var t = state.texts[ti];
      var pxSize = Math.round(t.size * (DPI / 72));
      ctx.font = "bold " + pxSize + "px " + t.font;
      var tw = Math.max(120, ctx.measureText(t.text).width + 40);
      var tx = t.x * canvas.width, ty = t.y * canvas.height;
      if (Math.abs(pt.x - tx) <= tw / 2 && Math.abs(pt.y - ty) <= pxSize * 0.7) {
        state.activeText = ti;
        syncTextUI();
        state.drag = { type: "text", idx: ti, startX: pt.x, startY: pt.y, origX: t.x, origY: t.y };
        render();
        return;
      }
    }

    // Check Photo Slot Hit
    var bleedPx = (Number(bleedInput.value) || 0) * MM_TO_PX;
    var rects = getSlotRects(canvas.width, canvas.height, bleedPx);
    for (var si = rects.length - 1; si >= 0; si--) {
      var r = rects[si];
      if (pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h) {
        state.activeSlot = si;
        slotSelect.value = si;
        loadSlotControls();
        var s = ensureSlot(si);
        state.drag = { type: "slot", idx: si, startX: pt.x, startY: pt.y, origX: s.panX, origY: s.panY };
        render();
        return;
      }
    }
  });

  canvas.addEventListener("pointermove", function (e) {
    if (!state.drag) return;
    var pt = toCanvasCoords(e);
    var dx = pt.x - state.drag.startX;
    var dy = pt.y - state.drag.startY;
    if (state.drag.type === "text") {
      var t = state.texts[state.drag.idx];
      t.x = Math.max(0.02, Math.min(0.98, state.drag.origX + dx / canvas.width));
      t.y = Math.max(0.04, Math.min(0.96, state.drag.origY + dy / canvas.height));
    } else if (state.drag.type === "slot") {
      var s = ensureSlot(state.drag.idx);
      s.panX = state.drag.origX + dx;
      s.panY = state.drag.origY + dy;
    }
    render();
  });

  window.addEventListener("pointerup", function () { state.drag = null; });

  // Upload Photos
  document.getElementById("photoInput").addEventListener("change", function (e) {
    var files = Array.prototype.slice.call(e.target.files || []);
    if (!files.length) return;
    var rects = getSlotRects(canvas.width || 1000, canvas.height || 500, 20);
    files.forEach(function (file, idx) {
      var reader = new FileReader();
      reader.onload = function (ev) {
        var im = new Image();
        im.onload = function () {
          var targetIdx = files.length === 1 ? state.activeSlot : Math.min(idx, Math.max(rects.length - 1, idx));
          var sl = ensureSlot(targetIdx);
          sl.img = im; sl.panX = 0; sl.panY = 0; sl.zoom = 100;
          syncSlotsUI();
          render();
        };
        im.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  });

  document.getElementById("clearPhotosBtn").addEventListener("click", function () {
    state.slots.forEach(function (s) { s.img = null; s.panX = 0; s.panY = 0; });
    syncSlotsUI();
    render();
  });

  // Draggable Text Controls
  function syncTextUI() {
    var list = document.getElementById("textList");
    list.innerHTML = "";
    state.texts.forEach(function (t, i) {
      var row = document.createElement("div");
      row.className = "text-chip" + (i === state.activeText ? " active" : "");
      row.innerHTML = "<span>" + t.text + "</span><button type='button' data-del='" + i + "' style='background:none;border:0;color:#f87171;cursor:pointer;font-weight:700'>✕</button>";
      row.addEventListener("click", function (ev) {
        if (ev.target.hasAttribute("data-del")) {
          state.texts.splice(i, 1);
          state.activeText = state.texts.length - 1;
        } else {
          state.activeText = i;
          document.getElementById("txtFont").value = t.font;
          document.getElementById("txtSize").value = t.size;
          document.getElementById("txtColor").value = t.color;
          document.getElementById("txtStrokeCol").value = t.sc;
          document.getElementById("txtStrokeW").value = t.sw;
        }
        syncTextUI();
        render();
      });
      list.appendChild(row);
    });
  }

  document.getElementById("addTextBtn").addEventListener("click", function () {
    var inp = document.getElementById("newTextInput");
    var val = (inp.value || "").trim() || "Custom Text";
    state.texts.push({
      text: val, x: 0.5, y: 0.5,
      font: document.getElementById("txtFont").value,
      size: Number(document.getElementById("txtSize").value),
      color: document.getElementById("txtColor").value,
      sc: document.getElementById("txtStrokeCol").value,
      sw: Number(document.getElementById("txtStrokeW").value)
    });
    state.activeText = state.texts.length - 1;
    inp.value = "";
    syncTextUI();
    render();
  });

  ["txtFont", "txtSize", "txtColor", "txtStrokeCol", "txtStrokeW"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", function () {
      if (state.activeText < 0 || !state.texts[state.activeText]) return;
      var t = state.texts[state.activeText];
      t.font = document.getElementById("txtFont").value;
      t.size = Number(document.getElementById("txtSize").value);
      t.color = document.getElementById("txtColor").value;
      t.sc = document.getElementById("txtStrokeCol").value;
      t.sw = Number(document.getElementById("txtStrokeW").value);
      render();
    });
  });

  // Wire Slot & Page Controls
  presetSelect.addEventListener("change", function () { applyPreset(presetSelect.value); });
  layoutSelect.addEventListener("change", function () { syncSlotsUI(); render(); });
  slotSelect.addEventListener("change", function () { state.activeSlot = Number(slotSelect.value); loadSlotControls(); render(); });

  [slotMask, slotZoom, slotRot, slotBorderW, slotBorderCol].forEach(function (el) {
    el.addEventListener("input", function () {
      var s = ensureSlot(state.activeSlot);
      s.mask = slotMask.value; s.zoom = Number(slotZoom.value);
      s.rot = Number(slotRot.value); s.bw = Number(slotBorderW.value); s.bc = slotBorderCol.value;
      render();
    });
  });

  [wInput, hInput, bleedInput, safeInput, guideCheck, mugOverlayCheck, mirrorCheck, liveFlipCheck,
   bgStyleSelect, bgColor1, bgColor2, slotInsetRange, spineText, cSat, cCon, cBri, cSha, cWarm].forEach(function (el) {
    el.addEventListener("input", render);
  });

  Array.prototype.forEach.call(document.querySelectorAll("#profileBtns .pill-btn"), function (b) {
    b.addEventListener("click", function () { applyProfile(b.getAttribute("data-profile")); render(); });
  });
  document.getElementById("resetColBtn").addEventListener("click", function () { applyProfile("neutral"); render(); });

  // 2-Page Tabs
  function setPage(n) {
    document.getElementById("tabPage1").classList.toggle("active", n === 1);
    document.getElementById("tabPage2").classList.toggle("active", n === 2);
    document.getElementById("panelPage1").classList.toggle("hidden", n !== 1);
    document.getElementById("panelPage2").classList.toggle("hidden", n !== 2);
  }
  document.getElementById("tabPage1").addEventListener("click", function () { setPage(1); });
  document.getElementById("tabPage2").addEventListener("click", function () { setPage(2); });
  document.getElementById("goPage2Btn").addEventListener("click", function () { setPage(2); });
  document.getElementById("backPage1Btn").addEventListener("click", function () { setPage(1); });

  // True 300 DPI PNG Export (pHYs Header Chunk)
  function inject300DpiPhys(dataUrl) {
    var bin = atob(dataUrl.split(",")[1]);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    var ppm = 11811; // 300 DPI in pixels/metre
    var phys = new Uint8Array(21);
    var dv = new DataView(phys.buffer);
    dv.setUint32(0, 9);
    phys.set([112, 72, 89, 115], 4); // "pHYs"
    dv.setUint32(8, ppm);
    dv.setUint32(12, ppm);
    phys[16] = 1;

    var crcTable = [];
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      crcTable[n] = c;
    }
    var crc = 0xffffffff;
    for (var j = 4; j < 17; j++) crc = crcTable[(crc ^ phys[j]) & 0xff] ^ (crc >>> 8);
    dv.setUint32(17, (crc ^ 0xffffffff) >>> 0);

    var out = new Uint8Array(bytes.length + 21);
    out.set(bytes.subarray(0, 33), 0);
    out.set(phys, 33);
    out.set(bytes.subarray(33), 54);
    return new Blob([out], { type: "image/png" });
  }

  function buildExportDataUrl() {
    var off = document.createElement("canvas");
    renderToCanvas(off, false, mirrorCheck.checked);
    return off.toDataURL("image/png");
  }

  document.getElementById("downloadPngBtn").addEventListener("click", function () {
    var blob = inject300DpiPhys(buildExportDataUrl());
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = (state.preset ? state.preset.id : "sublimation") + "-300dpi.png";
    a.click();
  });

  document.getElementById("printMmBtn").addEventListener("click", function () {
    var totalWMm = (Number(wInput.value) || 210) + (Number(bleedInput.value) || 0) * 2;
    var totalHMm = (Number(hInput.value) || 95) + (Number(bleedInput.value) || 0) * 2;
    var copies = Math.max(1, Math.min(12, Number(document.getElementById("printCopies").value) || 1));
    var url = buildExportDataUrl();
    var sheet = document.getElementById("printSheet");
    sheet.innerHTML = "";
    for (var i = 0; i < copies; i++) {
      var im = document.createElement("img");
      im.src = url;
      im.style.width = totalWMm + "mm";
      im.style.height = totalHMm + "mm";
      sheet.appendChild(im);
    }
    setTimeout(function () { window.print(); }, 180);
  });

  initPresets();
})();
