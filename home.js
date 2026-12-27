(function () {
  const catGrid = document.getElementById('categoryGrid');
  const presetCards = document.getElementById('presetCards');
  const sectionTitle = document.getElementById('selectedCategoryTitle');
  let activeCat = 'all';

  function renderCategories() {
    catGrid.innerHTML = '';
    window.SUBLIMATION_CATEGORIES.forEach(cat => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cat-btn' + (cat.id === activeCat ? ' active' : '');
      btn.innerHTML = `<strong>${cat.title}</strong><span>${cat.desc}</span>`;
      btn.addEventListener('click', () => {
        activeCat = cat.id;
        sectionTitle.textContent = cat.title;
        renderCategories();
        renderPresets();
      });
      catGrid.appendChild(btn);
    });
  }

  function renderPresets() {
    presetCards.innerHTML = '';
    const list = window.SUBLIMATION_PRESETS.filter(p =>
      p.id !== 'custom' && (activeCat === 'all' || p.category === activeCat)
    );
    list.forEach(p => {
      const fullW = p.widthMm + p.bleedMm * 2;
      const fullH = p.heightMm + p.bleedMm * 2;
      const card = document.createElement('div');
      card.className = 'preset-card';
      card.innerHTML = `
        <div>
          <h4>${p.name}</h4>
          <div class="preset-meta">
            Blank: ${p.widthMm}&times;${p.heightMm} mm &bull; Print w/ bleed: ${fullW}&times;${fullH} mm<br>
            ${p.tempC} &deg;C for ${p.timeSec}s &bull; Mirror: <strong>${p.mirror ? 'ON' : 'OFF'}</strong>
          </div>
        </div>
        <a class="btn btn-primary btn-sm" href="studio.html?blank=${encodeURIComponent(p.id)}">
          Work on This Blank &rarr;
        </a>
      `;
      presetCards.appendChild(card);
    });
  }

  renderCategories();
  renderPresets();
})();
