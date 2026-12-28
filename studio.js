(function () {
  var groups = window.SUB_GROUPS || [];
  var presets = window.SUB_PRESETS || [];
  var MM_TO_PX = 300 / 25.4;
  var $ = function (id) { return document.getElementById(id); };

  var canvas = $("studioCanvas");
  var ctx = canvas.getContext("2d");
  var activePreset = presets[0] || { id: "mug-11oz", name: "11oz Mug", w: 210, h: 95, bleed: 3, safe: 6, mirror: true, mug: true, shape: "rect", profile: "mug", temp: "190°C", time: "180s", press: "Medium", tip: "" };

  var SWATCHES = [
    ["#ffffff", "#e2e8f0"], ["#fef3c7", "#fde68a"], ["#fce7f3", "#fbcfe8"], ["#dbeafe", "#bfdbfe"],
    ["#dcfce7", "#bbf7d0"], ["#f3e8ff", "#e9d5ff"], ["#1e293b", "#334155"], ["#0f172a", "#ca8a04"],
    ["#7f1d1d", "#fca5a5"], ["#134e4a", "#99f6e4"]
  ];

  var state = {
    bgImg: null, bgPanX: 0, bgPanY: 0,
    slots: [], activeSlot: 0,
    texts: [], activeText: -1,
    dragging: null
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
        var opt = document.createElement("option");
        opt.value = p.id;
        opt.textContent = p.name + " (" + p.w + "×" + p.h + "mm)";
        og.appendChild(opt);
      });
      sel.appendChild(og);
    });

    var params = new URLSearchParams(window.location.search);
    var wanted = params.get("blank");
    var found = presets.find(function (p) { return p.id === wanted; }) || presets[0];
    if (found) applyPreset(found);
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
    $("activeBlankSub").textContent = p.name + " — " + p.w + "×" + p.h + "mm (+" + p.bleed + "mm bleed)";
    $("pressInfoBox").innerHTML =
      "<strong>" + p.name + "</strong><br>" +
      "Temp: <b>" + p.temp + "</b> | Time: <b>" + p.time + "</b> | Pressure: <b>" + p.press + "</b><br>" +
      "Mirror: <b>" + (p.mirror ? "YES" : "NO") + "</b><br>" +
      "<span style='color:#94a3b8'>" + p.tip + "</span>";
    applyColourProfile(p.profile || "neutral", false);
    if (!p.mug && $("layoutSelect").value.indexOf("spine") !== -1) $("layoutSelect").value = "1-full";
    syncSlotDropdown();
    render();
  }

  function initSwatches() {
    var box = $("bgSwatches");
    SWATCHES.forEach(function (pair, idx) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "swatch" + (idx === 0 ? " active" : "");
      b.style.background = pair[0];
      b.title = pair[0];
      b.addEventListener("click", function () {
        document.querySelectorAll(".swatch").forEach(function (el) { el.classList.remove("active"); });
        b.classList.add("active");
        $("bgColor1").value = pair[0];
        $("bgColor2").value = pair[1];
        if ($("layoutSelect").value === "1-full" && state.slots[0] && state.slots[0].img) {
          $("layoutSelect").value = activePreset.mug ? "2-sides" : "1-inset";
          syncSlotDropdown();
        }
        render();
      });
      box.appendChild(b);
    });
  }

  function getDims() {
    var w = Math.max(20, parseFloat($("wInput").value) || 210);
    var h = Math.max(20, parseFloat($("hInput").value) || 95);
    var bleed = Math.max(0, parseFloat($("bleedInput").value) || 0);
    var safe = Math.max(0, parseFloat($("safeInput").value) || 0);
    var totalW = w + bleed * 2;
    var totalH = h + bleed * 2;
    return {
      w: w, h: h, bleed: bleed, safe: safe, totalW: totalW, totalH: totalH,
      pxW: Math.round(totalW * MM_TO_PX), pxH: Math.round(totalH * MM_TO_PX),
      bleedPx: bleed * MM_TO_PX, safePx: (bleed + safe) * MM_TO_PX
    };
  }

  function getLayoutRects(d) {
    var lay = $("layoutSelect").value;
    var pad = (parseFloat($("slotInsetRange").value) || 0) * MM_TO_PX;
    var bx = d.bleedPx + pad;
    var by = d.bleedPx + pad;
    var bw = Math.max(40, d.pxW - (d.bleedPx + pad) * 2);
    var bh = Math.max(40, d.pxH - (d.bleedPx + pad) * 2);
    var gap = Math.max(12, pad || 18);

    if (lay === "1-full") return [{ x: 0, y: 0, w: d.pxW, h: d.pxH, label: "Slot 1 (Full Wrap)" }];
    if (lay === "1-inset") return [{ x: bx, y: by, w: bw, h: bh, label: "Slot 1 (Framed)" }];
    if (lay === "1-left") return [{ x: bx, y: by, w: bw * 0.44, h: bh, label: "Slot 1 (Left Mug Side)" }];
    if (lay === "1-right") return [{ x: bx + bw * 0.56, y: by, w: bw * 0.44, h: bh, label: "Slot 1 (Right Mug Side)" }];
    if (lay === "2-sides") {
      var sw = (bw - gap * 2) * 0.46;
      return [
        { x: bx, y: by, w: sw, h: bh, label: "Slot 1 (Left Side)" },
        { x: bx + bw - sw, y: by, w: sw, h: bh, label: "Slot 2 (Right Side)" }
      ];
    }
    if (lay === "2-spine") {
      var spW = bw * 0.16;
      var sideW = (bw - spW - gap * 2) / 2;
      return [
        { x: bx, y: by, w: sideW, h: bh, label: "Slot 1 (Left Side)" },
        { x: bx + bw - sideW, y: by, w: sideW, h: bh, label: "Slot 2 (Right Side)" }
      ];
    }
    if (lay === "3-wrap") {
      var w3 = (bw - gap * 2) / 3;
      return [0, 1, 2].map(function (i) {
        return { x: bx + i * (w3 + gap), y: by, w: w3, h: bh, label: "Slot " + (i + 1) };
      });
    }
    if (lay === "2x2-grid") {
      var gw = (bw - gap) / 2, gh = (bh - gap) / 2;
      return [
        { x: bx, y: by, w: gw, h: gh, label: "Slot 1 (Top-Left)" },
        { x: bx + gw + gap, y: by, w: gw, h: gh, label: "Slot 2 (Top-Right)" },
        { x: bx, y: by + gh + gap, w: gw, h: gh, label: "Slot 3 (Bottom-Left)" },
        { x: bx + gw + gap, y: by + gh + gap, w: gw, h: gh, label: "Slot 4 (Bottom-Right)" }
      ];
    }
    if (lay === "4-row") {
      var rw = (bw - gap * 3) / 4, s = Math.min(rw, bh);
      var ry = by + (bh - s) / 2;
      return [0, 1, 2, 3].map(function (i) {
        return { x: bx + i * (rw + gap) + (rw - s) / 2, y: ry, w: s, h: s, label: "Square " + (i + 1) };
      });
    }
    if (lay === "4-sq-center") {
      var sq = Math.min((bw - gap) / 2, (bh - gap) / 2);
      var sx = bx + (bw - (sq * 2 + gap)) / 2, sy = by + (bh - (sq * 2 + gap)) / 2;
      return [
        { x: sx, y: sy, w: sq, h: sq, label: "Square 1" },
        { x: sx + sq + gap, y: sy, w: sq, h: sq, label: "Square 2" },
        { x: sx, y: sy + sq + gap, w: sq, h: sq, label: "Square 3" },
        { x: sx + sq + gap, y: sy + sq + gap, w: sq, h: sq, label: "Square 4" }
      ];
    }
    if (lay === "8-mug") {
      var side = bw * 0.43, cellW = (side - gap * 0.6) / 2, cellH = (bh - gap * 0.6) / 2, out = [];
      [bx, bx + bw - side].forEach(function (startX, sideIdx) {
        for (var r = 0; r < 2; r++) {
          for (var c = 0; c < 2; c++) {
            out.push({
              x: startX + c * (cellW + gap * 0.6),
              y: by + r * (cellH + gap * 0.6),
              w: cellW, h: cellH,
              label: (sideIdx === 0 ? "Left " : "Right ") + (r * 2 + c + 1)
            });
          }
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
    rects.forEach(function (r, idx) {
      ensureSlot(idx);
      var o = document.createElement("option");
      o.value = idx;
      o.textContent = r.label + (state.slots[idx].img ? " ✓" : " (Empty)");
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

  function buildMaskPath(g, r, mask) {
    g.beginPath();
    var x = r.x, y = r.y, w = r.w, h = r.h;
    if (mask === "circle") {
      g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else if (mask === "round") {
      var rad = Math.min(w, h) * 0.12;
      g.roundRect ? g.roundRect(x, y, w, h, rad) : g.rect(x, y, w, h);
    } else if (mask === "heart") {
      var cx = x + w / 2, top = y + h * 0.26;
      g.moveTo(cx, y + h * 0.94);
      g.bezierCurveTo(x - w * 0.06, y + h * 0.62, x + w * 0.02, y + h * 0.04, cx, top);
      g.bezierCurveTo(x + w * 0.98, y + h * 0.04, x + w * 1.06, y + h * 0.62, cx, y + h * 0.94);
    } else if (mask === "arch") {
      var ar = w / 2;
      var archTop = Math.min(y + ar, y + h * 0.45);
      g.moveTo(x, y + h);
      g.lineTo(x, archTop);
      g.ellipse(x + w / 2, archTop, w / 2, archTop - y, 0, Math.PI, 0);
      g.lineTo(x + w, y + h);
      g.closePath();
    } else {
      g.rect(x, y, w, h);
    }
  }

  function drawFullBackground(g, d) {
    // Always covers 100% of wrap including bleed and spine
    var c1 = $("bgColor1").value;
    var c2 = $("bgColor2").value;
    var style = $("bgStyleSelect").value;

    if (style === "gradient") {
      var grd = g.createLinearGradient(0, 0, d.pxW, d.pxH);
      grd.addColorStop(0, c1); grd.addColorStop(1, c2);
      g.fillStyle = grd;
      g.fillRect(0, 0, d.pxW, d.pxH);
    } else if (style === "vignette") {
      var rg = g.createRadialGradient(d.pxW / 2, d.pxH / 2, d.pxH * 0.1, d.pxW / 2, d.pxH / 2, Math.max(d.pxW, d.pxH) * 0.65);
      rg.addColorStop(0, c1); rg.addColorStop(1, c2);
      g.fillStyle = rg;
      g.fillRect(0, 0, d.pxW, d.pxH);
    } else {
      g.fillStyle = c1;
      g.fillRect(0, 0, d.pxW, d.pxH);
      if (style === "dots") {
        g.fillStyle = c2;
        var step = Math.max(48, Math.round(d.pxH * 0.08));
        for (var py = step / 2; py < d.pxH; py += step) {
          for (var px = step / 2; px < d.pxW; px += step) {
            g.beginPath();
            g.arc(px + ((Math.round(py / step) % 2) * step / 2), py, step * 0.18, 0, Math.PI * 2);
            g.fill();
          }
        }
      } else if (style === "stripes") {
        g.strokeStyle = c2;
        g.lineWidth = Math.max(24, d.pxH * 0.04);
        var sp = g.lineWidth * 2.4;
        for (var sx = -d.pxH; sx < d.pxW + d.pxH; sx += sp) {
          g.beginPath(); g.moveTo(sx, 0); g.lineTo(sx + d.pxH, d.pxH); g.stroke();
        }
      }
    }

    // Optional Custom Uploaded Background Image across full bleed & spine
    if (state.bgImg) {
      g.save();
      g.globalAlpha = (parseFloat($("bgImgAlpha").value) || 100) / 100;
      var z = (parseFloat($("bgImgZoom").value) || 100) / 100;
      var scale = Math.max(d.pxW / state.bgImg.width, d.pxH / state.bgImg.height) * z;
      var iw = state.bgImg.width * scale, ih = state.bgImg.height * scale;
      g.drawImage(state.bgImg, (d.pxW - iw) / 2 + state.bgPanX, (d.pxH - ih) / 2 + state.bgPanY, iw, ih);
      g.restore();
    }
  }

  function getFilterStr() {
    var sat = parseFloat($("cSat").value) || 100;
    var con = parseFloat($("cCon").value) || 100;
    var bri = parseFloat($("cBri").value) || 100;
    var sha = parseFloat($("cSha").value) || 0;
    var adjBri = bri + sha * 0.22;
    var adjCon = Math.max(65, con - sha * 0.15);
    return "saturate(" + sat + "%) contrast(" + adjCon + "%) brightness(" + adjBri + "%)";
  }

  function renderScene(targetCanvas, includeGuides, forceMirror) {
    var d = getDims();
    targetCanvas.width = d.pxW;
    targetCanvas.height = d.pxH;
    var g = targetCanvas.getContext("2d");
    g.save();

    if (forceMirror) {
      g.translate(d.pxW, 0);
      g.scale(-1, 1);
    }

    // 1. Full-space background (covers entire canvas including bleed & spine)
    g.filter = getFilterStr();
    drawFullBackground(g, d);

    // 2. Photo Slots
    var rects = getLayoutRects(d);
    rects.forEach(function (r, idx) {
      var s = ensureSlot(idx);
      if (!s.img) return;
      g.save();
      buildMaskPath(g, r, s.mask);
      g.clip();
      var cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      g.translate(cx + s.panX, cy + s.panY);
      g.rotate((s.rot * Math.PI) / 180);
      var baseScale = Math.max(r.w / s.img.width, r.h / s.img.height) * (s.zoom / 100);
      var dw = s.img.width * baseScale, dh = s.img.height * baseScale;
      g.drawImage(s.img, -dw / 2, -dh / 2, dw, dh);
      g.restore();

      if (s.bw > 0) {
        g.save();
        g.filter = "none";
        buildMaskPath(g, r, s.mask);
        g.lineWidth = s.bw * 2.5;
        g.strokeStyle = s.bc;
        g.stroke();
        g.restore();
      }
    });

    // Warmth tint if non-zero
    var warm = parseFloat($("cWarm").value) || 0;
    if (warm !== 0) {
      g.save();
      g.filter = "none";
      g.fillStyle = warm > 0 ? "rgba(251,146,60," + (warm / 260) + ")" : "rgba(56,189,248," + (-warm / 260) + ")";
      g.fillRect(0, 0, d.pxW, d.pxH);
      g.restore();
    }
    g.filter = "none";

    // 3. Optional Spine Text (drawn directly onto seamless full background)
    var spTxt = ($("spineText").value || "").trim();
    if (spTxt) {
      g.save();
      var spFontPx = Math.round(d.pxH * 0.085);
      g.font = "bold " + spFontPx + "px Georgia, serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.lineWidth = Math.max(4, spFontPx * 0.14);
      g.strokeStyle = $("txtStrokeCol").value;
      g.fillStyle = $("txtColor").value;
      g.strokeText(spTxt, d.pxW / 2, d.pxH / 2);
      g.fillText(spTxt, d.pxW / 2, d.pxH / 2);
      g.restore();
    }

    // 4. Free Mouse-Draggable Text Layers
    state.texts.forEach(function (t, idx) {
      g.save();
      var pxSize = Math.round(t.size * (300 / 72));
      g.font = "bold " + pxSize + "px " + t.font;
      g.textAlign = "center";
      g.textBaseline = "middle";
      if (t.sw > 0) {
        g.lineWidth = t.sw * 3;
        g.lineJoin = "round";
        g.strokeStyle = t.sc;
        g.strokeText(t.text, t.x, t.y);
      }
      g.fillStyle = t.color;
      g.fillText(t.text, t.x, t.y);
      if (includeGuides && idx === state.activeText) {
        var tw = g.measureText(t.text).width + 28;
        g.strokeStyle = "#38bdf8";
        g.lineWidth = 4;
        g.setLineDash([12, 8]);
        g.strokeRect(t.x - tw / 2, t.y - pxSize * 0.65, tw, pxSize * 1.3);
      }
      g.restore();
    });

    // 5. On-Screen Non-Printing Overlays
    if (includeGuides) {
      if ($("mugOverlayCheck").checked) {
        g.save();
        // Slot outlines
        rects.forEach(function (r, idx) {
          g.strokeStyle = idx === state.activeSlot ? "#38bdf8" : "rgba(148,163,184,0.75)";
          g.lineWidth = idx === state.activeSlot ? 6 : 3;
          g.setLineDash([16, 10]);
          buildMaskPath(g, r, ensureSlot(idx).mask);
          g.stroke();
          if (!ensureSlot(idx).img) {
            g.setLineDash([]);
            g.fillStyle = "rgba(15,23,42,0.55)";
            g.font = "bold " + Math.max(24, Math.round(d.pxH * 0.038)) + "px sans-serif";
            g.textAlign = "center";
            g.fillText(r.label, r.x + r.w / 2, r.y + r.h / 2);
          }
        });
        // Mug Left / Spine / Right markers
        if (activePreset.mug) {
          var leftC = d.bleedPx + (d.pxW - d.bleedPx * 2) * 0.23;
          var midC = d.pxW / 2;
          var rightC = d.pxW - leftC;
          g.setLineDash([18, 12]);
          g.lineWidth = 4;
          g.strokeStyle = "rgba(250,204,21,0.85)";
          [leftC, midC, rightC].forEach(function (cxLine) {
            g.beginPath(); g.moveTo(cxLine, d.bleedPx); g.lineTo(cxLine, d.pxH - d.bleedPx); g.stroke();
          });
          g.setLineDash([]);
          g.font = "bold " + Math.max(22, Math.round(d.pxH * 0.034)) + "px sans-serif";
          g.fillStyle = "rgba(15,23,42,0.78)";
          [
            [leftC, "LEFT MUG SIDE"],
            [midC, "CENTRE SPINE"],
            [rightC, "RIGHT MUG SIDE"]
          ].forEach(function (m) {
            g.fillRect(m[0] - 135, d.bleedPx + 10, 270, 38);
            g.fillStyle = "#fde047";
            g.textAlign = "center";
            g.fillText(m[1], m[0], d.bleedPx + 36);
            g.fillStyle = "rgba(15,23,42,0.78)";
          });
        }
        g.restore();
      }

      if ($("guideCheck").checked) {
        g.save();
        if (d.bleedPx > 0) {
          g.fillStyle = "rgba(239,68,68,0.18)";
          g.fillRect(0, 0, d.pxW, d.bleedPx);
          g.fillRect(0, d.pxH - d.bleedPx, d.pxW, d.bleedPx);
          g.fillRect(0, d.bleedPx, d.bleedPx, d.pxH - d.bleedPx * 2);
          g.fillRect(d.pxW - d.bleedPx, d.bleedPx, d.bleedPx, d.pxH - d.bleedPx * 2);
          g.strokeStyle = "#ffffff";
          g.lineWidth = 4;
          g.setLineDash([18, 12]);
          g.strokeRect(d.bleedPx, d.bleedPx, d.pxW - d.bleedPx * 2, d.pxH - d.bleedPx * 2);
        }
        if (d.safePx > d.bleedPx) {
          g.strokeStyle = "#22c55e";
          g.lineWidth = 4;
          g.setLineDash([12, 10]);
          var sr = { x: d.safePx, y: d.safePx, w: d.pxW - d.safePx * 2, h: d.pxH - d.safePx * 2 };
          buildMaskPath(g, sr, activePreset.shape || "rect");
          g.stroke();
        }
        g.restore();
      }
    }

    g.restore();
    return d;
  }

  function render() {
    var d = renderScene(canvas, true, $("liveFlipCheck").checked);
    $("canvasMeta").textContent =
      "Cut Size: " + d.w + "×" + d.h + "mm | Full Print w/ Bleed: " + d.totalW + "×" + d.totalH +
      "mm | True 300 DPI Canvas: " + d.pxW + " × " + d.pxH + " px | Export Mirror: " +
      ($("mirrorCheck").checked ? "ON" : "OFF");
  }

  // Colour Profiles
  function applyColourProfile(prof, doRender) {
    var map = {
      neutral: [100, 100, 100, 0, 0],
      mug: [118, 108, 102, 10, 4],
      glass: [128, 112, 103, 24, 6],
      slate: [124, 115, 105, 20, 5],
      fabric: [122, 110, 102, 8, 3]
    };
    var v = map[prof] || map.neutral;
    $("cSat").value = v[0]; $("cCon").value = v[1]; $("cBri").value = v[2]; $("cSha").value = v[3]; $("cWarm").value = v[4];
    document.querySelectorAll("#profileBtns .pill-btn").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-profile") === prof);
    });
    if (doRender !== false) render();
  }

  // True 300 DPI PNG pHYs Injector (11811 px/metre = 300 DPI)
  var crcTable = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c;
    }
    return t;
  })();

  function crc32(buf) {
    var c = 0xffffffff;
    for (var i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function inject300Dpi(dataUrl) {
    var bin = atob(dataUrl.split(",")[1]);
    var src = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) src[i] = bin.charCodeAt(i);
    // Build 21-byte pHYs chunk right after 33-byte PNG header+IHDR
    var chunk = new Uint8Array(21);
    chunk[3] = 9;
    chunk[4] = 112; chunk[5] = 72; chunk[6] = 89; chunk[7] = 115; // pHYs
    var ppm = 11811; // 300 / 0.0254
    [8, 12].forEach(function (off) {
      chunk[off] = (ppm >>> 24) & 255; chunk[off + 1] = (ppm >>> 16) & 255;
      chunk[off + 2] = (ppm >>> 8) & 255; chunk[off + 3] = ppm & 255;
    });
    chunk[16] = 1; // metres
    var crc = crc32(chunk.subarray(4, 17));
    chunk[17] = (crc >>> 24) & 255; chunk[18] = (crc >>> 16) & 255;
    chunk[19] = (crc >>> 8) & 255; chunk[20] = crc & 255;

    var out = new Uint8Array(src.length + 21);
    out.set(src.subarray(0, 33), 0);
    out.set(chunk, 33);
    out.set(src.subarray(33), 54);
    return new Blob([out], { type: "image/png" });
  }

  // Canvas Pointer Dragging (Text first, then Photo Slot, then Custom Bg)
  function toCanvasCoords(e) {
    var rect = canvas.getBoundingClientRect();
    var sx = canvas.width / rect.width, sy = canvas.height / rect.height;
    var x = (e.clientX - rect.left) * sx;
    var y = (e.clientY - rect.top) * sy;
    if ($("liveFlipCheck").checked) x = canvas.width - x;
    return { x: x, y: y };
  }

  canvas.addEventListener("pointerdown", function (e) {
    var pt = toCanvasCoords(e);
    canvas.setPointerCapture(e.pointerId);

    // Check text hit first
    for (var ti = state.texts.length - 1; ti >= 0; ti--) {
      var t = state.texts[ti];
      var pxSize = Math.round(t.size * (300 / 72));
      ctx.font = "bold " + pxSize + "px " + t.font;
      var hw = ctx.measureText(t.text).width / 2 + 24, hh = pxSize * 0.7;
      if (Math.abs(pt.x - t.x) <= hw && Math.abs(pt.y - t.y) <= hh) {
        state.activeText = ti;
        syncTextControls();
        renderTextList();
        state.dragging = { kind: "text", idx: ti, startX: pt.x, startY: pt.y, origX: t.x, origY: t.y };
        render();
        return;
      }
    }

    // Check photo slot hit
    var rects = getLayoutRects(getDims());
    for (var si = rects.length - 1; si >= 0; si--) {
      var r = rects[si];
      if (pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h) {
        state.activeSlot = si;
        $("slotSelect").value = si;
        loadSlotControls();
        var s = ensureSlot(si);
        if (s.img) {
          state.dragging = { kind: "slot", idx: si, startX: pt.x, startY: pt.y, origX: s.panX, origY: s.panY };
        } else if (state.bgImg) {
          state.dragging = { kind: "bg", startX: pt.x, startY: pt.y, origX: state.bgPanX, origY: state.bgPanY };
        }
        render();
        return;
      }
    }

    if (state.bgImg) {
      state.dragging = { kind: "bg", startX: pt.x, startY: pt.y, origX: state.bgPanX, origY: state.bgPanY };
    }
  });

  canvas.addEventListener("pointermove", function (e) {
    if (!state.dragging) return;
    var pt = toCanvasCoords(e);
    var dx = pt.x - state.dragging.startX, dy = pt.y - state.dragging.startY;
    if (state.dragging.kind === "text") {
      var t = state.texts[state.dragging.idx];
      t.x = state.dragging.origX + dx;
      t.y = state.dragging.origY + dy;
    } else if (state.dragging.kind === "slot") {
      var s = ensureSlot(state.dragging.idx);
      s.panX = state.dragging.origX + dx;
      s.panY = state.dragging.origY + dy;
    } else if (state.dragging.kind === "bg") {
      state.bgPanX = state.dragging.origX + dx;
      state.bgPanY = state.dragging.origY + dy;
    }
    render();
  });

  window.addEventListener("pointerup", function () { state.dragging = null; });

  // Text List & Controls
  function renderTextList() {
    var box = $("textList");
    box.innerHTML = "";
    state.texts.forEach(function (t, idx) {
      var row = document.createElement("div");
      row.className = "text-chip" + (idx === state.activeText ? " active" : "");
      row.innerHTML = "<span>" + t.text + "</span><button type='button' style='background:none;border:none;color:#f87171;cursor:pointer;font-weight:700'>✕</button>";
      row.addEventListener("click", function (ev) {
        if (ev.target.tagName === "BUTTON") {
          state.texts.splice(idx, 1);
          state.activeText = state.texts.length - 1;
          renderTextList(); render(); return;
        }
        state.activeText = idx;
        syncTextControls(); renderTextList(); render();
      });
      box.appendChild(row);
    });
  }

  function syncTextControls() {
    var t = state.texts[state.activeText];
    if (!t) return;
    $("txtFont").value = t.font; $("txtSize").value = t.size;
    $("txtColor").value = t.color; $("txtStrokeCol").value = t.sc; $("txtStrokeW").value = t.sw;
  }

  // Wire UI Events
  $("tabPage1").onclick = $("backPage1Btn").onclick = function () {
    $("tabPage1").classList.add("active"); $("tabPage2").classList.remove("active");
    $("panelPage1").classList.remove("hidden"); $("panelPage2").classList.add("hidden");
  };
  $("tabPage2").onclick = $("goPage2Btn").onclick = function () {
    $("tabPage2").classList.add("active"); $("tabPage1").classList.remove("active");
    $("panelPage2").classList.remove("hidden"); $("panelPage1").classList.add("hidden");
  };

  $("presetSelect").onchange = function () {
    var p = presets.find(function (x) { return x.id === $("presetSelect").value; });
    if (p) applyPreset(p);
  };

  ["wInput", "hInput", "bleedInput", "safeInput", "guideCheck", "mugOverlayCheck", "mirrorCheck", "liveFlipCheck",
   "bgStyleSelect", "slotInsetRange", "bgColor1", "bgColor2", "bgImgZoom", "bgImgAlpha", "spineText",
   "cSat", "cCon", "cBri", "cSha", "cWarm"].forEach(function (id) {
    $(id).addEventListener("input", render);
  });

  $("layoutSelect").onchange = function () { syncSlotDropdown(); render(); };
  $("slotSelect").onchange = function () { state.activeSlot = parseInt($("slotSelect").value, 10) || 0; loadSlotControls(); render(); };

  ["slotMask", "slotZoom", "slotRot", "slotBorderW", "slotBorderCol"].forEach(function (id) {
    $(id).addEventListener("input", function () {
      var s = ensureSlot(state.activeSlot);
      s.mask = $("slotMask").value;
      s.zoom = parseFloat($("slotZoom").value) || 100;
      s.rot = parseFloat($("slotRot").value) || 0;
      s.bw = parseFloat($("slotBorderW").value) || 0;
      s.bc = $("slotBorderCol").value;
      render();
    });
  });

  // Custom Background Image Upload
  $("bgImgInput").addEventListener("change", function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function (ev) {
      var im = new Image();
      im.onload = function () {
        state.bgImg = im; state.bgPanX = 0; state.bgPanY = 0;
        if ($("layoutSelect").value === "1-full" && state.slots[0] && state.slots[0].img) {
          $("layoutSelect").value = activePreset.mug ? "2-sides" : "1-inset";
          syncSlotDropdown();
        }
        render();
      };
      im.src = ev.target.result;
    };
    reader.readAsDataURL(f);
    e.target.value = "";
  });

  $("clearBgImgBtn").onclick = function () { state.bgImg = null; render(); };

  // Multi-Photo Slot Upload
  $("photoInput").addEventListener("change", function (e) {
    var files = Array.prototype.slice.call(e.target.files || []);
    if (!files.length) return;
    if (files.length === 2 && $("layoutSelect").value === "1-full") $("layoutSelect").value = activePreset.mug ? "2-sides" : "2x2-grid";
    if (files.length === 3 && $("layoutSelect").value === "1-full") $("layoutSelect").value = "3-wrap";
    if (files.length >= 4 && $("layoutSelect").value === "1-full") $("layoutSelect").value = "2x2-grid";
    syncSlotDropdown();

    files.forEach(function (file, offset) {
      var targetIdx = files.length === 1 ? state.activeSlot : offset;
      var reader = new FileReader();
      reader.onload = function (ev) {
        var im = new Image();
        im.onload = function () {
          var s = ensureSlot(targetIdx);
          s.img = im; s.panX = 0; s.panY = 0; s.zoom = 100;
          syncSlotDropdown(); render();
        };
        im.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  });

  $("clearPhotosBtn").onclick = function () { state.slots = []; syncSlotDropdown(); render(); };

  // Draggable Text Creation & Editing
  $("addTextBtn").onclick = function () {
    var val = ($("newTextInput").value || "").trim();
    if (!val) return;
    var d = getDims();
    state.texts.push({
      text: val, x: d.pxW / 2, y: d.pxH * 0.82,
      font: $("txtFont").value, size: parseFloat($("txtSize").value) || 28,
      color: $("txtColor").value, sc: $("txtStrokeCol").value, sw: parseFloat($("txtStrokeW").value) || 3
    });
    state.activeText = state.texts.length - 1;
    $("newTextInput").value = "";
    renderTextList(); render();
  };

  ["txtFont", "txtSize", "txtColor", "txtStrokeCol", "txtStrokeW"].forEach(function (id) {
    $(id).addEventListener("input", function () {
      var t = state.texts[state.activeText];
      if (!t) return;
      t.font = $("txtFont").value; t.size = parseFloat($("txtSize").value) || 28;
      t.color = $("txtColor").value; t.sc = $("txtStrokeCol").value; t.sw = parseFloat($("txtStrokeW").value) || 0;
      render();
    });
  });

  document.querySelectorAll("#profileBtns .pill-btn").forEach(function (btn) {
    btn.onclick = function () { applyColourProfile(btn.getAttribute("data-profile"), true); };
  });
  $("resetColBtn").onclick = function () { applyColourProfile("neutral", true); };

  // Export True 300 DPI PNG & Exact-mm Print
  $("downloadPngBtn").onclick = function () {
    var off = document.createElement("canvas");
    var d = renderScene(off, false, $("mirrorCheck").checked);
    var blob = inject300Dpi(off.toDataURL("image/png"));
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = activePreset.id + "-" + d.totalW + "x" + d.totalH + "mm-300dpi.png";
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 3000);
  };

  $("printMmBtn").onclick = function () {
    var off = document.createElement("canvas");
    var d = renderScene(off, false, $("mirrorCheck").checked);
    var url = off.toDataURL("image/png");
    var copies = Math.max(1, Math.min(12, parseInt($("printCopies").value, 10) || 1));
    var sheet = $("printSheet");
    sheet.innerHTML = "";
    for (var i = 0; i < copies; i++) {
      var img = document.createElement("img");
      img.src = url;
      img.style.width = d.totalW + "mm";
      img.style.height = d.totalH + "mm";
      sheet.appendChild(img);
    }
    setTimeout(function () { window.print(); }, 150);
  };

  initSwatches();
  initPresets();
})();
