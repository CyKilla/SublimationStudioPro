window.SUBLIMATION_CATEGORIES = [
  { id: 'glass', title: 'Glass Blocks', icon: '💎', desc: 'Crystal & bevelled photo blocks' },
  { id: 'drinkware', title: 'Mugs & Drinkware', icon: '☕', desc: '11oz, 15oz, Durham & 20oz tumblers' },
  { id: 'coasters-slates', title: 'Coasters & Slates', icon: '🪨', desc: 'Chiselled rock slates & coasters' },
  { id: 'apparel', title: 'T-Shirts & Fabric', icon: '👕', desc: 'Adult, youth, cushions & tote bags' },
  { id: 'metal-gifts', title: 'Metal & Photo Gifts', icon: '🖼️', desc: 'Chromaluxe panels, jigsaws & keyrings' },
  { id: 'custom', title: 'Custom Blank', icon: '📏', desc: 'Enter any width, height & bleed in mm' }
];

window.SUBLIMATION_PRESETS = [
  // GLASS BLOCKS
  {
    id: 'glass-150x100',
    category: 'glass',
    name: 'Glass Block — Small Landscape (150 × 100 mm)',
    widthMm: 150, heightMm: 100, bleedMm: 5, safeMm: 12, shape: 'rect',
    mirror: false, colorPreset: 'glass',
    tempC: 185, timeSec: 210, pressure: 'Light–Medium',
    tip: 'Back-coated crystal viewed through front: DO NOT mirror. Press paper-side up with a thin silicone pad and peel cleanly.'
  },
  {
    id: 'glass-180x130',
    category: 'glass',
    name: 'Glass Block — Medium Landscape (180 × 130 mm)',
    widthMm: 180, heightMm: 130, bleedMm: 5, safeMm: 14, shape: 'rect',
    mirror: false, colorPreset: 'glass',
    tempC: 185, timeSec: 225, pressure: 'Light–Medium',
    tip: 'Keep ears, faces and text inside the 14 mm green safe zone so front glass bevels do not slice through subjects.'
  },
  {
    id: 'glass-200x150',
    category: 'glass',
    name: 'Glass Block — Large Landscape (200 × 150 mm)',
    widthMm: 200, heightMm: 150, bleedMm: 5, safeMm: 15, shape: 'rect',
    mirror: false, colorPreset: 'glass',
    tempC: 185, timeSec: 240, pressure: 'Light–Medium',
    tip: 'Pre-dry transfer paper for 20s to prevent moisture banding. Cool hot glass on a cork mat or warm towel, never cold stone.'
  },
  {
    id: 'glass-100x100',
    category: 'glass',
    name: 'Glass Block — Square (100 × 100 mm)',
    widthMm: 100, heightMm: 100, bleedMm: 5, safeMm: 12, shape: 'rect',
    mirror: false, colorPreset: 'glass',
    tempC: 185, timeSec: 195, pressure: 'Light–Medium',
    tip: 'Scratch-test a tiny corner on the back: ink always faces the polymer coating.'
  },

  // DRINKWARE
  {
    id: 'mug-11oz-wrap',
    category: 'drinkware',
    name: '11 oz Standard Mug — Full Wrap (210 × 90 mm)',
    widthMm: 210, heightMm: 90, bleedMm: 2, safeMm: 6, shape: 'rect',
    mirror: true, colorPreset: 'mug',
    tempC: 190, timeSec: 180, pressure: 'Medium–Firm',
    tip: 'Mirror ON. Keep key details 6 mm inside top/bottom rims for clean platen contact.'
  },
  {
    id: 'mug-15oz-wrap',
    category: 'drinkware',
    name: '15 oz Large El Grande Mug — Wrap (215 × 105 mm)',
    widthMm: 215, heightMm: 105, bleedMm: 2, safeMm: 7, shape: 'rect',
    mirror: true, colorPreset: 'mug',
    tempC: 190, timeSec: 195, pressure: 'Medium–Firm',
    tip: 'Mirror ON. Use full-height mug element and dunk or fan-cool promptly to stop ghosting on dark coats.'
  },
  {
    id: 'tumbler-20oz',
    category: 'drinkware',
    name: '20 oz Skinny Straight Tumbler (238 × 208 mm)',
    widthMm: 238, heightMm: 208, bleedMm: 3, safeMm: 8, shape: 'rect',
    mirror: true, colorPreset: 'mug',
    tempC: 185, timeSec: 60, pressure: 'Medium (Roll 180° + 60s)',
    tip: 'Tape vertical seam tightly with heat tape so overlap does not trap air.'
  },

  // COASTERS & SLATES
  {
    id: 'coaster-square-95',
    category: 'coasters-slates',
    name: 'Unisub / MDF Square Coaster (95 × 95 mm)',
    widthMm: 95, heightMm: 95, bleedMm: 4, safeMm: 6, shape: 'rect',
    mirror: true, colorPreset: 'mug',
    tempC: 190, timeSec: 60, pressure: 'Medium',
    tip: 'Always peel clear protective plastic film off gloss coasters before pressing!'
  },
  {
    id: 'coaster-round-95',
    category: 'coasters-slates',
    name: 'Round Coaster (95 mm Diameter)',
    widthMm: 95, heightMm: 95, bleedMm: 4, safeMm: 7, shape: 'circle',
    mirror: true, colorPreset: 'mug',
    tempC: 190, timeSec: 60, pressure: 'Medium',
    tip: 'Circular guide shows exact round rim. Use 4-copy print option to gang 4 coasters onto one A4 sheet.'
  },
  {
    id: 'slate-200x150',
    category: 'coasters-slates',
    name: 'Rect Rock Photo Slate — Medium (190 × 140 mm)',
    widthMm: 190, heightMm: 140, bleedMm: 8, safeMm: 18, shape: 'rect',
    mirror: true, colorPreset: 'slate',
    tempC: 195, timeSec: 420, pressure: 'Medium (With Silicone Mat)',
    tip: 'Slates have raw chiselled edges—keep faces and text inside the 18 mm green safe zone and press through a silicone pad.'
  },
  {
    id: 'slate-300x200',
    category: 'coasters-slates',
    name: 'Rect Rock Photo Slate — Large (290 × 190 mm)',
    widthMm: 290, heightMm: 190, bleedMm: 8, safeMm: 20, shape: 'rect',
    mirror: true, colorPreset: 'slate',
    tempC: 195, timeSec: 450, pressure: 'Medium (With Silicone Mat)',
    tip: 'Pre-warm slate face-down for 30s to drive out dampness before taping your transfer.'
  },

  // T-SHIRTS & FABRIC
  {
    id: 'tshirt-a4-land',
    category: 'apparel',
    name: 'Adult T-Shirt — Chest Landscape (280 × 200 mm)',
    widthMm: 280, heightMm: 200, bleedMm: 0, safeMm: 10, shape: 'rect',
    mirror: true, colorPreset: 'fabric',
    tempC: 195, timeSec: 50, pressure: 'Medium',
    tip: 'Lint-roll polyester shirt first, pre-press 5 sec to remove moisture, and tear/feather paper edges to avoid press lines.'
  },
  {
    id: 'tshirt-pocket',
    category: 'apparel',
    name: 'Left Chest / Pocket Logo (95 × 95 mm)',
    widthMm: 95, heightMm: 95, bleedMm: 0, safeMm: 5, shape: 'rect',
    mirror: true, colorPreset: 'fabric',
    tempC: 195, timeSec: 50, pressure: 'Medium',
    tip: 'Slide a pressing pillow or card inside the shirt so collar/seams do not reduce platen pressure.'
  },
  {
    id: 'cushion-400',
    category: 'apparel',
    name: 'Cushion Cover — Centre Print (280 × 280 mm)',
    widthMm: 280, heightMm: 280, bleedMm: 0, safeMm: 12, shape: 'rect',
    mirror: true, colorPreset: 'fabric',
    tempC: 195, timeSec: 55, pressure: 'Medium',
    tip: 'Keep zip hanging outside the heat platen and slip blowout paper inside the cover.'
  },

  // METAL & PHOTO GIFTS
  {
    id: 'metal-a5',
    category: 'metal-gifts',
    name: 'Aluminium Photo Panel — A5 (210 × 148 mm)',
    widthMm: 210, heightMm: 148, bleedMm: 4, safeMm: 8, shape: 'rect',
    mirror: true, colorPreset: 'mug',
    tempC: 190, timeSec: 65, pressure: 'Medium',
    tip: 'Peel clear protective film off the white gloss aluminium face first! Lay metal onto transfer paper.'
  },
  {
    id: 'metal-a4',
    category: 'metal-gifts',
    name: 'Aluminium Photo Panel — A4 (297 × 210 mm)',
    widthMm: 297, heightMm: 210, bleedMm: 4, safeMm: 10, shape: 'rect',
    mirror: true, colorPreset: 'mug',
    tempC: 190, timeSec: 70, pressure: 'Medium',
    tip: 'Requires A3+ printer for full bleed, or set bleed to 0 mm for borderless A4.'
  },
  {
    id: 'jigsaw-a4',
    category: 'metal-gifts',
    name: 'Sublimation Jigsaw Puzzle — A4 (290 × 200 mm)',
    widthMm: 290, heightMm: 200, bleedMm: 4, safeMm: 10, shape: 'rect',
    mirror: true, colorPreset: 'mug',
    tempC: 190, timeSec: 55, pressure: 'Medium',
    tip: 'Pre-press puzzle for 5s on a flat surface so cardboard moisture escapes first.'
  },
  {
    id: 'keyring-rect',
    category: 'metal-gifts',
    name: 'MDF / Polymer Keyring Insert (55 × 38 mm)',
    widthMm: 55, heightMm: 38, bleedMm: 3, safeMm: 5, shape: 'rect',
    mirror: true, colorPreset: 'mug',
    tempC: 190, timeSec: 55, pressure: 'Medium',
    tip: 'Remove protective plastic film on BOTH sides if printing double-sided.'
  },

  // CUSTOM
  {
    id: 'custom',
    category: 'custom',
    name: 'Custom Blank — Enter Any mm Size',
    widthMm: 150, heightMm: 100, bleedMm: 5, safeMm: 10, shape: 'rect',
    mirror: true, colorPreset: 'neutral',
    tempC: 190, timeSec: 60, pressure: 'Medium',
    tip: 'Measure your blank flat with a ruler, add 4–5 mm bleed per side, and verify whether you view through the front or directly on the coating.'
  }
];

window.COLOUR_PRESETS = {
  glass:   { sat: 26, vib: 24, shad: 24, high: -12, con: 12, bri: 4, warm: 8, sharp: 22 },
  mug:     { sat: 16, vib: 15, shad: 12, high: -6,  con: 10, bri: 2, warm: 4, sharp: 18 },
  slate:   { sat: 22, vib: 20, shad: 26, high: -10, con: 15, bri: 5, warm: 6, sharp: 25 },
  fabric:  { sat: 20, vib: 18, shad: 10, high: -5,  con: 12, bri: 3, warm: 4, sharp: 14 },
  neutral: { sat: 0,  vib: 0,  shad: 0,  high: 0,   con: 0,  bri: 0, warm: 0, sharp: 0 }
};
