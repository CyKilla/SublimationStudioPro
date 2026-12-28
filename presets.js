window.SUB_GROUPS = [
  { id: "mugs", name: "Ceramic Mugs & Drinkware", icon: "☕", desc: "11oz, 15oz, Durham, Latte, Enamel & Skinny Tumblers" },
  { id: "glass", name: "Crystal Glass & Acrylic Blocks", icon: "💎", desc: "Bevelled crystal photo blocks & freestanding acrylics" },
  { id: "slates", name: "Rock Photo Slates", icon: "🪨", desc: "Chiselled edge square, rectangle, heart & arch slates" },
  { id: "coasters", name: "Coasters & Placemats", icon: "🍺", desc: "Hardboard, unisub, glass coasters & placemats" },
  { id: "metal", name: "Aluminium & Metal Panels", icon: "🖼️", desc: "ChromaLuxe & high-gloss HD aluminium wall panels" },
  { id: "apparel", name: "Apparel & Fabric Gifts", icon: "👕", desc: "Polyester T-shirts, hoodies, cushions, totes & towels" },
  { id: "gifts", name: "Jigsaws, Mousemats & Keyrings", icon: "🧩", desc: "Puzzles, desk mats, MDF/metal keyrings & ornaments" },
  { id: "custom", name: "Custom Blank Size", icon: "📏", desc: "Enter any custom width, height, bleed & safe zone in mm" }
];

window.SUB_PRESETS = [
  // Mugs & Drinkware
  { id: "mug-11oz", group: "mugs", name: "11oz Standard Mug (Full Wrap)", w: 210, h: 95, bleed: 3, safe: 6, mirror: true, mug: true, shape: "rect", profile: "mug", temp: "190°C", time: "180s", press: "Medium", tip: "Pre-warm base in winter; keep text 6mm away from top/bottom lip." },
  { id: "mug-11oz-std", group: "mugs", name: "11oz Mug (Standard 200×85mm)", w: 200, h: 85, bleed: 2, safe: 5, mirror: true, mug: true, shape: "rect", profile: "mug", temp: "190°C", time: "180s", press: "Medium", tip: "Safe standard wrap leaving clean gap around handle." },
  { id: "mug-15oz", group: "mugs", name: "15oz El Grande Mug (Full Wrap)", w: 215, h: 108, bleed: 3, safe: 7, mirror: true, mug: true, shape: "rect", profile: "mug", temp: "190°C", time: "200s", press: "Medium", tip: "Use taller 15oz mug blanket for top-to-bottom coverage." },
  { id: "mug-durham", group: "mugs", name: "10oz Durham Mug", w: 205, h: 90, bleed: 3, safe: 6, mirror: true, mug: true, shape: "rect", profile: "mug", temp: "190°C", time: "180s", press: "Medium", tip: "Straight-sided UK classic; check straight alignment before taping." },
  { id: "mug-enamel", group: "mugs", name: "10oz Enamel Camping Mug", w: 195, h: 72, bleed: 2, safe: 6, mirror: true, mug: true, shape: "rect", profile: "mug", temp: "185°C", time: "150s", press: "Med-Firm", tip: "Keep ink clear of rolled stainless steel rim." },
  { id: "tumbler-20oz", group: "mugs", name: "20oz Skinny Straight Tumbler", w: 236, h: 208, bleed: 3, safe: 8, mirror: true, mug: true, shape: "rect", profile: "mug", temp: "185°C", time: "60s + rotate 60s", press: "Firm", tip: "Tape seam tightly along vertical overlap with heat tape." },
  { id: "bottle-500", group: "mugs", name: "500ml Cola / Sports Bottle", w: 220, h: 135, bleed: 3, safe: 8, mirror: true, mug: true, shape: "rect", profile: "mug", temp: "185°C", time: "70s", press: "Medium", tip: "Remove plastic lid and rubber seal before pressing!" },

  // Glass & Acrylic Blocks
  { id: "glass-150x100", group: "glass", name: "Glass Block Small (150×100mm)", w: 150, h: 100, bleed: 5, safe: 12, mirror: false, mug: false, shape: "rect", profile: "glass", temp: "185°C", time: "210s", press: "Light-Med", tip: "Do NOT mirror for rear-coated clear crystal blocks; heat paper-side up with thin silicone pad." },
  { id: "glass-180x130", group: "glass", name: "Glass Block Medium (180×130mm)", w: 180, h: 130, bleed: 5, safe: 14, mirror: false, mug: false, shape: "rect", profile: "glass", temp: "185°C", time: "225s", press: "Light-Med", tip: "Keep ears/faces inside safe line to avoid bevel prism distortion." },
  { id: "glass-200x150", group: "glass", name: "Glass Block Large (200×150mm)", w: 200, h: 150, bleed: 5, safe: 15, mirror: false, mug: false, shape: "rect", profile: "glass", temp: "185°C", time: "240s", press: "Light-Med", tip: "Cool on warm towel; never set hot glass on cold stone." },
  { id: "glass-100sq", group: "glass", name: "Glass Block Square (100×100mm)", w: 100, h: 100, bleed: 5, safe: 12, mirror: false, mug: false, shape: "rect", profile: "glass", temp: "185°C", time: "195s", press: "Light-Med", tip: "Scratch tiny corner on back to verify coating side." },
  { id: "glass-200x80", group: "glass", name: "Panoramic Glass Bar (200×80mm)", w: 200, h: 80, bleed: 5, safe: 10, mirror: false, mug: false, shape: "rect", profile: "glass", temp: "185°C", time: "210s", press: "Light-Med", tip: "Ideal for three dogs side by side; check rear coating direction." },
  { id: "acrylic-150x100", group: "glass", name: "Acrylic Photo Block (150×100mm)", w: 150, h: 100, bleed: 4, safe: 10, mirror: false, mug: false, shape: "rect", profile: "glass", temp: "175°C", time: "120s", press: "Light", tip: "Peel protective film off BOTH sides; cool flat under heavy book so acrylic stays flat." },

  // Rock Photo Slates
  { id: "slate-200x150", group: "slates", name: "Rect Rock Slate Medium (190×140mm)", w: 190, h: 140, bleed: 8, safe: 18, mirror: true, mug: false, shape: "rect", profile: "slate", temp: "195°C", time: "420s", press: "Medium", tip: "Press slate face-down onto transfer with thick silicone pad on top to hug chiselled edges." },
  { id: "slate-300x200", group: "slates", name: "Rect Rock Slate Large (290×190mm)", w: 290, h: 190, bleed: 8, safe: 20, mirror: true, mug: false, shape: "rect", profile: "slate", temp: "195°C", time: "450s", press: "Medium", tip: "Pre-press slate 30s to drive out moisture before taping print." },
  { id: "slate-150sq", group: "slates", name: "Square Rock Slate (140×140mm)", w: 140, h: 140, bleed: 7, safe: 16, mirror: true, mug: false, shape: "rect", profile: "slate", temp: "195°C", time: "400s", press: "Medium", tip: "Wide safe zone keeps faces clear of raw fractured bevels." },
  { id: "slate-heart", group: "slates", name: "Heart Rock Slate (150×150mm)", w: 150, h: 150, bleed: 8, safe: 20, mirror: true, mug: false, shape: "heart", profile: "slate", temp: "195°C", time: "400s", press: "Medium", tip: "Keep heads clear of top heart dip and bottom point." },
  { id: "slate-arch", group: "slates", name: "Arch / Memorial Slate (150×200mm)", w: 150, h: 200, bleed: 8, safe: 18, mirror: true, mug: false, shape: "arch", profile: "slate", temp: "195°C", time: "420s", press: "Medium", tip: "Lovely memorial shape; keep text away from bottom stand feet." },

  // Coasters & Placemats
  { id: "coaster-sq90", group: "coasters", name: "Square Hardboard Coaster (90×90mm)", w: 90, h: 90, bleed: 4, safe: 6, mirror: true, mug: false, shape: "rect", profile: "mug", temp: "190°C", time: "60s", press: "Medium", tip: "Remove clear plastic film first! Lint-roll white gloss face." },
  { id: "coaster-sq100", group: "coasters", name: "Large Square Coaster (100×100mm)", w: 100, h: 100, bleed: 4, safe: 6, mirror: true, mug: false, shape: "rect", profile: "mug", temp: "190°C", time: "60s", press: "Medium", tip: "Check for clear film before taping." },
  { id: "coaster-rnd95", group: "coasters", name: "Round Coaster (95mm Dia)", w: 95, h: 95, bleed: 4, safe: 7, mirror: true, mug: false, shape: "circle", profile: "mug", temp: "190°C", time: "60s", press: "Medium", tip: "Centre circle blank on printed bleed ring looking against light." },
  { id: "coaster-glass", group: "coasters", name: "Glass Coaster Square (100×100mm)", w: 100, h: 100, bleed: 4, safe: 7, mirror: false, mug: false, shape: "rect", profile: "glass", temp: "185°C", time: "150s", press: "Light-Med", tip: "Do NOT mirror rear-coated clear glass coasters; attach rubber feet after cooling." },
  { id: "placemat-hard", group: "coasters", name: "Hardboard Placemat (230×190mm)", w: 230, h: 190, bleed: 5, safe: 10, mirror: true, mug: false, shape: "rect", profile: "mug", temp: "190°C", time: "65s", press: "Medium", tip: "Peel protective film; cool flat under weight so MDF doesn't bow." },

  // Metal & Aluminium Panels
  { id: "metal-a5", group: "metal", name: "Aluminium Panel A5 (210×148mm)", w: 210, h: 148, bleed: 4, safe: 8, mirror: true, mug: false, shape: "rect", profile: "mug", temp: "190°C", time: "60s", press: "Medium", tip: "ALWAYS peel clear or tinted protective plastic film off metal!" },
  { id: "metal-a4", group: "metal", name: "Aluminium Panel A4 (297×210mm)", w: 297, h: 210, bleed: 4, safe: 10, mirror: true, mug: false, shape: "rect", profile: "mug", temp: "190°C", time: "65s", press: "Medium", tip: "Press metal face-down onto paper or paper-on-top per supplier." },
  { id: "metal-200sq", group: "metal", name: "Square Metal Wall Sign (200×200mm)", w: 200, h: 200, bleed: 4, safe: 8, mirror: true, mug: false, shape: "rect", profile: "mug", temp: "190°C", time: "60s", press: "Medium", tip: "Peel protective film cleanly and wipe edges for sharp finish." },
  { id: "metal-bcard", group: "metal", name: "Aluminium Business Card (86×54mm)", w: 86, h: 54, bleed: 3, safe: 5, mirror: true, mug: false, shape: "rect", profile: "mug", temp: "190°C", time: "50s", press: "Medium", tip: "Gang 4–8 cards per A4 sheet using Copies in print panel." },

  // Apparel & Fabric Gifts
  { id: "tshirt-a4land", group: "apparel", name: "Adult T-Shirt Chest Landscape (285×200mm)", w: 285, h: 200, bleed: 0, safe: 8, mirror: true, mug: false, shape: "rect", profile: "fabric", temp: "195°C", time: "50s", press: "Med-Firm", tip: "Lint-roll shirt first! Put butcher paper INSIDE shirt; tear paper edges softly to avoid press box marks." },
  { id: "tshirt-a4port", group: "apparel", name: "Adult T-Shirt Chest Portrait (200×285mm)", w: 200, h: 285, bleed: 0, safe: 8, mirror: true, mug: false, shape: "rect", profile: "fabric", temp: "195°C", time: "50s", press: "Med-Firm", tip: "Pre-press 5 seconds to remove moisture & creases; lint-roll blue poly fibres." },
  { id: "tshirt-pocket", group: "apparel", name: "Left Chest Logo / Pocket (95×95mm)", w: 95, h: 95, bleed: 0, safe: 5, mirror: true, mug: false, shape: "rect", profile: "fabric", temp: "195°C", time: "50s", press: "Medium", tip: "Use pressing pillow inside shirt to keep collar seams off platen." },
  { id: "cushion-40", group: "apparel", name: "Cushion Cover 40cm (Print 280×280mm)", w: 280, h: 280, bleed: 0, safe: 10, mirror: true, mug: false, shape: "rect", profile: "fabric", temp: "195°C", time: "55s", press: "Medium", tip: "Hang metal zip OUTSIDE the heat press platen so zip doesn't melt or dent." },
  { id: "totebag", group: "apparel", name: "Polyester Tote Bag Print (240×240mm)", w: 240, h: 240, bleed: 0, safe: 8, mirror: true, mug: false, shape: "rect", profile: "fabric", temp: "195°C", time: "50s", press: "Medium", tip: "Keep handles off platen and slip card/butcher paper inside bag." },

  // Jigsaws, Mousemats & Keyrings
  { id: "jigsaw-a4", group: "gifts", name: "A4 Cardboard Jigsaw Puzzle (290×200mm)", w: 290, h: 200, bleed: 4, safe: 10, mirror: true, mug: false, shape: "rect", profile: "mug", temp: "190°C", time: "55s", press: "Medium", tip: "Pre-press 5s to vent moisture from cardboard backing." },
  { id: "mousemat", group: "gifts", name: "Rect Fabric Mousemat (235×195mm)", w: 235, h: 195, bleed: 4, safe: 8, mirror: true, mug: false, shape: "rect", profile: "fabric", temp: "190°C", time: "55s", press: "Medium", tip: "Lint-roll white polyester top thoroughly before taping." },
  { id: "keyring-rect", group: "gifts", name: "MDF / Polymer Keyring Rect (60×40mm)", w: 60, h: 40, bleed: 3, safe: 5, mirror: true, mug: false, shape: "rect", profile: "mug", temp: "190°C", time: "55s", press: "Medium", tip: "Peel thin protective plastic film off BOTH sides if double-sided." },
  { id: "keyring-rnd", group: "gifts", name: "Round Keyring / Bauble Insert (50mm)", w: 50, h: 50, bleed: 3, safe: 5, mirror: true, mug: false, shape: "circle", profile: "mug", temp: "190°C", time: "55s", press: "Medium", tip: "Keep faces away from top keyring hole punch." },
  { id: "ornament-75", group: "gifts", name: "Ceramic / MDF Bauble Disc (75mm)", w: 75, h: 75, bleed: 4, safe: 7, mirror: true, mug: false, shape: "circle", profile: "mug", temp: "190°C", time: "150s (Ceramic) / 60s (MDF)", press: "Medium", tip: "Leave space near top ribbon hole." },

  // Custom
  { id: "custom-blank", group: "custom", name: "Custom Size Blank (Enter Exact mm)", w: 150, h: 100, bleed: 5, safe: 10, mirror: true, mug: false, shape: "rect", profile: "neutral", temp: "Check Supplier", time: "Check Supplier", press: "Medium", tip: "Measure blank flat with a ruler and type exact mm on Step 1." }
];
