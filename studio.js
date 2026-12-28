(function () {
  const FALLBACK_PRESETS = [
    { id: "mug-11oz", name: "11 oz Durham Mug Full Wrap (210×90 mm)", widthMm: 210, heightMm: 90, bleedMm: 2, safeMm: 6, mirror: true, tempC: 190, timeSec: 180, pressure: "Medium-Firm" },
    { id: "mug-15oz", name: "15 oz El Grande Mug Wrap (215×105 mm)", widthMm: 215, heightMm: 105, bleedMm: 2, safeMm: 7, mirror: true, tempC: 190, timeSec: 190, pressure: "Medium-Firm" },
    { id: "glass-med", name: "Crystal Glass Block Medium (180×130 mm)", widthMm: 180, heightMm: 130, bleedMm: 5, safeMm: 14, mirror: false, tempC: 185, timeSec: 220, pressure: "Light-Medium" },
    { id: "glass-lrg", name: "Crystal Glass Block Large (200×150 mm)", widthMm: 200, heightMm: 150, bleedMm: 5, safeMm: 15, mirror: false, tempC: 185, timeSec: 240, pressure: "Light-Medium" },
    { id: "tumbler-20oz", name: "20 oz Skinny Tumbler (236×208 mm)", widthMm: 236, heightMm: 208, bleedMm: 3, safeMm: 8, mirror: true, tempC: 185, timeSec: 120, pressure: "Medium-Firm" },
    { id: "slate-20x15", name: "Rock Photo Slate (190×140 mm)", widthMm: 190, heightMm: 140, bleedMm: 8, safeMm: 18, mirror: true, tempC: 190, timeSec: 390, pressure: "Medium + Silicone" },
    { id: "coaster-95", name: "Square Gloss Coaster (95×95 mm)", widthMm: 95, heightMm: 95, bleedMm: 3, safeMm: 6, mirror: true, tempC: 190, timeSec: 60, pressure: "Medium" },
    { id: "alu-a4", name: "Aluminium Photo Panel A4 (297×210 mm)", widthMm: 297, heightMm: 210, bleedMm: 3, safeMm: 10, mirror: true, tempC: 190, timeSec: 65, pressure: "Light-Medium" }
  ];

  const BG_TEMPLATES = [
    { id: "white", label: "Pure White", c1: "#ffffff", c2: "#f1f5f9", css: "#ffffff" },
    { id: "cream", label: "Warm Cream", c1: "#fefce8", c2: "#fde68a", css: "#fef9c3" },
    { id: "blush", label: "Soft Blush", c1: "#fdf2f8", c2: "#fbcfe8", css: "linear-gradient(135deg,#fdf2f8,#fbcfe8)" },
    { id: "sky", label: "Baby Sky", c1: "#f0f9ff", c2: "#bae6fd", css: "linear-gradient(135deg,#f0f9ff,#bae6fd)" },
    { id: "sage", label: "Sage Leaf", c1: "#f0fdf4", c2: "#bbf7d0", css: "linear-gradient(135deg,#f0fdf4,#bbf7d0)" },
    { id: "sunset", label: "Warm Ombré", c1: "#fff7ed", c2: "#fdba74", css: "linear-gradient(135deg,#ffedd5,#fb923c)" },
    { id: "vignette", label: "Spotlight", c1: "#ffffff", c2: "#cbd5e1", css: "radial-gradient(circle,#fff 35%,#94a3b8 100%)" },
    { id: "memorial", label: "Dark Slate", c1: "#334155", c2: "#0f172a", css: "radial-gradient(circle,#334155,#0f172a)" },
    { id: "navyGold", label: "Navy & Gold", c1: "#172554", c2: "#facc15", css: "linear-gradient(135deg,#172554 70%,#eab308)" },
    { id: "polka", label: "Polka Dots", c1: "#fff1f2", c2: "#fda4af", css: "radial-gradient(#fda4af 22%,#fff1f2 24%)" },
    { id: "stripes", label: "Candy Stripe", c1: "#eff6ff", c2: "#bfdbfe", css: "repeating-linear-gradient(45deg,#eff6ff 0 6px,#bfdbfe 6px 12px)" },
    { id: "goldFoil", label: "Brushed Gold", c1: "#fef08a", c2: "#ca8a04", css: "linear-gradient(135deg,#fef9c3,#eab308,#a16207)" }
  ];

  const rawPresets = window.SUBLI_PRESETS || window.BLANK_PRESETS || window.PRESETS || FALLBACK_PRESETS;
  const presets = rawPresets.map((p, idx) => ({
    id: p.id || "preset-" + idx,
    name: p.name || p.title || "Blank " + (idx + 1),
    widthMm: Number(p.widthMm ?? p.width ?? 210),
    heightMm: Number(p.heightMm ?? p.height ?? 90),
    bleedMm: Number(p.bleedMm ?? p.bleed ?? 3),
    safeMm: Number(p.safeMm ?? p.safeInset ?? 8),
    mirror: p.mirror !== undefined ? Boolean(p.mirror) : true,
    tempC: p.tempC || 190,
    timeSec: p.timeSec || 180,
    pressure: p.pressure || "Medium"
  }));

  const $ = id => document.getElementById(id);
  const canvas = $("previewCanvas");
  const ctx = canvas.getContext("2d");

  const state = {
    bgId: "white", c1: "#ffffff", c2: "#f1f5f9", intensity: 50,
    img: null, offsetX: 0, offsetY: 0, zoom: 1,
    dragging: false, lastX: 0, lastY: 0, preset: presets[0]
  };

  const mmToPx300 = mm => Math.round((mm / 25.4) * 300);
  const isMugBlank = p => /mug/i.test(p.id + " " + p.name);

  function getSpec() {
    const bw = Math.max(20, Number($("blankWidthMm").value) || 210);
    const bh = Math.max(20, Number($("blankHeightMm").value) || 90);
    const bleed = Math.max(0, Number($("bleedMm").value) || 0);
    const safe = Math.max(0, Number($("safeMm").value) || 0);
    const totalW = bw + bleed * 2;
    const totalH = bh + bleed * 2;
    return { bw, bh, bleed, safe, totalW, totalH, pxW: mmToPx300(totalW), pxH: mmToPx300(totalH) };
  }

  function applyPreset(p) {
    state.preset = p;
    $("presetSelect").value = p.id;
    $("blankWidthMm").value = p.widthMm;
    $("blankHeightMm").value = p.heightMm;
    $("bleedMm").value = p.bleedMm;
    $("safeMm").value = p.safeMm;
    $("mirrorExportCheck").checked = p.mirror;
    $("mugOverlayCheck").checked = isMugBlank(p);
    $("mirrorNotice").innerHTML = p.mirror
      ? "<strong>MIRROR ON:</strong> Standard transfer blank — exports flipped horizontally ready for pressing."
      : "<strong>DO NOT MIRROR:</strong> Rear-coated clear glass/acrylic block — viewed through front glass.";
    $("pressSpecBadge").textContent = `Press: ${p.tempC} °C • ${p.timeSec} s • ${p.pressure}`;
    render();
  }

  function drawBackground(c, w, h) {
    const { bgId, c1, c2, intensity } = state;
    const f = intensity / 50;
    c.save();
    if (bgId === "white" || bgId === "cream") {
      c.fillStyle = c1; c.fillRect(0, 0, w, h);
    } else if (["blush", "sky", "sage", "sunset"].includes(bgId)) {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, c1); g.addColorStop(1, c2);
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    } else if (bgId === "vignette" || bgId === "memorial") {
      const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.1, w / 2, h / 2, Math.max(w, h) * (0.85 - 0.2 * f));
      g.addColorStop(0, c1); g.addColorStop(1, c2);
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    } else if (bgId === "goldFoil") {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, c1); g.addColorStop(0.5, c2); g.addColorStop(1, c1);
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.strokeStyle = "rgba(255,255,255,0.22)"; c.lineWidth = Math.max(1, h * 0.003);
      for (let y = 0; y < h; y += Math.max(4, h * 0.012)) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    } else if (bgId === "navyGold") {
      c.fillStyle = c1; c.fillRect(0, 0, w, h);
      c.fillStyle = c2;
      const dots = Math.round(130 * f);
      for (let i = 0; i < dots; i++) {
        const x = ((Math.sin(i * 78.233) * 43758.5453) % 1 + 1) % 1 * w;
        const y = ((Math.sin(i * 19.137) * 21391.7123) % 1 + 1) % 1 * h;
        const r = (((i % 5) + 1) * Math.min(w, h)) * 0.0022;
        c.globalAlpha = 0.25 + (i % 4) * 0.15;
        c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      }
    } else if (bgId === "polka") {
      c.fillStyle = c1; c.fillRect(0, 0, w, h);
      c.fillStyle = c2;
      const step = Math.max(18, Math.min(w, h) * (0.14 / Math.max(0.4, f)));
      const rad = step * 0.2;
      for (let y = step / 2, row = 0; y < h + step; y += step * 0.86, row++) {
        for (let x = (row % 2 ? step / 2 : 0); x < w + step; x += step) {
          c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2); c.fill();
        }
      }
    } else if (bgId === "stripes") {
      c.fillStyle = c1; c.fillRect(0, 0, w, h);
      c.strokeStyle = c2;
      const sw = Math.max(10, Math.min(w, h) * (0.07 / Math.max(0.4, f)));
      c.lineWidth = sw;
      for (let x = -h; x < w + h; x += sw * 2) {
        c.beginPath(); c.moveTo(x, 0); c.lineTo(x + h, h); c.stroke();
      }
    }
    c.restore();
  }

  function roundRectPath(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function drawArtwork(c, w, h, spec) {
    drawBackground(c, w, h);
    const shape = $("photoShape").value;
    const addBorder = $("photoBorderCheck").checked;

    if (state.img) {
      const iw = state.img.naturalWidth || state.img.width;
      const ih = state.img.naturalHeight || state.img.height;
      const cx = w * (0.5 + state.offsetX);
      const cy = h * (0.5 + state.offsetY);

      c.save();
      if (shape === "full") {
        const base = Math.max(w / iw, h / ih) * state.zoom;
        c.drawImage(state.img, cx - (iw * base) / 2, cy - (ih * base) / 2, iw * base, ih * base);
      } else {
        const boxH = h * 0.72 * Math.min(1.35, state.zoom);
        const boxW = Math.min(w * 0.42, boxH * (iw / ih));
        const bx = cx - boxW / 2, by = cy - boxH / 2;
        if (shape === "circle") {
          c.beginPath(); c.ellipse(cx, cy, boxW / 2, boxH / 2, 0, 0, Math.PI * 2); c.closePath();
        } else {
          roundRectPath(c, bx, by, boxW, boxH, Math.min(boxW, boxH) * 0.08);
        }
        c.save(); c.clip();
        const sc = Math.max(boxW / iw, boxH / ih);
        c.drawImage(state.img, cx - (iw * sc) / 2, cy - (ih * sc) / 2, iw * sc, ih * sc);
        c.restore();
        if (addBorder) {
          c.strokeStyle = "#ffffff";
          c.lineWidth = Math.max(3, Math.min(w, h) * 0.014);
          c.stroke();
        }
      }
      c.restore();
    }

    const txt = $("captionText").value.trim();
    if (txt) {
      c.save();
      const pxPerMm = w / spec.totalW;
      const fontSize = (Number($("captionSize").value) / 3.5) * pxPerMm;
      c.font = `700 ${Math.round(fontSize)}px system-ui, Georgia, sans-serif`;
      c.fillStyle = $("captionColor").value;
      c.textAlign = "center";
      c.textBaseline = "bottom";
      const safeBottom = h - (spec.bleed + spec.safe) * pxPerMm - fontSize * 0.15;
      c.fillText(txt, w * (shape === "full" ? 0.5 : 0.5 + state.offsetX), safeBottom);
      c.restore();
    }
  }

  function drawMugOverlay(c, w, h, spec) {
    const pxMm = w / spec.totalW;
    const bx = spec.bleed * pxMm, by = spec.bleed * pxMm;
    const bw = spec.bw * pxMm, bh = spec.bh * pxMm;
    const safeIn = spec.safe * pxMm;
    const padY = by + safeIn;
    const zoneH = Math.max(20, bh - safeIn * 2);
    const sideW = bw * 0.34; // ~71mm template window on a 210mm mug wrap

    const zones = [
      { cx: bx + bw * 0.23, title: "LEFT MUG SIDE", sub: "Faces Out (Right-Hand)" },
      { cx: bx + bw * 0.77, title: "RIGHT MUG SIDE", sub: "Faces Drinker (Right-Hand)" }
    ];

    c.save();
    // Centre line opposite handle
    const midX = bx + bw * 0.5;
    c.strokeStyle = "rgba(245, 158, 11, 0.95)";
    c.lineWidth = 2;
    c.setLineDash([6, 4]);
    c.beginPath(); c.moveTo(midX, by); c.lineTo(midX, by + bh); c.stroke();

    c.fillStyle = "rgba(15, 23, 42, 0.82)";
    const tagW = 148, tagH = 20;
    c.fillRect(midX - tagW / 2, by + 4, tagW, tagH);
    c.fillStyle = "#fbbf24";
    c.font = "700 10px system-ui, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("CENTRE (OPPOSITE HANDLE)", midX, by + 14);

    // Left & Right Mug Template Boxes + Crosshairs
    zones.forEach(z => {
      const zx = z.cx - sideW / 2;
      c.fillStyle = "rgba(6, 182, 212, 0.09)";
      c.fillRect(zx, padY, sideW, zoneH);
      c.strokeStyle = "rgba(6, 182, 212, 0.95)";
      c.lineWidth = 2;
      c.setLineDash([7, 4]);
      c.strokeRect(zx, padY, sideW, zoneH);

      // Centre Crosshair inside each side template
      const cy = padY + zoneH / 2;
      c.setLineDash([]);
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(z.cx - 12, cy); c.lineTo(z.cx + 12, cy);
      c.moveTo(z.cx, cy - 12); c.lineTo(z.cx, cy + 12);
      c.stroke();

      c.fillStyle = "rgba(8, 51, 68, 0.85)";
      c.fillRect(z.cx - 74, padY + 5, 148, 28);
      c.fillStyle = "#67e8f9";
      c.font = "700 10px system-ui, sans-serif";
      c.fillText(z.title, z.cx, padY + 14);
      c.fillStyle = "#e0f2fe";
      c.font = "500 9px system-ui, sans-serif";
      c.fillText(z.sub, z.cx, padY + 26);
    });
    c.restore();
  }

  function drawGuides(c, w, h, spec) {
    const pxMm = w / spec.totalW;
    const bx = spec.bleed * pxMm, by = spec.bleed * pxMm;
    const bw = spec.bw * pxMm, bh = spec.bh * pxMm;
    const sx = (spec.bleed + spec.safe) * pxMm, sy = (spec.bleed + spec.safe) * pxMm;
    const sw = Math.max(10, (spec.bw - spec.safe * 2) * pxMm);
    const sh = Math.max(10, (spec.bh - spec.safe * 2) * pxMm);

    c.save();
    c.strokeStyle = "#ef4444"; c.lineWidth = 2; c.setLineDash([8, 5]);
    c.strokeRect(bx, by, bw, bh);
    c.strokeStyle = "#22c55e"; c.lineWidth = 1.8; c.setLineDash([5, 5]);
    c.strokeRect(sx, sy, sw, sh);
    c.restore();
  }

  function render() {
    const spec = getSpec();
    $("dimensionsBadge").textContent = `Print Size: ${spec.totalW} × ${spec.totalH} mm (${spec.pxW} × ${spec.pxH} px @ 300 DPI)`;
    const scale = Math.min(1080 / spec.pxW, 720 / spec.pxH, 1);
    canvas.width = Math.max(300, Math.round(spec.pxW * scale));
    canvas.height = Math.max(160, Math.round(spec.pxH * scale));

    drawArtwork(ctx, canvas.width, canvas.height, spec);
    if ($("showGuidesCheck").checked) drawGuides(ctx, canvas.width, canvas.height, spec);
    if ($("mugOverlayCheck").checked) drawMugOverlay(ctx, canvas.width, canvas.height, spec);
  }

  function snapToMugZone(normBlankX) {
    const spec = getSpec();
    const targetPx = spec.bleed + spec.bw * normBlankX;
    state.offsetX = (targetPx / spec.totalW) - 0.5;
    state.offsetY = 0;
    if ($("photoShape").value === "full" && state.img) {
      $("photoShape").value = "rounded";
    }
    render();
  }

  function export300Dpi() {
    const spec = getSpec();
    const out = document.createElement("canvas");
    out.width = spec.pxW;
    out.height = spec.pxH;
    const octx = out.getContext("2d");
    if ($("mirrorExportCheck").checked) {
      octx.translate(out.width, 0);
      octx.scale(-1, 1);
    }
    drawArtwork(octx, out.width, out.height, spec);
    out.toBlob(blob => {
      const a = document.createElement("a");
      const tag = $("mirrorExportCheck").checked ? "MIRRORED" : "UNMIRRORED";
      a.href = URL.createObjectURL(blob);
      a.download = `${state.preset.id}-${spec.pxW}x${spec.pxH}-300dpi-${tag}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, "image/png");
  }

  function init() {
    presets.forEach(p => {
      const opt = document.createElement("option");
      opt.value = p.id; opt.textContent = p.name;
      $("presetSelect").appendChild(opt);
    });

    BG_TEMPLATES.forEach(t => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "bg-swatch" + (t.id === state.bgId ? " active" : "");
      b.dataset.id = t.id;
      b.innerHTML = `<div class="swatch-box" style="background:${t.css}"></div><div>${t.label}</div>`;
      b.onclick = () => {
        state.bgId = t.id; state.c1 = t.c1; state.c2 = t.c2;
        $("bgColor1").value = t.c1; $("bgColor2").value = t.c2;
        $("bgColor1Hex").textContent = t.c1; $("bgColor2Hex").textContent = t.c2;
        document.querySelectorAll(".bg-swatch").forEach(el => el.classList.toggle("active", el.dataset.id === t.id));
        render();
      };
      $("bgTemplateGrid").appendChild(b);
    });

    $("presetSelect").onchange = e => applyPreset(presets.find(p => p.id === e.target.value) || presets[0]);
    ["blankWidthMm", "blankHeightMm", "bleedMm", "safeMm", "photoShape", "photoBorderCheck", "captionText", "captionSize", "captionColor", "showGuidesCheck", "mugOverlayCheck"].forEach(id => {
      $(id).addEventListener("input", render);
      $(id).addEventListener("change", render);
    });

    $("bgColor1").oninput = e => { state.c1 = e.target.value; $("bgColor1Hex").textContent = state.c1; render(); };
    $("bgColor2").oninput = e => { state.c2 = e.target.value; $("bgColor2Hex").textContent = state.c2; render(); };
    $("patternScale").oninput = e => { state.intensity = Number(e.target.value); $("patternVal").textContent = state.intensity + "%"; render(); };
    $("photoScale").oninput = e => { state.zoom = Number(e.target.value) / 100; $("zoomVal").textContent = e.target.value + "%"; render(); };

    $("snapLeftBtn").onclick = () => snapToMugZone(0.23);
    $("snapCenterBtn").onclick = () => snapToMugZone(0.50);
    $("snapRightBtn").onclick = () => snapToMugZone(0.77);

    $("photoInput").onchange = e => {
      const file = e.target.files[0];
      if (!file) return;
      const img = new Image();
      img.onload = () => { state.img = img; state.offsetX = 0; state.offsetY = 0; render(); };
      img.src = URL.createObjectURL(file);
    };

    const startDrag = (x, y) => { state.dragging = true; state.lastX = x; state.lastY = y; };
    const moveDrag = (x, y) => {
      if (!state.dragging) return;
      const rect = canvas.getBoundingClientRect();
      state.offsetX += (x - state.lastX) / rect.width;
      state.offsetY += (y - state.lastY) / rect.height;
      state.lastX = x; state.lastY = y;
      render();
    };
    canvas.addEventListener("mousedown", e => startDrag(e.clientX, e.clientY));
    window.addEventListener("mousemove", e => moveDrag(e.clientX, e.clientY));
    window.addEventListener("mouseup", () => { state.dragging = false; });
    canvas.addEventListener("touchstart", e => { if (e.touches[0]) startDrag(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    canvas.addEventListener("touchmove", e => { if (e.touches[0]) moveDrag(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    window.addEventListener("touchend", () => { state.dragging = false; });

    $("exportPngBtn").onclick = export300Dpi;

    const q = new URLSearchParams(window.location.search);
    const req = q.get("preset") || q.get("blank");
    applyPreset(presets.find(p => p.id === req) || presets[0]);
  }

  init();
})();
