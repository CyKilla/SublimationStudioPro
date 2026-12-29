(function () {
  const groups = window.SUB_GROUPS || [];
  const blanks = window.SUB_BLANKS || [];
  const groupBtnsEl = document.getElementById('groupBtns');
  const gridEl = document.getElementById('blankButtonsGrid');
  const titleEl = document.getElementById('selectedGroupTitle');
  const countEl = document.getElementById('blankCountBadge');
  const searchEl = document.getElementById('searchBlanks');
  const customBox = document.getElementById('customLauncher');

  let activeGroup = 'mugs';
  let query = '';

  function countForGroup(gid) {
    if (gid === 'all') return blanks.length;
    if (gid === 'custom') return 1;
    return blanks.filter(b => b.group === gid).length;
  }

  function renderGroupButtons() {
    groupBtnsEl.innerHTML = '';
    groups.forEach(g => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'group-btn' + (g.id === activeGroup ? ' active' : '');
      btn.innerHTML = `
        <span class="g-icon">${g.icon}</span>
        <span class="g-name">${g.name}</span>
        <span class="g-count">${countForGroup(g.id)}</span>
      `;
      btn.addEventListener('click', () => {
        activeGroup = g.id;
        searchEl.value = '';
        query = '';
        renderGroupButtons();
        renderBlankButtons();
      });
      groupBtnsEl.appendChild(btn);
    });
  }

  function renderBlankButtons() {
    gridEl.innerHTML = '';
    const gObj = groups.find(g => g.id === activeGroup) || groups[0];

    if (activeGroup === 'custom' && !query) {
      titleEl.textContent = '2. Enter Your Custom Blank Dimensions';
      countEl.textContent = 'Any mm size';
      customBox.classList.remove('hidden');
      return;
    }
    customBox.classList.add('hidden');

    const list = blanks.filter(b => {
      if (query) {
        return (b.name + ' ' + b.group + ' ' + b.w + 'x' + b.h).toLowerCase().includes(query);
      }
      return activeGroup === 'all' ? true : b.group === activeGroup;
    });

    titleEl.textContent = query
      ? `2. Search Results for "${searchEl.value}"`
      : `2. Select a Blank in ${gObj.name}`;
    countEl.textContent = `${list.length} blank${list.length === 1 ? '' : 's'}`;

    list.forEach(b => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sel-btn';
      const mirClass = b.mirror ? 'mir-on' : 'mir-off';
      const mirTxt = b.mirror ? 'Mirror: ON' : 'Mirror: OFF (Back-Coated)';
      btn.innerHTML = `
        <div class="sel-top">
          <span class="sel-title">${b.name}</span>
          <span class="sel-arrow">Design →</span>
        </div>
        <div class="sel-meta">
          <span class="sel-tag">${b.w} × ${b.h} mm (+${b.bleed}mm bleed)</span>
          <span class="sel-tag ${mirClass}">${mirTxt}</span>
          <span class="sel-tag">${b.temp} • ${b.time}</span>
        </div>
      `;
      btn.addEventListener('click', () => {
        window.location.href = `studio.html?blank=${encodeURIComponent(b.id)}`;
      });
      gridEl.appendChild(btn);
    });
  }

  searchEl.addEventListener('input', () => {
    query = searchEl.value.trim().toLowerCase();
    renderBlankButtons();
  });

  document.getElementById('openCustomBtn').addEventListener('click', () => {
    const w = Number(document.getElementById('customW').value) || 180;
    const h = Number(document.getElementById('customH').value) || 130;
    const bl = Number(document.getElementById('customBleed').value) || 5;
    window.location.href = `studio.html?blank=custom&w=${w}&h=${h}&bleed=${bl}`;
  });

  renderGroupButtons();
  renderBlankButtons();
})();
