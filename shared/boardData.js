export const TILE_TYPES = {
  START: 'start',
  NORMAL: 'normal',
  MINIGAME: 'minigame',
  RETREAT: 'retreat',
  BOOST: 'boost',
  DOUBLE_DICE: 'double_dice',
  GOLD_DICE: 'gold_dice',
  GATE: 'gate',
  CHAOS: 'chaos',
  SUMMIT: 'summit',
};

export const MINIGAME_META = {
  what_would: { label: '¿Qué haría?', color: '#2563eb', emissive: '#1d4ed8', icon: '🤔' },
  spicy: { label: 'Modo Spicy', color: '#e11d48', emissive: '#be123c', icon: '🌶️' },
  trivia: { label: 'Info General', color: '#10b981', emissive: '#059669', icon: '🧠' },
  majority: { label: 'La Mayoría', color: '#9333ea', emissive: '#7e22ce', icon: '👥' },
};

export const TILE_META = {
  start: { label: 'Salida', color: '#64748b', emissive: '#334155' },
  normal: { label: 'Casilla', color: '#38bdf8', emissive: '#0284c7' },
  minigame: { label: 'Minijuego', color: '#10b981', emissive: '#059669' },
  retreat: { label: 'Trampa', color: '#dc2626', emissive: '#b91c1c' },
  boost: { label: 'Atajo', color: '#eab308', emissive: '#ca8a04' },
  double_dice: { label: 'Doble Dado', color: '#f97316', emissive: '#c2410c' },
  gold_dice: { label: 'Dado Dorado', color: '#d97706', emissive: '#b45309' },
  gate: { label: 'Puente', color: '#78350f', emissive: '#451a03' },
  chaos: { label: 'Caos', color: '#ec4899', emissive: '#be185d' },
  summit: { label: 'La Cumbre', color: '#f59e0b', emissive: '#d97706' },
};

export const SHOP_ITEMS = [
  {
    id: 'push_back_2',
    name: 'Empujón -2',
    cost: 100,
    target: 'other',
    delta: -2,
    desc: 'Hace retroceder 2 casillas al rival antes de su tiro.',
  },
  {
    id: 'curse_dice',
    name: 'Dado Maldito (1-3)',
    cost: 150,
    target: 'other',
    desc: 'El rival solo podrá sacar 1, 2 o 3 en su próximo turno.',
  },
  {
    id: 'push_back_4',
    name: 'Patada -4',
    cost: 200,
    target: 'other',
    delta: -4,
    desc: 'Echa 4 casillas atrás al rival antes de que tire.',
  },
  {
    id: 'buy_gold_dice',
    name: 'Dado Dorado (4-6)',
    cost: 180,
    target: 'self',
    desc: 'Te garantiza sacar 4, 5 o 6 en tu próximo turno.',
  },
  {
    id: 'buy_double_dice',
    name: 'Doble Dado (2x)',
    cost: 180,
    target: 'self',
    desc: 'Tiras 2 dados a la vez (hasta 12) — clave para cruzar el Muro 10+.',
  },
];

export const PLAYER_COLORS = [
  { id: 'coral', name: 'Coral', hex: '#ff4d6d' },
  { id: 'sky', name: 'Cielo', hex: '#00a8ff' },
  { id: 'gold', name: 'Oro', hex: '#ffb703' },
  { id: 'emerald', name: 'Esmeralda', hex: '#2ec4b6' },
  { id: 'violet', name: 'Violeta', hex: '#9b5de5' },
  { id: 'orange', name: 'Naranja', hex: '#fb5607' },
  { id: 'pink', name: 'Rosa', hex: '#f15bb5' },
  { id: 'lime', name: 'Lima', hex: '#70e000' },
];

// 40 custom hand-placed tiles on mapa.glb — action-packed party board!
// Bridge 1 (tile 10) = 4+, Bridge 2 (tile 19) = 6, Bridge 3 (tile 32) = 2+
// Tile 17 = Savage -10 trap! Tile 27 = Canyon -8 trap!
const RAW_TILES = [
  { pos: [-0.37, 2.04, 7.47], rot: [0, 35, 0], type: 'start', value: 0, radius: 0.56 },                                   // 1
  { pos: [0.73, 2.04, 6.86], rot: [0, 0, 0], type: 'minigame', minigameType: 'what_would', value: 0, radius: 0.24 },      // 2
  { pos: [1.63, 2.09, 6.32], rot: [0, 0, 0], type: 'minigame', minigameType: 'trivia', value: 0, radius: 0.24 },          // 3
  { pos: [2.71, 2.08, 6.11], rot: [0, 0, 0], type: 'normal', value: 0, radius: 0.24 },                                    // 4
  { pos: [3.89, 2.09, 5.33], rot: [0, 87, 0], type: 'boost', value: 2, radius: 0.24 },                                    // 5
  { pos: [3.85, 2.09, 4.07], rot: [-180, 54, -180], type: 'minigame', minigameType: 'spicy', value: 0, radius: 0.24 },    // 6
  { pos: [2.72, 2.09, 3.82], rot: [-180, 10, -180], type: 'chaos', value: 0, radius: 0.24 },                              // 7
  { pos: [1.58, 2.14, 3.88], rot: [-180, 23, -180], type: 'minigame', minigameType: 'majority', value: 0, radius: 0.24 }, // 8
  { pos: [0.44, 2.15, 3.25], rot: [-180, -11, -180], type: 'retreat', value: -2, radius: 0.24 },                          // 9
  { pos: [-1.13, 2.24, 3.36], rot: [-180, 2, -180], type: 'gate', value: 4, radius: 0.28 },                               // 10 (Puente 1: 4+)
  { pos: [-2.65, 2.04, 3.21], rot: [-180, 37, -180], type: 'minigame', minigameType: 'what_would', value: 0, radius: 0.24 }, // 11
  { pos: [-3.58, 2.09, 2.62], rot: [-180, 18, -180], type: 'double_dice', value: 0, radius: 0.24 },                         // 12 (2x Dado!)
  { pos: [-4.74, 2.13, 2.41], rot: [-180, 32, -180], type: 'minigame', minigameType: 'spicy', value: 0, radius: 0.24 },     // 13 (Spicy!)
  { pos: [-5.05, 2.29, 1.44], rot: [0, 39, 0], type: 'normal', value: 0, radius: 0.24 },                                    // 14 (Normal)
  { pos: [-4.16, 2.41, 1.33], rot: [0, 0, 0], type: 'minigame', minigameType: 'trivia', value: 0, radius: 0.24 },           // 15
  { pos: [-3.25, 2.56, 1.29], rot: [0, 32, 0], type: 'chaos', value: 0, radius: 0.24 },                                     // 16 (Caos ?)
  { pos: [-3.79, 2.6, 0.19], rot: [0, 0, 0], type: 'retreat', value: -5, radius: 0.44 },                                    // 17 (Trampa -5!)
  { pos: [-2.76, 3.07, -0.04], rot: [11, 2, 30], type: 'minigame', minigameType: 'majority', value: 0, radius: 0.24 },    // 18
  { pos: [-1.85, 3.3, 0.23], rot: [0, 43, 0], type: 'gate', value: 6, radius: 0.28 },                                     // 19 (Puente 2: 6!)
  { pos: [-1.6, 4.49, -1.6], rot: [0, 0, 0], type: 'minigame', minigameType: 'what_would', value: 0, radius: 0.24 },      // 20
  { pos: [-0.86, 4.48, -1.45], rot: [0, 0, 0], type: 'minigame', minigameType: 'spicy', value: 0, radius: 0.24 },         // 21
  { pos: [-0.15, 4.65, -1.35], rot: [0, 0, 0], type: 'boost', value: 2, radius: 0.24 },                                   // 22
  { pos: [0.59, 4.65, -1.31], rot: [0, 0, 0], type: 'retreat', value: -3, radius: 0.24 },                                 // 23
  { pos: [1.46, 4.54, -0.96], rot: [0, 0, 0], type: 'double_dice', value: 0, radius: 0.24 },                              // 24
  { pos: [2.28, 4.55, -0.93], rot: [0, 0, 0], type: 'minigame', minigameType: 'trivia', value: 0, radius: 0.24 },         // 25
  { pos: [2.94, 4.54, -1.43], rot: [0, 35, 0], type: 'chaos', value: 0, radius: 0.24 },                                   // 26
  { pos: [2.56, 5.74, -2.8], rot: [-180, 64, -180], type: 'retreat', value: -8, radius: 0.36 },                           // 27 (CAÑÓN -8!)
  { pos: [1.67, 5.81, -2.57], rot: [-180, 57, -180], type: 'minigame', minigameType: 'majority', value: 0, radius: 0.24 }, // 28
  { pos: [0.83, 5.84, -2.52], rot: [-180, 61, -180], type: 'minigame', minigameType: 'what_would', value: 0, radius: 0.24 }, // 29
  { pos: [-0.02, 5.82, -2.62], rot: [-180, 79, -180], type: 'chaos', value: 0, radius: 0.24 },                            // 30
  { pos: [-0.65, 5.82, -3.28], rot: [-180, 72, -180], type: 'minigame', minigameType: 'spicy', value: 0, radius: 0.24 },  // 31
  { pos: [-0.34, 7.04, -4.84], rot: [-180, 84, -180], type: 'minigame', minigameType: 'what_would', value: 0, radius: 0.24 }, // 32 (Igual que la 29!)
  { pos: [0.39, 7.09, -4.16], rot: [0, 73, 0], type: 'minigame', minigameType: 'trivia', value: 0, radius: 0.24 },           // 33
  { pos: [1.41, 7.2, -4.07], rot: [0, 75, 0], type: 'gate', value: 10, radius: 0.36 },                                       // 34 (Muro 10+! Requiere Doble Dado 2x)
  { pos: [0.79, 7.21, -4.77], rot: [0, 58, 0], type: 'chaos', value: 0, radius: 0.24 },                                   // 35
  { pos: [0.37, 7.25, -5.4], rot: [-180, 77, -180], type: 'minigame', minigameType: 'majority', value: 0, radius: 0.24 }, // 36
  { pos: [0.48, 7.93, -5.96], rot: [0, 73, 0], type: 'minigame', minigameType: 'spicy', value: 0, radius: 0.24 },         // 37
  { pos: [-0.17, 8.04, -6.31], rot: [-180, 84, -180], type: 'retreat', value: -4, radius: 0.24 },                         // 38
  { pos: [0.11, 8.26, -6.91], rot: [0, 70, 0], type: 'normal', value: 0, radius: 0.24 },                                  // 39
  { pos: [0.64, 8.45, -7.71], rot: [-180, 88, -180], type: 'summit', value: 0, radius: 0.44 },    // 40 (META)
];

export const BOARD_TILES = RAW_TILES.map((t, i) => ({
  index: i,
  number: i + 1,
  ...t,
}));

export const GATE_INDICES = BOARD_TILES.filter((t) => t.type === 'gate').map((t) => t.index);
export const TOTAL_TILES = BOARD_TILES.length;
