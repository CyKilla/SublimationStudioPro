(function () {
  function P(id, category, name, widthMm, heightMm, bleedMm, safeMm, mirror, tempC, timeSec, pressure) {
    return {
      id, category, group: category, name, title: name,
      widthMm, heightMm, width: widthMm, height: heightMm,
      bleedMm, safeMm, bleed: bleedMm, safeInset: safeMm,
      mirror, tempC, timeSec, pressure
    };
  }

  const list = [
    // 1. Ceramic Mugs & Drinkware
    P("mug-11oz", "Ceramic Mugs & Drinkware", "11 oz Durham Mug (Full Wrap)", 210, 90, 2, 6, true, 190, 180, "Medium-Firm"),
    P("mug-15oz", "Ceramic Mugs & Drinkware", "15 oz El Grande Mug (Full Wrap)", 215, 105, 2, 7, true, 190, 190, "Medium-Firm"),
    P("mug-10oz-poly", "Ceramic Mugs & Drinkware", "10 oz Polymer / Camping Mug", 200, 82, 2, 6, true, 185, 150, "Medium-Firm"),
    P("mug-12oz-latte", "Ceramic Mugs & Drinkware", "12 oz Latte Mug (Straight Zone)", 195, 85, 2, 7, true, 190, 180, "Medium"),
    P("mug-stein", "Ceramic Mugs & Drinkware", "Frosted Glass / Ceramic Beer Stein", 215, 115, 3, 8, true, 190, 195, "Medium"),
    P("tumbler-20oz", "Ceramic Mugs & Drinkware", "20 oz Skinny Tumbler (Full Wrap)", 236, 208, 3, 8, true, 185, 120, "Medium-Firm"),
    P("bottle-500", "Ceramic Mugs & Drinkware", "500 ml Drinks Bottle Sleeve", 220, 135, 3, 8, true, 185, 110, "Medium"),

    // 2. Crystal Glass & Acrylic Blocks
    P("glass-sm", "Crystal Glass & Acrylic Blocks", "Crystal Glass Block Small (150×100 mm)", 150, 100, 5, 12, false, 185, 210, "Light-Medium"),
    P("glass-med", "Crystal Glass & Acrylic Blocks", "Crystal Glass Block Medium (180×130 mm)", 180, 130, 5, 14, false, 185, 220, "Light-Medium"),
    P("glass-lrg", "Crystal Glass & Acrylic Blocks", "Crystal Glass Block Large (200×150 mm)", 200, 150, 5, 15, false, 185, 240, "Light-Medium"),
    P("glass-sq", "Crystal Glass & Acrylic Blocks", "Crystal Glass Block Square (100×100 mm)", 100, 100, 5, 12, false, 185, 195, "Light-Medium"),
    P("glass-pano", "Crystal Glass & Acrylic Blocks", "Crystal Glass Panoramic (200×80 mm)", 200, 80, 5, 12, false, 185, 210, "Light-Medium"),
    P("acrylic-15x10", "Crystal Glass & Acrylic Blocks", "Clear Acrylic Block (150×100 mm)", 150, 100, 4, 10, false, 180, 120, "Light"),
    P("acrylic-sq", "Crystal Glass & Acrylic Blocks", "Clear Acrylic Square (100×100 mm)", 100, 100, 4, 10, false, 180, 110, "Light"),

    // 3. Rock Photo Slates
    P("slate-15x15", "Rock Photo Slates", "Square Rock Slate (140×140 mm)", 140, 140, 8, 16, true, 190, 360, "Medium + Silicone"),
    P("slate-20x15", "Rock Photo Slates", "Medium Rock Slate (190×140 mm)", 190, 140, 8, 18, true, 190, 390, "Medium + Silicone"),
    P("slate-30x20", "Rock Photo Slates", "Large Rock Slate (290×190 mm)", 290, 190, 10, 20, true, 190, 420, "Medium + Silicone"),
    P("slate-heart", "Rock Photo Slates", "Heart Rock Slate (150×150 mm)", 150, 150, 8, 20, true, 190, 360, "Medium + Silicone"),
    P("slate-pano", "Rock Photo Slates", "Panoramic Plaque Slate (290×120 mm)", 290, 120, 8, 18, true, 190, 390, "Medium + Silicone"),

    // 4. Coasters & Placemats
    P("coaster-sq95", "Coasters & Placemats", "Unisub / MDF Square Coaster (95×95 mm)", 95, 95, 3, 6, true, 190, 60, "Medium"),
    P("coaster-rd95", "Coasters & Placemats", "Unisub / MDF Round Coaster (95 mm)", 95, 95, 3, 8, true, 190, 60, "Medium"),
    P("coaster-glass", "Coasters & Placemats", "Toughened Glass Coaster (100×100 mm)", 100, 100, 4, 8, false, 185, 180, "Light-Medium"),
    P("placemat-std", "Coasters & Placemats", "Hardboard Placemat (230×190 mm)", 230, 190, 4, 10, true, 190, 65, "Medium"),
    P("placemat-lrg", "Coasters & Placemats", "Large Dining Placemat (290×215 mm)", 290, 215, 4, 12, true, 190, 70, "Medium"),

    // 5. Aluminium & Metal Panels
    P("alu-a6", "Aluminium & Metal Panels", "Aluminium Panel A6 (148×105 mm)", 148, 105, 3, 7, true, 190, 55, "Light-Medium"),
    P("alu-a5", "Aluminium & Metal Panels", "Aluminium Panel A5 (210×148 mm)", 210, 148, 3, 8, true, 190, 60, "Light-Medium"),
    P("alu-a4", "Aluminium & Metal Panels", "Aluminium Panel A4 (297×210 mm)", 297, 210, 3, 10, true, 190, 65, "Light-Medium"),
    P("alu-a3", "Aluminium & Metal Panels", "Aluminium Panel A3 (420×297 mm)", 420, 297, 4, 12, true, 190, 70, "Light-Medium"),
    P("alu-bookmark", "Aluminium & Metal Panels", "Metal Bookmark (150×45 mm)", 150, 45, 3, 5, true, 190, 55, "Light-Medium"),

    // 6. Apparel & Fabric Gifts
    P("tee-a4", "Apparel & Fabric Gifts", "Adult T-Shirt Front (A4 Portrait)", 210, 290, 0, 5, true, 190, 50, "Medium"),
    P("tee-a3", "Apparel & Fabric Gifts", "Oversized Tee / Hoodie Print (A3)", 297, 410, 0, 8, true, 190, 55, "Medium"),
    P("cushion-40", "Apparel & Fabric Gifts", "Cushion Cover 40×40 cm (Print Area)", 285, 285, 0, 10, true, 190, 55, "Medium"),
    P("tote-bag", "Apparel & Fabric Gifts", "Polyester Tote Bag Panel (260×280 mm)", 260, 280, 0, 10, true, 190, 50, "Medium"),
    P("bar-runner", "Apparel & Fabric Gifts", "Rubber-Backed Bar Runner (440×250 mm)", 440, 250, 5, 12, true, 190, 60, "Medium"),

    // 7. Jigsaws, Mousemats & Keyrings
    P("mousemat", "Jigsaws, Mousemats & Keyrings", "Fabric Mousemat (235×196 mm)", 235, 196, 4, 8, true, 190, 55, "Medium"),
    P("jigsaw-a4", "Jigsaws, Mousemats & Keyrings", "A4 Sublimation Jigsaw (290×200 mm)", 290, 200, 4, 8, true, 190, 55, "Medium"),
    P("jigsaw-a5", "Jigsaws, Mousemats & Keyrings", "A5 Sublimation Jigsaw (200×145 mm)", 200, 145, 4, 7, true, 190, 55, "Medium"),
    P("keyring-rect", "Jigsaws, Mousemats & Keyrings", "MDF Keyring Rectangular (60×40 mm)", 60, 40, 3, 5, true, 190, 60, "Medium"),
    P("keyring-rd", "Jigsaws, Mousemats & Keyrings", "MDF Keyring Round (50×50 mm)", 50, 50, 3, 6, true, 190, 60, "Medium")
  ];

  window.SUBLI_PRESETS = list;
  window.BLANK_PRESETS = list;
  window.PRESETS = list;
})();
