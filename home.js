(function () {
  var groups = window.SUB_GROUPS || [];
  var presets = window.SUB_PRESETS || [];
  var groupGrid = document.getElementById("groupButtonsGrid");
  var blankGrid = document.getElementById("blankCardsGrid");
  var groupTitle = document.getElementById("selectedGroupTitle");
  var searchInput = document.getElementById("blankSearchInput");
  var activeGroup = groups.length ? groups[0].id : "mugs";

  function renderGroupButtons() {
    groupGrid.innerHTML = "";
    groups.forEach(function (g) {
      var count = presets.filter(function (p) { return p.group === g.id; }).length;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "group-hero-btn" + (g.id === activeGroup ? " active" : "");
      btn.innerHTML =
        '<span class="g-icon">' + g.icon + "</span>" +
        '<span class="g-title">' + g.name + "</span>" +
        '<span class="g-desc">' + g.desc + "</span>" +
        '<span class="g-count">' + count + (count === 1 ? " option" : " blanks") + "</span>";
      btn.addEventListener("click", function () {
        if (g.id === "custom") {
          window.location.href = "studio.html?blank=custom-blank&group=custom";
          return;
        }
        activeGroup = g.id;
        searchInput.value = "";
        renderGroupButtons();
        renderBlanks();
        document.getElementById("blanksPanel").scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
      groupGrid.appendChild(btn);
    });
  }

  function renderBlanks() {
    var q = (searchInput.value || "").trim().toLowerCase();
    var list;
    if (q) {
      groupTitle.textContent = 'Search Results for "' + searchInput.value.trim() + '"';
      list = presets.filter(function (p) {
        return p.name.toLowerCase().indexOf(q) !== -1 || p.group.toLowerCase().indexOf(q) !== -1;
      });
    } else {
      var gObj = groups.find(function (x) { return x.id === activeGroup; });
      groupTitle.textContent = gObj ? gObj.icon + " " + gObj.name : "Available Blanks";
      list = presets.filter(function (p) { return p.group === activeGroup; });
    }

    blankGrid.innerHTML = "";
    list.forEach(function (p) {
      var card = document.createElement("a");
      card.className = "blank-card";
      card.href = "studio.html?blank=" + encodeURIComponent(p.id) + "&group=" + encodeURIComponent(p.group);
      var totalW = p.w + p.bleed * 2;
      var totalH = p.h + p.bleed * 2;
      card.innerHTML =
        '<div class="bc-top">' +
          '<strong>' + p.name + '</strong>' +
          '<span class="bc-pill">' + p.w + " × " + p.h + " mm</span>" +
        '</div>' +
        '<div class="bc-meta">' +
          '<span>Print w/ Bleed: ' + totalW + "×" + totalH + "mm</span>" +
          '<span>' + (p.mirror ? "Mirror: ON" : "Mirror: OFF") + "</span>" +
        '</div>' +
        '<div class="bc-cta">Open in 2-Page Studio →</div>';
      blankGrid.appendChild(card);
    });
  }

  searchInput.addEventListener("input", renderBlanks);
  renderGroupButtons();
  renderBlanks();
})();
