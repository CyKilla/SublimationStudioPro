(function () {
  const BGS = [
    { id:"white", l:"White", c1:"#ffffff", c2:"#f1f5f9", s:"#fff" },
    { id:"cream", l:"Cream", c1:"#fefce8", c2:"#fde68a", s:"#fef9c3" },
    { id:"blush", l:"Blush", c1:"#fdf2f8", c2:"#fbcfe8", s:"linear-gradient(135deg,#fdf2f8,#fbcfe8)" },
    { id:"sky", l:"Sky", c1:"#f0f9ff", c2:"#bae6fd", s:"linear-gradient(135deg,#f0f9ff,#bae6fd)" },
    { id:"sage", l:"Sage", c1:"#f0fdf4", c2:"#bbf7d0", s:"linear-gradient(135deg,#f0fdf4,#bbf7d0)" },
    { id:"sunset", l:"Ombré", c1:"#fff7ed", c2:"#fdba74", s:"linear-gradient(135deg,#ffedd5,#fb923c)" },
    { id:"vignette", l:"Spotlight", c1:"#ffffff", c2:"#cbd5e1", s:"radial-gradient(#fff,#94a3b8)" },
    { id:"slate", l:"Dark", c1:"#334155", c2:"#0f172a", s:"radial-gradient(#334155,#0f172a)" },
    { id:"navy", l:"NavyGold", c1:"#172554", c2:"#facc15", s:"linear-gradient(135deg,#172554 70%,#eab308)" },
    { id:"polka", l:"Dots", c1:"#fff1f2", c2:"#fda4af", s:"radial-gradient(#fda4af 25%,#fff1f2 28%)" },
    { id:"stripes", l:"Stripes", c1:"#eff6ff", c2:"#bfdbfe", s:"repeating-linear-gradient(45deg,#eff6ff 0 5px,#bfdbfe 5px 10px)" },
    { id:"gold", l:"Gold", c1:"#fef08a", c2:"#ca8a04", s:"linear-gradient(135deg,#fef9c3,#eab308)" }
  ];

  const presets = window.SUBLI_PRESETS || [];
  const $ = id => document.getElementById(id);
  const cv = $("previewCanvas"), ctx = cv.getContext("2d");
  const mm2px = mm => Math.round((mm / 25.4) * 300);

  const st = {
    bg:"white", c1:"#ffffff", c2:"#fbcfe8", active:0,
    slots: Array.from({ length: 8 }, () => ({ img:null, ox:0, oy:0, zoom:1 })),
    drag:false, lx:0, ly:0, lastRects:[], preset: presets[0]
  };

  function buildGroupedPresets() {
    const sel = $("presetSelect"); sel.innerHTML = "";
    const groups = {};
    presets.forEach(p => { (groups[p.category || "Other"] = groups[p.category || "Other"] || []).push(p); });
    Object.keys(groups).forEach(cat => {
      const og = document.createElement("optgroup"); og.label = cat;
      groups[cat].forEach(p => {
        const o = document.createElement("option"); o.value = p.id; o.textContent = p.name; og.appendChild(o);
      });
      sel.appendChild(og);
    });
    const req = new URLSearchParams(location.search).get("preset");
    applyPreset(presets.find(p => p.id === req) || presets[0]);
  }

  function applyPreset(p) {
    if (!p) return;
    st.preset = p; $("presetSelect").value = p.id;
    $("bwMm").value = p.widthMm; $("bhMm").value = p.heightMm;
    $("bleedMm").value = p.bleedMm; $("safeMm").value = p.safeMm;
    $("mirrorCheck").checked = Boolean(p.mirror);
    const isMug = /mug|stein/i.test(p.id + p.name);
    if (isMug && $("layoutSelect").value === "full1") $("layoutSelect").value = "mug2";
    $("mirrorNotice").innerHTML = p.mirror
      ? "<strong>MIRROR ON:</strong> Flips horizontally on export ready for heat pressing."
      : "<strong>DO NOT MIRROR:</strong> Rear-coated clear glass/acrylic block.";
    $("pressBadge").textContent = `Press: ${p.tempC} °C • ${p.timeSec} s • ${p.pressure}`;
    syncSlotsUI(); render();
  }

  function getSpec() {
    const bw = +$("bwMm").value || 210, bh = +$("bhMm").value || 90;
    const bleed = +$("bleedMm").value || 0, safe = +$("safeMm").value || 0;
    const gap = +$("gapMm").value || 0;
    const tw = bw + bleed * 2, th = bh + bleed * 2;
    return { bw, bh, bleed, safe, gap, tw, th, pxW: mm2px(tw), pxH: mm2px(th) };
  }

  function computeLayout(w, h, sp) {
    const lay = $("layoutSelect").value;
    const bx = (sp.bleed / sp.tw) * w, by = (sp.bleed / sp.th) * h;
    const sx = ((sp.bleed + sp.safe) / sp.tw) * w, sy = ((sp.bleed + sp.safe) / sp.th) * h;
    const gp = (sp.gap / sp.tw) * w;
    const iw = w - sx * 2, ih = h - sy * 2;
    let rects = [], spine = null;

    if (lay === "full1") rects = [{ x:0, y:0, w, h, tag:"Slot 1 (Full Wrap)" }];
    else if (lay === "left1") rects = [{ x:sx, y:sy, w:iw*0.43, h:ih, tag:"Slot 1 (Left Side)" }];
    else if (lay === "right1") rects = [{ x:w-sx-iw*0.43, y:sy, w:iw*0.43, h:ih, tag:"Slot 1 (Right Side)" }];
    else if (lay === "mug2") {
      const sw = (iw - gp * 2) * 0.45;
      rects = [{ x:sx, y:sy, w:sw, h:ih, tag:"Slot 1 (Left)" }, { x:w-sx-sw, y:sy, w:sw, h:ih, tag:"Slot 2 (Right)" }];
    } else if (lay === "mug2spine") {
      const spW = iw * 0.14, sw = (iw - spW - gp * 2) / 2;
      spine = { x:(w - spW)/2, y:by, w:spW, h:h - by*2 };
      rects = [{ x:sx, y:sy, w:sw, h:ih, tag:"Slot 1 (Left)" }, { x:w-sx-sw, y:sy, w:sw, h:ih, tag:"Slot 2 (Right)" }];
    } else if (lay === "pano3") {
      const sw = (iw - gp * 2) / 3;
      for (let i=0;i<3;i++) rects.push({ x:sx + i*(sw+gp), y:sy, w:sw, h:ih, tag:`Slot ${i+1}` });
    } else if (lay === "grid2x2") {
      const sw = (iw - gp)/2, sh = (ih - gp)/2;
      for (let r=0;r<2;r++) for (let c=0;c<2;c++) rects.push({ x:sx+c*(sw+gp), y:sy+r*(sh+gp), w:sw, h:sh, tag:`Slot ${r*2+c+1}` });
    } else if (lay === "sq4row") {
      const s = Math.min((iw - gp*3)/4, ih), tot = s*4 + gp*3, ox = (w - tot)/2, oy = (h - s)/2;
      for (let i=0;i<4;i++) rects.push({ x:ox+i*(s+gp), y:oy, w:s, h:s, tag:`Sq ${i+1}` });
    } else if (lay === "sq4block") {
      const s = Math.min((iw - gp)/2, (ih - gp)/2), ox = (w - (s*2+gp))/2, oy = (h - (s*2+gp))/2;
      for (let r=0;r<2;r++) for (let c=0;c<2;c++) rects.push({ x:ox+c*(s+gp), y:oy+r*(s+gp), w:s, h:s, tag:`Sq ${r*2+c+1}` });
    } else if (lay === "mug8sq") {
      const zoneW = iw * 0.44, s = Math.min((zoneW - gp)/2, (ih - gp)/2);
      [sx + (zoneW - (s*2+gp))/2, w - sx - zoneW + (zoneW - (s*2+gp))/2].forEach((zx, zi) => {
        for (let r=0;r<2;r++) for (let c=0;c<2;c++) rects.push({ x:zx+c*(s+gp), y:(h-(s*2+gp))/2+r*(s+gp), w:s, h:s, tag:`S${zi*4+r*2+c+1}` });
      });
    }
    return { rects, spine, bx, by, sx, sy };
  }

  function syncSlotsUI() {
    const { rects } = computeLayout(1000, 500, getSpec());
    if (st.active >= rects.length) st.active = 0;
    const bar = $("slotBar"); bar.innerHTML = "";
    rects.forEach((r, i) => {
      const b = document.createElement("button"); b.type = "button";
      b.className = "slot-pill" + (i === st.active ? " active" : "");
      b.textContent = (st.slots[i].img ? "✓ " : "") + `Slot ${i+1}`;
      b.onclick = () => { st.active = i; $("slotZoom").value = Math.round(st.slots[i].zoom*100); $("zoomVal").textContent = $("slotZoom").value+"%"; syncSlotsUI(); render(); };
      bar.appendChild(b);
    });
    if ($("layoutSelect").value === "mug2spine" && $("spineMode").value === "bottom") $("spineMode").value = "vertical";
  }

  function drawBg(c, w, h) {
    const { bg, c1, c2 } = st; c.save();
    if (bg === "white" || bg === "cream") { c.fillStyle = c1; c.fillRect(0,0,w,h); }
    else if (["blush","sky","sage","sunset","gold"].includes(bg)) {
      const g = c.createLinearGradient(0,0,w,h); g.addColorStop(0,c1); g.addColorStop(1,c2); c.fillStyle = g; c.fillRect(0,0,w,h);
    } else if (bg === "vignette" || bg === "slate") {
      const g = c.createRadialGradient(w/2,h/2,w*0.08,w/2,h/2,Math.max(w,h)*0.7); g.addColorStop(0,c1); g.addColorStop(1,c2); c.fillStyle = g; c.fillRect(0,0,w,h);
    } else if (bg === "navy") {
      c.fillStyle = c1; c.fillRect(0,0,w,h); c.fillStyle = c2;
      for (let i=0;i<120;i++) { c.globalAlpha = 0.2+(i%4)*0.15; c.beginPath(); c.arc(((i*73)%97)/97*w, ((i*41)%89)/89*h, Math.min(w,h)*0.005*(1+i%3), 0, 6.28); c.fill(); }
    } else if (bg === "polka") {
      c.fillStyle = c1; c.fillRect(0,0,w,h); c.fillStyle = c2; const stp = Math.min(w,h)*0.12;
      for (let y=stp/2,r=0;y<h+stp;y+=stp*0.86,r++) for (let x=r%2?stp/2:0;x<w+stp;x+=stp) { c.beginPath(); c.arc(x,y,stp*0.2,0,6.28); c.fill(); }
    } else if (bg === "stripes") {
      c.fillStyle = c1; c.fillRect(0,0,w,h); c.strokeStyle = c2; const sw = Math.min(w,h)*0.06; c.lineWidth = sw;
      for (let x=-h;x<w+h;x+=sw*2) { c.beginPath(); c.moveTo(x,0); c.lineTo(x+h,h); c.stroke(); }
    }
    c.restore();
  }

  function rRect(c, x, y, w, h, r) {
    const rad = Math.min(r, w/2, h/2); c.beginPath();
    c.moveTo(x+rad,y); c.arcTo(x+w,y,x+w,y+h,rad); c.arcTo(x+w,y+h,x,y+h,rad); c.arcTo(x,y+h,x,y,rad); c.arcTo(x,y,x+w,y,rad); c.closePath();
  }

  function drawScene(c, w, h, sp, isExport) {
    drawBg(c, w, h);
    const { rects, spine, bx, by, sx, sy } = computeLayout(w, h, sp);
    if (!isExport) st.lastRects = rects;
    const radPct = (+$("cornerPct").value || 0) / 100;

    if (spine) {
      c.fillStyle = $("spineBg").value; c.fillRect(spine.x, spine.y, spine.w, spine.h);
    }

    rects.forEach((r, i) => {
      const sl = st.slots[i], rad = ($("layoutSelect").value === "full1") ? 0 : Math.min(r.w, r.h) * radPct;
      if (sl.img) {
        c.save(); rRect(c, r.x, r.y, r.w, r.h, rad); c.clip();
        const iw = sl.img.naturalWidth || sl.img.width, ih = sl.img.naturalHeight || sl.img.height;
        const sc = Math.max(r.w / iw, r.h / ih) * sl.zoom;
        c.drawImage(sl.img, r.x + r.w/2 + sl.ox*r.w - (iw*sc)/2, r.y + r.h/2 + sl.oy*r.h - (ih*sc)/2, iw*sc, ih*sc);
        c.restore();
        if ($("borderCheck").checked && $("layoutSelect").value !== "full1") {
          c.save(); rRect(c, r.x, r.y, r.w, r.h, rad); c.strokeStyle = "#ffffff"; c.lineWidth = Math.max(2, Math.min(w,h)*0.01); c.stroke(); c.restore();
        }
      } else if (!isExport && $("overlayCheck").checked) {
        c.save(); rRect(c, r.x, r.y, r.w, r.h, rad); c.fillStyle = "rgba(148,163,184,0.16)"; c.fill(); c.restore();
      }
    });

    const txt = $("spineText").value.trim();
    if (txt) {
      const fz = (+$("txtSize").value / 470) * h;
      c.save(); c.fillStyle = $("txtColor").value; c.font = `700 ${Math.round(fz)}px system-ui,sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
      const mode = $("spineMode").value;
      if (mode === "vertical") { c.translate(w/2, h/2); c.rotate(-Math.PI/2); c.fillText(txt, 0, 0); }
      else if (mode === "stacked") {
        const words = txt.split(/\s+/), lh = fz * 1.15, startY = h/2 - ((words.length-1)*lh)/2;
        words.forEach((wd, k) => c.fillText(wd, w/2, startY + k*lh));
      } else { c.fillText(txt, w/2, h - sy - fz*0.7); }
      c.restore();
    }

    if (isExport) return;

    if ($("overlayCheck").checked) {
      c.save();
      c.strokeStyle = "rgba(6,182,212,0.85)"; c.lineWidth = 2; c.setLineDash([6, 4]);
      c.beginPath(); c.moveTo(w/2, by); c.lineTo(w/2, h-by); c.stroke();
      c.font = "700 11px system-ui,sans-serif"; c.fillStyle = "#0891b2"; c.textAlign = "center";
      c.fillText("LEFT MUG SIDE", w*0.25, by+14); c.fillText("CENTRE / SPINE", w*0.5, by+14); c.fillText("RIGHT MUG SIDE", w*0.75, by+14);
      rects.forEach((r, i) => {
        c.strokeStyle = (i === st.active) ? "#f59e0b" : "#06b6d4"; c.lineWidth = (i === st.active) ? 3 : 1.8;
        c.strokeRect(r.x, r.y, r.w, r.h);
        c.setLineDash([]); c.fillStyle = (i === st.active) ? "#f59e0b" : "#0891b2";
        c.fillRect(r.x+6, r.y+6, 78, 19); c.fillStyle = "#fff"; c.fillText(r.tag, r.x+45, r.y+19); c.setLineDash([6,4]);
      });
      c.restore();
    }
    if ($("guidesCheck").checked) {
      c.save(); c.setLineDash([7, 5]); c.lineWidth = 1.6;
      c.strokeStyle = "#ef4444"; c.strokeRect(bx, by, w-bx*2, h-by*2);
      c.strokeStyle = "#22c55e"; c.strokeRect(sx, sy, w-sx*2, h-sy*2);
      c.restore();
    }
  }

  function render() {
    const sp = getSpec();
    const scale = Math.min(1080 / sp.pxW, 680 / sp.pxH);
    cv.width = Math.max(300, Math.round(sp.pxW * scale));
    cv.height = Math.max(180, Math.round(sp.pxH * scale));
    $("dimBadge").textContent = `Print: ${sp.tw}×${sp.th} mm (${sp.pxW}×${sp.pxH} px @ 300 DPI)`;
    drawScene(ctx, cv.width, cv.height, sp, false);
  }

  BGS.forEach(b => {
    const el = document.createElement("button"); el.type = "button"; el.className = "bg-btn" + (b.id===st.bg?" active":"");
    el.innerHTML = `<div class="sw" style="background:${b.s}"></div>${b.l}`;
    el.onclick = () => {
      st.bg = b.id; st.c1 = b.c1; st.c2 = b.c2; $("c1").value = b.c1; $("c2").value = b.c2;
      $("c1Hex").textContent = b.c1; $("c2Hex").textContent = b.c2;
      document.querySelectorAll(".bg-btn").forEach((x, k) => x.classList.toggle("active", BGS[k].id === b.id)); render();
    };
    $("bgGrid").appendChild(el);
  });

  $("presetSelect").onchange = e => applyPreset(presets.find(p => p.id === e.target.value));
  $("layoutSelect").onchange = () => { syncSlotsUI(); render(); };
  ["bwMm","bhMm","bleedMm","safeMm","overlayCheck","guidesCheck","borderCheck","spineText","txtSize","txtColor","spineBg","spineMode"].forEach(id => $(id).addEventListener("input", render));
  $("gapMm").oninput = e => { $("gapVal").textContent = e.target.value+"mm"; render(); };
  $("cornerPct").oninput = e => { $("radVal").textContent = e.target.value+"%"; render(); };
  $("c1").oninput = e => { st.c1 = e.target.value; $("c1Hex").textContent = st.c1; render(); };
  $("c2").oninput = e => { st.c2 = e.target.value; $("c2Hex").textContent = st.c2; render(); };
  $("slotZoom").oninput = e => { st.slots[st.active].zoom = +e.target.value/100; $("zoomVal").textContent = e.target.value+"%"; render(); };

  $("photoInput").onchange = e => {
    const files = Array.from(e.target.files || []);
    files.forEach((f, idx) => {
      const target = files.length === 1 ? st.active : (st.active + idx) % 8;
      const im = new Image();
      im.onload = () => { st.slots[target] = { img:im, ox:0, oy:0, zoom:1 }; syncSlotsUI(); render(); };
      im.src = URL.createObjectURL(f);
    });
  };

  cv.onpointerdown = e => {
    const b = cv.getBoundingClientRect(), mx = (e.clientX - b.left)*(cv.width/b.width), my = (e.clientY - b.top)*(cv.height/b.height);
    const hit = st.lastRects.findIndex(r => mx>=r.x && mx<=r.x+r.w && my>=r.y && my<=r.y+r.h);
    if (hit >= 0) { st.active = hit; $("slotZoom").value = Math.round(st.slots[hit].zoom*100); $("zoomVal").textContent = $("slotZoom").value+"%"; syncSlotsUI(); }
    st.drag = true; st.lx = mx; st.ly = my; cv.setPointerCapture(e.pointerId); render();
  };
  cv.onpointermove = e => {
    if (!st.drag) return;
    const b = cv.getBoundingClientRect(), mx = (e.clientX - b.left)*(cv.width/b.width), my = (e.clientY - b.top)*(cv.height/b.height);
    const r = st.lastRects[st.active] || { w:cv.width, h:cv.height };
    st.slots[st.active].ox += (mx - st.lx) / r.w; st.slots[st.active].oy += (my - st.ly) / r.h;
    st.lx = mx; st.ly = my; render();
  };
  cv.onpointerup = () => { st.drag = false; };

  $("exportBtn").onclick = () => {
    const sp = getSpec(), out = document.createElement("canvas");
    out.width = sp.pxW; out.height = sp.pxH;
    const oc = out.getContext("2d");
    if ($("mirrorCheck").checked) { oc.translate(sp.pxW, 0); oc.scale(-1, 1); }
    drawScene(oc, sp.pxW, sp.pxH, sp, true);
    out.toBlob(blob => {
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
      a.download = `${st.preset.id}-${$("layoutSelect").value}-300dpi.png`; a.click();
    }, "image/png");
  };

  buildGroupedPresets(); syncSlotsUI();
})();
