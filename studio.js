(function () {
  var groups = window.SUB_GROUPS || [];
  var presets = window.SUB_PRESETS || [];
  var MM_TO_PX = 300 / 25.4;
  var $ = function (id) { return document.getElementById(id); };

  var canvas = $("studioCanvas"), ctx = canvas.getContext("2d");
  var mugCanvas = $("mug3dCanvas"), mctx = mugCanvas.getContext("2d");
  var texCanvas = document.createElement("canvas"), tctx = texCanvas.getContext("2d");

  var activePreset = presets[0] || {
    id: "mug-11oz", name: "11oz Ceramic Mug", w: 210, h: 95, bleed: 3, safe: 6,
    mirror: true, mug: true, shape: "rect", profile: "mug", temp: "190°C", time: "180s", press: "Medium", tip: "Keep handle gap clear."
  };

  var SWATCHES = [
    ["#ffffff", "#e2e8f0"], ["#fef3c7", "#fde68a"], ["#fce7f3", "#fbcfe8"], ["#dbeafe", "#bfdbfe"],
    ["#dcfce7", "#bbf7d0"], ["#f3e8ff", "#e9d5ff"], ["#1e293b", "#334155"], ["#0f172a", "#ca8a04"],
    ["#7f1d1d", "#fca5a5"], ["#134e4a", "#99f6e4"]
  ];

  var PROFILES = {
    neutral: [100, 100, 100, 0, 0], mug: [116, 108, 103, 10, 4],
    glass: [122, 112, 106, 8, 2], slate: [125, 115, 108, 22, 6], fabric: [118, 110, 104, 12, 3]
  };

  var state = {
    bgImg: null, bgPanX: 0, bgPanY: 0,
    slots: [], activeSlot: 0,
    texts: [], activeText: -1,
    dragging: null, yaw: 0, spinning: false, mugDragX: null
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
    if (!groups.length && presets.length) {
      presets.forEach(function (p) {
        var o = document.createElement("option");
        o.value = p.id; o.textContent = p.name + " (" + p.w + "×" + p.h + "mm)";
        sel.appendChild(o);
      });
    } else {
      groups.forEach(function (g) {
        var list = presets.filter(function (p) { return p.group === g.id; });
        if (!list.length) return;
        var og = document.createElement("optgroup");
        og.label = (g.icon || "") + " " + g.name;
        list.forEach(function (p) {
          var o = document.createElement("option");
          o.value = p.id; o.textContent = p.name + " (" + p.w + "×" + p.h + "mm)";
          og.appendChild(o);
        });
        sel.appendChild(og);
      });
      if (!sel.options.length) {
        var o = document.createElement("option");
        o.value = activePreset.id; o.textContent = activePreset.name;
        sel.appendChild(o);
      }
    }
    var wanted = new URLSearchParams(location.search).get("blank");
    applyPreset(presets.find(function (p) { return p.id === wanted; }) || activePreset);
  }

  function applyPreset(p) {
    activePreset = p;
    $("presetSelect").value = p.id;
    $("wInput").value = p.w; $("hInput").value = p.h;
    $("bleedInput").value = p.bleed; $("safeInput").value = p.safe;
    $("mirrorCheck").checked = !!p.mirror;
    $("mugOverlayCheck").checked = !!p.mug;
    $("show3dCheck").checked = !!p.mug;
    $("mug3dPanel").classList.toggle("hidden", !$("show3dCheck").checked);
    $("activeBlankSub").textContent = p.name + " — " + p.w + "×" + p.h + "mm (+" + p.bleed + "mm bleed)";
    $("pressInfoBox").innerHTML =
      "<strong>" + p.name + "</strong><br>Temp: <b>" + (p.temp || "190°C") + "</b> | Time: <b>" + (p.time || "180s") +
      "</b> | Pressure: <b>" + (p.press || "Medium") + "</b><br>Mirror: <b>" + (p.mirror ? "YES" : "NO") +
      "</b><br><span style='color:#94a3b8'>" + (p.tip || "") + "</span>";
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
        $("bgColor1").value = pair[0]; $("bgColor2").value = pair[1];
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
      var sq = Math.min((bw - gap) / 2, (bh - gap) / 2);
      var sx = bx + (bw - (sq * 2 + gap)) / 2, sy = by + (bh - (sq * 2 + gap)) / 2;
      return [
        { x: sx, y: sy, w: sq, h: sq, label: "Square 1" }, { x: sx + sq + gap, y: sy, w: sq, h: sq, label: "Square 2" },
        { x: sx, y: sy + sq + gap, w: sq, h: sq, label: "Square 3" }, { x: sx + sq + gap, y: sy + sq + gap, w: sq, h: sq, label: "Square 4" }
      ];
    }
    if (lay === "8-mug") {
      var side = bw * 0.43, cw = (side - gap * 0.6) / 2, ch = (bh - gap * 0.6) / 2, out = [];
      [bx, bx + bw - side].forEach(function (stX, si) {
        for (var r = 0; r < 2; r++) for (var c = 0; c < 2; c++) {
          out.push({ x: stX + c * (cw + gap * 0.6), y: by + r * (ch + gap * 0.6), w: cw, h: ch, label: (si ? "Right " : "Left ") + (r * 2 + c + 1) });
        }
      });
      return out;
    }
    return [{ x: 0, y: 0, w: d.pxW, h: d.pxH, label: "Slot 1" }];
  }

  function syncSlotDropdown() {
    var rects = getLayoutRects(getDims());
    var sel = $("slotSelect");
    sel.innerHTML = "";
    rects.forEach(function (r, i) {
      ensureSlot(i);
      var o = document.createElement("option");
      o.value = i; o.textContent = r.label + (state.slots[i].img ? " ✓" : " (Empty)");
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

  function clipShape(g, x, y, w, h, mask) {
    g.beginPath();
    if (mask === "circle") {
      g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else if (mask === "round") {
      var r = Math.min(w, h) * 0.12;
      g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
    } else if (mask === "arch") {
      var ar = w / 2;
      g.moveTo(x, y + h); g.lineTo(x, y + Math.min(ar, h * 0.5));
      g.arc(x + ar, y + Math.min(ar, h * 0.5), ar, Math.PI, 0, false);
      g.lineTo(x + w, y + h); g.closePath();
    } else if (mask === "heart") {
      var cx = x + w / 2, top = y + h * 0.28;
      g.moveTo(cx, y + h * 0.94);
      g.bezierCurveTo(x - w * 0.05, y + h * 0.62, x + w * 0.02, y + h * 0.05, cx, top);
      g.bezierCurveTo(x + w * 0.98, y + h * 0.05, x + w * 1.05, y + h * 0.62, cx, y + h * 0.94);
    } else {
      g.rect(x, y, w, h);
    }
  }

  function drawBackground(g, d) {
    var c1 = $("bgColor1").value, c2 = $("bgColor2").value, st = $("bgStyleSelect").value;
    g.save();
    if (st === "gradient") {
      var grd = g.createLinearGradient(0, 0, d.pxW, d.pxH);
      grd.addColorStop(0, c1); grd.addColorStop(1, c2);
      g.fillStyle = grd; g.fillRect(0, 0, d.pxW, d.pxH);
    } else if (st === "vignette") {
      var rg = g.createRadialGradient(d.pxW / 2, d.pxH / 2, d.pxH * 0.1, d.pxW / 2, d.pxH / 2, d.pxW * 0.65);
      rg.addColorStop(0, c1); rg.addColorStop(1, c2);
      g.fillStyle = rg; g.fillRect(0, 0, d.pxW, d.pxH);
    } else {
      g.fillStyle = c1; g.fillRect(0, 0, d.pxW, d.pxH);
      if (st === "dots") {
        g.fillStyle = c2;
        var step = Math.round(8 * MM_TO_PX);
        for (var y = step / 2; y < d.pxH; y += step) {
          for (var x = step / 2; x < d.pxW; x += step) {
            g.beginPath(); g.arc(x + ((Math.floor(y / step) % 2) * step / 2), y, step * 0.18, 0, Math.PI * 2); g.fill();
          }
        }
      } else if (st === "stripes") {
        g.strokeStyle = c2; g.lineWidth = Math.round(3.5 * MM_TO_PX);
        var sp = Math.round(10 * MM_TO_PX);
        for (var i = -d.pxH; i < d.pxW + d.pxH; i += sp) {
          g.beginPath(); g.moveTo(i, 0); g.lineTo(i + d.pxH, d.pxH); g.stroke();
        }
      }
    }

    if (state.bgImg) {
      var z = (+$("bgImgZoom").value || 100) / 100;
      var al = (+$("bgImgAlpha").value || 100) / 100;
      var sc = Math.max(d.pxW / state.bgImg.width, d.pxH / state.bgImg.height) * z;
      var iw = state.bgImg.width * sc, ih = state.bgImg.height * sc;
      g.globalAlpha = al;
      g.drawImage(state.bgImg, (d.pxW - iw) / 2 + state.bgPanX, (d.pxH - ih) / 2 + state.bgPanY, iw, ih);
    }
    g.restore();
  }

  function getFilterStr() {
    var sat = +$("cSat").value, con = +$("cCon").value, bri = +$("cBri").value + (+$("cSha").value * 0.25);
    return "saturate(" + sat + "%) contrast(" + con + "%) brightness(" + Math.round(bri) + "%)";
  }

  function drawArtwork(g, d, forExport) {
    g.save();
    g.filter = getFilterStr();
    drawBackground(g, d);

    var rects = getLayoutRects(d);
    rects.forEach(function (r, i) {
      var s = ensureSlot(i);
      g.save();
      clipShape(g, r.x, r.y, r.w, r.h, s.mask);
      g.clip();
      if (s.img) {
        var base = Math.max(r.w / s.img.width, r.h / s.img.height) * (s.zoom / 100);
        var dw = s.img.width * base, dh = s.img.height * base;
        g.translate(r.x + r.w / 2 + s.panX, r.y + r.h / 2 + s.panY);
        g.rotate((s.rot * Math.PI) / 180);
        g.drawImage(s.img, -dw / 2, -dh / 2, dw, dh);
      } else if (!forExport) {
        g.fillStyle = "rgba(15,23,42,0.22)";
        g.fillRect(r.x, r.y, r.w, r.h);
      }
      g.restore();

      if (s.bw > 0 && (s.img || !forExport)) {
        g.save();
        clipShape(g, r.x, r.y, r.w, r.h, s.mask);
        g.lineWidth = s.bw * 2.5; g.strokeStyle = s.bc; g.stroke();
        g.restore();
      }
    });

    var warm = +$("cWarm").value;
    if (warm !== 0) {
      g.save();
      g.globalCompositeOperation = "soft-light";
      g.fillStyle = warm > 0 ? "rgba(255,150,40," + (warm / 120) + ")" : "rgba(50,140,255," + (-warm / 120) + ")";
      g.fillRect(0, 0, d.pxW, d.pxH);
      g.restore();
    }
    g.filter = "none";

    var spTxt = $("spineText").value.trim();
    if (spTxt) {
      g.save();
      g.translate(d.pxW / 2, d.pxH / 2);
      g.rotate(-Math.PI / 2);
      g.font = "bold " + Math.round(18 * (300 / 72)) + "px Georgia, serif";
      g.textAlign = "center"; g.textBaseline = "middle";
      g.lineWidth = 10; g.strokeStyle = "#ffffff"; g.strokeText(spTxt, 0, 0);
      g.fillStyle = "#1e293b"; g.fillText(spTxt, 0, 0);
      g.restore();
    }

    state.texts.forEach(function (t) {
      g.save();
      var px = Math.round(t.size * (300 / 72));
      g.font = "bold " + px + "px " + t.font;
      g.textAlign = "center"; g.textBaseline = "middle";
      if (t.sw > 0) {
        g.lineWidth = t.sw * 3; g.lineJoin = "round"; g.strokeStyle = t.sc;
        g.strokeText(t.text, t.x * d.pxW, t.y * d.pxH);
      }
      g.fillStyle = t.color;
      g.fillText(t.text, t.x * d.pxW, t.y * d.pxH);
      g.restore();
    });
    g.restore();
  }

  function drawGuides(g, d) {
    var rects = getLayoutRects(d);
    if ($("mugOverlayCheck").checked) {
      rects.forEach(function (r, i) {
        g.save();
        g.strokeStyle = i === state.activeSlot ? "#3b82f6" : "rgba(148,163,184,0.7)";
        g.lineWidth = i === state.activeSlot ? 6 : 3;
        g.setLineDash([16, 10]);
        g.strokeRect(r.x, r.y, r.w, r.h);
        g.setLineDash([]);
        g.font = "bold 32px sans-serif";
        g.fillStyle = "rgba(15,23,42,0.75)";
        g.fillRect(r.x + 10, r.y + 10, 290, 46);
        g.fillStyle = "#f8fafc";
        g.fillText(r.label, r.x + 22, r.y + 42);
        g.restore();
      });

      if (activePreset.mug) {
        g.save();
        g.strokeStyle = "rgba(234,179,8,0.85)"; g.lineWidth = 4; g.setLineDash([18, 12]);
        var q1 = d.pxW * 0.25, mid = d.pxW * 0.5, q3 = d.pxW * 0.75;
        [q1, mid, q3].forEach(function (x) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, d.pxH); g.stroke(); });
        g.setLineDash([]);
        g.font = "bold 28px sans-serif"; g.fillStyle = "#facc15"; g.textAlign = "center";
        g.fillText("LEFT MUG CENTRE", q1, 38);
        g.fillText("OPPOSITE HANDLE (SPINE)", mid, 38);
        g.fillText("RIGHT MUG CENTRE", q3, 38);
        g.restore();
      }
    }

    if ($("guideCheck").checked) {
      g.save();
      if (d.bleedPx > 0) {
        g.strokeStyle = "#ef4444"; g.lineWidth = 4; g.setLineDash([20, 14]);
        g.strokeRect(d.bleedPx, d.bleedPx, d.pxW - d.bleedPx * 2, d.pxH - d.bleedPx * 2);
      }
      if (d.safePx > 0) {
        g.strokeStyle = "#10b981"; g.lineWidth = 4; g.setLineDash([12, 12]);
        g.strokeRect(d.safePx, d.safePx, d.pxW - d.safePx * 2, d.pxH - d.safePx * 2);
      }
      g.restore();
    }
  }

  function render3DMug(d) {
    if (!$("show3dCheck").checked) return;
    texCanvas.width = 560; texCanvas.height = 260;
    tctx.drawImage(canvas, 0, 0, texCanvas.width, texCanvas.height);

    var W = mugCanvas.width, H = mugCanvas.height;
    mctx.clearRect(0, 0, W, H);

    var cx = W * 0.5, topY = 58, mugH = 195, rx = 86, ry = 18;
    var yawRad = (state.yaw * Math.PI) / 180;
    var handleAngle = yawRad + Math.PI;
    var hSin = Math.sin(handleAngle), hCos = Math.cos(handleAngle);

    function drawHandle() {
      if (Math.abs(hSin) < 0.12) return;
      var side = hSin >= 0 ? 1 : -1;
      var reach = Math.abs(hSin) * 48;
      var attachX = cx + side * (rx - 6);
      mctx.save();
      mctx.lineCap = "round";
      mctx.beginPath();
      mctx.moveTo(attachX, topY + 34);
      mctx.bezierCurveTo(attachX + side * reach, topY + 24, attachX + side * reach, topY + mugH - 24, attachX, topY + mugH - 32);
      mctx.lineWidth = 18; mctx.strokeStyle = "#cbd5e1"; mctx.stroke();
      mctx.lineWidth = 12; mctx.strokeStyle = "#f8fafc"; mctx.stroke();
      mctx.restore();
    }

    if (hCos < 0) drawHandle();

    // Base shadow
    mctx.fillStyle = "rgba(0,0,0,0.38)";
    mctx.beginPath(); mctx.ellipse(cx, topY + mugH + 10, rx * 0.95, ry * 0.9, 0, 0, Math.PI * 2); mctx.fill();

    // Curved cylinder wrap (260° print wrap + 100° white ceramic handle gap)
    var wrapSpan = (265 * Math.PI) / 180;
    for (var px = -rx; px < rx; px++) {
      var nx = px / rx;
      var phi = Math.asin(Math.max(-1, Math.min(1, nx)));
      var worldA = phi + yawRad;
      while (worldA > Math.PI) worldA -= Math.PI * 2;
      while (worldA < -Math.PI) worldA += Math.PI * 2;

      var yCurve = Math.cos(phi) * (ry * 0.65);
      var colY = topY + yCurve;

      if (Math.abs(worldA) <= wrapSpan / 2) {
        var u = (worldA + wrapSpan / 2) / wrapSpan;
        var sx = Math.min(texCanvas.width - 2, Math.max(0, Math.floor(u * texCanvas.width)));
        mctx.drawImage(texCanvas, sx, 0, 2, texCanvas.height, cx + px, colY, 1.5, mugH);
      } else {
        mctx.fillStyle = "#f1f5f9";
        mctx.fillRect(cx + px, colY, 1.5, mugH);
      }

      // Cylindrical shading + glossy ceramic specular highlight
      var shade = 1 - Math.cos(phi);
      if (shade > 0.02) {
        mctx.fillStyle = "rgba(15,23,42," + (shade * 0.42).toFixed(3) + ")";
        mctx.fillRect(cx + px, colY, 1.5, mugH);
      }
      var spec = Math.exp(-Math.pow((nx + 0.36) * 5.5, 2));
      if (spec > 0.05) {
        mctx.fillStyle = "rgba(255,255,255," + (spec * 0.32).toFixed(3) + ")";
        mctx.fillRect(cx + px, colY, 1.5, mugH);
      }
    }

    // Top ceramic rim & interior
    mctx.beginPath(); mctx.ellipse(cx, topY, rx, ry, 0, 0, Math.PI * 2);
    mctx.fillStyle = "#f8fafc"; mctx.fill();
    mctx.lineWidth = 3; mctx.strokeStyle = "#cbd5e1"; mctx.stroke();

    var rimGrad = mctx.createLinearGradient(cx, topY - ry, cx, topY + ry);
    rimGrad.addColorStop(0, "#cbd5e1"); rimGrad.addColorStop(1, "#f8fafc");
    mctx.beginPath(); mctx.ellipse(cx, topY + 1, rx - 6, ry - 4, 0, 0, Math.PI * 2);
    mctx.fillStyle = rimGrad; mctx.fill();

    if (hCos >= 0) drawHandle();
  }

  function render() {
    var d = getDims();
    canvas.width = d.pxW; canvas.height = d.pxH;
    ctx.clearRect(0, 0, d.pxW, d.pxH);

    // Draw clean wrap first so 3D mug gets artwork without dashed lines
    drawArtwork(ctx, d, true);
    render3DMug(d);

    // Re-draw flat stage with preview flip + guides
    ctx.clearRect(0, 0, d.pxW, d.pxH);
    ctx.save();
    if ($("liveFlipCheck").checked) { ctx.translate(d.pxW, 0); ctx.scale(-1, 1); }
    drawArtwork(ctx, d, false);
    ctx.restore();
    drawGuides(ctx, d);

    $("canvasMeta").textContent =
      "Output: " + d.totalW + " × " + d.totalH + " mm (" + d.pxW + " × " + d.pxH + " px @ True 300 DPI) | " +
      ($("mirrorCheck").checked ? "Auto-Mirror ON for Export/Print" : "Mirror OFF");
  }

  // True 300 DPI pHYs PNG injector (11811 px/metre)
  function inject300DpiPng(dataUrl) {
    var bin = atob(dataUrl.split(",")[1]);
    var src = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) src[i] = bin.charCodeAt(i);

    var crcTable = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      crcTable[n] = c;
    }
    function crc32(buf) {
      var cr = 0xffffffff;
      for (var j = 0; j < buf.length; j++) cr = crcTable[(cr ^ buf[j]) & 0xff] ^ (cr >>> 8);
      return (cr ^ 0xffffffff) >>> 0;
    }

    var phys = new Uint8Array(21);
    var dv = new DataView(phys.buffer);
    dv.setUint32(0, 9);
    phys.set([112, 72, 89, 115], 4); // "pHYs"
    dv.setUint32(8, 11811); dv.setUint32(12, 11811); phys[16] = 1;
    dv.setUint32(17, crc32(phys.subarray(4, 17)));

    var out = new Uint8Array(src.length + 21);
    out.set(src.subarray(0, 33), 0);
    out.set(phys, 33);
    out.set(src.subarray(33), 54);
    return new Blob([out], { type: "image/png" });
  }

  function buildExportCanvas() {
    var d = getDims();
    var off = document.createElement("canvas");
    off.width = d.pxW; off.height = d.pxH;
    var og = off.getContext("2d");
    if ($("mirrorCheck").checked) { og.translate(d.pxW, 0); og.scale(-1, 1); }
    drawArtwork(og, d, true);
    return { canvas: off, dims: d };
  }

  function refreshTextList() {
    var box = $("textList");
    box.innerHTML = "";
    state.texts.forEach(function (t, i) {
      var row = document.createElement("div");
      row.className = "txt-chip" + (i === state.activeText ? " active" : "");
      row.innerHTML = "<span>" + t.text + "</span><span data-del='" + i + "' style='color:#f87171'>✕</span>";
      row.onclick = function (e) {
        if (e.target.dataset.del !== undefined) {
          state.texts.splice(+e.target.dataset.del, 1);
          state.activeText = state.texts.length - 1;
          refreshTextList(); render(); return;
        }
        state.activeText = i;
        $("txtFont").value = t.font; $("txtSize").value = t.size;
        $("txtColor").value = t.color; $("txtStrokeCol").value = t.sc; $("txtStrokeW").value = t.sw;
        refreshTextList();
      };
      box.appendChild(row);
    });
  }

  // Events
  $("tabPage1").onclick = function () {
    $("tabPage1").classList.add("active"); $("tabPage2").classList.remove("active");
    $("panelPage1").classList.remove("hidden"); $("panelPage2").classList.add("hidden");
  };
  $("tabPage2").onclick = $("goPage2Btn").onclick = function () {
    $("tabPage2").classList.add("active"); $("tabPage1").classList.remove("active");
    $("panelPage2").classList.remove("hidden"); $("panelPage1").classList.add("hidden");
  };
  $("backPage1Btn").onclick = $("tabPage1").onclick;

  $("presetSelect").onchange = function () {
    var p = presets.find(function (x) { return x.id === $("presetSelect").value; });
    if (p) applyPreset(p);
  };

  ["wInput", "hInput", "bleedInput", "safeInput", "slotInsetRange", "layoutSelect"].forEach(function (id) {
    $(id).addEventListener("input", function () { syncSlotDropdown(); render(); });
  });
  ["guideCheck", "mugOverlayCheck", "mirrorCheck", "liveFlipCheck", "bgStyleSelect", "bgColor1", "bgColor2",
   "bgImgZoom", "bgImgAlpha", "spineText", "cSat", "cCon", "cBri", "cSha", "cWarm"].forEach(function (id) {
    $(id).addEventListener("input", render);
  });

  $("show3dCheck").onchange = function () {
    $("mug3dPanel").classList.toggle("hidden", !$("show3dCheck").checked);
    render();
  };

  // Custom Background Image Upload
  $("bgImgInput").onchange = function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var im = new Image();
    im.onload = function () {
      state.bgImg = im; state.bgPanX = 0; state.bgPanY = 0;
      if ($("layoutSelect").value === "1-full" && state.slots[0] && state.slots[0].img) {
        $("layoutSelect").value = activePreset.mug ? "2-sides" : "1-inset";
        syncSlotDropdown();
      }
      render();
    };
    im.src = URL.createObjectURL(f);
    e.target.value = "";
  };
  $("clearBgImgBtn").onclick = function () { state.bgImg = null; render(); };

  // Foreground Collage Photos Upload
  $("photoInput").onchange = function (e) {
    var files = Array.prototype.slice.call(e.target.files || []);
    if (!files.length) return;
    if (files.length === 2 && $("layoutSelect").value === "1-full") $("layoutSelect").value = "2-sides";
    else if (files.length >= 4 && $("layoutSelect").value === "1-full") $("layoutSelect").value = "2x2-grid";
    syncSlotDropdown();

    files.forEach(function (file, idx) {
      var im = new Image();
      im.onload = function () {
        var target = files.length === 1 ? state.activeSlot : idx;
        var s = ensureSlot(target);
        s.img = im; s.panX = 0; s.panY = 0; s.zoom = 100;
        syncSlotDropdown(); render();
      };
      im.src = URL.createObjectURL(file);
    });
    e.target.value = "";
  };
  $("clearPhotosBtn").onclick = function () {
    state.slots.forEach(function (s) { s.img = null; });
    syncSlotDropdown(); render();
  };

  $("slotSelect").onchange = function () { state.activeSlot = +$("slotSelect").value; loadSlotControls(); render(); };
  ["slotMask", "slotZoom", "slotRot", "slotBorderW", "slotBorderCol"].forEach(function (id) {
    $(id).oninput = function () {
      var s = ensureSlot(state.activeSlot);
      s.mask = $("slotMask").value; s.zoom = +$("slotZoom").value;
      s.rot = +$("slotRot").value; s.bw = +$("slotBorderW").value; s.bc = $("slotBorderCol").value;
      render();
    };
  });

  // Text
  $("addTextBtn").onclick = function () {
    var val = $("newTextInput").value.trim();
    if (!val) return;
    state.texts.push({
      text: val, x: 0.5, y: 0.5, font: $("txtFont").value, size: +$("txtSize").value,
      color: $("txtColor").value, sc: $("txtStrokeCol").value, sw: +$("txtStrokeW").value
    });
    state.activeText = state.texts.length - 1;
    $("newTextInput").value = "";
    refreshTextList(); render();
  };
  ["txtFont", "txtSize", "txtColor", "txtStrokeCol", "txtStrokeW"].forEach(function (id) {
    $(id).oninput = function () {
      if (state.activeText < 0 || !state.texts[state.activeText]) return;
      var t = state.texts[state.activeText];
      t.font = $("txtFont").value; t.size = +$("txtSize").value;
      t.color = $("txtColor").value; t.sc = $("txtStrokeCol").value; t.sw = +$("txtStrokeW").value;
      render();
    };
  });

  // Canvas Dragging (Text -> Slot -> Custom Bg)
  function canvasCoords(ev) {
    var r = canvas.getBoundingClientRect();
    var cx = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left;
    var cy = (ev.touches ? ev.touches[0].clientY : ev.clientY) - r.top;
    return { x: (cx / r.width) * canvas.width, y: (cy / r.height) * canvas.height };
  }
  canvas.addEventListener("pointerdown", function (ev) {
    var p = canvasCoords(ev), d = getDims();
    for (var ti = state.texts.length - 1; ti >= 0; ti--) {
      var t = state.texts[ti];
      if (Math.hypot(p.x - t.x * d.pxW, p.y - t.y * d.pxH) < 110) {
        state.activeText = ti; refreshTextList();
        state.dragging = { type: "text", idx: ti };
        canvas.setPointerCapture(ev.pointerId); return;
      }
    }
    var rects = getLayoutRects(d);
    for (var si = 0; si < rects.length; si++) {
      var rc = rects[si];
      if (p.x >= rc.x && p.x <= rc.x + rc.w && p.y >= rc.y && p.y <= rc.y + rc.h) {
        state.activeSlot = si; $("slotSelect").value = si; loadSlotControls(); render();
        if (ensureSlot(si).img) {
          state.dragging = { type: "slot", idx: si, sx: p.x, sy: p.y, ox: state.slots[si].panX, oy: state.slots[si].panY };
          canvas.setPointerCapture(ev.pointerId); return;
        }
      }
    }
    if (state.bgImg) {
      state.dragging = { type: "bg", sx: p.x, sy: p.y, ox: state.bgPanX, oy: state.bgPanY };
      canvas.setPointerCapture(ev.pointerId);
    }
  });
  canvas.addEventListener("pointermove", function (ev) {
    if (!state.dragging) return;
    var p = canvasCoords(ev), d = getDims();
    if (state.dragging.type === "text") {
      var t = state.texts[state.dragging.idx];
      t.x = Math.max(0.02, Math.min(0.98, p.x / d.pxW));
      t.y = Math.max(0.04, Math.min(0.96, p.y / d.pxH));
    } else if (state.dragging.type === "slot") {
      var s = state.slots[state.dragging.idx];
      s.panX = state.dragging.ox + (p.x - state.dragging.sx);
      s.panY = state.dragging.oy + (p.y - state.dragging.sy);
    } else if (state.dragging.type === "bg") {
      state.bgPanX = state.dragging.ox + (p.x - state.dragging.sx);
      state.bgPanY = state.dragging.oy + (p.y - state.dragging.sy);
    }
    render();
  });
  canvas.addEventListener("pointerup", function () { state.dragging = null; });

  // 3D Mug Controls & Drag-to-Rotate
  $("mugYawRange").oninput = function () { state.yaw = +$("mugYawRange").value; render3DMug(getDims()); };
  document.querySelectorAll("[data-yaw]").forEach(function (b) {
    b.onclick = function () {
      state.spinning = false; $("spin3dBtn").classList.remove("active");
      state.yaw = +b.dataset.yaw; $("mugYawRange").value = state.yaw; render3DMug(getDims());
    };
  });
  $("spin3dBtn").onclick = function () {
    state.spinning = !state.spinning;
    $("spin3dBtn").classList.toggle("active", state.spinning);
    if (state.spinning) requestAnimationFrame(spinStep);
  };
  function spinStep() {
    if (!state.spinning) return;
    state.yaw = (state.yaw + 1.2) % 360;
    $("mugYawRange").value = Math.round(state.yaw);
    render3DMug(getDims());
    requestAnimationFrame(spinStep);
  }
  mugCanvas.addEventListener("pointerdown", function (e) {
    state.spinning = false; $("spin3dBtn").classList.remove("active");
    state.mugDragX = e.clientX; mugCanvas.setPointerCapture(e.pointerId);
  });
  mugCanvas.addEventListener("pointermove", function (e) {
    if (state.mugDragX === null) return;
    state.yaw = (state.yaw + (e.clientX - state.mugDragX) * 0.9 + 360) % 360;
    state.mugDragX = e.clientX; $("mugYawRange").value = Math.round(state.yaw);
    render3DMug(getDims());
  });
  mugCanvas.addEventListener("pointerup", function () { state.mugDragX = null; });

  // Colour Profiles & Export/Print
  document.querySelectorAll("#profileBtns .pill-btn").forEach(function (b) {
    b.onclick = function () { applyProfile(b.dataset.profile); render(); };
  });
  $("resetColBtn").onclick = function () { applyProfile("neutral"); render(); };

  $("downloadPngBtn").onclick = function () {
    var ex = buildExportCanvas();
    var blob = inject300DpiPng(ex.canvas.toDataURL("image/png"));
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = activePreset.id + "-" + ex.dims.totalW + "x" + ex.dims.totalH + "mm-300dpi.png";
    a.click();
  };

  $("printMmBtn").onclick = function () {
    var ex = buildExportCanvas();
    var url = ex.canvas.toDataURL("image/png");
    var copies = Math.max(1, Math.min(12, +$("printCopies").value || 1));
    var sheet = $("printSheet");
    sheet.innerHTML = "";
    for (var i = 0; i < copies; i++) {
      var img = document.createElement("img");
      img.src = url;
      img.style.width = ex.dims.totalW + "mm";
      img.style.height = ex.dims.totalH + "mm";
      sheet.appendChild(img);
    }
    setTimeout(function () { window.print(); }, 150);
  };

  initSwatches();
  initPresets();
})();
