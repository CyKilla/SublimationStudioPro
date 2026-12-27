(function () {
  const categoryGrid = document.getElementById('categoryGrid');
  const presetCards = document.getElementById('presetCards');
  const selectedCategoryTitle = document.getElementById('selectedCategoryTitle');

  let activeCat = 'all';

  function renderCategories() {
    categoryGrid.innerHTML = '';

    window.SUBLIMATION_CATEGORIES.forEach(cat => {
      const count = window.SUBLIMATION_PRESETS.filter(p => p.category === cat.id).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cat-btn' + (activeCat === cat.id ? ' active' : '');
      btn.innerHTML = `
        <span class="cat-icon">${cat.icon}</span>
        <span class="cat-title">${cat.title}</span>
        <span class="cat-count">${cat.id === 'custom' ? 'Any mm dimensions' : count + ' presets — ' + cat.desc}</span>
      `;
      btn.addEventListener('click', () => {
        if (cat.id === 'custom') {
          window.location.href = 'studio.html?blank=custom';
          return;
        }
        activeCat = (activeCat === cat.id) ? 'all' : cat.id;
        renderCategories();
        renderPresets();
      });
      categoryGrid.appendChild(btn);
    });
  }

  function renderPresets() {
    presetCards.innerHTML = '';
    const catObj = window.SUBLIMATION_CATEGORIES.find(c => c.id === activeCat);
    selectedCategoryTitle.textContent = catObj ? `${catObj.icon} ${catObj.title}` : 'All Sublimation Blanks';

    const list = activeCat === 'all'
      ? window.SUBLIMATION_PRESETS.filter(p => p.id !== 'custom')
      : window.SUBLIMATION_PRESETS.filter(p => p.category === activeCat);

    list.forEach(p => {
      const fullW = p.widthMm + p.bleedMm * 2;
      const fullH = p.heightMm + p.bleedMm * 2;
      const card = document.createElement('div');
      card.className = 'preset-card';
      card.innerHTML = `
        <div>
          <h4>${p.name}</h4>
          <div class="preset-meta">
            Blank: <strong>${p.widthMm} &times; ${p.heightMm} mm</strong> &bull;
            Print w/ Bleed: <strong>${fullW} &times; ${fullH} mm</strong><br>
            Press: ${p.tempC} °C for ${p.timeSec}s &bull; Mirror: <strong>${p.mirror ? 'ON' : 'OFF'}</strong>
          </div>
        </div>
        <a href="studio.html?blank=${p.id}" class="btn btn-primary btn-block">Open in 2-Page Studio &rarr;</a>
      `;
      presetCards.appendChild(card);
    });
  }

  renderCategories();
  renderPresets();
})();
