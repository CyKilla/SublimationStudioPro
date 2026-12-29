window.SUB_GROUPS = [
  { id: 'all', name: 'All Blanks', icon: '✦' },
  { id: 'mugs', name: 'Mugs & Drinkware', icon: '☕' },
  { id: 'glass', name: 'Glass & Acrylic Blocks', icon: '💎' },
  { id: 'slates', name: 'Rock Photo Slates', icon: '🪨' },
  { id: 'coasters', name: 'Coasters & Placemats', icon: '⬡' },
  { id: 'metal', name: 'Metal & Aluminium Panels', icon: '🖼' },
  { id: 'apparel', name: 'Apparel & T-Shirts', icon: '👕' },
  { id: 'gifts', name: 'Jigsaws, Books & Keyrings', icon: '🔑' },
  { id: 'custom', name: 'Custom Blank Size', icon: '📐' }
];

window.SUB_BLANKS = [
  // Mugs & Drinkware
  { id: 'mug11_full', group: 'mugs', name: '11oz Ceramic Mug (Full Wrap)', w: 210, h: 95, bleed: 2, safe: 6, shape: 'rect', type3d: 'mug', mirror: true, temp: '190°C', time: '180s', pressure: 'Medium-Firm', profile: 'mug', tip: 'Keep key faces 15mm in from handle edges; pre-warm base in winter.' },
  { id: 'mug11_std', group: 'mugs', name: '11oz Ceramic Mug (Standard)', w: 200, h: 85, bleed: 2, safe: 5, shape: 'rect', type3d: 'mug', mirror: true, temp: '190°C', time: '180s', pressure: 'Medium-Firm', profile: 'mug', tip: 'Leaves clean white top/bottom ceramic bands for classic mug presses.' },
  { id: 'mug15', group: 'mugs', name: '15oz El Grande Mug', w: 215, h: 105, bleed: 2, safe: 7, shape: 'rect', type3d: 'mug', mirror: true, temp: '190°C', time: '195s', pressure: 'Medium-Firm', profile: 'mug', tip: 'Use tall mug blanket or silicone wrap so top/bottom rims heat evenly.' },
  { id: 'mug10_durham', group: 'mugs', name: '10oz Durham Straight Mug', w: 195, h: 82, bleed: 2, safe: 5, shape: 'rect', type3d: 'mug', mirror: true, temp: '190°C', time: '170s', pressure: 'Medium', profile: 'mug', tip: 'Thinner wall heats faster than 11oz; peel immediately and fan-cool.' },
  { id: 'mug_enamel', group: 'mugs', name: '12oz Enamel Camping Mug', w: 195, h: 75, bleed: 2, safe: 6, shape: 'rect', type3d: 'mug', mirror: true, temp: '185°C', time: '150s', pressure: 'Medium', profile: 'mug', tip: 'Keep ink away from rolled stainless/painted rim.' },
  { id: 'tumbler20', group: 'mugs', name: '20oz Skinny Tumbler Wrap', w: 236, h: 208, bleed: 3, safe: 8, shape: 'rect', type3d: 'tumbler', mirror: true, temp: '185°C', time: '60s + rotate 60s', pressure: 'Firm', profile: 'mug', tip: 'Tape seam tightly lengthways with heat tape to avoid seam ghosting.' },
  { id: 'bottle500', group: 'mugs', name: '500ml Stainless Water Bottle', w: 220, h: 135, bleed: 2, safe: 8, shape: 'rect', type3d: 'bottle', mirror: true, temp: '185°C', time: '70s', pressure: 'Medium', profile: 'mug', tip: 'Remove plastic lid and silicone seal before pressing!' },

  // Glass & Acrylic Blocks
  { id: 'glass_150_100', group: 'glass', name: 'Crystal Glass Block Small (15×10cm)', w: 150, h: 100, bleed: 5, safe: 12, shape: 'rect', type3d: 'glass', mirror: false, temp: '185°C', time: '210s', pressure: 'Light-Medium', profile: 'glass', tip: 'Clear back-coated glass: DO NOT mirror. Press onto paper side with 2mm silicone pad.' },
  { id: 'glass_180_130', group: 'glass', name: 'Crystal Glass Block Medium (18×13cm)', w: 180, h: 130, bleed: 5, safe: 14, shape: 'rect', type3d: 'glass', mirror: false, temp: '185°C', time: '225s', pressure: 'Light-Medium', profile: 'glass', tip: 'Keep ears & faces inside green bevel line; cool on warm towel, never cold stone.' },
  { id: 'glass_200_150', group: 'glass', name: 'Crystal Glass Block Large (20×15cm)', w: 200, h: 150, bleed: 5, safe: 15, shape: 'rect', type3d: 'glass', mirror: false, temp: '190°C', time: '240s', pressure: 'Light-Medium', profile: 'glass', tip: 'Hover press 20s over printed sheet first to dry heavy ink and stop banding.' },
  { id: 'glass_100_100', group: 'glass', name: 'Square Crystal Block (10×10cm)', w: 100, h: 100, bleed: 5, safe: 12, shape: 'rect', type3d: 'glass', mirror: false, temp: '185°C', time: '195s', pressure: 'Light-Medium', profile: 'glass', tip: 'Check cold pressure first—never force heavy clamp pressure on thick crystal.' },
  { id: 'glass_bar', group: 'glass', name: 'Panoramic Crystal Bar (20×8cm)', w: 200, h: 80, bleed: 5, safe: 10, shape: 'rect', type3d: 'glass', mirror: false, temp: '185°C', time: '210s', pressure: 'Light-Medium', profile: 'glass', tip: 'Ideal for 3-dog side-by-side portraits and name plaques.' },
  { id: 'acrylic_150_100', group: 'glass', name: 'Acrylic Photo Block (15×10cm)', w: 150, h: 100, bleed: 4, safe: 10, shape: 'rect', type3d: 'glass', mirror: false, temp: '175°C', time: '120s', pressure: 'Light', profile: 'glass', tip: 'Peel protective film off BOTH sides; cool flat under heavy book so acrylic stays flat.' },

  // Rock Photo Slates
  { id: 'slate_150_200', group: 'slates', name: 'Rock Slate Landscape (20×15cm)', w: 200, h: 150, bleed: 8, safe: 18, shape: 'rect', type3d: 'slate', mirror: true, temp: '195°C', time: '420s', pressure: 'Medium', profile: 'slate', tip: 'Keep text & faces 18mm inside raw chiseled edges; press with thick silicone pad.' },
  { id: 'slate_300_200', group: 'slates', name: 'Rock Slate Large (30×20cm)', w: 300, h: 200, bleed: 8, safe: 20, shape: 'rect', type3d: 'slate', mirror: true, temp: '195°C', time: '480s', pressure: 'Medium', profile: 'slate', tip: 'Pre-press slate 30s to drive out moisture before taping transfer.' },
  { id: 'slate_150_sq', group: 'slates', name: 'Square Rock Slate (15×15cm)', w: 150, h: 150, bleed: 7, safe: 16, shape: 'rect', type3d: 'slate', mirror: true, temp: '195°C', time: '400s', pressure: 'Medium', profile: 'slate', tip: 'Place slate face-down on transfer, wrap overhang & press through silicone mat.' },
  { id: 'slate_200_sq', group: 'slates', name: 'Square Rock Slate Large (20×20cm)', w: 200, h: 200, bleed: 8, safe: 18, shape: 'rect', type3d: 'slate', mirror: true, temp: '195°C', time: '450s', pressure: 'Medium', profile: 'slate', tip: 'Wear heat gloves when peeling—stone holds intense heat.' },
  { id: 'slate_heart', group: 'slates', name: 'Heart Rock Slate (15×15cm)', w: 150, h: 150, bleed: 7, safe: 18, shape: 'heart', type3d: 'slate', mirror: true, temp: '195°C', time: '400s', pressure: 'Medium', profile: 'slate', tip: 'Watch the top V-notch of the heart when positioning portraits.' },
  { id: 'slate_arch', group: 'slates', name: 'Arch Plaque Rock Slate (15×20cm)', w: 150, h: 200, bleed: 7, safe: 18, shape: 'arch', type3d: 'slate', mirror: true, temp: '195°C', time: '420s', pressure: 'Medium', profile: 'slate', tip: 'Popular memorial shape—centre main portrait inside upper arch.' },

  // Coasters & Placemats
  { id: 'coaster_sq', group: 'coasters', name: 'Square MDF/Unisub Coaster (9×9cm)', w: 90, h: 90, bleed: 4, safe: 6, shape: 'rounded', type3d: 'coaster', mirror: true, temp: '190°C', time: '60s', pressure: 'Medium', profile: 'mug', tip: 'Check for clear plastic film on white gloss side before pressing!' },
  { id: 'coaster_rnd', group: 'coasters', name: 'Round Gloss Coaster (9.5cm)', w: 95, h: 95, bleed: 4, safe: 7, shape: 'circle', type3d: 'coaster', mirror: true, temp: '190°C', time: '60s', pressure: 'Medium', profile: 'mug', tip: 'Great with curved top/bottom arched text!' },
  { id: 'coaster_heart', group: 'coasters', name: 'Heart Coaster (10×10cm)', w: 100, h: 100, bleed: 4, safe: 8, shape: 'heart', type3d: 'coaster', mirror: true, temp: '190°C', time: '60s', pressure: 'Medium', profile: 'mug', tip: 'Peel warm and wipe edges cleanly.' },
  { id: 'placemat_mdf', group: 'coasters', name: 'Hardboard Placemat (29×21.5cm)', w: 290, h: 215, bleed: 5, safe: 10, shape: 'rounded', type3d: 'coaster', mirror: true, temp: '190°C', time: '75s', pressure: 'Medium', profile: 'mug', tip: 'Cool flat under weight immediately after pressing so MDF never bows.' },
  { id: 'chop_glass', group: 'coasters', name: 'Chinchilla Glass Worktop Saver', w: 285, h: 200, bleed: 5, safe: 10, shape: 'rounded', type3d: 'glass', mirror: false, temp: '190°C', time: '210s', pressure: 'Medium', profile: 'glass', tip: 'Viewed through textured front glass—DO NOT mirror! Stick rubber feet on after cooling.' },

  // Metal & Aluminium Panels
  { id: 'metal_a4', group: 'metal', name: 'A4 Chromaluxe Metal Panel', w: 297, h: 210, bleed: 4, safe: 8, shape: 'rect', type3d: 'metal', mirror: true, temp: '190°C', time: '60s', pressure: 'Medium', profile: 'mug', tip: 'Always peel clear/blue protective film off aluminium first!' },
  { id: 'metal_a5', group: 'metal', name: 'A5 Aluminium Photo Panel', w: 210, h: 148, bleed: 4, safe: 8, shape: 'rect', type3d: 'metal', mirror: true, temp: '190°C', time: '60s', pressure: 'Medium', profile: 'mug', tip: 'Paper on top, metal face-up so ink rises cleanly without pooling.' },
  { id: 'metal_8x10', group: 'metal', name: '8×10" Metal Frame Print', w: 254, h: 203, bleed: 4, safe: 10, shape: 'rect', type3d: 'metal', mirror: true, temp: '190°C', time: '60s', pressure: 'Medium', profile: 'mug', tip: 'Fits standard 8×10" wall frames without glass glare.' },
  { id: 'metal_bookmark', group: 'metal', name: 'Aluminium Bookmark / Spine Strip', w: 45, h: 150, bleed: 3, safe: 6, shape: 'rounded', type3d: 'keyring', mirror: true, temp: '190°C', time: '55s', pressure: 'Medium', profile: 'mug', tip: 'Use ±90° Spine Text Rotation for vertical bookmark lettering.' },

  // Apparel & T-Shirts (Front, Back & Both Sleeves)
  { id: 'tshirt_front', group: 'apparel', name: 'T-Shirt — Front Chest (20×28cm)', w: 200, h: 280, bleed: 0, safe: 5, shape: 'rect', type3d: 'tshirt', shirtZone: 'front', mirror: true, temp: '195°C', time: '50s', pressure: 'Medium', profile: 'fabric', tip: 'Lint-roll shirt first! Place top of print 3 fingers (7cm) below collar rib; put blowout paper inside.' },
  { id: 'tshirt_pocket', group: 'apparel', name: 'T-Shirt — Front Left Pocket (9.5×9.5cm)', w: 95, h: 95, bleed: 0, safe: 4, shape: 'rect', type3d: 'tshirt', shirtZone: 'pocket', mirror: true, temp: '195°C', time: '50s', pressure: 'Medium', profile: 'fabric', tip: 'Align centre with left collar seam & armpit line; tear transfer edges softly to prevent press box marks.' },
  { id: 'tshirt_back', group: 'apparel', name: 'T-Shirt — Full Back Print (25×32cm)', w: 250, h: 320, bleed: 0, safe: 6, shape: 'rect', type3d: 'tshirt', shirtZone: 'back', mirror: true, temp: '195°C', time: '50s', pressure: 'Medium', profile: 'fabric', tip: 'Start 8–10cm below back collar seam so print sits across shoulder blades cleanly.' },
  { id: 'tshirt_sleeve_l', group: 'apparel', name: 'T-Shirt — Left Sleeve Print (8.5×8.5cm)', w: 85, h: 85, bleed: 0, safe: 4, shape: 'rect', type3d: 'tshirt', shirtZone: 'left_sleeve', mirror: true, temp: '195°C', time: '45s', pressure: 'Medium', profile: 'fabric', tip: 'Insert pressing pillow inside left sleeve so seam creases do not show; place 25mm above hem.' },
  { id: 'tshirt_sleeve_r', group: 'apparel', name: 'T-Shirt — Right Sleeve Print (8.5×8.5cm)', w: 85, h: 85, bleed: 0, safe: 4, shape: 'rect', type3d: 'tshirt', shirtZone: 'right_sleeve', mirror: true, temp: '195°C', time: '45s', pressure: 'Medium', profile: 'fabric', tip: 'Insert pressing pillow inside right sleeve so shoulder/underarm seams stay off platen.' },
  { id: 'cushion_40', group: 'apparel', name: 'Cushion Cover Panel (40×40cm)', w: 400, h: 400, bleed: 5, safe: 18, shape: 'rect', type3d: 'cushion', mirror: true, temp: '195°C', time: '55s', pressure: 'Medium', profile: 'fabric', tip: 'Hang zip outside press platen so platen clamps flat across fabric.' },
  { id: 'totebag', group: 'apparel', name: 'Polyester Tote Bag (28×32cm)', w: 280, h: 320, bleed: 0, safe: 10, shape: 'rect', type3d: 'cushion', mirror: true, temp: '195°C', time: '50s', pressure: 'Medium', profile: 'fabric', tip: 'Keep handles off the heat platen.' },

  // Jigsaws, Books & Keyrings
  { id: 'notebook_wrap', group: 'gifts', name: 'A5 Hardback Notebook Full Wrap + Spine', w: 315, h: 215, bleed: 5, safe: 10, shape: 'rect', type3d: 'metal', mirror: true, temp: '185°C', time: '65s', pressure: 'Medium', profile: 'mug', tip: 'Centre 15mm strip is the spine—use +90° or -90° Text Rotation for vertical spine titles!' },
  { id: 'jigsaw_a4', group: 'gifts', name: 'A4 Sublimation Jigsaw (29.2×20.2cm)', w: 292, h: 202, bleed: 4, safe: 8, shape: 'rect', type3d: 'metal', mirror: true, temp: '190°C', time: '55s', pressure: 'Medium', profile: 'mug', tip: 'Tape puzzle onto backing card from behind so pieces don’t scatter on peel.' },
  { id: 'mousemat', group: 'gifts', name: 'Fabric Rubber Mousemat (23.5×19.6cm)', w: 235, h: 196, bleed: 4, safe: 8, shape: 'rounded', type3d: 'coaster', mirror: true, temp: '190°C', time: '50s', pressure: 'Medium', profile: 'fabric', tip: 'Pre-press 5 seconds to release rubber moisture.' },
  { id: 'keyring_rect', group: 'gifts', name: 'MDF / Metal Keyring Rect (6×4cm)', w: 60, h: 40, bleed: 3, safe: 5, shape: 'rounded', type3d: 'keyring', mirror: true, temp: '190°C', time: '55s', pressure: 'Medium', profile: 'mug', tip: 'Peel protective film off both sides if double-sided!' },
  { id: 'keyring_rnd', group: 'gifts', name: 'Round Keyring / Bauble (5×5cm)', w: 50, h: 50, bleed: 3, safe: 6, shape: 'circle', type3d: 'keyring', mirror: true, temp: '190°C', time: '55s', pressure: 'Medium', profile: 'mug', tip: 'Leave top 7mm safe from jump-ring hole.' },
  { id: 'keyring_heart', group: 'gifts', name: 'Heart Keyring (5.5×5.5cm)', w: 55, h: 55, bleed: 3, safe: 6, shape: 'heart', type3d: 'keyring', mirror: true, temp: '190°C', time: '55s', pressure: 'Medium', profile: 'mug', tip: 'Gang 6–8 copies on one A4 sheet in Step 2 to save paper.' }
];
