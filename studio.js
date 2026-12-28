(function () {
  const FALLBACK_PRESETS = [
    { id: "glass-med", name: "Crystal Glass Block Medium (180×130 mm)", widthMm: 180, heightMm: 130, bleedMm: 5, safeMm: 14, mirror: false, tempC: 185, timeSec: 220, pressure: "Light-Medium" },
    { id: "glass-lrg", name: "Crystal Glass Block Large (200×150 mm)", widthMm: 200, heightMm: 150, bleedMm: 5, safeMm: 15, mirror: false, tempC: 185, timeSec: 240, pressure: "Light-Medium" },
    { id: "mug-11oz", name: "11 oz Ceramic Mug Wrap (210×90 mm)", widthMm: 210, heightMm: 90, bleedMm: 2, safeMm: 6, mirror: true, tempC: 190, timeSec: 180, pressure: "Medium-Firm" },
    { id: "tumbler-20oz", name: "20 oz Skinny Tumbler (236×208 mm)", widthMm: 236, heightMm: 208, bleedMm: 3, safeMm: 8, mirror: true, tempC: 185, timeSec: 120, pressure: "Medium-Firm" },
    { id: "slate-20x15", name: "Rock Photo Slate (190×140 mm)", widthMm: 190, heightMm: 140, bleedMm: 8, safeMm: 18, mirror: true, tempC: 190, timeSec: 390, pressure: "Medium + Silicone Pad" },
    { id: "coaster-95", name: "Square Gloss Coaster (95×95 mm)", widthMm: 95, heightMm: 95, bleedMm: 3, safeMm: 6, mirror: true, tempC: 190, timeSec: 60, pressure: "Medium" },
    { id: "alu-a4", name: "Aluminium Photo Panel A4 (297×210 mm)", widthMm: 297, heightMm: 210, bleedMm: 3, safeMm: 10, mirror: true, tempC: 190, timeSec: 65, pressure: "Light-Medium" }
  ];

  const BG_TEMPLATES = [
    { id: "white", label: "Pure White", c1: "#ffffff", c2: "#f1f5f9", preview: "#ffffff" },
    { id: "cream", label: "Warm Cream", c1: "#fefce8", c2: "#fde68a", preview: "#fef9c3" },
    { id: "blush", label: "Soft Blush", c1: "#fdf2f8", c2: "#fbcfe8", preview: "linear-gradient(135deg,#fdf2f8,#fbcfe8)" },
    { id: "sky", label: "Baby Sky", c1: "#f0f9ff", c2: "#bae6fd", preview: "linear-gradient(135deg,#f0f9ff,#bae6fd)" },
    { id: "sage", label: "Sage Leaf", c1: "#f0fdf4", c2: "#bbf7d0", preview: "linear-gradient(135deg,#f0fdf4,#bbf7d0)" },
    { id: "sunset", label: "Warm Ombré", c1: "#fff7ed", c2: "#fdba74", preview: "linear-gradient(135deg,#ffedd5,#fb923c)" },
    { id: "vignette", label: "Spotlight", c1: "#ffffff", c2: "#cbd5e1", preview: "radial-gradient(circle,#fff 35%,#94a3b8 100%)" },
    { id: "memorial", label: "Dark Slate", c1: "#1e293b", c2: "#0f172a", preview: "radial-gradient(circle,#334155,#0f172a)" },
    { id: "navyGold", label: "Navy & Gold", c1: "#172554", c2: "#facc15", preview: "linear-gradient(135deg,#172554 70%,#eab308)" },
    { id: "polka", label: "Polka Dots", c1: "#fff1f2", c2: "#fda4af", preview: "radial-gradient(#fda4af 22%,#fff1f2 24%)" },
    { id: "stripes", label: "Candy Stripe", c1: "#eff6ff", c2: "#bfdbfe", preview: "repeating-linear-gradient(45deg,#eff6ff 0 6px,#bfdbfe 6px 12px)" },
    { id: "goldFoil", label: "Brushed Gold", c1: "#fef08a", c2: "#ca8a04", preview: "linear-gradient(135deg,#fef9c3,#eab308,#a16207)" }
  ];

  const presets = (window.SUBLI_PRESETS && window.SUBLI_PRESETS.length) ? window.SUBLI_PRESETS : FALLBACK_PRESETS;

  const els = {
    presetSelect: document.getElementById("presetSelect"),
    blankWidthMm: document.getElementById("blankWidthMm"),
    blankHeightMm: document.getElementById("blankHeightMm"),
    bleedMm: document.getElementById("bleedMm"),
    safeMm: document.getElementById("safeMm"),
    mirrorNotice: document.getElementById("mirrorNotice"),
    bgTemplateGrid: document.getElementById("bgTemplateGrid"),
    bgColor1: document.getElementById("bgColor1"),
    bgColor2: document.getElementById("bgColor2"),
    bgColor1Hex: document.getElementById("bgColor1Hex"),
    bgColor2Hex: document.getElementById("bgColor2Hex"),
    patternScale: document.getElementById("patternScale"),
    patternVal: document.getElementById("patternVal"),
    photoInput: document.getElementById("photoInput"),
    photoScale: document.getElementById("photoScale"),
    zoomVal: document.getElementById("zoomVal"),
    photoShape: document.getElementById("photoShape"),
    photoBorderCheck: document.getElementById("photoBorderCheck"),
    centerPhotoBtn: document.getElementById("centerPhotoBtn"),
    captionText: document.getElementById("captionText"),
    captionSize: document.getElementById("captionSize"),
    captionColor: document.getElementById("captionColor"),
    showGuidesCheck: document.getElementById("showGuidesCheck"),
    mirrorExportCheck: document.getElementById("mirrorExportCheck"),
    exportPngBtn: document.getElementById("exportPngBtn"),
    dimensionsBadge: document.getElementById("dimensionsBadge"),
    pressSpecBadge: document.getElementById("pressSpecBadge"),
    previewCanvas: document.getElementById("previewCanvas")
  };

  const state = {
    bgId: "white",
    color1: "#ffffff",
    color2: "#f1f5f9",
    patternIntensity: 50,
    img: null,
    offsetX: 0, // normalised relative to canvas width (-1 to 1)
    offsetY: 0,
    zoom: 1,
    dragging: false,
    lastMouseX: 0,
    lastMouseY: 0,
    currentPreset: presets[0]
  };

  function mmToPx300(mm) {
    return Math.round((mm / 25.4) * 300);
  }

  function initPresets() {
    els.presetSelect.innerHTML = "";
    presets.forEach((p, idx) => {
      const opt = document.createElement("option");
      opt.value = p.id || String(idx);
      opt.textContent = p.name;
      els.presetSelect.appendChild(opt);
    });

    const params = new URLSearchParams(window.location.search);
    const requested = params.get("preset");
    const found = presets.find(p => p.id === requested) || presets[0];
    applyPreset(found);
  }

  function applyPreset(p) {
    state.currentPreset = p;
    els.presetSelect.value = p.id;
    els.blankWidthMm.value = p.widthMm;
    els.blankHeightMm.value = p.heightMm;
    els.bleedMm.value = p.bleedMm ?? 4;
    els.safeMm.value = p.safeMm ?? 10;
    els.mirrorExportCheck.checked = Boolean(p.mirror);
    updateMirrorBanner(Boolean(p.mirror));
    els.pressSpecBadge.textContent = `Press: ${p.tempC || 190} °C • ${p.timeSec || 60} s • ${p.pressure || "Medium"}`;
    renderPreview();
  }

  function updateMirrorBanner(mirrorRequired) {
    if (mirrorRequired) {
      els.mirrorNotice.innerHTML = "<strong>MIRROR ON:</strong> Standard transfer blank — export will flip horizontally ready for pressing.";
    } else {
      els.mirrorNotice.innerHTML = "<strong>DO NOT MIRROR:</strong> Rear-coated clear glass/acrylic block — viewed through the front glass.";
    }
  }

  function initBgGrid() {
    els.bgTemplateGrid.innerHTML = "";
    BG_TEMPLATES.forEach(tpl => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bg-swatch" + (tpl.id === state.bgId ? " active" : "");
      btn.dataset.id = tpl.id;
      btn.innerHTML = `<div class="swatch-preview" style="background:${tpl.preview}"></div><div>${tpl.label}</div>`;
      btn.addEventListener("click", () => {
        state.bgId = tpl.id;
        state.color1 = tpl.c1;
        state.color2 = tpl.c2;
        els.bgColor1.value = tpl.c1;
        els.bgColor2.value = tpl.c2;
        els.bgColor1Hex.textContent = tpl.c1;
        els.bgColor2Hex.textContent = tpl.c2;
        if (tpl.id !== "white" && els.photoShape.value === "full" && state.img) {
          els.photoShape.value = "rounded";
        }
        document.querySelectorAll(".bg-swatch").forEach(b => b.classList.toggle("active", b.dataset.id === tpl.id));
        renderPreview();
      });
      els.bgTemplateGrid.appendChild(btn);
    });
  }

  function drawBackground(ctx, w, h) {
    const c1 = state.color1;
    const c2 = state.color2;
    const factor = state.patternIntensity / 50; // 0.2 to 2.0

    ctx.save();
    if (state.bgId === "white" || state.bgId === "cream") {
      ctx.fillStyle = c1;
      ctx.fillRect(0, 0, w, h);
    } else if (state.bgId === "blush" || state.bgId === "sky" || state.bgId === "sage" || state.bgId === "sunset") {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, c1);
      grad.addColorStop(1, c2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    } else if (state.bgId === "vignette" || state.bgId === "memorial") {
      const r = Math.max(w, h) * (0.45 + 0.35 * (2 - factor));
      const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.12, w / 2, h / 2, r);
      grad.addColorStop(0, c1);
      grad.addColorStop(1, c2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    } else if (state.bgId === "navyGold") {
      ctx.fillStyle = c1;
      ctx.fillRect(0, 0, w, h);
      // Subtle luxury corner accent speckles + double gold frame inside safe zone
      ctx.fillStyle = c2;
      const count = Math.round(140 * factor);
      for (let i = 0; i < count; i++) {
        const px = ((Math.sin(i * 91.7) * 0.5 + 0.5)) * w;
        const py = ((Math.cos(i * 47.3) * 0.5 + 0.5)) * h;
        const rad = (((i % 5) + 1) * Math.min(w, h)) / 420;
        ctx.globalAlpha = 0.18 + (i % 4) * 0.12;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 0.75;
      ctx.strokeStyle = c2;
      ctx.lineWidth = Math.max(2, Math.min(w, h) * 0.006);
      const inset = Math.min(w, h) * 0.08;
      ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
    } else if (state.bgId === "polka") {
      ctx.fillStyle = c1;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = c2;
      const step = Math.max(24, Math.min(w, h) * 0.075 * factor);
      const dotR = step * 0.22;
      for (let y = 0, row = 0; y < h + step; y += step * 0.86, row++) {
        for (let x = (row % 2 ? step / 2 : 0); x < w + step; x += step) {
          ctx.beginPath();
          ctx.arc(x, y, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (state.bgId === "stripes") {
      ctx.fillStyle = c1;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = c2;
      const stripeW = Math.max(14, Math.min(w, h) * 0.04 * factor);
      ctx.lineWidth = stripeW;
      const diag = w + h;
      for (let d = -diag; d < diag; d += stripeW * 2.4) {
        ctx.beginPath();
        ctx.moveTo(d, 0);
        ctx.lineTo(d + h, h);
        ctx.stroke();
      }
    } else if (state.bgId === "goldFoil") {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, c1);
      grad.addColorStop(0.35, c2);
      grad.addColorStop(0.65, "#fef9c3");
      grad.addColorStop(1, c2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = Math.max(1, h / 500);
      for (let y = 0; y < h; y += Math.max(3, Math.round(h / 160))) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function roundedRectPath(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  function drawArtwork(ctx, w, h, bleedPx, safePx, includeGuides) {
    ctx.clearRect(0, 0, w, h);
    drawBackground(ctx, w, h);

    if (state.img) {
      const shape = els.photoShape.value;
      ctx.save();

      let frameX = 0;
      let frameY = 0;
      let frameW = w;
      let frameH = h;

      if (shape === "rounded") {
        const pad = bleedPx + safePx * 1.15;
        frameX = pad;
        frameY = pad;
        frameW = Math.max(40, w - pad * 2);
        frameH = Math.max(40, h - pad * 2 - (els.captionText.value.trim() ? h * 0.1 : 0));
        roundedRectPath(ctx, frameX, frameY, frameW, frameH, Math.min(frameW, frameH) * 0.06);
        ctx.clip();
      } else if (shape === "circle") {
        const availH = h - (els.captionText.value.trim() ? h * 0.12 : 0);
        const radius = Math.max(30, (Math.min(w, availH) - (bleedPx + safePx) * 2.2) / 2);
        const cx = w / 2;
        const cy = availH / 2;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        frameX = cx - radius;
        frameY = cy - radius;
        frameW = radius * 2;
        frameH = radius * 2;
      }

      const coverScale = Math.max(frameW / state.img.width, frameH / state.img.height);
      const drawW = state.img.width * coverScale * state.zoom;
      const drawH = state.img.height * coverScale * state.zoom;
      const drawX = frameX + (frameW - drawW) / 2 + state.offsetX * w;
      const drawY = frameY + (frameH - drawH) / 2 + state.offsetY * h;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(state.img, drawX, drawY, drawW, drawH);
      ctx.restore();

      if (shape !== "full" && els.photoBorderCheck.checked) {
        ctx.save();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = Math.max(4, Math.min(w, h) * 0.014);
        if (shape === "rounded") {
          const pad = bleedPx + safePx * 1.15;
          const fw = Math.max(40, w - pad * 2);
          const fh = Math.max(40, h - pad * 2 - (els.captionText.value.trim() ? h * 0.1 : 0));
          roundedRectPath(ctx, pad, pad, fw, fh, Math.min(fw, fh) * 0.06);
          ctx.stroke();
        } else if (shape === "circle") {
          const availH = h - (els.captionText.value.trim() ? h * 0.12 : 0);
          const radius = Math.max(30, (Math.min(w, availH) - (bleedPx + safePx) * 2.2) / 2);
          ctx.beginPath();
          ctx.arc(w / 2, availH / 2, radius, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    const caption = els.captionText.value.trim();
    if (caption) {
      ctx.save();
      const fontPx = Math.round((Number(els.captionSize.value) / 900) * Math.min(w, h) * 2.2);
      ctx.font = `700 ${Math.max(14, fontPx)}px Georgia, "Times New Roman", serif`;
      ctx.fillStyle = els.captionColor.value;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      const safeBottom = h - bleedPx - safePx * 1.15;
      ctx.fillText(caption, w / 2, safeBottom);
      ctx.restore();
    }

    if (includeGuides) {
      ctx.save();
      // Trim / Blank Physical Edge (Red)
      if (bleedPx > 0) {
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = Math.max(1.5, w / 550);
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(bleedPx, bleedPx, w - bleedPx * 2, h - bleedPx * 2);
      }
      // Safe Zone for Faces & Text (Green)
      const totalSafe = bleedPx + safePx;
      if (totalSafe > 0 && w > totalSafe * 2 && h > totalSafe * 2) {
        ctx.strokeStyle = "#22c55e";
        ctx.lineWidth = Math.max(1.5, w / 550);
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(totalSafe, totalSafe, w - totalSafe * 2, h - totalSafe * 2);
      }
      ctx.restore();
    }
  }

  function getSpecs() {
    const blankW = Math.max(20, Number(els.blankWidthMm.value) || 180);
    const blankH = Math.max(20, Number(els.blankHeightMm.value) || 130);
    const bleed = Math.max(0, Number(els.bleedMm.value) || 0);
    const safe = Math.max(0, Number(els.safeMm.value) || 0);
    const fullW = blankW + bleed * 2;
    const fullH = blankH + bleed * 2;
    return {
      blankW,
      blankH,
      bleed,
      safe,
      fullW,
      fullH,
      pxW: mmToPx300(fullW),
      pxH: mmToPx300(fullH),
      bleedPx300: mmToPx300(bleed),
      safePx300: mmToPx300(safe)
    };
  }

  function renderPreview() {
    const s = getSpecs();
    els.dimensionsBadge.textContent = `Print Size: ${s.fullW} × ${s.fullH} mm (${s.pxW} × ${s.pxH} px @ 300 DPI)`;

    const maxPreviewDim = 1100;
    const scale = Math.min(1, maxPreviewDim / Math.max(s.pxW, s.pxH));
    const pw = Math.max(200, Math.round(s.pxW * scale));
    const ph = Math.max(150, Math.round(s.pxH * scale));

    els.previewCanvas.width = pw;
    els.previewCanvas.height = ph;

    const ctx = els.previewCanvas.getContext("2d");
    drawArtwork(
      ctx,
      pw,
      ph,
      s.bleedPx300 * scale,
      s.safePx300 * scale,
      els.showGuidesCheck.checked
    );
  }

  function export300DpiPng() {
    const s = getSpecs();
    const outCanvas = document.createElement("canvas");
    outCanvas.width = s.pxW;
    outCanvas.height = s.pxH;
    const ctx = outCanvas.getContext("2d");

    if (els.mirrorExportCheck.checked) {
      ctx.translate(s.pxW, 0);
      ctx.scale(-1, 1);
    }

    drawArtwork(ctx, s.pxW, s.pxH, s.bleedPx300, s.safePx300, false);

    outCanvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const mirrorTag = els.mirrorExportCheck.checked ? "MIRRORED" : "UNMIRRORED";
      a.href = url;
      a.download = `sublicraft-${s.fullW}x${s.fullH}mm-300DPI-${mirrorTag}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    }, "image/png");
  }

  // Event Listeners
  els.presetSelect.addEventListener("change", () => {
    const chosen = presets.find(p => p.id === els.presetSelect.value);
    if (chosen) applyPreset(chosen);
  });

  [els.blankWidthMm, els.blankHeightMm, els.bleedMm, els.safeMm].forEach(inp => {
    inp.addEventListener("input", renderPreview);
  });

  els.bgColor1.addEventListener("input", () => {
    state.color1 = els.bgColor1.value;
    els.bgColor1Hex.textContent = state.color1;
    renderPreview();
  });

  els.bgColor2.addEventListener("input", () => {
    state.color2 = els.bgColor2.value;
    els.bgColor2Hex.textContent = state.color2;
    renderPreview();
  });

  els.patternScale.addEventListener("input", () => {
    state.patternIntensity = Number(els.patternScale.value);
    els.patternVal.textContent = `${state.patternIntensity}%`;
    renderPreview();
  });

  els.photoInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        state.img = img;
        state.offsetX = 0;
        state.offsetY = 0;
        state.zoom = 1;
        els.photoScale.value = 100;
        els.zoomVal.textContent = "100%";
        if (state.bgId !== "white" && els.photoShape.value === "full") {
          els.photoShape.value = "rounded";
        }
        renderPreview();
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  els.photoScale.addEventListener("input", () => {
    state.zoom = Number(els.photoScale.value) / 100;
    els.zoomVal.textContent = `${els.photoScale.value}%`;
    renderPreview();
  });

  [els.photoShape, els.photoBorderCheck, els.captionText, els.captionSize, els.captionColor, els.showGuidesCheck].forEach(el => {
    el.addEventListener("input", renderPreview);
    el.addEventListener("change", renderPreview);
  });

  els.mirrorExportCheck.addEventListener("change", () => {
    updateMirrorBanner(els.mirrorExportCheck.checked);
  });

  els.centerPhotoBtn.addEventListener("click", () => {
    state.offsetX = 0;
    state.offsetY = 0;
    renderPreview();
  });

  els.exportPngBtn.addEventListener("click", export300DpiPng);

  // Drag photo positioning on canvas (mouse + touch)
  function startDrag(clientX, clientY) {
    if (!state.img) return;
    state.dragging = true;
    state.lastMouseX = clientX;
    state.lastMouseY = clientY;
  }

  function moveDrag(clientX, clientY) {
    if (!state.dragging || !state.img) return;
    const rect = els.previewCanvas.getBoundingClientRect();
    const dx = (clientX - state.lastMouseX) / rect.width;
    const dy = (clientY - state.lastMouseY) / rect.height;
    state.offsetX += dx;
    state.offsetY += dy;
    state.lastMouseX = clientX;
    state.lastMouseY = clientY;
    renderPreview();
  }

  els.previewCanvas.addEventListener("mousedown", e => startDrag(e.clientX, e.clientY));
  window.addEventListener("mousemove", e => moveDrag(e.clientX, e.clientY));
  window.addEventListener("mouseup", () => { state.dragging = false; });

  els.previewCanvas.addEventListener("touchstart", e => {
    if (e.touches.length === 1) startDrag(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  els.previewCanvas.addEventListener("touchmove", e => {
    if (e.touches.length === 1) {
      e.preventDefault();
      moveDrag(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: false });
  window.addEventListener("touchend", () => { state.dragging = false; });

  initPresets();
  initBgGrid();
})();
