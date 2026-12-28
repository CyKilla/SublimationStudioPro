(function () {
  var groups = window.SUB_GROUPS || [];
  var presets = window.SUB_PRESETS || [];
  var MM_TO_PX = 300 / 25.4;
  var $ = function (id) { return document.getElementById(id); };

  var canvas = $("studioCanvas"), ctx = canvas.getContext("2d");
  var mugCanvas = $("mug3dCanvas"), mctx = mugCanvas.getContext("2d");
  var texCanvas = document.createElement("canvas"), tctx = texCanvas.getContext("2d");

  var activePreset = presets[0] || {
    id: "mug-11oz", group: "drinkware", name: "11oz Ceramic Mug", w: 210, h: 95, bleed: 3, safe: 6,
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
    dragging: null, yaw: -22, tilt: 10, spinning: false, drag3d: null
  };

  function ensureSlot(i) {
    while (state.slots.length <= i) {
      state.slots.push({ img: null, zoom: 100, rot: 0, panX: 0, panY: 0, mask: "rect", bw: 0, bc: "#ffffff" });
    }
    return state.slots[i];
  }

  function detect3DMode(p) {
    var s = ((p.id || "") + " " + (p.name || "") + " " + (p.group || "")).toLowerCase();
    if (s.indexOf("tumbler") >= 0 || s.indexOf("skinny") >= 0) return "tumbler";
    if (s.indexOf("bottle") >= 0 || s.indexOf("can") >= 0 || s.indexOf("flask") >= 0) return "bottle";
    if (p.mug || s.indexOf("mug") >= 0 || s.indexOf("stein") >= 0 || s.indexOf("latte") >= 0) return "mug";
    if (s.indexOf("glass") >= 0 || s.indexOf("crystal") >= 0 || s.indexOf("acrylic") >= 0) return "glass";
    if (s.indexOf("slate") >= 0 || s.indexOf("stone") >= 0 || s.indexOf("rock") >= 0) return "slate";
    if (s.indexOf("cushion") >= 0 || s.indexOf("pillow") >= 0) return "cushion";
    if (s.indexOf("shirt") >= 0 || s.indexOf("tee") >= 0 || s.indexOf("hoodie") >= 0 || s.indexOf("vest") >= 0) return "tshirt";
    if (s.indexOf("tote") >= 0 || s.indexOf("bag") >= 0 || s.indexOf("apron") >= 0) return "tote";
    if (s.indexOf("key") >= 0 || s.indexOf("tag") >= 0 || s.indexOf("bauble") >= 0 || s.indexOf("ornament") >= 0) return "keyring";
    if (s.indexOf("coaster") >= 0 || s.indexOf("placemat") >= 0) return "coaster";
    if (s.indexOf("mouse") >= 0 || s.indexOf("desk") >= 0 || s.indexOf("bar") >= 0) return "mat";
    return "plaque";
  }

  function initPresets() {
    var sel = $("presetSelect");
    sel.innerHTML = "";
    if (groups.length && presets.length) {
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
    } else if (presets.length) {
      presets.forEach(function (p) {
        var o = document.createElement("option");
        o.value = p.id; o.textContent = p.name + " (" + p.w + "×" + p.h + "mm)";
        sel.appendChild(o);
      });
    } else {
      var o = document.createElement("option");
      o.value = activePreset.id; o.textContent = activePreset.name + " (210×95mm)";
      sel.appendChild(o);
    }
    var wanted = new URLSearchParams(location.search).get("blank");
    applyPreset(presets.find(function (p) { return p.id === wanted; }) || activePreset);
  }

  function applyPreset(p) {
    activePreset = p;
    $("presetSelect").value = p.id;
    $("wInput").value = p.w;
    $("hInput").value = p.h;
    $("bleedInput").value = p.bleed != null ? p.bleed : 3;
    $("safeInput").value = p.safe != null ? p.safe : 5;
    $("mirrorCheck").checked = p.mirror !== false;
    $("mugOverlayCheck").checked = !!p.mug;
    state.yaw = (detect3DMode(p) === "mug" || detect3DMode(p) === "tumbler" || detect3DMode(p) === "bottle") ? 0 : -20;
    $("mugYawRange").value = state.yaw;
    $("activeBlankSub").textContent = p.name + " — " + p.w + "×" + p.h + "mm (+" + $("bleedInput").value + "mm bleed)";
    $("preview3dTitle").textContent = "Live 3D Preview: " + p.name;
    $("pressInfoBox").innerHTML = "<strong>" + p.name + "</strong><br>Temp: <b>" + (p.temp || "190°C") + "</b> | Time: <b>" + (p.time || "60–180s") + "</b> | Pressure: <b>" + (p.press || "Medium") + "</b><br>Mirror Print: <b>" + (p.mirror !== false ? "YES" : "NO (Reverse Print)") + "</b><br><span style='color:#94a3b8'>" + (p.tip || "") + "</span>";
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

    if (lay === "1-full") return [{ x: 0, y: 0, w: d.pxW, h: d.pxH, label: "Slot 1 (Full Bleed)" }];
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
        { x: sx, y: sy, w: sq, h: sq, label: "Sq 1 (TL)" }, { x: sx + sq + gap, y: sy, w: sq, h: sq, label: "Sq 2 (TR)" },
        { x: sx, y: sy + sq + gap, w: sq, h: sq, label: "Sq 3 (BL)" }, { x: sx + sq + gap, y: sy + sq + gap, w: sq, h: sq, label: "Sq 4 (BR)" }
      ];
    }
    var sideSpan = bw * 0.43, cell = Math.min((sideSpan - gap) / 2, (bh - gap) / 2);
    var ly = by + (bh - (cell * 2 + gap)) / 2, rx = bx + bw - (cell * 2 + gap);
    return [
      { x: bx, y: ly, w: cell, h: cell, label: "L1" }, { x: bx + cell + gap, y: ly, w: cell, h: cell, label: "L2" },
      { x: bx, y: ly + cell + gap, w: cell, h: cell, label: "L3" }, { x: bx + cell + gap, y: ly + cell + gap, w: cell, h: cell, label: "L4" },
      { x: rx, y: ly, w: cell, h: cell, label: "R1" }, { x: rx + cell + gap, y: ly, w: cell, h: cell, label: "R2" },
      { x: rx, y: ly + cell + gap, w: cell, h: cell, label: "R3" }, { x: rx + cell + gap, y: ly + cell + gap, w: cell, h: cell, label: "R4" }
    ];
  }

  function syncSlotDropdown() {
    var rects = getLayoutRects(getDims());
    var sel = $("slotSelect");
    sel.innerHTML = "";
    rects.forEach(function (r, i) {
      ensureSlot(i);
      var o = document.createElement("option");
      o.value = i; o.textContent = r.label + (state.slots[i].img ? " ✓" : " (empty)");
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

  function maskPath(c, shape, x, y, w, h) {
    c.beginPath();
    if (shape === "circle") {
      c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else if (shape === "round") {
      var r = Math.min(w, h) * 0.14;
      c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
    } else if (shape === "arch") {
      var ar = w / 2;
      c.moveTo(x, y + h); c.lineTo(x, y + Math.min(ar, h * 0.5));
      c.ellipse(x + w / 2, y + Math.min(ar, h * 0.5), w / 2, Math.min(ar, h * 0.5), 0, Math.PI, 0);
      c.lineTo(x + w, y + h); c.closePath();
    } else if (shape === "heart") {
      var cx = x + w / 2, top = y + h * 0.28;
      c.moveTo(cx, y + h * 0.94);
      c.bezierCurveTo(x - w * 0.06, y + h * 0.62, x + w * 0.02, y + h * 0.06, cx, top);
      c.bezierCurveTo(x + w * 0.98, y + h * 0.06, x + w * 1.06, y + h * 0.62, cx, y + h * 0.94);
    } else {
      c.rect(x, y, w, h);
    }
  }

  function getFilterStr() {
    return "saturate(" + $("cSat").value + "%) contrast(" + $("cCon").value + "%) brightness(" + $("cBri").value + "%)";
  }

  function drawArtwork(c, d, includeGuides) {
    var w = d.pxW, h = d.pxH;
    var c1 = $("bgColor1").value, c2 = $("bgColor2").value, style = $("bgStyleSelect").value;
    c.save();
    c.filter = getFilterStr();

    if (style === "gradient") {
      var grd = c.createLinearGradient(0, 0, w, h);
      grd.addColorStop(0, c1); grd.addColorStop(1, c2);
      c.fillStyle = grd; c.fillRect(0, 0, w, h);
    } else if (style === "vignette") {
      var rg = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.1, w / 2, h / 2, Math.max(w, h) * 0.65);
      rg.addColorStop(0, c2); rg.addColorStop(1, c1);
      c.fillStyle = rg; c.fillRect(0, 0, w, h);
    } else {
      c.fillStyle = c1; c.fillRect(0, 0, w, h);
      if (style === "dots") {
        c.fillStyle = c2;
        var step = Math.max(36, Math.round(Math.min(w, h) / 14));
        for (var py = step / 2; py < h; py += step) {
          for (var px = step / 2; px < w; px += step) {
            c.beginPath(); c.arc(px + ((Math.round(py / step) % 2) * step / 2), py, step * 0.18, 0, Math.PI * 2); c.fill();
          }
        }
      } else if (style === "stripes") {
        c.strokeStyle = c2; c.lineWidth = Math.max(14, Math.round(Math.min(w, h) / 22));
        for (var sx = -h; sx < w + h; sx += c.lineWidth * 2.4) {
          c.beginPath(); c.moveTo(sx, 0); c.lineTo(sx + h, h); c.stroke();
        }
      }
    }

    if (state.bgImg) {
      c.save();
      c.globalAlpha = (+$("bgImgAlpha").value || 100) / 100;
      var bz = (+$("bgImgZoom").value || 100) / 100;
      var sc = Math.max(w / state.bgImg.width, h / state.bgImg.height) * bz;
      var dw = state.bgImg.width * sc, dh = state.bgImg.height * sc;
      c.drawImage(state.bgImg, (w - dw) / 2 + state.bgPanX, (h - dh) / 2 + state.bgPanY, dw, dh);
      c.restore();
    }

    var rects = getLayoutRects(d);
    rects.forEach(function (r, i) {
      var s = ensureSlot(i);
      c.save();
      maskPath(c, s.mask, r.x, r.y, r.w, r.h);
      c.clip();
      if (s.img) {
        var base = Math.max(r.w / s.img.width, r.h / s.img.height) * (s.zoom / 100);
        c.translate(r.x + r.w / 2 + s.panX, r.y + r.h / 2 + s.panY);
        c.rotate(s.rot * Math.PI / 180);
        c.drawImage(s.img, -s.img.width * base / 2, -s.img.height * base / 2, s.img.width * base, s.img.height * base);
      } else if (includeGuides) {
        c.fillStyle = "rgba(15,23,42,0.16)";
        c.fillRect(r.x, r.y, r.w, r.h);
        c.fillStyle = "rgba(100,116,139,0.85)";
        c.font = "bold " + Math.max(18, Math.round(Math.min(r.w, r.h) * 0.09)) + "px sans-serif";
        c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText(r.label, r.x + r.w / 2, r.y + r.h / 2);
      }
      c.restore();

      if (s.bw > 0) {
        c.save();
        maskPath(c, s.mask, r.x, r.y, r.w, r.h);
        c.lineWidth = s.bw * (MM_TO_PX * 0.35);
        c.strokeStyle = s.bc;
        c.stroke();
        c.restore();
      }
      if (includeGuides && i === state.activeSlot) {
        c.save();
        maskPath(c, s.mask, r.x, r.y, r.w, r.h);
        c.lineWidth = 5; c.setLineDash([14, 10]); c.strokeStyle = "#3b82f6"; c.stroke();
        c.restore();
      }
    });

    var spine = $("spineText").value.trim();
    if (spine) {
      c.save();
      c.font = "bold " + Math.round(22 * (300 / 72)) + "px Georgia, serif";
      c.textAlign = "center"; c.textBaseline = "middle";
      c.lineWidth = 10; c.strokeStyle = "#ffffff";
      c.strokeText(spine, w / 2, h / 2);
      c.fillStyle = "#1e293b";
      c.fillText(spine, w / 2, h / 2);
      c.restore();
    }

    state.texts.forEach(function (t, idx) {
      c.save();
      var px = Math.round(t.size * (300 / 72));
      c.font = "bold " + px + "px " + t.font;
      c.textAlign = "center"; c.textBaseline = "middle";
      var tx = t.nx * w, ty = t.ny * h;
      if (t.sw > 0) {
        c.lineWidth = t.sw * 3; c.lineJoin = "round"; c.strokeStyle = t.sc;
        c.strokeText(t.text, tx, ty);
      }
      c.fillStyle = t.color;
      c.fillText(t.text, tx, ty);
      if (includeGuides && idx === state.activeText) {
        var mw = c.measureText(t.text).width + 30;
        c.strokeStyle = "#10b981"; c.lineWidth = 4; c.setLineDash([10, 8]);
        c.strokeRect(tx - mw / 2, ty - px * 0.65, mw, px * 1.3);
      }
      c.restore();
    });

    var sha = +$("cSha").value || 0, warm = +$("cWarm").value || 0;
    if (sha > 0) {
      c.save(); c.globalCompositeOperation = "screen";
      c.fillStyle = "rgba(255,255,255," + (sha / 220) + ")";
      c.fillRect(0, 0, w, h); c.restore();
    }
    if (warm !== 0) {
      c.save(); c.globalCompositeOperation = "soft-light";
      c.fillStyle = warm > 0 ? "rgba(255,165,60," + (warm / 130) + ")" : "rgba(70,150,255," + (-warm / 130) + ")";
      c.fillRect(0, 0, w, h); c.restore();
    }
    c.restore();

    if (includeGuides) {
      if ($("guideCheck").checked) {
        c.save();
        c.strokeStyle = "#ef4444"; c.lineWidth = 4; c.setLineDash([18, 12]);
        c.strokeRect(d.bleedPx, d.bleedPx, w - d.bleedPx * 2, h - d.bleedPx * 2);
        c.strokeStyle = "#22c55e"; c.lineWidth = 3; c.setLineDash([10, 10]);
        c.strokeRect(d.safePx, d.safePx, w - d.safePx * 2, h - d.safePx * 2);
        c.restore();
      }
      if ($("mugOverlayCheck").checked) {
        c.save();
        c.strokeStyle = "rgba(59,130,246,0.6)"; c.lineWidth = 3; c.setLineDash([12, 12]);
        c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke();
        c.fillStyle = "rgba(15,23,42,0.7)";
        c.fillRect(w * 0.22 - 90, 14, 180, 38); c.fillRect(w / 2 - 95, 14, 190, 38); c.fillRect(w * 0.78 - 90, 14, 180, 38);
        c.fillStyle = "#fff"; c.font = "bold 22px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText("LEFT VIEW", w * 0.22, 33); c.fillText("CENTRE SPINE", w / 2, 33); c.fillText("RIGHT VIEW", w * 0.78, 33);
        c.restore();
      }
    }
  }

  function render() {
    var d = getDims();
    canvas.width = d.pxW; canvas.height = d.pxH;
    ctx.save();
    if ($("liveFlipCheck").checked) { ctx.translate(d.pxW, 0); ctx.scale(-1, 1); }
    drawArtwork(ctx, d, true);
    ctx.restore();

    $("mug3dPanel").classList.toggle("hidden", !$("show3dCheck").checked);
    if ($("show3dCheck").checked) render3D(d);

    $("canvasMeta").textContent = activePreset.name + " | Cut: " + d.w + "×" + d.h + "mm | Total w/ Bleed: " + d.totalW + "×" + d.totalH + "mm | True 300 DPI: " + d.pxW + "×" + d.pxH + " px";
  }

  function build3DTexture(d) {
    var scale = Math.min(1, 900 / Math.max(d.pxW, d.pxH));
    texCanvas.width = Math.max(64, Math.round(d.pxW * scale));
    texCanvas.height = Math.max(64, Math.round(d.pxH * scale));
    tctx.save();
    tctx.scale(scale, scale);
    drawArtwork(tctx, d, false);
    tctx.restore();
  }

  function drawCylinder3D(kind) {
    var W = mugCanvas.width, H = mugCanvas.height;
    var rx = kind === "tumbler" ? 56 : (kind === "bottle" ? 58 : 84);
    var cylH = kind === "tumbler" ? 215 : (kind === "bottle" ? 185 : 172);
    var topY = kind === "bottle" ? 95 : (H - cylH) / 2 + 8;
    var ry = Math.round(rx * 0.24);
    var cx = W / 2, yawRad = state.yaw * Math.PI / 180;
    var wrapArc = kind === "mug" ? (295 * Math.PI / 180) : (352 * Math.PI / 180);

    mctx.fillStyle = "rgba(0,0,0,0.45)";
    mctx.beginPath(); mctx.ellipse(cx, topY + cylH + 14, rx * 1.08, ry * 1.15, 0, 0, Math.PI * 2); mctx.fill();

    var handleAngle = Math.PI - yawRad;
    var hx = Math.sin(handleAngle), hz = Math.cos(handleAngle);

    function drawHandle() {
      if (kind !== "mug") return;
      var side = hx >= 0 ? 1 : -1;
      var reach = Math.max(12, Math.abs(hx) * 48);
      var ax = cx + hx * (rx - 4);
      mctx.save();
      mctx.lineWidth = 15; mctx.strokeStyle = "#e2e8f0"; mctx.lineCap = "round";
      mctx.beginPath();
      mctx.moveTo(ax, topY + cylH * 0.2);
      mctx.bezierCurveTo(ax + side * reach, topY + cylH * 0.14, ax + side * reach, topY + cylH * 0.86, ax, topY + cylH * 0.8);
      mctx.stroke();
      mctx.lineWidth = 6; mctx.strokeStyle = "#ffffff";
      mctx.stroke();
      mctx.restore();
    }

    if (hz < 0) drawHandle();

    for (var dx = -rx; dx < rx; dx++) {
      var nx = dx / rx;
      var nz = Math.sqrt(Math.max(0, 1 - nx * nx));
      var theta = Math.atan2(nx, nz) - yawRad;
      while (theta > Math.PI) theta -= Math.PI * 2;
      while (theta < -Math.PI) theta += Math.PI * 2;

      var drop = Math.round(ry * nz);
      var y0 = topY + drop;

      mctx.fillStyle = kind === "tumbler" || kind === "bottle" ? "#cbd5e1" : "#f8fafc";
      mctx.fillRect(cx + dx, y0, 1.4, cylH);

      if (Math.abs(theta) <= wrapArc / 2) {
        var u = 0.5 + theta / wrapArc;
        var sx = Math.min(texCanvas.width - 1, Math.max(0, Math.floor(u * texCanvas.width)));
        mctx.drawImage(texCanvas, sx, 0, 1, texCanvas.height, cx + dx, y0 + 3, 1.5, cylH - 6);
      }

      var light = 0.35 + 0.65 * Math.max(0, nx * -0.45 + nz * 0.88);
      if (light < 0.92) {
        mctx.fillStyle = "rgba(15,23,42," + ((1 - light) * 0.65).toFixed(3) + ")";
        mctx.fillRect(cx + dx, y0, 1.4, cylH);
      }
      var spec = Math.pow(Math.max(0, nx * -0.38 + nz * 0.92), 26);
      if (spec > 0.08) {
        mctx.fillStyle = "rgba(255,255,255," + (spec * 0.42).toFixed(3) + ")";
        mctx.fillRect(cx + dx, y0, 1.4, cylH);
      }
    }

    mctx.fillStyle = kind === "mug" ? "#cbd5e1" : "#475569";
    mctx.beginPath(); mctx.ellipse(cx, topY, rx, ry, 0, 0, Math.PI * 2); mctx.fill();
    mctx.fillStyle = kind === "mug" ? "#e2e8f0" : "#1e293b";
    mctx.beginPath(); mctx.ellipse(cx, topY + 1, rx - 6, Math.max(4, ry - 4), 0, 0, Math.PI * 2); mctx.fill();

    if (kind === "bottle") {
      mctx.fillStyle = "#94a3b8";
      mctx.fillRect(cx - 24, topY - 34, 48, 34);
      mctx.fillStyle = "#1e293b";
      mctx.fillRect(cx - 27, topY - 52, 54, 20);
      mctx.strokeStyle = "#cbd5e1"; mctx.lineWidth = 4;
      mctx.beginPath(); mctx.arc(cx, topY - 54, 14, Math.PI, 0); mctx.stroke();
    } else if (kind === "tumbler") {
      mctx.strokeStyle = "#e2e8f0"; mctx.lineWidth = 5;
      mctx.beginPath(); mctx.moveTo(cx + 8, topY); mctx.lineTo(cx + 18, topY - 38); mctx.stroke();
    }

    if (hz >= 0) drawHandle();
  }

  function blankOutlinePath(c, mode, p, x, y, w, h) {
    var sh = (p.shape || "").toLowerCase();
    var nm = ((p.name || "") + " " + (p.id || "")).toLowerCase();
    c.beginPath();
    if (sh === "circle" || nm.indexOf("round") >= 0 || nm.indexOf("bauble") >= 0) {
      c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else if (sh === "heart" || nm.indexOf("heart") >= 0) {
      maskPath(c, "heart", x, y, w, h);
    } else if (sh === "arch" || nm.indexOf("arch") >= 0) {
      maskPath(c, "arch", x, y, w, h);
    } else {
      var r = mode === "cushion" ? Math.min(w, h) * 0.14 : (mode === "coaster" || mode === "keyring" || mode === "mat" ? Math.min(w, h) * 0.1 : 6);
      c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
    }
  }

  function drawApparel3D(mode) {
    var W = mugCanvas.width, H = mugCanvas.height, cx = W / 2, cy = H / 2 + 8;
    var rad = state.yaw * Math.PI / 180, cosY = Math.cos(rad), sinY = Math.sin(rad);
    mctx.save();
    mctx.translate(cx, cy);
    mctx.transform(cosY, sinY * 0.08, 0, 1, 0, 0);

    mctx.fillStyle = "rgba(0,0,0,0.4)";
    mctx.beginPath(); mctx.ellipse(0, 132, 95, 14, 0, 0, Math.PI * 2); mctx.fill();

    if (mode === "tshirt") {
      mctx.fillStyle = cosY >= 0 ? "#f8fafc" : "#e2e8f0";
      mctx.strokeStyle = "#cbd5e1"; mctx.lineWidth = 2;
      mctx.beginPath();
      mctx.moveTo(-42, -112); mctx.quadraticCurveTo(0, -94, 42, -112);
      mctx.lineTo(118, -72); mctx.lineTo(96, -24); mctx.lineTo(68, -40);
      mctx.lineTo(68, 118); mctx.lineTo(-68, 118); mctx.lineTo(-68, -40);
      mctx.lineTo(-96, -24); mctx.lineTo(-118, -72); mctx.closePath();
      mctx.fill(); mctx.stroke();
      if (cosY > 0.05) {
        var pw = 92, ph = Math.min(130, pw * (texCanvas.height / texCanvas.width));
        mctx.drawImage(texCanvas, -pw / 2, -55, pw, ph);
      }
    } else {
      mctx.strokeStyle = "#d6d3d1"; mctx.lineWidth = 10;
      mctx.beginPath(); mctx.arc(0, -78, 36, Math.PI, 0); mctx.stroke();
      mctx.fillStyle = "#f5f5f4"; mctx.fillRect(-82, -78, 164, 192);
      if (cosY > 0.05) {
        var tw = 116, th = Math.min(135, tw * (texCanvas.height / texCanvas.width));
        mctx.drawImage(texCanvas, -tw / 2, -48, tw, th);
      }
    }
    mctx.restore();
  }

  function drawSlab3D(mode) {
    var W = mugCanvas.width, H = mugCanvas.height, cx = W / 2, cy = H / 2 + 6;
    var aspect = texCanvas.width / texCanvas.height;
    var maxS = 205;
    var fw = aspect >= 1 ? maxS : maxS * aspect;
    var fh = aspect >= 1 ? maxS / aspect : maxS;

    var rad = state.yaw * Math.PI / 180;
    var cosY = Math.cos(rad), sinY = Math.sin(rad);
    var depth = mode === "glass" ? 26 : (mode === "cushion" ? 30 : (mode === "slate" ? 14 : (mode === "coaster" || mode === "keyring" ? 8 : 5)));
    var edgeCol = mode === "glass" ? "rgba(186,230,253,0.55)" : (mode === "slate" ? "#334155" : (mode === "coaster" ? "#92400e" : (mode === "cushion" ? "#cbd5e1" : "#64748b")));
    var backCol = mode === "slate" ? "#1e293b" : (mode === "coaster" ? "#78350f" : (mode === "mat" ? "#0f172a" : "#e2e8f0"));

    mctx.fillStyle = "rgba(0,0,0,0.45)";
    mctx.beginPath(); mctx.ellipse(cx, cy + fh / 2 + 24, Math.max(30, Math.abs(fw * cosY) * 0.55 + 20), 13, 0, 0, Math.PI * 2); mctx.fill();

    if (mode === "keyring") {
      mctx.strokeStyle = "#cbd5e1"; mctx.lineWidth = 4;
      mctx.beginPath(); mctx.arc(cx, cy - fh / 2 - 22, 16, 0, Math.PI * 2); mctx.stroke();
    }

    var steps = Math.max(4, depth);
    for (var s = steps; s >= 1; s--) {
      var ox = -sinY * s, oy = s * 0.22;
      mctx.save();
      mctx.translate(cx + ox, cy + oy);
      mctx.transform(cosY, sinY * 0.12, 0, 1, 0, 0);
      blankOutlinePath(mctx, mode, activePreset, -fw / 2, -fh / 2, fw, fh);
      mctx.fillStyle = edgeCol;
      mctx.fill();
      if (mode === "slate" && s % 3 === 0) {
        mctx.strokeStyle = "#0f172a"; mctx.lineWidth = 1.5; mctx.stroke();
      }
      mctx.restore();
    }

    mctx.save();
    mctx.translate(cx, cy);
    mctx.transform(cosY, sinY * 0.12, 0, 1, 0, 0);
    blankOutlinePath(mctx, mode, activePreset, -fw / 2, -fh / 2, fw, fh);
    mctx.clip();

    if (cosY >= 0 || mode === "glass" || mode === "cushion") {
      if (cosY < 0) mctx.scale(-1, 1);
      mctx.drawImage(texCanvas, -fw / 2, -fh / 2, fw, fh);
    } else {
      mctx.fillStyle = backCol;
      mctx.fillRect(-fw / 2, -fh / 2, fw, fh);
    }

    if (mode === "cushion") {
      var cg = mctx.createRadialGradient(0, 0, fw * 0.1, 0, 0, Math.max(fw, fh) * 0.65);
      cg.addColorStop(0, "rgba(255,255,255,0.16)");
      cg.addColorStop(1, "rgba(15,23,42,0.34)");
      mctx.fillStyle = cg; mctx.fillRect(-fw / 2, -fh / 2, fw, fh);
    } else if (mode === "glass") {
      var gg = mctx.createLinearGradient(-fw / 2, -fh / 2, fw / 2, fh / 2);
      gg.addColorStop(0, "rgba(255,255,255,0.35)");
      gg.addColorStop(0.45, "rgba(255,255,255,0)");
      gg.addColorStop(0.55, "rgba(186,230,253,0.22)");
      gg.addColorStop(1, "rgba(255,255,255,0.28)");
      mctx.fillStyle = gg; mctx.fillRect(-fw / 2, -fh / 2, fw, fh);
      mctx.strokeStyle = "rgba(224,242,254,0.85)"; mctx.lineWidth = 7;
      mctx.strokeRect(-fw / 2 + 3, -fh / 2 + 3, fw - 6, fh - 6);
    } else {
      var shade = (1 - Math.abs(cosY)) * 0.35;
      mctx.fillStyle = "rgba(15,23,42," + shade.toFixed(3) + ")";
      mctx.fillRect(-fw / 2, -fh / 2, fw, fh);
    }

    if (mode === "keyring") {
      mctx.fillStyle = "#0b1120";
      mctx.beginPath(); mctx.arc(0, -fh / 2 + 12, 5, 0, Math.PI * 2); mctx.fill();
    }
    mctx.restore();
  }

  function render3D(d) {
    build3DTexture(d);
    var W = mugCanvas.width, H = mugCanvas.height;
    mctx.clearRect(0, 0, W, H);
    var bg = mctx.createRadialGradient(W / 2, H * 0.42, 20, W / 2, H / 2, W * 0.65);
    bg.addColorStop(0, "#1e293b"); bg.addColorStop(1, "#090d16");
    mctx.fillStyle = bg; mctx.fillRect(0, 0, W, H);

    var mode = detect3DMode(activePreset);
    if (mode === "mug" || mode === "tumbler" || mode === "bottle") drawCylinder3D(mode);
    else if (mode === "tshirt" || mode === "tote") drawApparel3D(mode);
    else drawSlab3D(mode);
  }

  function renderTextChips() {
    var box = $("textList");
    box.innerHTML = "";
    state.texts.forEach(function (t, i) {
      var div = document.createElement("div");
      div.className = "txt-chip" + (i === state.activeText ? " active" : "");
      var sp = document.createElement("span");
      sp.textContent = t.text;
      var del = document.createElement("button");
      del.type = "button"; del.className = "del-x"; del.textContent = "✕";
      del.onclick = function (e) {
        e.stopPropagation(); state.texts.splice(i, 1);
        if (state.activeText >= state.texts.length) state.activeText = state.texts.length - 1;
        renderTextChips(); render();
      };
      div.onclick = function () {
        state.activeText = i;
        $("txtFont").value = t.font; $("txtSize").value = t.size;
        $("txtColor").value = t.color; $("txtStrokeCol").value = t.sc; $("txtStrokeW").value = t.sw;
        renderTextChips(); render();
      };
      div.appendChild(sp); div.appendChild(del); box.appendChild(div);
    });
  }

  function injectPng300Dpi(dataUrl) {
    var bin = atob(dataUrl.split(",")[1]);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

    var ppm = 11811; // 300 DPI = 11811 pixels/metre
    var phys = new Uint8Array(21);
    phys[3] = 9;
    phys[4] = 112; phys[5] = 72; phys[6] = 89; phys[7] = 115; // pHYs
    phys[8] = (ppm >>> 24) & 255; phys[9] = (ppm >>> 16) & 255; phys[10] = (ppm >>> 8) & 255; phys[11] = ppm & 255;
    phys[12] = phys[8]; phys[13] = phys[9]; phys[14] = phys[10]; phys[15] = phys[11];
    phys[16] = 1;

    var crcTab = [];
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      crcTab[n] = c;
    }
    var crc = 0xffffffff;
    for (var j = 4; j < 17; j++) crc = crcTab[(crc ^ phys[j]) & 255] ^ (crc >>> 8);
    crc = (crc ^ 0xffffffff) >>> 0;
    phys[17] = (crc >>> 24) & 255; phys[18] = (crc >>> 16) & 255; phys[19] = (crc >>> 8) & 255; phys[20] = crc & 255;

    var insertPos = 8 + 4 + 4 + 13 + 4; // Right after IHDR
    var out = new Uint8Array(bytes.length + phys.length);
    out.set(bytes.subarray(0, insertPos), 0);
    out.set(phys, insertPos);
    out.set(bytes.subarray(insertPos), insertPos + phys.length);
    return new Blob([out], { type: "image/png" });
  }

  function makeExportCanvas() {
    var d = getDims();
    var ec = document.createElement("canvas");
    ec.width = d.pxW; ec.height = d.pxH;
    var ectx = ec.getContext("2d");
    if ($("mirrorCheck").checked) { ectx.translate(d.pxW, 0); ectx.scale(-1, 1); }
    drawArtwork(ectx, d, false);
    return { canvas: ec, dims: d };
  }

  function bindEvents() {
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
        s.mask = $("slotMask").value; s.zoom = +$("slotZoom").value;
        s.rot = +$("slotRot").value; s.bw = +$("slotBorderW").value; s.bc = $("slotBorderCol").value;
        render();
      });
    });

    $("bgImgInput").onchange = function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var img = new Image();
      img.onload = function () {
        state.bgImg = img; state.bgPanX = 0; state.bgPanY = 0;
        if ($("layoutSelect").value === "1-full" && state.slots[0] && state.slots[0].img) {
          $("layoutSelect").value = activePreset.mug ? "2-sides" : "1-inset";
          syncSlotDropdown();
        }
        render();
      };
      img.src = URL.createObjectURL(f);
      e.target.value = "";
    };
    $("clearBgImgBtn").onclick = function () { state.bgImg = null; render(); };

    $("photoInput").onchange = function (e) {
      var files = Array.prototype.slice.call(e.target.files || []);
      if (!files.length) return;
      var rects = getLayoutRects(getDims());
      if (files.length > 1 && rects.length === 1) {
        $("layoutSelect").value = files.length === 2 ? "2-sides" : (files.length === 3 ? "3-wrap" : "2x2-grid");
        syncSlotDropdown();
        rects = getLayoutRects(getDims());
      }
      files.forEach(function (file, idx) {
        var target = files.length === 1 ? state.activeSlot : (idx % rects.length);
        var img = new Image();
        img.onload = function () {
          var s = ensureSlot(target);
          s.img = img; s.panX = 0; s.panY = 0; s.zoom = 100;
          syncSlotDropdown(); render();
        };
        img.src = URL.createObjectURL(file);
      });
      e.target.value = "";
    };
    $("clearPhotosBtn").onclick = function () {
      state.slots.forEach(function (s) { s.img = null; });
      syncSlotDropdown(); render();
    };

    $("addTextBtn").onclick = function () {
      var val = $("newTextInput").value.trim() || "Your Custom Text";
      state.texts.push({
        text: val, nx: 0.5, ny: 0.5,
        font: $("txtFont").value, size: +$("txtSize").value,
        color: $("txtColor").value, sc: $("txtStrokeCol").value, sw: +$("txtStrokeW").value
      });
      state.activeText = state.texts.length - 1;
      $("newTextInput").value = "";
      renderTextChips(); render();
    };

    ["txtFont", "txtSize", "txtColor", "txtStrokeCol", "txtStrokeW"].forEach(function (id) {
      $(id).addEventListener("input", function () {
        if (state.activeText < 0 || !state.texts[state.activeText]) return;
        var t = state.texts[state.activeText];
        t.font = $("txtFont").value; t.size = +$("txtSize").value;
        t.color = $("txtColor").value; t.sc = $("txtStrokeCol").value; t.sw = +$("txtStrokeW").value;
        render();
      });
    });

    document.querySelectorAll("#profileBtns .pill-btn").forEach(function (b) {
      b.onclick = function () { applyProfile(b.dataset.profile); render(); };
    });
    $("resetColBtn").onclick = function () { applyProfile("neutral"); render(); };

    // Flat Canvas Mouse Dragging (Text, Photo Slots, or Custom Bg Image)
    function canvasCoords(ev) {
      var r = canvas.getBoundingClientRect();
      var x = (ev.clientX - r.left) * (canvas.width / r.width);
      var y = (ev.clientY - r.top) * (canvas.height / r.height);
      if ($("liveFlipCheck").checked) x = canvas.width - x;
      return { x: x, y: y };
    }

    canvas.addEventListener("pointerdown", function (ev) {
      var pt = canvasCoords(ev), d = getDims();
      for (var ti = state.texts.length - 1; ti >= 0; ti--) {
        var t = state.texts[ti], tx = t.nx * d.pxW, ty = t.ny * d.pxH;
        var rad = Math.max(80, t.size * 3);
        if (Math.abs(pt.x - tx) < rad * 2 && Math.abs(pt.y - ty) < rad) {
          state.activeText = ti; renderTextChips();
          state.dragging = { kind: "text", idx: ti, sx: pt.x, sy: pt.y, ox: t.nx, oy: t.ny };
          canvas.setPointerCapture(ev.pointerId); render(); return;
        }
      }
      var rects = getLayoutRects(d);
      for (var si = rects.length - 1; si >= 0; si--) {
        var rc = rects[si];
        if (pt.x >= rc.x && pt.x <= rc.x + rc.w && pt.y >= rc.y && pt.y <= rc.y + rc.h) {
          state.activeSlot = si; $("slotSelect").value = si; loadSlotControls();
          var sl = ensureSlot(si);
          if (sl.img) {
            state.dragging = { kind: "slot", idx: si, sx: pt.x, sy: pt.y, ox: sl.panX, oy: sl.panY };
            canvas.setPointerCapture(ev.pointerId); render(); return;
          }
        }
      }
      if (state.bgImg) {
        state.dragging = { kind: "bg", sx: pt.x, sy: pt.y, ox: state.bgPanX, oy: state.bgPanY };
        canvas.setPointerCapture(ev.pointerId);
      }
    });

    canvas.addEventListener("pointermove", function (ev) {
      if (!state.dragging) return;
      var pt = canvasCoords(ev), dg = state.dragging, d = getDims();
      if (dg.kind === "text") {
        var t = state.texts[dg.idx];
        t.nx = Math.min(0.98, Math.max(0.02, dg.ox + (pt.x - dg.sx) / d.pxW));
        t.ny = Math.min(0.98, Math.max(0.02, dg.oy + (pt.y - dg.sy) / d.pxH));
      } else if (dg.kind === "slot") {
        var sl = ensureSlot(dg.idx);
        sl.panX = dg.ox + (pt.x - dg.sx); sl.panY = dg.oy + (pt.y - dg.sy);
      } else if (dg.kind === "bg") {
        state.bgPanX = dg.ox + (pt.x - dg.sx); state.bgPanY = dg.oy + (pt.y - dg.sy);
      }
      render();
    });
    canvas.addEventListener("pointerup", function () { state.dragging = null; });

    // 3D Preview Controls & Drag Rotation
    $("mugYawRange").oninput = function () { state.yaw = +$("mugYawRange").value; render3D(getDims()); };
    document.querySelectorAll(".mug3d-controls [data-yaw]").forEach(function (b) {
      b.onclick = function () {
        state.yaw = +b.dataset.yaw; $("mugYawRange").value = state.yaw; render3D(getDims());
      };
    });
    $("spin3dBtn").onclick = function () {
      state.spinning = !state.spinning;
      $("spin3dBtn").classList.toggle("active", state.spinning);
      if (state.spinning) tickSpin();
    };
    function tickSpin() {
      if (!state.spinning) return;
      state.yaw = ((state.yaw + 181.5) % 360) - 180;
      $("mugYawRange").value = Math.round(state.yaw);
      if ($("show3dCheck").checked) render3D(getDims());
      requestAnimationFrame(tickSpin);
    }

    mugCanvas.addEventListener("pointerdown", function (ev) {
      state.drag3d = { x: ev.clientX, yaw: state.yaw };
      mugCanvas.setPointerCapture(ev.pointerId);
    });
    mugCanvas.addEventListener("pointermove", function (ev) {
      if (!state.drag3d) return;
      state.yaw = state.drag3d.yaw + (ev.clientX - state.drag3d.x) * 0.9;
      while (state.yaw > 180) state.yaw -= 360;
      while (state.yaw < -180) state.yaw += 360;
      $("mugYawRange").value = Math.round(state.yaw);
      render3D(getDims());
    });
    mugCanvas.addEventListener("pointerup", function () { state.drag3d = null; });

    // Export 300 DPI PNG & Print Exact mm
    $("downloadPngBtn").onclick = function () {
      var out = makeExportCanvas();
      var blob = injectPng300Dpi(out.canvas.toDataURL("image/png"));
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = (activePreset.id || "sublimation") + "-" + out.dims.totalW + "x" + out.dims.totalH + "mm-300dpi.png";
      a.click();
    };

    $("printMmBtn").onclick = function () {
      var out = makeExportCanvas();
      var url = out.canvas.toDataURL("image/png");
      var copies = Math.max(1, Math.min(12, +$("printCopies").value || 1));
      var sheet = $("printSheet");
      sheet.innerHTML = "";
      for (var i = 0; i < copies; i++) {
        var im = document.createElement("img");
        im.src = url;
        im.style.width = out.dims.totalW + "mm";
        im.style.height = out.dims.totalH + "mm";
        sheet.appendChild(im);
      }
      setTimeout(function () { window.print(); }, 120);
    };
  }

  initSwatches();
  bindEvents();
  initPresets();
})();
