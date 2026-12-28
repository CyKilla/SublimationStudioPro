(function () {
  var groups = window.SUB_GROUPS || [];
  var presets = window.SUB_PRESETS || [];
  var MM_TO_PX = 300 / 25.4;
  var $ = function (id) { return document.getElementById(id); };

  var canvas = $("studioCanvas"), ctx = canvas.getContext("2d");
  var mugCanvas = $("mug3dCanvas"), mctx = mugCanvas.getContext("2d");
  var texCanvas = document.createElement("canvas"), tctx = texCanvas.getContext("2d");

  var activePreset = presets[0] || { id: "mug-11oz", name: "11oz Mug", w: 210, h: 95, bleed: 3, safe: 6, mirror: true, mug: true, profile: "mug", temp: "190°C", time: "180s", press: "Medium", tip: "" };

  var SWATCHES = [
    ["#ffffff", "#e2e8f0"], ["#fef3c7", "#fde68a"], ["#fce7f3", "#fbcfe8"], ["#dbeafe", "#bfdbfe"],
    ["#dcfce7", "#bbf7d0"], ["#f3e8ff", "#e9d5ff"], ["#1e293b", "#334155"], ["#0f172a", "#ca8a04"],
    ["#7f1d1d", "#fca5a5"], ["#134e4a", "#99f6e4"]
  ];

  var PROFILES = {
    neutral: [100, 100, 100, 0, 0],
    mug: [116, 108, 103, 10, 4],
    glass: [122, 112, 106, 8, 2],
    slate: [125, 115, 108, 22, 6],
    fabric: [118, 110, 104, 12, 3]
  };

  var state = {
    bgImg: null, bgPanX: 0, bgPanY: 0,
    slots: [], activeSlot: 0,
    texts: [], activeText: -1,
    dragging: null,
    yaw: 0, spinning: false, mugDragX: null
  };

  function ensureSlot(i) {
    while (state.slots.length <= i) {
      state.slots.push({ img: null, zoom: 100, rot: 0, panX: 0, panY: 0, mask: "rect", bw: 0, bc: "#ffffff" });
    }
    return state.slots[i];
  }

  function initPresets() {
    var sel = $("presetSelect");
    sel.innerHTML = "";
    groups.forEach(function (g) {
      var list = presets.filter(function (p) { return p.group === g.id; });
      if (!list.length) return;
      var og = document.createElement("optgroup");
      og.label = g.icon + " " + g.name;
      list.forEach(function (p) {
        var o = document.createElement("option");
        o.value = p.id;
        o.textContent = p.name + " (" + p.w + "×" + p.h + "mm)";
        og.appendChild(o);
      });
      sel.appendChild(og);
    });
    var wanted = new URLSearchParams(location.search).get("blank");
    applyPreset(presets.find(function (p) { return p.id === wanted; }) || activePreset);
  }

  function applyPreset(p) {
    activePreset = p;
    $("presetSelect").value = p.id;
    $("wInput").value = p.w;
    $("hInput").value = p.h;
    $("bleedInput").value = p.bleed;
    $("safeInput").value = p.safe;
    $("mirrorCheck").checked = !!p.mirror;
    $("mugOverlayCheck").checked = !!p.mug;
    $("show3dCheck").checked = !!p.mug;
    $("mug3dPanel").classList.toggle("hidden", !p.mug);
    $("activeBlankSub").textContent = p.name + " — " + p.w + "×" + p.h + "mm (+" + p.bleed + "mm bleed)";
    $("pressInfoBox").innerHTML = "<strong>" + p.name + "</strong><br>Temp: <b>" + p.temp + "</b> | Time: <b>" + p.time + "</b> | Pressure: <b>" + p.press + "</b><br>Mirror: <b>" + (p.mirror ? "YES" : "NO") + "</b><br><span style='color:#94a3b8'>" + (p.tip || "") + "</span>";
    applyProfile(p.profile || "neutral");
    syncSlotDropdown();
    render();
  }

  function applyProfile(key) {
    var v = PROFILES[key] || PROFILES.neutral;
    $("cSat").value = v[0]; $("cCon").value = v[1]; $("cBri").value = v[2]; $("cSha").value = v[3]; $("cWarm").value = v[4];
    document.querySelectorAll("#profileBtns .pill-btn").forEach(function (b) {
      b.classList.toggle("active", b.dataset.profile === key);
    });
  }

  function initSwatches() {
    var box = $("bgSwatches");
    SWATCHES.forEach(function (pair, idx) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "swatch" + (idx === 0 ? " active" : "");
      b.style.background = pair[0];
      b.onclick = function () {
        document.querySelectorAll(".swatch").forEach(function (el) { el.classList.remove("active"); });
        b.classList.add("active");
        $("bgColor1").value = pair[0];
        $("bgColor2").value = pair[1];
        if ($("layoutSelect").value === "1-full" && state.slots[0] && state.slots[0].img) {
          $("layoutSelect").value = activePreset.mug ? "2-sides" : "1-inset";
          syncSlotDropdown();
        }
        render();
      };
      box.appendChild(b);
    });
  }

  function getDims() {
    var w = Math.max(20, +$("wInput").value || 210);
    var h = Math.max(20, +$("hInput").value || 95);
    var bl = Math.max(0, +$("bleedInput").value || 0);
    var sf = Math.max(0, +$("safeInput").value || 0);
    var tw = w + bl * 2, th = h + bl * 2;
    return {
      w: w, h: h, bleed: bl, safe: sf, totalW: tw, totalH: th,
      pxW: Math.round(tw * MM_TO_PX), pxH: Math.round(th * MM_TO_PX),
      bleedPx: bl * MM_TO_PX, safePx: (bl + sf) * MM_TO_PX
    };
  }

  function getLayoutRects(d) {
    var lay = $("layoutSelect").value;
    var pad = (+$("slotInsetRange").value || 0) * MM_TO_PX;
    var bx = d.bleedPx + pad, by = d.bleedPx + pad;
    var bw = Math.max(40, d.pxW - (d.bleedPx + pad) * 2);
    var bh = Math.max(40, d.pxH - (d.bleedPx + pad) * 2);
    var gap = Math.max(14, pad || 18);

    if (lay === "1-full") return [{ x: 0, y: 0, w: d.pxW, h: d.pxH, label: "Slot 1 (Full Wrap)" }];
    if (lay === "1-inset") return [{ x: bx, y: by, w: bw, h: bh, label: "Slot 1 (Framed)" }];
    if (lay === "1-left") return [{ x: bx, y: by, w: bw * 0.44, h: bh, label: "Slot 1 (Left Side)" }];
    if (lay === "1-right") return [{ x: bx + bw * 0.56, y: by, w: bw * 0.44, h: bh, label: "Slot 1 (Right Side)" }];
    if (lay === "2-sides") {
      var sw = (bw - gap * 2) * 0.46;
      return [{ x: bx, y: by, w: sw, h: bh, label: "Slot 1 (Left)" }, { x: bx + bw - sw, y: by, w: sw, h: bh, label: "Slot 2 (Right)" }];
    }
    if (lay === "2-spine") {
      var sideW = (bw * 0.84 - gap * 2) / 2;
      return [{ x: bx, y: by, w: sideW, h: bh, label: "Slot 1 (Left)" }, { x: bx + bw - sideW, y: by, w: sideW, h: bh, label: "Slot 2 (Right)" }];
    }
    if (lay === "3-wrap") {
      var w3 = (bw - gap * 2) / 3;
      return [0, 1, 2].map(function (i) { return { x: bx + i * (w3 + gap), y: by, w: w3, h: bh, label: "Slot " + (i + 1) }; });
    }
    if (lay === "2x2-grid") {
      var gw = (bw - gap) / 2, gh = (bh - gap) / 2;
      return [
        { x: bx, y: by, w: gw, h: gh, label: "Slot 1 (TL)" }, { x: bx + gw + gap, y: by, w: gw, h: gh, label: "Slot 2 (TR)" },
        { x: bx, y: by + gh + gap, w: gw, h: gh, label: "Slot 3 (BL)" }, { x: bx + gw + gap, y: by + gh + gap, w: gw, h: gh, label: "Slot 4 (BR)" }
      ];
    }
    if (lay === "4-row") {
      var rw = (bw - gap * 3) / 4, s = Math.min(rw, bh), ry = by + (bh - s) / 2;
      return [0, 1, 2, 3].map(function (i) { return { x: bx + i * (rw + gap) + (rw - s) / 2, y: ry, w: s, h: s, label: "Square " + (i + 1) }; });
    }
    if (lay === "4-sq-center") {
      var sq = Math.min((bw - gap) / 2, (bh - gap) / 2), sx = bx + (bw - sq * 2 - gap) / 2, sy = by + (bh - sq * 2 - gap) / 2;
      return [
        { x: sx, y: sy, w: sq, h: sq, label: "Square 1" }, { x: sx + sq + gap, y: sy, w: sq, h: sq, label: "Square 2" },
        { x: sx, y: sy + sq + gap, w: sq, h: sq, label: "Square 3" }, { x: sx + sq + gap, y: sy + sq + gap, w: sq, h: sq, label: "Square 4" }
      ];
    }
    var side = bw * 0.43, cw = (side - gap * 0.6) / 2, ch = (bh - gap * 0.6) / 2, out = [];
    [bx, bx + bw - side].forEach(function (st, si) {
      for (var r = 0; r < 2; r++) for (var c = 0; c < 2; c++) {
        out.push({ x: st + c * (cw + gap * 0.6), y: by + r * (ch + gap * 0.6), w: cw, h: ch, label: (si ? "Right " : "Left ") + (r * 2 + c + 1) });
      }
    });
    return out;
  }

  function syncSlotDropdown() {
    var rects = getLayoutRects(getDims()), sel = $("slotSelect");
    sel.innerHTML = "";
    rects.forEach(function (r, i) {
      ensureSlot(i);
      var o = document.createElement("option");
      o.value = i;
      o.textContent = r.label + (state.slots[i].img ? " ✓" : "");
      sel.appendChild(o);
    });
    if (state.activeSlot >= rects.length) state.activeSlot = 0;
    sel.value = state.activeSlot;
    loadSlotControls();
  }

  function loadSlotControls() {
    var s = ensureSlot(state.activeSlot);
    $("slotMask").value = s.mask;
    $("slotZoom").value = s.zoom;
    $("slotRot").value = s.rot;
    $("slotBorderW").value = s.bw;
    $("slotBorderCol").value = s.bc;
  }

  function clipShape(g, r, mask) {
    g.beginPath();
    var x = r.x, y = r.y, w = r.w, h = r.h;
    if (mask === "round") {
      var rad = Math.min(w, h) * 0.1;
      g.moveTo(x + rad, y); g.arcTo(x + w, y, x + w, y + h, rad); g.arcTo(x + w, y + h, x, y + h, rad);
      g.arcTo(x, y + h, x, y, rad); g.arcTo(x, y, x + w, y, rad);
    } else if (mask === "circle") {
      g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else if (mask === "arch") {
      var rx = w / 2;
      g.moveTo(x, y + h); g.lineTo(x, y + rx);
      g.arc(x + rx, y + rx, rx, Math.PI, 0, false);
      g.lineTo(x + w, y + h); g.closePath();
    } else if (mask === "heart") {
      var cx = x + w / 2, top = y + h * 0.28;
      g.moveTo(cx, y + h * 0.94);
      g.bezierCurveTo(x - w * 0.06, y + h * 0.62, x + w * 0.04, y + h * 0.05, cx, top);
      g.bezierCurveTo(x + w * 0.96, y + h * 0.05, x + w * 1.06, y + h * 0.62, cx, y + h * 0.94);
    } else {
      g.rect(x, y, w, h);
    }
  }

  function drawBackground(g, W, H) {
    var c1 = $("bgColor1").value, c2 = $("bgColor2").value, style = $("bgStyleSelect").value;
    g.fillStyle = c1;
    g.fillRect(0, 0, W, H);

    if (style === "gradient") {
      var gr = g.createLinearGradient(0, 0, W, H);
      gr.addColorStop(0, c1); gr.addColorStop(1, c2);
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    } else if (style === "vignette") {
      var rg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.1, W / 2, H / 2, Math.max(W, H) * 0.65);
      rg.addColorStop(0, c2); rg.addColorStop(1, c1);
      g.fillStyle = rg; g.fillRect(0, 0, W, H);
    } else if (style === "dots") {
      g.fillStyle = c2;
      var step = Math.max(40, Math.round(Math.min(W, H) * 0.07));
      for (var y = step / 2; y < H; y += step) {
        for (var x = step / 2; x < W; x += step) {
          g.beginPath(); g.arc(x, y, step * 0.18, 0, Math.PI * 2); g.fill();
        }
      }
    } else if (style === "stripes") {
      g.save(); g.strokeStyle = c2; g.lineWidth = Math.max(18, Math.min(W, H) * 0.035);
      for (var sx = -H; sx < W + H; sx += g.lineWidth * 2.4) {
        g.beginPath(); g.moveTo(sx, 0); g.lineTo(sx + H, H); g.stroke();
      }
      g.restore();
    }

    if (state.bgImg) {
      g.save();
      g.globalAlpha = (+$("bgImgAlpha").value || 100) / 100;
      var zm = (+$("bgImgZoom").value || 100) / 100;
      var sc = Math.max(W / state.bgImg.width, H / state.bgImg.height) * zm;
      var iw = state.bgImg.width * sc, ih = state.bgImg.height * sc;
      g.drawImage(state.bgImg, (W - iw) / 2 + state.bgPanX, (H - ih) / 2 + state.bgPanY, iw, ih);
      g.restore();
    }
  }

  function getFilterStr() {
    var sat = +$("cSat").value, con = +$("cCon").value, bri = +$("cBri").value + (+$("cSha").value * 0.25);
    return "saturate(" + sat + "%) contrast(" + con + "%) brightness(" + bri + "%)";
  }

  function renderArtwork(targetCanvas, includeGuides, flipX) {
    var d = getDims();
    targetCanvas.width = d.pxW;
    targetCanvas.height = d.pxH;
    var g = targetCanvas.getContext("2d");
    g.save();
    if (flipX) { g.translate(d.pxW, 0); g.scale(-1, 1); }

    g.filter = getFilterStr();
    drawBackground(g, d.pxW, d.pxH);

    var rects = getLayoutRects(d);
    rects.forEach(function (r, i) {
      var s = ensureSlot(i);
      g.save();
      clipShape(g, r, s.mask);
      g.clip();
      if (s.img) {
        var sc = Math.max(r.w / s.img.width, r.h / s.img.height) * (s.zoom / 100);
        g.translate(r.x + r.w / 2 + s.panX, r.y + r.h / 2 + s.panY);
        g.rotate(s.rot * Math.PI / 180);
        g.drawImage(s.img, -s.img.width * sc / 2, -s.img.height * sc / 2, s.img.width * sc, s.img.height * sc);
      } else if (includeGuides) {
        g.fillStyle = "rgba(15,23,42,0.12)";
        g.fillRect(r.x, r.y, r.w, r.h);
      }
      g.restore();

      if (s.bw > 0) {
        g.save();
        clipShape(g, r, s.mask);
        g.lineWidth = s.bw * (MM_TO_PX * 0.35);
        g.strokeStyle = s.bc;
        g.stroke();
        g.restore();
      }
    });

    var warm = +$("cWarm").value;
    if (warm !== 0) {
      g.save();
      g.filter = "none";
      g.fillStyle = warm > 0 ? "rgba(251,146,60," + (warm / 260) + ")" : "rgba(56,189,248," + (-warm / 260) + ")";
      g.fillRect(0, 0, d.pxW, d.pxH);
      g.restore();
    }

    g.filter = "none";
    var sp = $("spineText").value.trim();
    if (sp) {
      g.save();
      g.translate(d.pxW / 2, d.pxH / 2);
      g.font = "bold " + Math.round(20 * MM_TO_PX * 0.35) + "px Georgia, serif";
      g.textAlign = "center"; g.textBaseline = "middle";
      g.lineWidth = 8; g.strokeStyle = "#ffffff"; g.strokeText(sp, 0, 0);
      g.fillStyle = "#1e293b"; g.fillText(sp, 0, 0);
      g.restore();
    }

    state.texts.forEach(function (t) {
      g.save();
      var px = Math.round(t.size * MM_TO_PX * 0.36);
      g.font = "bold " + px + "px " + t.font;
      g.textAlign = "center"; g.textBaseline = "middle";
      if (t.sw > 0) { g.lineWidth = t.sw * 2.4; g.strokeStyle = t.sc; g.lineJoin = "round"; g.strokeText(t.text, t.x, t.y); }
      g.fillStyle = t.color; g.fillText(t.text, t.x, t.y);
      g.restore();
    });

    g.restore();

    if (includeGuides) drawGuides(g, d, rects);
  }

  function drawGuides(g, d, rects) {
    if ($("guideCheck").checked) {
      g.save();
      g.strokeStyle = "#ef4444"; g.lineWidth = 3; g.setLineDash([16, 10]);
      g.strokeRect(d.bleedPx, d.bleedPx, d.pxW - d.bleedPx * 2, d.pxH - d.bleedPx * 2);
      g.strokeStyle = "#22c55e"; g.setLineDash([8, 8]);
      g.strokeRect(d.safePx, d.safePx, d.pxW - d.safePx * 2, d.pxH - d.safePx * 2);
      g.restore();
    }
    if ($("mugOverlayCheck").checked) {
      g.save();
      g.font = "bold 26px sans-serif"; g.textAlign = "center";
      if (activePreset.mug) {
        var cx = d.pxW / 2;
        g.strokeStyle = "rgba(59,130,246,0.75)"; g.lineWidth = 3; g.setLineDash([12, 8]);
        g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, d.pxH); g.stroke();
        g.fillStyle = "rgba(30,58,138,0.78)";
        g.fillText("◀ LEFT SIDE", d.pxW * 0.24, d.bleedPx + 34);
        g.fillText("SPINE", cx, d.bleedPx + 34);
        g.fillText("RIGHT SIDE ▶", d.pxW * 0.76, d.bleedPx + 34);
      }
      rects.forEach(function (r, i) {
        g.strokeStyle = i === state.activeSlot ? "#f59e0b" : "rgba(148,163,184,0.7)";
        g.lineWidth = i === state.activeSlot ? 5 : 2;
        g.setLineDash([10, 6]);
        g.strokeRect(r.x, r.y, r.w, r.h);
        if (!ensureSlot(i).img) {
          g.fillStyle = "rgba(15,23,42,0.7)";
          g.fillText(r.label, r.x + r.w / 2, r.y + r.h / 2);
        }
      });
      g.restore();
    }
  }

  function render3DMug() {
    if (!$("show3dCheck").checked) return;
    var W = mugCanvas.width, H = mugCanvas.height;
    mctx.clearRect(0, 0, W, H);

    // Prepare clean un-mirrored texture
    var d = getDims();
    var scale = 420 / d.pxW;
    texCanvas.width = Math.max(240, Math.round(d.pxW * scale));
    texCanvas.height = Math.max(110, Math.round(d.pxH * scale));
    tctx.drawImage(offClean(), 0, 0, texCanvas.width, texCanvas.height);

    var cx = W * 0.46, topY = 58, mugH = 195, rx = 86, ry = 18;
    var yawRad = (state.yaw * Math.PI) / 180;
    var handleAngle = yawRad + Math.PI; // Handle sits opposite centre spine (yaw=0 shows spine)
    var handleZ = Math.cos(handleAngle);

    // Drop shadow
    var sh = mctx.createRadialGradient(cx, topY + mugH + 14, 10, cx, topY + mugH + 14, rx * 1.25);
    sh.addColorStop(0, "rgba(0,0,0,0.55)"); sh.addColorStop(1, "rgba(0,0,0,0)");
    mctx.fillStyle = sh;
    mctx.beginPath(); mctx.ellipse(cx, topY + mugH + 14, rx * 1.2, 20, 0, 0, Math.PI * 2); mctx.fill();

    function drawHandle() {
      var sideX = cx + Math.sin(handleAngle) * (rx - 4);
      var out = Math.sin(handleAngle) * 48;
      if (Math.abs(out) < 8) return;
      mctx.save();
      mctx.lineCap = "round";
      mctx.beginPath();
      mctx.moveTo(sideX, topY + 34);
      mctx.bezierCurveTo(sideX + out * 1.25, topY + 26, sideX + out * 1.25, topY + mugH - 26, sideX, topY + mugH - 34);
      mctx.lineWidth = 20; mctx.strokeStyle = "#cbd5e1"; mctx.stroke();
      mctx.lineWidth = 13; mctx.strokeStyle = "#f8fafc"; mctx.stroke();
      mctx.restore();
    }

    if (handleZ < 0) drawHandle();

    // Mug cylinder body via vertical slices (305° printable wrap + 55° white handle zone)
    var wrapSpan = (305 * Math.PI) / 180;
    var cols = 120;
    for (var i = 0; i < cols; i++) {
      var a0 = -Math.PI / 2 + (i / cols) * Math.PI;
      var a1 = -Math.PI / 2 + ((i + 1) / cols) * Math.PI;
      var x0 = cx + Math.sin(a0) * rx, x1 = cx + Math.sin(a1) * rx;
      var sw = Math.max(1.5, x1 - x0 + 0.9);
      var yDrop = Math.cos((a0 + a1) / 2) * ry * 0.85;
      var surfAng = ((a0 + a1) / 2 - yawRad) % (Math.PI * 2);
      if (surfAng > Math.PI) surfAng -= Math.PI * 2;
      if (surfAng < -Math.PI) surfAng += Math.PI * 2;

      mctx.fillStyle = "#f8fafc";
      mctx.fillRect(x0, topY + yDrop, sw, mugH);

      var u = 0.5 + surfAng / wrapSpan;
      if (u >= 0 && u <= 1) {
        var sx = Math.min(texCanvas.width - 1, Math.max(0, u * texCanvas.width));
        mctx.drawImage(texCanvas, sx, 0, Math.max(1, texCanvas.width / cols), texCanvas.height, x0, topY + yDrop + 4, sw, mugH - 8);
      }

      // Cylindrical lighting + specular highlight
      var norm = Math.sin((a0 + a1) / 2);
      var shade = Math.max(0, Math.abs(norm) * 0.38);
      mctx.fillStyle = "rgba(15,23,42," + shade + ")";
      mctx.fillRect(x0, topY + yDrop, sw, mugH);
      if (norm > -0.42 && norm < -0.18) {
        mctx.fillStyle = "rgba(255,255,255,0.26)";
        mctx.fillRect(x0, topY + yDrop, sw, mugH);
      }
    }

    // Bottom curve & top ceramic rim
    mctx.beginPath(); mctx.ellipse(cx, topY + mugH, rx, ry * 0.85, 0, 0, Math.PI);
    mctx.fillStyle = "#e2e8f0"; mctx.fill();

    mctx.beginPath(); mctx.ellipse(cx, topY, rx, ry, 0, 0, Math.PI * 2);
    mctx.fillStyle = "#f8fafc"; mctx.fill();
    mctx.lineWidth = 3; mctx.strokeStyle = "#cbd5e1"; mctx.stroke();

    var rimGrad = mctx.createLinearGradient(cx - rx, topY, cx + rx, topY);
    rimGrad.addColorStop(0, "#cbd5e1"); rimGrad.addColorStop(0.5, "#f1f5f9"); rimGrad.addColorStop(1, "#94a3b8");
    mctx.beginPath(); mctx.ellipse(cx, topY + 1, rx - 7, ry - 4, 0, 0, Math.PI * 2);
    mctx.fillStyle = rimGrad; mctx.fill();

    if (handleZ >= 0) drawHandle();
  }

  var cleanBuffer = document.createElement("canvas");
  function offClean() {
    renderArtwork(cleanBuffer, false, false);
    return cleanBuffer;
  }

  function render() {
    var d = getDims();
    renderArtwork(canvas, true, $("liveFlipCheck").checked);
    $("mug3dPanel").classList.toggle("hidden", !$("show3dCheck").checked);
    render3DMug();
    $("canvasMeta").textContent =
      activePreset.name + " | Cut: " + d.w + "×" + d.h + "mm | With Bleed: " + d.totalW + "×" + d.totalH +
      "mm | True 300 DPI Output: " + d.pxW + " × " + d.pxH + " px";
  }

  // True 300 DPI PNG injector (11811 px/metre)
  function inject300DpiPng(dataUrl) {
    var bin = atob(dataUrl.split(",")[1]);
    var src = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) src[i] = bin.charCodeAt(i);

    var phys = new Uint8Array([
      0, 0, 0, 9, 112, 72, 89, 115,
      0, 0, 46, 35, 0, 0, 46, 35, 1,
      0, 0, 0, 0
    ]);
    var crcTab = [];
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      crcTab[n] = c;
    }
    var crc = 0xffffffff;
    for (var j = 4; j < 17; j++) crc = crcTab[(crc ^ phys[j]) & 0xff] ^ (crc >>> 8);
    crc = (crc ^ 0xffffffff) >>> 0;
    phys[17] = (crc >>> 24) & 255; phys[18] = (crc >>> 16) & 255; phys[19] = (crc >>> 8) & 255; phys[20] = crc & 255;

    var out = new Uint8Array(src.length + phys.length);
    out.set(src.subarray(0, 33), 0);
    out.set(phys, 33);
    out.set(src.subarray(33), 33 + phys.length);
    return new Blob([out], { type: "image/png" });
  }

  function renderTextList() {
    var box = $("textList");
    box.innerHTML = "";
    state.texts.forEach(function (t, idx) {
      var row = document.createElement("div");
      row.style.cssText = "display:flex;gap:6px;margin-top:5px;align-items:center";
      var inp = document.createElement("input");
      inp.type = "text"; inp.value = t.text; inp.style.flex = "1";
      inp.onfocus = function () { state.activeText = idx; syncTextControls(); };
      inp.oninput = function () { t.text = inp.value; render(); };
      var del = document.createElement("button");
      del.type = "button"; del.className = "btn"; del.textContent = "✕"; del.style.width = "36px";
      del.onclick = function () { state.texts.splice(idx, 1); state.activeText = state.texts.length - 1; renderTextList(); render(); };
      row.appendChild(inp); row.appendChild(del); box.appendChild(row);
    });
  }

  function syncTextControls() {
    var t = state.texts[state.activeText];
    if (!t) return;
    $("txtFont").value = t.font; $("txtSize").value = t.size;
    $("txtColor").value = t.color; $("txtStrokeCol").value = t.sc; $("txtStrokeW").value = t.sw;
  }

  // Event Wiring
  $("tabPage1").onclick = function () { $("tabPage1").classList.add("active"); $("tabPage2").classList.remove("active"); $("panelPage1").classList.remove("hidden"); $("panelPage2").classList.add("hidden"); };
  $("tabPage2").onclick = $("goPage2Btn").onclick = function () { $("tabPage2").classList.add("active"); $("tabPage1").classList.remove("active"); $("panelPage2").classList.remove("hidden"); $("panelPage1").classList.add("hidden"); };
  $("backPage1Btn").onclick = $("tabPage1").onclick;

  $("presetSelect").onchange = function () {
    var p = presets.find(function (x) { return x.id === $("presetSelect").value; });
    if (p) applyPreset(p);
  };

  ["wInput", "hInput", "bleedInput", "safeInput", "guideCheck", "mugOverlayCheck", "show3dCheck", "liveFlipCheck",
   "bgStyleSelect", "slotInsetRange", "bgColor1", "bgColor2", "bgImgZoom", "bgImgAlpha", "spineText",
   "cSat", "cCon", "cBri", "cSha", "cWarm"].forEach(function (id) {
    $(id).addEventListener("input", render);
  });

  $("layoutSelect").onchange = function () { syncSlotDropdown(); render(); };
  $("slotSelect").onchange = function () { state.activeSlot = +$("slotSelect").value; loadSlotControls(); render(); };

  ["slotMask", "slotZoom", "slotRot", "slotBorderW", "slotBorderCol"].forEach(function (id) {
    $(id).addEventListener("input", function () {
      var s = ensureSlot(state.activeSlot);
      s.mask = $("slotMask").value; s.zoom = +$("slotZoom").value; s.rot = +$("slotRot").value;
      s.bw = +$("slotBorderW").value; s.bc = $("slotBorderCol").value;
      render();
    });
  });

  $("bgImgInput").onchange = function (e) {
    var f = e.target.files[0]; if (!f) return;
    var img = new Image();
    img.onload = function () { state.bgImg = img; state.bgPanX = 0; state.bgPanY = 0; render(); };
    img.src = URL.createObjectURL(f);
  };
  $("clearBgImgBtn").onclick = function () { state.bgImg = null; $("bgImgInput").value = ""; render(); };

  $("photoInput").onchange = function (e) {
    var files = Array.from(e.target.files);
    if (!files.length) return;
    if (files.length === 2 && $("layoutSelect").value === "1-full") $("layoutSelect").value = activePreset.mug ? "2-sides" : "2x2-grid";
    if (files.length >= 4 && $("layoutSelect").value === "1-full") $("layoutSelect").value = "2x2-grid";
    syncSlotDropdown();
    files.forEach(function (f, idx) {
      var target = files.length === 1 ? state.activeSlot : idx;
      var img = new Image();
      img.onload = function () {
        var s = ensureSlot(target);
        s.img = img; s.panX = 0; s.panY = 0; s.zoom = 100;
        syncSlotDropdown(); render();
      };
      img.src = URL.createObjectURL(f);
    });
  };
  $("clearPhotosBtn").onclick = function () { state.slots = []; syncSlotDropdown(); render(); };

  $("addTextBtn").onclick = function () {
    var d = getDims(), val = $("newTextInput").value.trim() || "Custom Text";
    state.texts.push({
      text: val, x: d.pxW / 2, y: d.pxH / 2,
      font: $("txtFont").value, size: +$("txtSize").value,
      color: $("txtColor").value, sc: $("txtStrokeCol").value, sw: +$("txtStrokeW").value
    });
    state.activeText = state.texts.length - 1;
    $("newTextInput").value = "";
    renderTextList(); render();
  };

  ["txtFont", "txtSize", "txtColor", "txtStrokeCol", "txtStrokeW"].forEach(function (id) {
    $(id).addEventListener("input", function () {
      var t = state.texts[state.activeText]; if (!t) return;
      t.font = $("txtFont").value; t.size = +$("txtSize").value;
      t.color = $("txtColor").value; t.sc = $("txtStrokeCol").value; t.sw = +$("txtStrokeW").value;
      render();
    });
  });

  document.querySelectorAll("#profileBtns .pill-btn").forEach(function (b) {
    b.onclick = function () { applyProfile(b.dataset.profile); render(); };
  });
  $("resetColBtn").onclick = function () { applyProfile("neutral"); render(); };

  // Canvas Dragging (Text, Photo Slots, or Background Image)
  function canvasPt(ev) {
    var rect = canvas.getBoundingClientRect();
    var x = (ev.clientX - rect.left) * (canvas.width / rect.width);
    var y = (ev.clientY - rect.top) * (canvas.height / rect.height);
    if ($("liveFlipCheck").checked) x = canvas.width - x;
    return { x: x, y: y };
  }

  canvas.addEventListener("pointerdown", function (ev) {
    var pt = canvasPt(ev), d = getDims();
    for (var i = state.texts.length - 1; i >= 0; i--) {
      var t = state.texts[i];
      if (Math.hypot(pt.x - t.x, pt.y - t.y) < t.size * 3.2) {
        state.activeText = i; syncTextControls();
        state.dragging = { type: "text", idx: i, sx: pt.x, sy: pt.y, ox: t.x, oy: t.y };
        return;
      }
    }
    var rects = getLayoutRects(d);
    for (var j = 0; j < rects.length; j++) {
      var r = rects[j];
      if (pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h) {
        state.activeSlot = j; $("slotSelect").value = j; loadSlotControls(); render();
        var s = ensureSlot(j);
        if (s.img) {
          state.dragging = { type: "slot", idx: j, sx: pt.x, sy: pt.y, ox: s.panX, oy: s.panY };
          return;
        }
      }
    }
    if (state.bgImg) {
      state.dragging = { type: "bg", sx: pt.x, sy: pt.y, ox: state.bgPanX, oy: state.bgPanY };
    }
  });

  window.addEventListener("pointermove", function (ev) {
    if (state.mugDragX !== null) {
      state.yaw = (state.yaw + (ev.clientX - state.mugDragX) * 0.9 + 360) % 360;
      state.mugDragX = ev.clientX;
      $("mugYawRange").value = Math.round(state.yaw);
      render3DMug();
      return;
    }
    if (!state.dragging) return;
    var pt = canvasPt(ev), dx = pt.x - state.dragging.sx, dy = pt.y - state.dragging.sy;
    if (state.dragging.type === "text") {
      var t = state.texts[state.dragging.idx];
      t.x = state.dragging.ox + dx; t.y = state.dragging.oy + dy;
    } else if (state.dragging.type === "slot") {
      var s = ensureSlot(state.dragging.idx);
      s.panX = state.dragging.ox + dx; s.panY = state.dragging.oy + dy;
    } else if (state.dragging.type === "bg") {
      state.bgPanX = state.dragging.ox + dx; state.bgPanY = state.dragging.oy + dy;
    }
    render();
  });

  window.addEventListener("pointerup", function () { state.dragging = null; state.mugDragX = null; });

  // 3D Mug Controls
  mugCanvas.addEventListener("pointerdown", function (ev) { state.spinning = false; state.mugDragX = ev.clientX; });
  $("mugYawRange").oninput = function () { state.spinning = false; state.yaw = +$("mugYawRange").value; render3DMug(); };
  document.querySelectorAll("[data-yaw]").forEach(function (b) {
    b.onclick = function () { state.spinning = false; state.yaw = +b.dataset.yaw; $("mugYawRange").value = state.yaw; render3DMug(); };
  });
  $("spin3dBtn").onclick = function () {
    state.spinning = !state.spinning;
    if (state.spinning) requestAnimationFrame(spinLoop);
  };
  function spinLoop() {
    if (!state.spinning) return;
    state.yaw = (state.yaw + 1.2) % 360;
    $("mugYawRange").value = Math.round(state.yaw);
    render3DMug();
    requestAnimationFrame(spinLoop);
  }

  // Export & Exact-mm Print
  $("downloadPngBtn").onclick = function () {
    var exp = document.createElement("canvas");
    renderArtwork(exp, false, $("mirrorCheck").checked);
    var blob = inject300DpiPng(exp.toDataURL("image/png"));
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = activePreset.id + "-300dpi" + ($("mirrorCheck").checked ? "-mirrored" : "") + ".png";
    a.click();
  };

  $("printMmBtn").onclick = function () {
    var d = getDims(), exp = document.createElement("canvas");
    renderArtwork(exp, false, $("mirrorCheck").checked);
    var url = exp.toDataURL("image/png");
    var copies = Math.max(1, Math.min(12, +$("printCopies").value || 1));
    var sheet = $("printSheet");
    sheet.innerHTML = "";
    for (var i = 0; i < copies; i++) {
      var img = document.createElement("img");
      img.src = url;
      img.style.cssText = "width:" + d.totalW + "mm;height:" + d.totalH + "mm;display:inline-block;margin:2mm;border:0.2mm dashed #94a3b8";
      sheet.appendChild(img);
    }
    setTimeout(function () { window.print(); }, 120);
  };

  initSwatches();
  initPresets();
})();
