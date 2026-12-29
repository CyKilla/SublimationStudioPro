(function () {
  const groups = window.SUB_GROUPS || [];
  const blanks = window.SUB_BLANKS || [];

  const groupGrid = document.getElementById('groupButtonsGrid');
  const blanksGrid = document.getElementById('blanksGrid');
  const groupTitle = document.getElementById('selectedGroupTitle');
  const groupCount = document.getElementById('selectedGroupCount');
  const customCard = document.getElementById('customLauncherCard');

  let activeGroup = groups[0] ? groups[0].id : 'drinkware';

  function renderGroupButtons() {
    if (!groupGrid) return;
    groupGrid.innerHTML = '';
    groups.forEach(g => {
      const count = g.id === 'custom'
        ? 'Any mm'
        : `${blanks.filter(b => b.group === g.id).length} blanks`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'group-big-btn' + (g.id === activeGroup ? ' active' : '');
      btn.innerHTML = `
        <span class="group-icon">${g.icon}</span>
        <span class="group-title">${g.name}</span>
        <span class="group-desc">${g.desc}</span>
        <span class="group-count">${count}</span>
      `;
      btn.addEventListener('click', () => {
        activeGroup = g.id;
        renderGroupButtons();
        renderBlanksList();
      });
      groupGrid.appendChild(btn);
    });
  }

  function renderBlanksList() {
    if (!blanksGrid) return;
    const grp = groups.find(g => g.id === activeGroup) || groups[0];
    if (activeGroup === 'custom') {
      customCard?.classList.remove('hidden');
      if (groupTitle) groupTitle.textContent = `${grp.icon} ${grp.name}`;
      if (groupCount) groupCount.textContent = 'Custom Ruler Dimensions';
      blanksGrid.innerHTML = '';
      return;
    }

    customCard?.classList.add('hidden');
    const list = blanks.filter(b => b.group === activeGroup);
    if (groupTitle) groupTitle.textContent = `${grp.icon} ${grp.name}`;
    if (groupCount) groupCount.textContent = `${list.length} presets ready`;

    blanksGrid.innerHTML = '';
    list.forEach(b => {
      const cutW = b.w + b.bleed * 2;
      const cutH = b.h + b.bleed * 2;
      const card = document.createElement('a');
      card.href = `studio.html?blank=${encodeURIComponent(b.id)}`;
      card.className = 'blank-item-card';
      card.innerHTML = `
        <div class="blank-card-top">
          <strong>${b.name}</strong>
          <span class="mirror-tag ${b.mirror ? 'mir-yes' : 'mir-no'}">${b.mirror ? 'Mirror: ON' : 'Mirror: OFF'}</span>
        </div>
        <div class="blank-dims">Trim: <b>${b.w} × ${b.h} mm</b> • Print w/ Bleed: <b>${cutW} × ${cutH} mm</b></div>
        <div class="blank-press">🌡️ ${b.temp} • ⏱️ ${b.time} • 🗜️ ${b.pressure}</div>
        <p class="blank-tip">${b.tip}</p>
        <span class="blank-cta">Open in 2-Page Studio →</span>
      `;
      blanksGrid.appendChild(card);
    });
  }

  document.getElementById('homeLaunchCustomBtn')?.addEventListener('click', () => {
    const w = Number(document.getElementById('homeCustW').value) || 180;
    const h = Number(document.getElementById('homeCustH').value) || 130;
    const bl = Number(document.getElementById('homeCustBleed').value) || 5;
    window.location.href = `studio.html?blank=custom&w=${w}&h=${h}&bleed=${bl}`;
  });

  renderGroupButtons();
  renderBlanksList();
})();
