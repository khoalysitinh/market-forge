// Bố cục và các hình vẽ 2D (rừng thông, cây hoa) của nền núi ở trang chủ.
// Hệ tọa độ cảnh: x từ 0 đến aspect, y từ 0 (đáy) đến 1 (đỉnh).

export type Point3 = [number, number, number];
type Random = () => number;
type Curve = (x: number) => number;

export interface MountainRange {
  crest: Float32Array;
  /** Bề rộng dải núi, tính theo chiều cao cảnh. */
  wide: number;
}

export interface SceneLayout {
  candleCount: number;
  candles: Float32Array;
  ranges: [Point3, Point3, Point3];
  ridges: Curve[];
  bank: Curve;
  band: number;
  tree: Point3;
  sun: Point3;
  isTall: boolean;
}

export const WATER_LINE = 0.205;
export const MARGIN = 0.1;

export const clamp = (x: number, min = 0, max = 1) => Math.max(min, Math.min(max, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (from: number, to: number, x: number) => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};

const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
const noise = (x: number) => {
  const i = Math.floor(x);
  return mix(hash(i), hash(i + 1), smoothstep(0, 1, x - i));
};
const fbm = (x: number) =>
  noise(x) * 0.53 + noise(x * 2.1 + 9) * 0.27 + noise(x * 4.3 + 31) * 0.13 + noise(x * 9 + 71) * 0.07;

/** Số ngẫu nhiên có seed: cảnh luôn giống nhau giữa các lần tải. */
function createRandom(seed: number): Random {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Đường sống núi: đọc từ dữ liệu dựng sẵn, soi gương ở hai mép (khớp MIRRORED_REPEAT). */
function crestCurve(range: MountainRange, aspect: number, [scale, offset, lift]: Point3): Curve {
  const last = range.crest.length - 1;
  return (x) => {
    let u = ((x - aspect / 2) / (scale * range.wide) + offset) % 2;
    if (u < 0) u += 2;
    if (u > 1) u = 2 - u;
    const position = u * last;
    const i = Math.min(last - 1, Math.floor(position));
    return WATER_LINE + lift + scale * mix(range.crest[i]!, range.crest[i + 1]!, position - i);
  };
}

/** Nến bám theo sống núi. Mỗi nến: mở, đóng, đỉnh bóng, đáy bóng. Chỉ để trang trí. */
function buildCandles(price: number[]): Float32Array {
  const candles = new Float32Array(price.length * 4);
  price.forEach((close, i) => {
    const open = price[Math.max(0, i - 1)]!;
    const middle = (open + close) / 2 + 0.03;
    const half = Math.max(0.0055, Math.abs(close - open) * 0.8) * (close >= open ? 1 : -1);
    const [a, b] = [middle - half, middle + half];
    candles.set([a, b, Math.max(a, b) + 0.004 + hash(i) * 0.016, Math.min(a, b) - 0.003 - hash(i + 5) * 0.01], i * 4);
  });
  return candles;
}

/** @param titleEnd đáy tiêu đề, tính từ trên xuống theo tỉ lệ chiều cao. */
export function computeLayout(
  width: number,
  aspect: number,
  titleEnd: number,
  main: MountainRange,
  far: MountainRange,
): SceneLayout {
  const isTall = aspect < 1.15;
  const isPhone = width < 560;
  // Màn hình dọc cần khoảng trời để mặt trời mọc giữa tiêu đề và núi.
  const sky = !isTall ? 0.08 : aspect > 0.7 ? 0.15 : 0.24;
  const band = 1 - clamp(titleEnd + sky, isTall ? 0.47 : 0.5, 0.72);
  const scale = Math.max(0.8, (band - WATER_LINE + 0.03) / 0.348);
  const farScale = scale * 0.82;
  const backScale = farScale * 0.9;
  const ranges: SceneLayout["ranges"] = [
    [backScale, 0.36, band - 0.035 - WATER_LINE - 0.263 * backScale],
    [farScale, 0.71, band - 0.055 - WATER_LINE - 0.263 * farScale],
    [scale, 0.5, band - WATER_LINE - 0.348 * scale],
  ];
  const priceAt = crestCurve(main, aspect, ranges[2]);

  const candleCount = Math.round(clamp(width / 15.5, 30, 104));
  const price = Array.from({ length: candleCount + 32 }, (_, i) => {
    const x = ((i - 15.5) * aspect) / candleCount;
    const w = (aspect / candleCount) * 0.3;
    return (priceAt(x - w) + priceAt(x) + priceAt(x + w)) / 3;
  });

  const rightBank = isPhone ? 0.27 : 0.215;
  const bank: Curve = (x) => {
    const u = x / aspect;
    const left = 0.25 * (1 - smoothstep(0.1, isTall ? 0.92 : 0.5, u));
    const right = rightBank * smoothstep(isPhone ? 0.42 : 0.6, 0.84, u);
    const middle = 1 - smoothstep(0.4, 0.5, u) * (1 - smoothstep(0.56, 0.66, u));
    const bumps = (fbm(x * 3.4 + 80) - 0.5) * 0.075 + (fbm(x * 11 + 20) - 0.5) * 0.022;
    const channel = 0.06 * smoothstep(0.36, 0.5, u) * (1 - smoothstep(0.6, 0.7, u));
    return Math.max(left, right) - 0.03 + bumps * middle - channel;
  };

  const treeX = aspect * (isTall ? 0.84 : 0.885);
  const treeY = bank(treeX) - 0.035;
  const treeTop = isTall ? band + 0.005 : 1 - titleEnd - 0.015;
  const treeSize = Math.min(treeTop - treeY, isTall ? 0.3 : 0.4, aspect * 0.5) * (isPhone ? 0.92 : 1);
  const sun: Point3 = isTall ? [0.73 * aspect, 0.2, 1 - titleEnd - 0.1] : [0.945 * aspect, 0.33, 0.79];

  return {
    candleCount,
    candles: buildCandles(price),
    ranges,
    ridges: [crestCurve(far, aspect, ranges[0]), crestCurve(far, aspect, ranges[1]), () => 0, priceAt, bank],
    bank,
    band,
    tree: [treeX, treeY, treeSize],
    sun,
    isTall,
  };
}

/** Một cây thông. Kênh đỏ là phần bắt sáng, shader sẽ phối màu. */
function drawPine(g: CanvasRenderingContext2D, x: number, y: number, size: number, random: Random, light: number) {
  const red = (value: number) => `rgb(${Math.floor(value)},0,0)`;
  g.fillStyle = red(light * 40);
  g.fillRect(x - size * 0.012, y - size * 0.9, size * 0.024, size * 0.92);
  const tiers = Math.max(7, Math.min(24, Math.floor(size / 5)));
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const top = y - size + t * size * 0.9;
    const reach = size * (0.012 + 0.19 * Math.pow(t, 0.85));
    for (const side of [-1, 1]) {
      const l = reach * (0.65 + random() * 0.55);
      const lit = (side > 0 ? 0.45 + random() * 0.55 : 0.06 + random() * 0.2) * light * (1 - t * 0.35);
      g.fillStyle = red(lit * 255);
      g.beginPath();
      g.moveTo(x - side * size * 0.01, top - size * 0.025);
      g.quadraticCurveTo(x + side * l * 0.45, top + l * 0.1, x + side * l, top + l * 0.42 + size * 0.012);
      g.quadraticCurveTo(x + side * l * 0.5, top + l * 0.4 + size * 0.02, x - side * size * 0.01, top + size * 0.07);
      g.fill();
    }
  }
}

function drawGrass(g: CanvasRenderingContext2D, bank: Curve, span: number, h: number) {
  const random = createRandom(31);
  g.fillStyle = "rgb(30,0,0)";
  g.beginPath();
  g.moveTo(0, h);
  for (let x = 0; x <= g.canvas.width; x += 3) g.lineTo(x, (1 - bank(x / h - MARGIN)) * h);
  g.lineTo(g.canvas.width, h);
  g.fill();

  g.globalAlpha = 0.7;
  for (let i = 0; i < 34000 * span; i++) {
    const x = random() * span - MARGIN;
    const top = bank(x);
    if (top < 0) continue;
    const depth = Math.pow(random(), 1.5);
    const y = top - depth * top;
    const slope = (bank(x - 0.01) - bank(x + 0.01)) * 12;
    const patch = (fbm(x * 5 + y * 11 + 9) - 0.5) * 1.5;
    const light = clamp(0.4 + slope * 0.22 + (1 - depth) * 0.3 + patch + (random() - 0.5) * 0.16, 0.05, 0.98);
    const blade = h * (0.004 + random() * 0.006) * (0.6 + depth);
    const [px, py] = [(x + MARGIN) * h, (1 - y) * h];
    g.strokeStyle = `rgb(${Math.floor(light * 255)},0,0)`;
    g.lineWidth = 0.8 + depth * 0.7;
    g.beginPath();
    g.moveTo(px, py + 2);
    g.quadraticCurveTo(px + (random() - 0.5) * blade * 0.5, py - blade * 0.6, px + (random() - 0.35) * blade, py - blade);
    g.stroke();
  }
  g.globalAlpha = 1;
}

function createSheet(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D is not available");
  return context;
}

/** Ba lớp: hàng thông bên kia hồ, bờ gần (cỏ + thông), cây hoa. */
export function drawWoods(layout: SceneLayout, aspect: number, w: number, h: number): HTMLCanvasElement[] {
  const far = createSheet(w, h);
  const near = createSheet(w, h);
  const tree = createSheet(w, h);
  const { bank, isTall } = layout;
  const [treeX, treeY, treeSize] = layout.tree;
  const span = aspect + 2 * MARGIN;
  const toX = (x: number) => (x + MARGIN) * h;
  const toY = (y: number) => (1 - y) * h;

  let random = createRandom(4);
  for (let i = 0; i < 210 * span; i++) {
    const x = random() * span - MARGIN;
    const density = 0.25 + 0.75 * fbm(x * 3 + 5) + Math.pow(Math.abs((x / aspect) * 2 - 1), 2) * 0.3;
    if (random() > density * density) continue;
    const y = toY(WATER_LINE + 0.001 + random() * 0.007);
    drawPine(far, toX(x), y, h * (0.018 + random() * 0.028) * (0.6 + density * 0.6), random, 0.7);
  }

  drawGrass(near, bank, span, h);
  random = createRandom(12);
  const pines: Point3[] = [];
  for (let i = 0; i < 230 * span; i++) {
    const x = random() * span - MARGIN;
    const u = x / aspect;
    const edge = u < 0.5 ? 1 - smoothstep(0, 0.3, u) : smoothstep(0.72, 1.02, u);
    if (random() > 0.1 + edge * 0.95 || bank(x) < 0.05) continue;
    const depth = random();
    if (Math.abs(x - treeX) < 0.13 && depth > 0.12) continue;
    pines.push([x, depth, (0.035 + depth * 0.055) * (0.7 + edge * (isTall ? 0.3 : 0.75)) * (0.75 + random() * 0.5)]);
  }
  pines.sort((a, b) => a[1] - b[1]);
  for (const [x, depth, size] of pines) {
    drawPine(near, toX(x), toY(bank(x) - 0.004 - depth * 0.11), size * h, random, 0.75 - depth * 0.35);
  }

  drawBlossomTree(tree, toX(treeX), toY(treeY), treeSize * h, (px) => toY(bank(px / h - MARGIN)));
  return [far.canvas, near.canvas, tree.canvas];
}

const LEAF_TONES = [
  ["#0B3038", "#14505A", "#2B8088", "#6FC0C2", "#CFF3EE"],
  ["#43202C", "#7E3A48", "#C65F6E", "#FF98A2", "#FFDCD6"],
] as const;
const BARK = "#0A2129";

function growBranches(random: Random) {
  const segments: Point3[][] = [];
  const tips: [number, number][] = [];
  const grow = (startX: number, startY: number, startAngle: number, length: number, width: number, depth: number) => {
    let [x, y, angle] = [startX, startY, startAngle];
    const points: Point3[] = [[x, y, width]];
    const bend = (random() - 0.5) * 0.5;
    for (let i = 1; i <= 8; i++) {
      angle += bend / 8 + (random() - 0.5) * 0.16;
      if (depth < 5) angle += (-1.57 - angle) * 0.055;
      x += (Math.cos(angle) * length) / 8;
      y += (Math.sin(angle) * length) / 8;
      points.push([x, y, mix(width, width * 0.66, i / 8)]);
    }
    segments.push(points);
    if (depth <= 2) tips.push([x, y]);
    if (!depth) return;
    const count = depth > 3 ? 3 : 2 + (random() < 0.45 ? 1 : 0);
    const spread = depth > 3 ? 0.92 : 0.6;
    for (let i = 0; i < count; i++) {
      const side = (i / (count - 1) - 0.5) * 2;
      const next = angle + side * spread * (0.75 + random() * 0.45) + (random() - 0.5) * 0.18;
      grow(x, y, next, length * (0.66 + random() * 0.16), width * 0.6, depth - 1);
    }
  };
  grow(0, 0, -1.72, 0.27, 0.036, 5);
  return { segments, tips };
}

function drawBranch(g: CanvasRenderingContext2D, points: Point3[]) {
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  points.forEach(([x, y, width], i) => {
    const before = points[Math.max(0, i - 1)]!;
    const after = points[Math.min(points.length - 1, i + 1)]!;
    const length = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1;
    const nx = -(after[1] - before[1]) / length;
    const ny = (after[0] - before[0]) / length;
    left.push([x - nx * width, y - ny * width]);
    right.push([x + nx * width, y + ny * width]);
  });
  g.fillStyle = BARK;
  g.beginPath();
  for (const [x, y] of [...left, ...[...right].reverse()]) g.lineTo(x, y);
  g.fill();
  const [tipX, tipY, tipWidth] = points[points.length - 1]!;
  g.beginPath();
  g.arc(tipX, tipY, tipWidth, 0, Math.PI * 2);
  g.fill();

  const baseWidth = points[0]![2];
  if (baseWidth <= 1.6) return;
  g.lineWidth = Math.max(0.6, baseWidth * 0.07);
  for (let j = 0; j < 5; j++) {
    const across = 0.55 + j * 0.1;
    g.strokeStyle = j > 2 ? "#D99A8E" : "#3F7377";
    g.globalAlpha = 0.3 + j * 0.1;
    g.beginPath();
    left.forEach(([lx, ly], i) => {
      const [rx, ry] = right[i]!;
      g.lineTo(mix(lx, rx, across + Math.sin(i * 1.3 + j) * 0.03), mix(ly, ry, across));
    });
    g.stroke();
  }
  g.globalAlpha = 1;
}

function drawRoots(g: CanvasRenderingContext2D, x: number, y: number, width: number) {
  for (const [dx, dy] of [[-3.6, 0.9], [-2, 1.5], [2.1, 1.4], [3.8, 0.7]] as const) {
    g.fillStyle = BARK;
    g.beginPath();
    g.moveTo(x - width * 0.9, y - width * 2);
    g.quadraticCurveTo(x + dx * width * 0.3, y - width * 0.2, x + dx * width, y + dy * width);
    g.quadraticCurveTo(x + dx * width * 0.2, y + width * 0.8, x + width * 0.9, y - width * 2);
    g.fill();
    if (dx < 0) continue;
    g.strokeStyle = "#B98379";
    g.globalAlpha = 0.45;
    g.lineWidth = width * 0.1;
    g.beginPath();
    g.moveTo(x + width * 0.8, y - width * 2);
    g.quadraticCurveTo(x + dx * width * 0.4, y - width * 0.1, x + dx * width, y + dy * width);
    g.stroke();
    g.globalAlpha = 1;
  }
}

/** Cỏ che chân cây và cánh hoa rụng quanh gốc. */
function drawTreeFoot(
  g: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  size: number,
  trunk: number,
  groundAt: Curve,
  random: Random,
) {
  g.globalAlpha = 0.9;
  g.lineWidth = Math.max(0.7, trunk * 0.07);
  for (let i = 0; i < 260; i++) {
    const x = x0 + (random() + random() - 1) * trunk * 5;
    const y = y0 + trunk * (0.3 + random() * 1.5);
    const blade = trunk * (0.5 + random() * 0.8);
    const tone = random();
    g.strokeStyle = tone > 0.75 ? "#4E8A88" : tone > 0.35 ? "#1D4A50" : "#0B2A31";
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x, y - blade * 0.6, x + (random() - 0.4) * blade * 0.7, y - blade);
    g.stroke();
  }
  for (let i = 0; i < 190; i++) {
    const x = x0 + (random() + random() + random() - 1.5) * size * 0.62;
    const y = groundAt(x) + size * (0.012 + random() * 0.16);
    g.fillStyle = random() < 0.55 ? "#FF98A2" : "#8FD0D0";
    g.globalAlpha = 0.35 + random() * 0.5;
    g.beginPath();
    g.ellipse(x, y, size * 0.0065, size * 0.0032, random() * 3, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
}

function drawBlossomTree(g: CanvasRenderingContext2D, x0: number, y0: number, size: number, groundAt: Curve) {
  const random = createRandom(77);
  const { segments, tips } = growBranches(random);
  const xs = tips.map(([x]) => x);
  const scaleY = 0.93 / -Math.min(...tips.map(([, y]) => y));
  const scaleX = Math.min(scaleY, 0.92 / (Math.max(...xs) - Math.min(...xs)));
  const place = (x: number, y: number): [number, number] => [x0 + x * scaleX * size, y0 + y * scaleY * size];
  const clusters = tips.map(([x, y], i) => ({
    at: place(x, y),
    isCoral: fbm(x * 9 + y * 6 + 3) + (hash(i) - 0.5) * 0.22 > 0.55,
  }));

  const drawLeaves = (tone: number, count: number, spreadX: number, spreadY: number, dx: number, dy: number, leaf: number) => {
    for (const { at: [x, y], isCoral } of clusters) {
      for (let i = 0; i < count; i++) {
        const angle = random() * Math.PI * 2;
        const radius = Math.sqrt(random());
        const coral = random() < 0.12 ? !isCoral : isCoral;
        g.fillStyle = LEAF_TONES[coral ? 1 : 0][clamp(tone + (random() < 0.3 ? 1 : 0), 0, 4)]!;
        g.globalAlpha = 0.82 + random() * 0.18;
        g.beginPath();
        g.ellipse(
          x + (dx + Math.cos(angle) * radius * spreadX) * size,
          y + (dy + Math.sin(angle) * radius * spreadY) * size,
          size * leaf * (0.7 + random() * 0.6),
          size * leaf * (0.45 + random() * 0.45),
          random() * 3,
          0,
          Math.PI * 2,
        );
        g.fill();
      }
    }
    g.globalAlpha = 1;
  };

  const trunk = 0.036 * size;
  drawRoots(g, x0, y0, trunk);
  drawLeaves(0, 20, 0.078, 0.046, -0.008, 0.012, 0.0105);
  for (const points of segments) {
    drawBranch(g, points.map(([x, y, width]): Point3 => [...place(x, y), width * size]));
  }
  drawTreeFoot(g, x0, y0, size, trunk, groundAt, random);
  drawLeaves(1, 20, 0.072, 0.04, 0.002, 0.002, 0.0095);
  drawLeaves(2, 17, 0.062, 0.032, 0.01, -0.008, 0.0085);
  drawLeaves(3, 9, 0.05, 0.024, 0.016, -0.016, 0.0072);
}
