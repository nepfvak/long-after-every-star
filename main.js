'use strict';

/* ════════════════════════════════════════════════════════════════════════
   CONTENT: everything you might want to edit is right here.
   ════════════════════════════════════════════════════════════════════════ */
const content = {
  title: ['Long After', 'Every Star'],        // one entry per line on a phone
  subtitle: 'for you, my love.',
  hint: 'swipe to begin',

  // `tape` is the phrase that gets the red label. It must appear, letter for
  // letter, inside one of that stanza's lines.
  poem: [
    {
      name: 'Stanza I',
      lines: [
        "Twinkling in the dead of night,",
        "my heart kept beating on.",
        "I found my way by your eyes' light",
        "and stayed until the dawn.",
      ],
      tape: "your eyes' light",
    },
    {
      name: 'Stanza II',
      lines: [
        "My love for you will last forever,",
        "long after every star",
        "has lost its shine: forever yours,",
        "and mine, just as you are.",
      ],
      tape: "forever yours",
    },
    {
      name: 'Stanza III',
      lines: [
        "Your heart is kind, your heart is pure;",
        "no doubt has ever crossed my mind.",
        "So let this love of ours endure,",
        "the truest love I'll ever find.",
      ],
      tape: "the truest love",
    },
    {
      name: 'Stanza IV',
      lines: [
        "Until the galaxies all end,",
        "and evermore beyond,",
        "my love, my home, my dearest friend,",
        "my heart will still beat on.",
      ],
      tape: "still beat on",
    },
  ],

  caption: 'one more thing… tap to open.',

  letter: {
    greeting: "My love,",
    paragraphs: [
      "I've been sitting with the words I said, and I can't stop hearing them. They came out of me sharp and careless, and they landed on the one person I would never want to wound. I said you were pathetic and so many other terrible things, and I am so sorry. It wasn't true, it wasn't fair, and you didn't deserve it.",
      "I won't explain it away. Whatever I was feeling was mine to carry, and I handed it to you as a weapon instead. That's on me, not you.",
      "You are the softest place in my life. You're the voice I want at the end of a long day, the face I look for in a crowded room, the person I pray for before I ask anything for myself. And I let my frustration speak louder than all of that. I hate that I did.",
      "I know I can't take those words back. I can't unring that bell. What I can do is be different: slow down when I'm upset, listen before I answer, and remember that you are never my enemy, even when I'm hurting.",
      "I'm not asking you to forgive me on any timeline. Take whatever time you need. I'll be right here, gently, without pushing.",
      "But please hold on to this, even if it's all you can hold right now: I love you. Not the easy, early kind that comes and goes, but the kind that stays. The kind that chooses you, and keeps choosing you on the hard days too. Especially on the hard days.",
      "I'm sorry, my love. I'm still yours.",
    ],
    signature: "Blake",
    underline: "I love you",                       // gets the hand-drawn red line
    again: "↺ start again",
  },
};

/* If this text is still in the letter, a red reminder shows on localhost. */
const PLACEHOLDER = '[the specific thing you said]';

/* ════════════════════════════════════════════════════════════════════════
   LOOK AND FEEL: safe values to play with.
   ════════════════════════════════════════════════════════════════════════ */
const look = {
  ramp: ' .·:-=+*#%@',      // dark → bright. The first character must be a space.
  cellPhone: 4.6,           // width of one character in px. Smaller = finer print, more work.
  cellDesktop: 6,
  maxCells: 22000,          // the grid gets coarser rather than exceed this
  exposure: 1.6,            // overall brightness of the art
  dither: 0.10,             // how much gradients break up into mixed characters
  shimmer: 0.012,           // share of characters that re-roll each frame (0 = still)
  glow: 0.42,               // strength of the soft light behind the characters

  white: [232, 228, 220],
  crimson: [215, 38, 61],
  night: [9, 9, 9],
  envelope: [22, 17, 16],
  liner: [24, 8, 11],
  wax: [66, 9, 20],

  fps: 30,                  // art frame rate at rest (transitions run at full speed)
  travel: 5.6,              // camera speed between stops. Higher = quicker. 5.6 ≈ 1 s
  drift: 5,                 // px per second the stars drift at rest
  lineDelay: 0.55,          // seconds before the first line appears
  lineEvery: 1.05,          // seconds between lines
  lineDecode: 0.8,          // seconds one line takes to resolve
  starsOut: 15,             // seconds for every star to go out in stanza II
  heartForms: 4.5,          // seconds for the heart to gather in stanza III
  heartbeat: 1.5,           // seconds per beat
  galaxySpin: 0.055,        // radians per second
};

/* ─────────────────────────────── helpers ─────────────────────────────── */
const $ = (sel, root = document) => root.querySelector(sel);
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mod = (x, n) => ((x % n) + n) % n;
const TAU = Math.PI * 2;
const curly = (s) => s.replace(/'/g, '’');       // typographic apostrophes, on screen only

/** Small seeded random generator, so the sky is the same sky every visit. */
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = reduceQuery.matches;

/* Cloud noise, tileable, computed once and then just looked up. */
const NOISE = 256;
const cloud = (() => {
  const rnd = seeded(77);
  const out = new Float32Array(NOISE * NOISE);
  let amp = 0.5;
  for (let freq = 4; freq <= 64; freq *= 2) {
    const lat = Float32Array.from({ length: freq * freq }, rnd);
    for (let y = 0; y < NOISE; y++) {
      const fy = (y / NOISE) * freq, y0 = fy | 0, ty = smooth(0, 1, fy - y0);
      const r0 = y0 * freq, r1 = ((y0 + 1) % freq) * freq;
      for (let x = 0; x < NOISE; x++) {
        const fx = (x / NOISE) * freq, x0 = fx | 0, tx = smooth(0, 1, fx - x0), x1 = (x0 + 1) % freq;
        out[y * NOISE + x] += amp * lerp(lerp(lat[r0 + x0], lat[r0 + x1], tx), lerp(lat[r1 + x0], lat[r1 + x1], tx), ty);
      }
    }
    amp *= 0.55;
  }
  let lo = Infinity, hi = -Infinity;
  for (const v of out) { if (v < lo) lo = v; if (v > hi) hi = v; }
  return out.map((v) => (v - lo) / (hi - lo));
})();
/** Noise in 0..1; x and y are in tiles (1 = the whole pattern). */
function noise(x, y) {
  const fx = mod(x, 1) * NOISE, fy = mod(y, 1) * NOISE;
  const x0 = fx | 0, y0 = fy | 0, tx = fx - x0, ty = fy - y0;
  const a = (y0 & 255) * NOISE, b = ((y0 + 1) & 255) * NOISE, l = x0 & 255, r = (x0 + 1) & 255;
  return lerp(lerp(cloud[a + l], cloud[a + r], tx), lerp(cloud[b + l], cloud[b + r], tx), ty);
}

/* ════════════════════════════════════════════════════════════════════════
   THE HALFTONE RENDERER

   A scene paints light, not colour. It has two kinds of light: white and red.
   · Shapes and gradients go on a tiny offscreen canvas that is one pixel per
     character. Its green channel holds white light, its red channel red light.
   · Clouds and particles are added straight into the W and R arrays.
   print() then turns each cell's brightness into a character from the ramp,
   and its red share into a tint between off-white and crimson. Characters are
   stamped from a pre-drawn sheet, and only where a cell has changed.
   ════════════════════════════════════════════════════════════════════════ */
const TINTS = 7, LEVELS = 7;
const WHITE = (a) => `rgba(0,255,0,${a})`;
const RED = (a) => `rgba(255,0,0,${a})`;

class Halftone {
  constructor(canvas, paper) {
    this.canvas = canvas;
    this.out = canvas.getContext('2d', { alpha: false });
    this.paper = paper;
    this.lightCanvas = document.createElement('canvas');
    this.ctx = this.lightCanvas.getContext('2d', { willReadFrequently: true });
    this.sheet = document.createElement('canvas');
    this.random = seeded(5);
  }

  resize(w, h, cell) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = w; this.h = h;
    this.tw = Math.max(3, Math.round(cell * dpr));          // tile size, whole device pixels
    this.th = Math.round(this.tw * 1.6);
    this.cw = this.tw / dpr; this.ch = this.th / dpr;
    this.cols = Math.ceil(w / this.cw); this.rows = Math.ceil(h / this.ch);
    const n = this.cols * this.rows;
    this.canvas.width = this.cols * this.tw;
    this.canvas.height = this.rows * this.th;
    this.canvas.style.width = this.cols * this.cw + 'px';
    this.canvas.style.height = this.rows * this.ch + 'px';
    this.lightCanvas.width = this.cols; this.lightCanvas.height = this.rows;
    this.W = new Float32Array(n); this.R = new Float32Array(n);
    this.shown = new Uint16Array(n);
    this.speck = Float32Array.from({ length: n }, this.random);
    this.buildSheet();
  }

  /** Draw every character in every tint and strength once, to stamp from later. */
  buildSheet() {
    const { tw, th, sheet } = this, ramp = look.ramp, n = ramp.length;
    sheet.width = n * tw; sheet.height = TINTS * LEVELS * th;
    const c = sheet.getContext('2d', { alpha: false });
    c.fillStyle = `rgb(${this.paper})`;
    c.fillRect(0, 0, sheet.width, sheet.height);
    c.font = `600 ${(tw / 0.6) * 1.06}px "IBM Plex Mono", ui-monospace, Menlo, monospace`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let t = 0; t < TINTS; t++) for (let l = 0; l < LEVELS; l++) {
      const tint = t / (TINTS - 1), strength = lerp(0.34, 1, l / (LEVELS - 1));
      const rgb = look.white.map((v, i) => Math.round(lerp(this.paper[i], lerp(v, look.crimson[i], tint), strength)));
      c.fillStyle = `rgb(${rgb})`;
      for (let g = 1; g < n; g++) {
        const x = g * tw, y = (t * LEVELS + l) * th;
        c.save(); c.beginPath(); c.rect(x, y, tw, th); c.clip();
        c.fillText(ramp[g], x + tw / 2, y + th * 0.53);
        c.restore();
      }
    }
    this.out.fillStyle = `rgb(${this.paper})`;
    this.out.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.shown.fill(0);
  }

  /** Start a frame. Scenes then draw on this.ctx in ordinary page pixels. */
  begin() {
    this.W.fill(0); this.R.fill(0);
    const c = this.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    c.fillStyle = '#000'; c.fillRect(0, 0, this.cols, this.rows);
    c.setTransform(1 / this.cw, 0, 0, 1 / this.ch, 0, 0);
    c.globalCompositeOperation = 'lighter';
    return c;
  }

  /** Add a point of light, shared between the four nearest characters. */
  dot(x, y, amount, red) {
    const gx = x / this.cw - 0.5, gy = y / this.ch - 0.5;
    const x0 = Math.floor(gx), y0 = Math.floor(gy);
    if (x0 < 0 || y0 < 0 || x0 >= this.cols - 1 || y0 >= this.rows - 1) return;
    const tx = gx - x0, ty = gy - y0, i = y0 * this.cols + x0, k = this.cols;
    const { W, R } = this, w = amount * (1 - red), r = amount * red;
    const a = (1 - tx) * (1 - ty), b = tx * (1 - ty), c = (1 - tx) * ty, d = tx * ty;
    W[i] += w * a; W[i + 1] += w * b; W[i + k] += w * c; W[i + k + 1] += w * d;
    R[i] += r * a; R[i + 1] += r * b; R[i + k] += r * c; R[i + k + 1] += r * d;
  }

  /** Turn light into characters. `shade` optionally dims cells behind text. */
  print(shade) {
    const { W, R, cols, rows, tw, th, out, sheet, shown, speck } = this;
    const px = this.ctx.getImageData(0, 0, cols, rows).data;
    const n = look.ramp.length, total = cols * rows;

    for (let k = Math.ceil(total * look.shimmer); k > 0; k--) speck[(Math.random() * total) | 0] = Math.random();

    for (let i = 0; i < total; i++) {
      let w = W[i] + px[i * 4 + 1] / 255, r = R[i] + px[i * 4] / 255;
      if (shade) { w *= shade[i]; r *= shade[i]; W[i] = w; R[i] = r; }
      const light = w + r;
      let code = 0;
      if (light > 0.03) {
        let v = 1 - Math.exp(-look.exposure * light);
        v += (speck[i] - 0.5) * look.dither;
        const g = Math.min(n - 1, (v * n) | 0);
        if (g > 0) {
          const tint = Math.round((r / light) * (TINTS - 1));
          const level = Math.min(LEVELS - 1, (v * LEVELS) | 0);
          code = g + n * (tint * LEVELS + level);
        }
      }
      if (code === shown[i]) continue;
      shown[i] = code;
      const g = code % n, row = (code - g) / n;
      out.drawImage(sheet, g * tw, row * th, tw, th, (i % cols) * tw, ((i / cols) | 0) * th, tw, th);
    }
  }
}

/* ─────────────── soft glow: a tiny blurred copy of the light ─────────────── */
class Glow {
  constructor(canvas) { this.canvas = canvas; this.ctx = canvas.getContext('2d'); }
  resize(sky) {
    this.gw = Math.ceil(sky.cols / 3); this.gh = Math.ceil(sky.rows / 2);
    this.canvas.width = this.gw; this.canvas.height = this.gh;
    this.canvas.style.width = this.gw * 3 * sky.cw + 'px';
    this.canvas.style.height = this.gh * 2 * sky.ch + 'px';
    this.img = this.ctx.createImageData(this.gw, this.gh);
    const n = this.gw * this.gh;
    this.w = new Float32Array(n); this.r = new Float32Array(n); this.tmp = new Float32Array(n);
  }
  blur(a) {
    const { gw, gh, tmp } = this;
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
        const i = y * gw + x;
        tmp[i] = (a[x > 1 ? i - 2 : i] + a[x > 0 ? i - 1 : i] + a[i] + a[x < gw - 1 ? i + 1 : i] + a[x < gw - 2 ? i + 2 : i]) / 5;
      }
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
        const i = y * gw + x;
        a[i] = (tmp[y > 1 ? i - 2 * gw : i] + tmp[y > 0 ? i - gw : i] + tmp[i] + tmp[y < gh - 1 ? i + gw : i] + tmp[y < gh - 2 ? i + 2 * gw : i]) / 5;
      }
    }
  }
  print(sky) {
    const { gw, gh, w, r, img } = this, d = img.data;
    w.fill(0); r.fill(0);
    for (let y = 0; y < sky.rows; y++) {
      const g = (y >> 1) * gw, s = y * sky.cols;
      for (let x = 0; x < sky.cols; x++) {
        const j = g + ((x / 3) | 0);
        w[j] += Math.min(1.4, sky.W[s + x]); r[j] += Math.min(1.4, sky.R[s + x]);
      }
    }
    this.blur(w); this.blur(r);
    for (let i = 0; i < w.length; i++) {
      const ww = w[i] / 6, rr = r[i] / 6, sum = ww + rr, k = sum > 0.001 ? rr / sum : 0;
      const o = i * 4;
      for (let c = 0; c < 3; c++) d[o + c] = lerp(look.white[c], look.crimson[c], Math.min(1, k * 1.25));
      d[o + 3] = 255 * look.glow * (1 - Math.exp(-sum * lerp(0.7, 1.5, k)));
    }
    this.ctx.putImageData(img, 0, 0);
  }
}

/* ════════════════════════════════════════════════════════════════════════
   THE STARS: one field, shared by every stop. Swiping flies through it.
   ════════════════════════════════════════════════════════════════════════ */
const sky = new Halftone($('#sky'), look.night);
const glow = new Glow($('#glow'));
let stars = [];
let view = { w: 0, h: 0, cx: 0, cy: 0, size: 0, tall: true };
let clock = 0, drift = 0;

function makeStars() {
  const rnd = seeded(2024);
  const count = Math.round(clamp((view.w * view.h) / 1500, 150, 720));
  stars = Array.from({ length: count }, () => {
    const mag = Math.pow(rnd(), 3.2);
    return {
      x: rnd(), y: rnd(),
      depth: 0.25 + 0.75 * rnd() * (0.4 + 0.6 * mag),
      mag,
      rate: 0.35 + 2.4 * rnd() * rnd(), phase: rnd() * TAU,
      red: rnd() < 0.14 ? 0.85 : rnd() * 0.12,
      out: rnd(),                                    // its turn to go out in stanza II
    };
  });
}

/** How bright a star is at each stop. b = its base brightness, tw = twinkle 0..1 */
const starlight = [
  (s, b, tw) => b * (0.62 + 0.38 * tw),
  (s, b, tw) => b * (0.18 + 1.25 * tw * tw),
  (s, b, tw, t) => {
    const left = 1.6 + s.out * look.starsOut - t;    // seconds until it goes out
    const life = smooth(-1.5, 0.1, left);
    const flare = 0.9 * Math.exp(-((left - 0.35) ** 2) / 0.09);
    return (b * (0.75 + 0.35 * tw) + flare * (0.2 + b)) * life;
  },
  (s, b, tw) => b * 0.42 * (0.5 + 0.5 * tw),
  (s, b, tw) => b * 0.5 * (0.6 + 0.4 * tw),
  (s, b, tw) => b * 0.42 * (0.5 + 0.5 * tw),
];

function paintStars(weights, times, pos, speed) {
  const span = view.w * 1.25, smear = speed * view.w * 0.012;
  for (const s of stars) {
    const x = mod(s.x * span - (pos * view.w * 0.55 + drift) * s.depth, span) - view.w * 0.125;
    const y = s.y * view.h;
    const tw = 0.5 + 0.5 * Math.sin(clock * s.rate + s.phase);
    const base = 0.16 + 1.25 * s.mag;
    let b = 0;
    for (let i = 0; i < weights.length; i++) if (weights[i] > 0.01) b += weights[i] * starlight[i](s, base, tw, times[i]);
    if (b < 0.02) continue;

    // while the camera moves, stars stretch into short trails
    const trail = Math.abs(smear * s.depth), steps = Math.min(7, 1 + ((trail / sky.cw) | 0));
    for (let k = 0; k < steps; k++) sky.dot(x + (smear * s.depth * k) / steps, y, (b / Math.sqrt(steps)) * (1 - (k / steps) * 0.7), s.red);

    if (s.mag > 0.5 && b > 0.5) {
      const arm = (b - 0.5) * 0.8;
      sky.dot(x - sky.cw, y, arm, s.red); sky.dot(x + sky.cw, y, arm, s.red);
      sky.dot(x, y - sky.ch, arm * 0.8, s.red); sky.dot(x, y + sky.ch, arm * 0.8, s.red);
      sky.dot(x - 2 * sky.cw, y, arm * 0.35, s.red); sky.dot(x + 2 * sky.cw, y, arm * 0.35, s.red);
    }
  }
}

/* ════════════════════════════════════════════════════════════════════════
   THE SCENES. Each gets: w = how visible it is (0..1), t = seconds since
   arriving, ox = how far the camera has slid past it, in px.
   ════════════════════════════════════════════════════════════════════════ */

/** The Milky Way: a slanted band of cloud. */
function paintBand(amount, ox) {
  const { cols, rows, cw, ch, W, R } = sky, { w, h, tall } = view;
  const angle = tall ? -0.95 : -0.42, ca = Math.cos(angle), sa = Math.sin(angle);
  const cx = w * (tall ? 0.56 : 0.66) + ox * 0.35, cy = h * (tall ? 0.3 : 0.46), size = Math.max(w, h);
  const slide = drift * 0.00012;
  for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < cols; c++, i++) {
    const dx = ((c + 0.5) * cw - cx) / size, dy = ((r + 0.5) * ch - cy) / size;
    const u = dx * ca - dy * -sa, v = dx * -sa + dy * ca;
    const bend = v + (noise(u * 0.7 + 0.2, 0.31) - 0.5) * 0.12;
    const band = Math.exp(-(bend * bend) / 0.014);
    if (band < 0.03) continue;
    const n = noise(u * 1.1 + slide, v * 1.5 + 0.4), fine = noise(u * 3.1 + slide * 2, v * 3.4);
    const lane = smooth(0.012, 0.05, Math.abs(bend + (fine - 0.5) * 0.06));   // dark dust down the middle
    const heart = Math.exp(-(u * u) / 0.06);
    const light = amount * band * smooth(0.3, 0.95, n * 0.6 + fine * 0.5) * (0.35 + 0.65 * lane) * (0.42 + 0.95 * heart);
    const red = clamp(0.25 + heart * 0.5 * (1 - n) + (fine - 0.5) * 1.1, 0, 0.95);
    W[i] += light * (1 - red); R[i] += light * red;
  }
}

function sceneTitle(w, t, ox) { paintBand(w * (reduced ? 1 : smooth(0, 3, t + 0.6)), ox); }

/** Stanza I: two bright stars, close together, like eyes. Then the first light. */
function sceneNight(w, t, ox) {
  paintBand(w * 0.3, ox);
  const c = sky.ctx, { cx, cy, size } = view;
  const up = smooth(1.6, 4.2, t);
  for (const side of [-1, 1]) {
    const x = cx + side * size * 0.42 + ox, y = cy + side * size * -0.05;
    const tw = 0.82 + 0.18 * Math.sin(clock * (side < 0 ? 1.7 : 1.35) + side);
    paintSparkle(c, x, y, size * 0.5 * (0.75 + 0.25 * up), w * tw * (0.4 + 0.75 * up), 0.12);
  }
  const dawn = w * smooth(3.4, 8, t);
  if (dawn > 0.01) {
    const g = c.createRadialGradient(view.w / 2, view.h * 1.62, view.h * 0.55, view.w / 2, view.h * 1.62, view.h * 0.86);
    g.addColorStop(0, RED(0.85 * dawn)); g.addColorStop(0.35, RED(0.3 * dawn)); g.addColorStop(1, RED(0));
    c.fillStyle = g; c.fillRect(0, view.h * 0.6, view.w, view.h * 0.4);
  }
}

/** A star with a soft halo and four long points. red: 0 = white, 1 = crimson */
function paintSparkle(c, x, y, r, a, red) {
  const tone = (k) => `rgba(${Math.round(255 * red)},${Math.round(255 * (1 - red))},0,${clamp(k)})`;
  let g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, tone(a)); g.addColorStop(0.1, tone(a * 0.62)); g.addColorStop(0.32, tone(a * 0.2)); g.addColorStop(1, tone(0));
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  for (const [lx, ly] of [[r * 1.45, r * 0.05], [r * 0.045, r * 1.75]]) {
    c.save(); c.translate(x, y); c.scale(lx, ly);
    g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, tone(a)); g.addColorStop(0.4, tone(a * 0.55)); g.addColorStop(1, tone(0));
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore();
  }
  g = c.createRadialGradient(x, y, 0, x, y, r * 0.17);
  g.addColorStop(0, WHITE(clamp(a))); g.addColorStop(0.5, WHITE(clamp(a * 0.7))); g.addColorStop(1, WHITE(0));
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Stanza II: every star goes out but ours. */
function sceneOurStar(w, t, ox) {
  const grow = smooth(0, look.starsOut, t);           // it seems brighter as the rest go dark
  const breathe = 1 + 0.05 * Math.sin(clock * 1.1);
  paintSparkle(sky.ctx, view.cx + ox, view.cy, view.size * (0.8 + 0.5 * grow) * breathe, w * (0.78 + 0.22 * grow), 1);
}

/* A heart outline, stored as a radius for each angle around its middle. */
const HEART = 720;
const heartEdge = (() => {
  const out = new Float32Array(HEART + 1), N = 6000;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * TAU;
    const x = (16 * Math.sin(t) ** 3) / 14.5;
    const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 1.5) / 14.5;
    const k = (mod(Math.atan2(y, x) / TAU, 1) * HEART) | 0;
    out[k] = Math.max(out[k], Math.hypot(x, y));
  }
  for (let i = 1; i <= HEART; i++) if (!out[i]) out[i] = out[i - 1];
  return out;
})();
const heartRadius = (angle) => heartEdge[(mod(angle / TAU, 1) * HEART) | 0];

const motes = (() => {
  const rnd = seeded(14);
  return Array.from({ length: 1500 }, () => {
    const rim = rnd() < 0.6;
    return {
      a: rnd() * TAU, u: rim ? 0.8 + 0.24 * rnd() : Math.sqrt(rnd()) * 0.85,
      fromA: rnd() * TAU, fromR: 1.5 + rnd() * 2.4,
      wait: rnd() * 0.5, sway: rnd() * TAU, light: 0.25 + 0.75 * rnd() * rnd(), red: rnd() < 0.24 ? 0.1 : 0.85 + 0.15 * rnd(),
    };
  });
})();

/** lub-dub … lub-dub */
function beat(t) {
  const p = mod(t / look.heartbeat, 1);
  return Math.exp(-(((p - 0.1) / 0.055) ** 2)) + 0.6 * Math.exp(-(((p - 0.31) / 0.075) ** 2));
}

/** Stanza III: a nebula gathers itself into a heart, and starts to beat. */
function sceneHeart(w, t, ox) {
  const { cols, rows, cw, ch, W, R } = sky;
  const formed = smooth(0.2, look.heartForms, t);
  const pulse = reduced ? 0 : beat(t) * smooth(look.heartForms * 0.6, look.heartForms * 1.15, t);
  const s = view.size * 0.9 * (1 + 0.05 * pulse), cx = view.cx + ox, cy = view.cy + view.size * 0.08;

  const g = sky.ctx.createRadialGradient(cx, cy, 0, cx, cy, s * 1.9);
  g.addColorStop(0, RED(0.3 * w * formed * (1 + pulse * 0.5))); g.addColorStop(0.5, RED(0.1 * w * formed)); g.addColorStop(1, RED(0));
  sky.ctx.fillStyle = g; sky.ctx.fillRect(cx - s * 2, cy - s * 2, s * 4, s * 4);

  const reach = 1.75;
  const c0 = Math.max(0, ((cx - s * reach) / cw) | 0), c1 = Math.min(cols, Math.ceil((cx + s * reach) / cw));
  const r0 = Math.max(0, ((cy - s * reach) / ch) | 0), r1 = Math.min(rows, Math.ceil((cy + s * reach) / ch));
  const flow = clock * 0.012, power = w * formed * (1 + 0.45 * pulse);
  if (power > 0.01) for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) {
    const x = ((c + 0.5) * cw - cx) / s, y = -((r + 0.5) * ch - cy) / s;
    const d = Math.sqrt(x * x + y * y);
    if (d > reach) continue;
    const n = noise(x * 0.33 + flow, y * 0.33 - flow * 1.4), fine = noise(x * 0.95 - flow, y * 0.95 + 0.5);
    const u = d / heartRadius(Math.atan2(y, x)) + (n - 0.5) * lerp(1.5, 0.1, formed) + (fine - 0.5) * 0.08;
    const rim = Math.exp(-(((u - 0.86) / 0.13) ** 2));
    const body = smooth(1.04, 0.8, u) * 0.36;
    const haze = u > 0.9 ? Math.exp(-(u - 0.9) * 9) * 0.16 : 0.1;
    const light = power * (rim * 0.95 + body + haze) * (0.1 + 1.45 * smooth(0.22, 0.85, n * 0.55 + fine * 0.5));
    const hot = clamp(rim * smooth(0.5, 0.85, fine) * 0.85 + smooth(0.6, 0.0, Math.hypot(x + 0.45, y - 0.55)) * 0.45);
    const i = r * cols + c;
    W[i] += light * hot; R[i] += light * (1 - hot);
  }

  const count = view.w < 700 ? 900 : motes.length;
  for (let k = 0; k < count; k++) {
    const m = motes[k];
    const p = smooth(m.wait, m.wait + 0.5, t / look.heartForms);
    const swirl = m.fromA + clock * 0.05 + p * 1.1;
    const rad = m.u * heartRadius(m.a) + 0.03 * Math.sin(clock * 0.9 + m.sway);
    const x = lerp(Math.cos(swirl) * m.fromR, Math.cos(m.a) * rad, p);
    const y = lerp(Math.sin(swirl) * m.fromR, Math.sin(m.a) * rad, p);
    sky.dot(cx + x * s, cy - y * s, w * m.light * lerp(0.4, 0.8, p) * (1 + 0.4 * pulse), m.red);
  }
}

const WIND = 2.9;                                    // how tightly the arms curl
const suns = (() => {
  const rnd = seeded(9);
  return Array.from({ length: 620 }, () => {
    const r = 0.05 + 0.98 * Math.pow(rnd(), 0.75), arm = rnd() < 0.5 ? 0 : Math.PI;
    return { r, a: arm - WIND * Math.log(r + 0.12) + (rnd() - 0.5) * 1.0, light: 0.25 + rnd() * rnd() * 1.1, red: rnd() < 0.35 ? 0.95 : 0.1 };
  });
})();

/** Stanza IV: a spiral galaxy. The camera pulls back on the last lines. */
function sceneGalaxy(w, t, ox) {
  const { cols, rows, cw, ch, W, R } = sky;
  const pull = smooth(look.lineDelay + look.lineEvery * 1.6, look.lineDelay + look.lineEvery * 1.6 + 6.5, t);
  const zoom = lerp(2.5, 1, pull);
  const rad = (view.tall ? view.w * 0.58 : Math.min(view.w * 0.36, view.h * 0.66)) * zoom;
  const cx = view.cx + ox, cy = view.cy, spin = 0.6 + clock * look.galaxySpin;
  const lean = -0.5, cl = Math.cos(lean), sl = Math.sin(lean), flat = 0.58;

  const c = sky.ctx;
  c.save(); c.translate(cx, cy); c.rotate(lean); c.scale(1, 0.62);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rad * 0.55);
  g.addColorStop(0, `rgba(110,190,0,${0.5 * w})`); g.addColorStop(0.18, `rgba(130,80,0,${0.22 * w})`);
  g.addColorStop(0.5, RED(0.12 * w)); g.addColorStop(1, RED(0));
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, rad * 0.55, 0, TAU); c.fill(); c.restore();

  const cs = Math.cos(-spin), ss = Math.sin(-spin);
  for (let r = 0, i = 0; r < rows; r++) for (let q = 0; q < cols; q++, i++) {
    const px = (q + 0.5) * cw - cx, py = (r + 0.5) * ch - cy;
    const x = (px * cl + py * sl) / rad, y = (-px * sl + py * cl) / (rad * flat);
    const d = Math.sqrt(x * x + y * y);
    if (d > 1.25) continue;
    const nx = x * cs - y * ss, ny = x * ss + y * cs;               // position on the turning disc
    const n = noise(nx * 0.5 + 0.13, ny * 0.5 + 0.4), fine = noise(nx * 1.7, ny * 1.7 + 0.2);
    const phase = 2 * (Math.atan2(ny, nx) + WIND * Math.log(d + 0.12)) + (n - 0.5) * 1.5 + (fine - 0.5) * 1.1;
    const arm = Math.pow(0.5 + 0.5 * Math.cos(phase), 1.9);
    const dust = Math.pow(0.5 + 0.5 * Math.cos(phase + 1.15), 6) * smooth(0.12, 0.3, d);
    const disc = Math.exp(-d * 1.75) * smooth(1.2, 0.7, d);
    const core = Math.exp(-((d / 0.095) ** 2)) * 1.7;
    const light = w * (core + disc * (0.13 + 1.75 * arm) * (0.3 + 1.2 * smooth(0.25, 0.8, n * 0.4 + fine * 0.65)) * (1 - 0.8 * dust));
    const red = clamp(smooth(0.05, 0.4, d) * (0.42 + 1.05 * fine - 0.3 * arm), 0, 1);
    W[i] += light * (1 - red); R[i] += light * red;
  }
  for (const s of suns) {
    const a = s.a + spin, x = Math.cos(a) * s.r * rad, y = Math.sin(a) * s.r * rad * flat;
    sky.dot(cx + x * cl - y * sl, cy + x * sl + y * cl, w * s.light * (1 - s.r * 0.45), s.red);
  }
}

/** The envelope itself is built further down; here is only the light around it. */
function sceneEnvelope(w, t, ox) {
  const c = sky.ctx, x = view.w / 2 + ox, y = view.h * 0.48, r = Math.min(view.w * 0.95, view.h * 0.6);
  const a = w * smooth(0, 2.5, t) * (0.9 + 0.1 * Math.sin(clock * 0.98));
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, RED(0.42 * a)); g.addColorStop(0.45, RED(0.17 * a)); g.addColorStop(1, RED(0));
  c.fillStyle = g; c.fillRect(0, 0, view.w, view.h);
}

const scenes = [sceneTitle, sceneNight, sceneOurStar, sceneHeart, sceneGalaxy, sceneEnvelope];
const LAST = scenes.length - 1;

/* ════════════════════════════════════════════════════════════════════════
   BUILD THE PAGE from the content object
   ════════════════════════════════════════════════════════════════════════ */
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

/** A thin red underline that looks drawn by hand. */
function scrawl(seed) {
  const rnd = seeded(seed), top = [], low = [];
  for (let x = 0; x <= 100; x += 12.5) {
    top.push(`${x} ${(1.2 + rnd() * 1.3).toFixed(2)}`);
    low.unshift(`${x} ${(3 + rnd() * 1.7).toFixed(2)}`);
  }
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 100 5'); svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('class', 'scrawl'); svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', `M${top.join('L')}L${low.join('L')}Z`);
  svg.append(path);
  return svg;
}

/** Torn edges for the red tape. */
function tornEdge(seed) {
  const rnd = seeded(seed), pts = [];
  for (let x = 0; x <= 100; x += 5) pts.push(`${clamp(x + (rnd() - 0.5) * 3, 0, 100).toFixed(1)}% ${(rnd() * 9).toFixed(1)}%`);
  for (const y of [28, 52, 76]) pts.push(`${(100 - rnd() * 2.2).toFixed(1)}% ${y}%`);
  for (let x = 100; x >= 0; x -= 5) pts.push(`${clamp(x + (rnd() - 0.5) * 3, 0, 100).toFixed(1)}% ${(100 - rnd() * 9).toFixed(1)}%`);
  for (const y of [76, 52, 28]) pts.push(`${(rnd() * 2.2).toFixed(1)}% ${y}%`);
  return `polygon(${pts.join(',')})`;
}

/** One line of text that can decode itself. Layout never moves: it is all there, just hidden. */
class DecodedLine {
  constructor(text, tape, seed) {
    this.el = el('span', 'line');
    this.chars = [];
    const rnd = seeded(seed), shown = curly(text), at = tape ? shown.indexOf(curly(tape)) : -1;
    const add = (str, host) => str.split(/( )/).forEach((part) => {
      if (part === ' ') { host.append(' '); return; }
      if (!part) return;
      const word = el('span', 'word');
      for (const ch of part) {
        const span = el('span', 'ch', ch);
        word.append(span);
        this.chars.push({ span, ch, state: 0, jitter: rnd() });
      }
      host.append(word);
    });
    if (at < 0) add(shown, this.el);
    else {
      add(shown.slice(0, at), this.el);
      this.tape = el('span', 'tape');
      this.tape.style.setProperty('--torn', tornEdge(seed));
      add(curly(tape), this.tape);
      this.el.append(this.tape);
      add(shown.slice(at + tape.length), this.el);
    }
  }
  /** p: 0 = nothing yet, 1 = fully resolved */
  update(p) {
    if (p === this.p) return;
    this.p = p;
    const n = this.chars.length;
    this.chars.forEach((c, i) => {
      const start = (i / n) * 0.55, end = start + 0.2 + c.jitter * 0.25;
      const state = p >= Math.min(end, 1) ? 2 : p > start ? 1 : 0;
      if (state === 1) c.span.textContent = '.·:=+*#%@'[(Math.random() * 9) | 0];
      if (state === c.state) return;
      c.state = state;
      if (state !== 1) c.span.textContent = c.ch;
      c.span.className = state === 2 ? 'ch is-set' : state === 1 ? 'ch is-noise' : 'ch';
    });
    if (this.tape) this.tape.classList.toggle('is-stuck', p >= 1);
  }
}

const decoded = [];                                  // decoded[stop] = [DecodedLine, …]

(function buildPage() {
  // title
  const h1 = $('#title');
  content.title.forEach((part, i) => { if (i) h1.append(' '); h1.append(el('span', '', part)); });
  const sub = new DecodedLine(content.subtitle, null, 3);
  $('#subtitle').append(el('span', 'sr-only', curly(content.subtitle)));
  sub.el.setAttribute('aria-hidden', 'true');
  $('#subtitle').append(sub.el);
  decoded[0] = [sub];

  // stanzas
  content.poem.forEach((stanza, s) => {
    const sec = el('section', 'stop stop-stanza'), block = el('div', 'block');
    const h2 = el('h2', 'sr-only', stanza.name);   // heading for screen readers only
    h2.id = `stanza-${s + 1}`;
    sec.setAttribute('aria-labelledby', h2.id);
    const words = el('p', 'sr-only', curly(stanza.lines.join(' ')));   // steady copy for screen readers
    const lines = el('div', 'lines'); lines.setAttribute('aria-hidden', 'true');
    decoded[s + 1] = stanza.lines.map((text, i) => {
      const line = new DecodedLine(text, text.includes(stanza.tape) ? stanza.tape : null, 100 * (s + 1) + i);
      lines.append(line.el);
      return line;
    });
    block.append(h2, words, lines); sec.append(block); $('#stanzas').append(sec);
  });

  // envelope caption
  const cap = new DecodedLine(content.caption, null, 8);
  cap.el.setAttribute('aria-hidden', 'true');
  $('#caption').append(el('span', 'sr-only', content.caption), cap.el);
  decoded[LAST] = [cap];

  // navigation
  $('#hint').append(el('span', '', content.hint + ' '), el('span', 'arrow', '→'));
  scenes.forEach(() => $('#dots').append(el('span', 'dot')));
  $('#count-all').textContent = String(scenes.length).padStart(2, '0');

  // paper grain, made once
  const grain = document.createElement('canvas'); grain.width = grain.height = 160;
  const gc = grain.getContext('2d'), img = gc.createImageData(160, 160), rnd = seeded(1);
  for (let i = 0; i < img.data.length; i += 4) { img.data[i] = img.data[i + 1] = img.data[i + 2] = rnd() * 255; img.data[i + 3] = 255; }
  gc.putImageData(img, 0, 0);
  const root = document.documentElement.style;
  root.setProperty('--grain', `url(${grain.toDataURL()})`);
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = 12;      // a whisper of it for the paper
  gc.putImageData(img, 0, 0);
  root.setProperty('--fibre', `url(${grain.toDataURL()})`);

  buildLetter();
})();

function isLocal() {
  return ['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname);
}

function buildLetter() {
  const paper = $('#paper'), L = content.letter;
  const heading = el('h2', 'sr-only', 'The letter'); heading.id = 'letter-heading';
  paper.append(el('div', 'paper-sheet'), heading, el('p', 'greeting', curly(L.greeting)));

  let underlined = false;
  for (const text of L.paragraphs) {
    const p = el('p');
    let rest = text;
    const wrap = (phrase, make) => {
      const at = rest.indexOf(phrase);
      p.append(curly(rest.slice(0, at)), make(curly(phrase)));
      rest = rest.slice(at + phrase.length);
    };
    if (isLocal() && rest.includes(PLACEHOLDER)) wrap(PLACEHOLDER, (s) => el('mark', '', s));
    if (!underlined && L.underline && rest.includes(L.underline)) {
      underlined = true;
      wrap(L.underline, (s) => { const u = el('span', 'underlined', s); u.append(scrawl(61)); return u; });
    }
    p.append(curly(rest));
    paper.append(p);
  }
  paper.append(el('p', 'signature', curly(L.signature)));
  const row = el('p', 'again-row'), again = el('button', 'again', L.again);
  again.type = 'button'; again.id = 'again';
  row.append(again); paper.append(row);
}

/** Slightly uneven paper edges, measured in px so they look the same at any length. */
function deckle(w, h) {
  const rnd = seeded(31), pts = [], step = 13, j = () => rnd() * rnd() * 3.2;
  for (let x = 0; x < w; x += step) pts.push([x, j()]);
  for (let y = 0; y < h; y += step) pts.push([w - j(), y]);
  for (let x = w; x > 0; x -= step) pts.push([x, h - j()]);
  for (let y = h; y > 0; y -= step) pts.push([j(), y]);
  return `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;
}

(function remindMe() {
  if (!isLocal()) return;
  const notes = [];
  if (JSON.stringify(content).includes(PLACEHOLDER)) {
    notes.push(`Before you send this: the letter still says “${PLACEHOLDER}”. Replace it in main.js, near the top.`);
  }
  if (!/^https?:/.test($('meta[property="og:image"]').content)) {
    notes.push('Once the site is live, put its full address in og:image in index.html, so the link preview shows in texts.');
  }
  if (!notes.length || !notes[0].startsWith('Before')) { notes.forEach((n) => console.info(n)); return; }
  const bar = el('div', 'reminder'), box = el('div'), hide = el('button', '', 'hide');
  bar.setAttribute('role', 'note');
  notes.forEach((n) => box.append(el('p', '', n)));
  hide.type = 'button'; hide.addEventListener('click', () => bar.remove());
  bar.append(box, hide); document.body.append(bar);
})();

/* ════════════════════════════════════════════════════════════════════════
   THE ENVELOPE
   ════════════════════════════════════════════════════════════════════════ */
const env = {
  button: $('#envelope'), bob: $('.env-bob'), letter: $('.env-letter'), flap: $('.env-flap'), seal: $('.env-seal'),
  back: new Halftone($('.env-back'), look.liner),
  pocket: new Halftone($('.env-pocket'), look.envelope),
  flapOut: new Halftone($('.env-flap-out'), look.envelope),
  flapIn: new Halftone($('.env-flap-in'), look.liner),
  sealL: new Halftone($('.seal-left'), look.wax),
  sealR: new Halftone($('.seal-right'), look.wax),
  sealHeart: new Halftone($('.seal-heart'), look.wax),
  open: false, lastPaint: 0,
};

function fill(c, style, pts) {
  c.fillStyle = style; c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath(); c.fill();
}
function stroke(c, style, width, pts) {
  c.strokeStyle = style; c.lineWidth = width; c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}
function ramp(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([at, colour]) => g.addColorStop(at, colour));
  return g;
}
/** Paper fibre: breaks flat areas into mixed characters. */
function fibre(art, amount) {
  const px = art.ctx.getImageData(0, 0, art.cols, art.rows).data;
  for (let r = 0, i = 0; r < art.rows; r++) for (let c = 0; c < art.cols; c++, i++) {
    art.W[i] += (px[i * 4 + 1] / 255) * (noise(c * 0.017, r * 0.027) - 0.5) * amount;
  }
}

function paintEnvelope() {
  const sheen = (w) => mod(clock * 0.09, 1.9) * w * 1.6 - w * 0.5;      // a slow gleam crossing the paper

  { // front, with its three folded sides
    const a = env.pocket, c = a.begin(), { w, h } = a, tip = [w / 2, h * 0.54];
    c.globalCompositeOperation = 'source-over';
    fill(c, ramp(c, 0, 0, w * 0.5, 0, [[0, WHITE(0.2)], [1, WHITE(0.08)]]), [[0, 0], tip, [0, h]]);
    fill(c, ramp(c, w, 0, w * 0.5, 0, [[0, WHITE(0.14)], [1, WHITE(0.06)]]), [[w, 0], tip, [w, h]]);
    fill(c, ramp(c, 0, h * 0.5, 0, h, [[0, WHITE(0.4)], [1, WHITE(0.16)]]), [[0, h], tip, [w, h]]);
    c.globalCompositeOperation = 'lighter';
    stroke(c, WHITE(0.5), 3, [[0, h], tip, [w, h]]);
    stroke(c, WHITE(0.5), 3, [[0, 0], tip, [w, 0]]);
    stroke(c, WHITE(0.35), 5, [[0, 0], [0, h], [w, h], [w, 0]]);
    const x = sheen(w);
    c.fillStyle = ramp(c, x - 60, 0, x + 60, 40, [[0, WHITE(0)], [0.5, WHITE(0.16)], [1, WHITE(0)]]);
    c.fillRect(0, 0, w, h);
    fibre(a, 0.9); a.print();
  }
  { // flap, outside
    const a = env.flapOut, c = a.begin(), { w, h } = a;
    c.fillStyle = ramp(c, 0, 0, 0, h, [[0, WHITE(0.3)], [0.7, WHITE(0.58)], [1, WHITE(0.72)]]); c.fillRect(0, 0, w, h);
    stroke(c, WHITE(0.8), 7, [[0, 0], [w / 2, h], [w, 0]]);
    stroke(c, WHITE(0.35), 6, [[0, 0], [w, 0]]);
    const x = sheen(w);
    c.fillStyle = ramp(c, x - 60, 0, x + 60, 40, [[0, WHITE(0)], [0.5, WHITE(0.18)], [1, WHITE(0)]]);
    c.fillRect(0, 0, w, h);
    fibre(a, 0.9); a.print();
  }
  // crimson hatched lining, seen once it opens
  for (const [a, up] of [[env.back, false], [env.flapIn, true]]) {
    const c = a.begin(), { w, h } = a;
    for (let x = -h; x < w + h; x += 25) stroke(c, RED(0.95), 7, [[x, h], [x + h, 0]]);
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = up ? ramp(c, 0, 0, 0, h, [[0, '#fff'], [1, '#777']]) : ramp(c, 0, 0, 0, h, [[0, '#999'], [0.6, '#333']]);
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'lighter';
    if (up) stroke(c, WHITE(0.6), 6, [[0, h], [w / 2, 0], [w, h]]);
    a.print();
  }
  // wax seal: two halves of plain wax, and a heart on top that never breaks
  for (const a of [env.sealL, env.sealR, env.sealHeart]) {
    const c = a.begin(), s = a.w, m = s / 2;
    let g = c.createRadialGradient(m * 0.7, m * 0.6, 0, m, m, m * 1.1);
    g.addColorStop(0, RED(0.95)); g.addColorStop(0.6, RED(0.62)); g.addColorStop(1, RED(0.3));
    c.fillStyle = g; c.fillRect(0, 0, s, s);
    const heart = (k, dx, dy) => {
      c.beginPath();
      for (let i = 0; i <= 60; i++) {
        const an = (i / 60) * TAU, r = heartRadius(an) * s * k;
        c.lineTo(m + dx + Math.cos(an) * r, m * 1.05 + dy - Math.sin(an) * r);
      }
      c.closePath();
    };
    if (a === env.sealHeart) {
      c.globalCompositeOperation = 'source-over';
      heart(0.235, 0, 0); c.fillStyle = 'rgb(70,0,0)'; c.fill();
      c.globalCompositeOperation = 'lighter';
      heart(0.235, 0, 0); c.lineWidth = s * 0.06; c.strokeStyle = 'rgba(255,190,0,.62)'; c.stroke();
    }
    c.lineWidth = s * 0.05; c.strokeStyle = 'rgba(255,120,0,.3)';
    c.beginPath(); c.arc(m, m, m * 0.84, Math.PI * 0.95, Math.PI * 1.6); c.stroke();
    a.print();
  }
}

/** Uneven wax edge, and the crack that splits it. */
function cutSeal() {
  const rnd = seeded(23), rim = [], crack = [[47, 16], [56, 31], [46, 47], [55, 62], [45, 78]];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU, r = 46 + 3.5 * Math.sin(a * 3 + 1) * rnd() + rnd() * 1.6;
    rim.push([50 + Math.cos(a) * r, 50 + Math.sin(a) * r]);
  }
  // the crack runs from the rim's top point to its bottom point; both halves share it
  const by = (f) => rim.reduce((best, p, i) => (f(p[1], rim[best][1]) ? i : best), 0);
  const top = by((a, b) => a < b), bottom = by((a, b) => a > b);
  const run = (from, to) => { const out = []; for (let i = from; ; i = (i + 1) % rim.length) { out.push(rim[i]); if (i === to) return out; } };
  const poly = (pts) => `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}% ${y.toFixed(1)}%`).join(',')})`;
  $('.seal-left').style.clipPath = poly([...run(bottom, top), ...crack]);
  const outline = Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * TAU, r = heartRadius(a) * 23.5 + 3.4;
    return [50 + Math.cos(a) * r, 52.5 - Math.sin(a) * r];
  });
  $('.seal-heart').style.clipPath = poly(outline);
  $('.seal-right').style.clipPath = poly([...run(top, bottom), ...[...crack].reverse()]);
}

function sizeEnvelope() {
  const w = env.button.offsetWidth, h = env.button.offsetHeight, s = env.seal.offsetWidth;
  const cell = clamp(w / 72, 4, 5.5);
  env.back.resize(w, h, cell); env.pocket.resize(w, h, cell);
  env.flapOut.resize(w, env.flap.offsetHeight, cell); env.flapIn.resize(w, env.flap.offsetHeight, cell);
  env.sealL.resize(s, s, 3.2); env.sealR.resize(s, s, 3.2); env.sealHeart.resize(s, s, 3.2);
  paintEnvelope();
}

/** The little letter inside is the real one, scaled down, so it can grow without a cut. */
function tuckLetter() {
  const box = $('#letter'), paper = $('#paper');
  const wasHidden = box.hidden;
  box.hidden = false; box.style.visibility = 'hidden';
  const w = paper.offsetWidth, h = paper.offsetHeight;
  $('.paper-sheet').style.setProperty('--deckle', deckle(w, h));
  box.hidden = wasHidden; box.style.visibility = '';
  const copy = paper.cloneNode(true);
  copy.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  copy.removeAttribute('id'); copy.inert = true;
  const scale = env.letter.offsetWidth / w;
  Object.assign(copy.style, { width: w + 'px', margin: 0, transform: `scale(${scale})`, transformOrigin: '0 0', position: 'absolute', top: 0, left: 0 });
  env.letter.replaceChildren(copy);
}

let opening = [];
const play = (node, frames, opts) => {
  const a = node.animate(frames, { fill: 'both', ...opts });
  opening.push(a);
  return a.finished;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const EASE_OUT = 'cubic-bezier(.22, 1, .36, 1)', EASE_IN_OUT = 'cubic-bezier(.65, 0, .3, 1)';

async function openEnvelope() {
  if (env.open || current !== LAST) return;
  env.open = true;
  env.button.disabled = true;
  env.button.classList.add('is-open');
  try {
    if (!reduced) await unfold();
    await showLetter();
  } catch (err) {
    if (err.name !== 'AbortError') { console.error(err); revealLetterPlainly(); }
  }
}

async function unfold() {
  const h = env.button.offsetHeight, W = env.button.offsetWidth;
  play($('#caption'), [{ opacity: 1 }, { opacity: 0 }], { duration: 350, easing: 'ease' });
  play($('.hud'), [{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: 'ease' });

  // 1. the wax gives way, but the heart stays whole and drifts up
  const rnd = seeded(6);
  for (let i = 0; i < 12; i++) {
    const bit = el('span', 'crumb', '*·%#+:'[i % 6]);
    env.seal.append(bit);
    const a = rnd() * TAU, d = W * (0.1 + 0.16 * rnd());
    play(bit, [
      { transform: 'translate(-50%, -50%) scale(.6)', opacity: 1 },
      { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d * 0.6 + h * 0.3}px) rotate(${rnd() * 240 - 120}deg)`, opacity: 0 },
    ], { duration: 800 + rnd() * 400, easing: 'cubic-bezier(.2, .6, .5, 1)' });
  }
  const half = (dir) => [
    { transform: 'none', opacity: 1 },
    { transform: `translate(${dir * W * 0.018}px, 0) rotate(${dir * 5}deg)`, opacity: 1, offset: 0.28, easing: 'cubic-bezier(.5, 0, .8, .5)' },
    { transform: `translate(${dir * W * 0.09}px, ${h * 0.5}px) rotate(${dir * 38}deg)`, opacity: 0 },
  ];
  play($('.seal-left'), half(-1), { duration: 950 });
  play($('.seal-right'), half(1), { duration: 950 });
  play($('.seal-heart'), [
    { transform: 'none', opacity: 1 },
    { transform: 'scale(1.22)', opacity: 1, offset: 0.25, easing: 'cubic-bezier(.4, 0, .6, 1)' },
    { transform: `translateY(${-h * 0.75}px) scale(1.5)`, opacity: 0 },
  ], { duration: 1700, easing: EASE_OUT });
  await wait(420);

  // 2. the flap lifts, passing behind the letter once it is past upright
  env.flap.animate([{ zIndex: 4 }, { zIndex: 1 }], { duration: 1, delay: 450, fill: 'forwards', easing: 'step-end' });
  play(env.button, [{ transform: 'none' }, { transform: `translateY(${h * 0.42}px)` }], { duration: 1700, easing: EASE_IN_OUT });
  await play(env.flap, [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(180deg)' }], { duration: 900, easing: 'cubic-bezier(.5, 0, .3, 1)' });

  // 3. the letter rises
  await play(env.letter, [{ transform: 'none' }, { transform: `translateY(${-h * 0.97}px)` }], { duration: 1150, easing: EASE_IN_OUT });
}

/** The letter leaves the envelope and grows into the page she reads. */
async function showLetter() {
  const box = $('#letter'), paper = $('#paper');
  const from = env.letter.getBoundingClientRect();
  box.hidden = false; box.scrollTop = 0;
  $('#stage').inert = true;
  if (reduced) {
    play($('#stage'), [{ opacity: 1 }, { opacity: 0.25 }], { duration: 400 });
    await play(paper, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease' });
  } else {
    const to = paper.getBoundingClientRect(), scale = env.letter.offsetWidth / to.width;
    env.letter.style.visibility = 'hidden';
    play($('#stage'), [{ opacity: 1 }, { opacity: 0.25 }], { duration: 1100, easing: 'ease' });
    play(env.bob, [{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: 'ease' });
    const cut = Math.max(0, to.height - env.letter.offsetHeight / scale);
    await play(paper, [
      { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${scale})`, clipPath: `inset(0 0 ${cut}px 0)` },
      { transform: 'none', clipPath: 'inset(0 0 0px 0)' },
    ], { duration: 1250, easing: EASE_IN_OUT });
  }
  box.focus({ preventScroll: true });
  reading = true;                                    // the sky rests while she reads
}

function revealLetterPlainly() {
  $('#letter').hidden = false; $('#stage').inert = true; reading = true;
}

function closeEnvelope() {
  opening.forEach((a) => a.cancel()); opening = [];
  env.flap.getAnimations().forEach((a) => a.cancel());
  env.seal.querySelectorAll('.crumb').forEach((n) => n.remove());
  env.letter.style.visibility = '';
  env.button.classList.remove('is-open');
  env.button.disabled = false;
  env.open = false; reading = false;
  $('#letter').hidden = true;
}

async function startAgain() {
  const box = $('#letter');
  $('#stage').classList.add('is-away');
  await box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: 'ease', fill: 'forwards' }).finished;
  closeEnvelope();
  box.getAnimations().forEach((a) => a.cancel());
  $('#stage').inert = false;
  pos = 0; vel = 0; times.fill(0);
  setStop(0);
  if (reduced) stillFrame(); else wake();
  requestAnimationFrame(() => $('#stage').classList.remove('is-away'));
  $('#hint').focus({ preventScroll: true });
}

/* ════════════════════════════════════════════════════════════════════════
   THE JOURNEY: `pos` is where the camera is (0 = title … 5 = envelope).
   A finger moves it directly; a soft spring carries it the rest of the way.
   ════════════════════════════════════════════════════════════════════════ */
const stops = [...document.querySelectorAll('.stop')];
const dots = [...document.querySelectorAll('.dot')];
const times = new Float32Array(scenes.length);       // seconds spent at each stop
let current = 0, pos = 0, vel = 0, held = false, reading = false;
let focusEnvelope = false;
let shades = [], shade = new Float32Array(0);

function setStop(i, announce = true) {
  const moved = i !== current;
  current = i;
  stops.forEach((s, k) => { s.inert = k !== i; if (reduced) s.classList.toggle('is-visible', k === i); });
  dots.forEach((d, k) => { d.classList.toggle('is-now', k === i); d.classList.toggle('is-past', k < i); });
  $('#count-now').textContent = String(i + 1).padStart(2, '0');
  $('#hint').classList.toggle('is-gone', i !== 0);
  const focused = document.activeElement;
  $('#prev').hidden = i === 0; $('#next').hidden = i === LAST;
  focusEnvelope = focused === $('#next') && i === LAST;    // keyboard users land on the envelope
  if ((focused === $('#prev') && i === 0) || (focused === $('#hint') && i === 1)) $('#next').focus({ preventScroll: true });
  if (announce && moved) {
    const s = content.poem[i - 1];
    $('#live').textContent = s ? `${s.name}. ${s.lines.join(' ')}` : i === LAST ? 'An envelope. ' + content.caption : content.title.join(' ');
  }
}

function go(i) {
  i = clamp(i, 0, LAST);
  if (env.open) return;
  if (i !== current) { times[i] = 0; setStop(i); }
  if (reduced) stillFrame();
}

/** Dim the art a little behind the words, so they are always easy to read. */
function measureShade() {
  const { cols, rows, cw, ch } = sky, soft = view.tall ? 46 : 70;
  shade = new Float32Array(cols * rows);
  shades = stops.map((stop, i) => {
    const map = new Float32Array(cols * rows).fill(1);
    const hud = $('.hud'), hy = hud.offsetTop + hud.offsetHeight / 2;
    for (let r = 0, k = 0; r < rows; r++) for (let c = 0; c < cols; c++, k++) {
      const px = (c + 0.5) * cw, end = hud.offsetLeft + 165;
      const d = Math.hypot(Math.max(0, i === 0 ? Math.min(Math.max(0, px - end), Math.max(0, view.w - hud.offsetLeft - 150 - px)) : px - end), (r + 0.5) * ch - hy);
      map[k] = 1 - 0.85 * smooth(44, 8, d);
    }
    const box = $('.block', stop);
    if (!box || i === LAST) return map;
    const x = box.offsetLeft, h = box.offsetHeight, w = i === 0 ? $('#title').offsetWidth : Math.max($('.lines', stop).offsetWidth, 200);
    const y = view.tall ? box.offsetTop : box.offsetTop - h / 2;
    const deep = i === 0 ? 0.6 : 0.88;
    for (let r = 0, k = 0; r < rows; r++) for (let c = 0; c < cols; c++, k++) {
      const px = (c + 0.5) * cw, py = (r + 0.5) * ch;
      const d = Math.hypot(Math.max(x - px, 0, px - x - w), Math.max(y - py, 0, py - y - h));
      map[k] = Math.min(map[k], 1 - deep * smooth(soft, 0, d));
    }
    return map;
  });
}

function layout() {
  const w = window.innerWidth, h = window.innerHeight, tall = w < h;
  view = tall
    ? { w, h, tall, cx: w * 0.5, cy: h * 0.33, size: Math.min(w * 0.4, h * 0.215) }
    : { w, h, tall, cx: w * 0.7, cy: h * 0.47, size: Math.min(w * 0.2, h * 0.34) };
  let cell = (w < 700 ? look.cellPhone : look.cellDesktop) * coarser;
  cell = Math.max(cell, Math.sqrt((w * h) / look.maxCells / 1.6));
  sky.resize(w, h, cell);
  glow.resize(sky);
  makeStars();
  measureShade();
  sizeEnvelope();
  if (!env.open) tuckLetter();
  else if (reading) $('.paper-sheet').style.setProperty('--deckle', deckle($('#paper').offsetWidth, $('#paper').offsetHeight));
}

function paintSky() {
  const weights = scenes.map((_, i) => smooth(0, 1, 1 - Math.abs(pos - i)));
  sky.begin();
  paintStars(weights, times, pos, vel);
  weights.forEach((w, i) => { if (w > 0.01) scenes[i](w, times[i], (i - pos) * view.w * 0.55); });
  shade.fill(0);
  weights.forEach((w, i) => { if (w > 0.001) { const m = shades[i]; for (let k = 0; k < shade.length; k++) shade[k] += w * m[k]; } });
  sky.print(shade);
  glow.print(sky);
}

function placeText() {
  stops.forEach((s, i) => {
    const off = i - pos, near = Math.abs(off) < 0.62;
    if (near !== s.classList.contains('is-visible')) s.classList.toggle('is-visible', near);
    if (!near) return;
    s.style.opacity = smooth(0.6, 0.06, Math.abs(off)).toFixed(3);
    const rise = i === LAST ? (1 - smooth(0, 2.2, times[i])) * 46 : 0;     // the envelope floats up into place
    s.style.transform = Math.abs(off) < 0.0005 && rise < 0.05 ? 'none' : `translate3d(${(off * view.w * 0.32).toFixed(1)}px, ${rise.toFixed(1)}px, 0)`;
  });
}

function decodeText() {
  decoded.forEach((lines, i) => {
    const t = times[i];
    if (i !== current && Math.abs(i - pos) > 0.62) { lines.forEach((l) => l.update(0)); return; }
    const first = i === LAST ? 1.5 : i === 0 ? 1.1 : look.lineDelay;
    lines.forEach((l, k) => l.update(clamp((t - first - k * look.lineEvery) / look.lineDecode)));
  });
}

/* One loop runs everything, and stops when the tab is hidden or she is reading. */
let raf = 0, last = 0, lastPrint = 0, cost = 0, samples = 0, coarser = 1;

function frame(now) {
  raf = 0;
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;

  if (!held) {
    // critically damped spring: starts gently, never overshoots, can be caught mid-flight
    const k = look.travel, x = pos - current, tmp = (vel + k * x) * dt, e = Math.exp(-k * dt);
    pos = current + (x + tmp) * e;
    vel = (vel - k * tmp) * e;
    if (Math.abs(pos - current) < 0.0004 && Math.abs(vel) < 0.002) { pos = current; vel = 0; }
  }
  clock += dt; drift += dt * look.drift;
  times.forEach((t, i) => {
    if (i === current) times[i] = t + dt;
    else if (Math.abs(i - pos) >= 1) times[i] = 0;
    else if (t > 0) times[i] = t + dt;
  });

  placeText();
  decodeText();
  if (focusEnvelope && stops[LAST].classList.contains('is-visible')) { focusEnvelope = false; env.button.focus({ preventScroll: true }); }

  const moving = held || vel !== 0;
  if (moving || now - lastPrint >= 1000 / look.fps - 4) {
    lastPrint = now;
    const start = performance.now();
    paintSky();
    if (Math.abs(LAST - pos) < 0.6 && !env.open && now - env.lastPaint > 110) { env.lastPaint = now; paintEnvelope(); }
    // on a slow phone, use a slightly coarser grid instead of stuttering
    cost += performance.now() - start;
    if (++samples === 45) {
      if (cost / samples > 15 && coarser < 1.5 && !env.open && !moving) { coarser *= 1.18; layout(); }
      cost = samples = 0;
    }
  }
  if (!reading) raf = requestAnimationFrame(frame);
}

function wake() {
  if (raf || reduced || reading || document.hidden) return;
  last = performance.now();
  raf = requestAnimationFrame(frame);
}
function rest() { cancelAnimationFrame(raf); raf = 0; }

/** Reduced motion: one finished picture per stop, and all the words at once. */
function stillFrame() {
  const layers = [$('#sky'), $('#glow')];
  layers.forEach((c) => { c.style.opacity = 0; });
  clearTimeout(stillFrame.timer);
  stillFrame.timer = setTimeout(() => {
    pos = current; vel = 0; clock = 12.4; times.fill(60);
    paintSky(); paintEnvelope();
    layers.forEach((c) => { c.style.opacity = 1; });
    if (focusEnvelope) { focusEnvelope = false; env.button.focus({ preventScroll: true }); }
  }, 280);
  decoded.forEach((lines) => lines.forEach((l) => l.update(1)));
}

/* ─────────────────────────────── input ─────────────────────────────── */
const stage = $('#stage');
let drag = null, swallowClick = false;

stage.addEventListener('pointerdown', (e) => {
  swallowClick = false;
  if (!e.isPrimary || e.button || env.open) { drag = null; return; }
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: pos, live: false, trail: [[e.timeStamp, e.clientX]] };
});

stage.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.live) {
    if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy)) return;
    drag.live = true; drag.x = e.clientX; drag.from = pos;
    held = !reduced;
    stage.setPointerCapture(e.pointerId);
    return;
  }
  drag.trail.push([e.timeStamp, e.clientX]);
  while (drag.trail.length > 2 && e.timeStamp - drag.trail[0][0] > 90) drag.trail.shift();
  if (reduced) return;
  let p = drag.from - dx / (view.w * (view.tall ? 1.05 : 0.7));
  if (p < 0) p *= 0.25; else if (p > LAST) p = LAST + (p - LAST) * 0.25;   // a little give at either end
  pos = clamp(p, current - 0.98, current + 0.98);
});

function release(e, cancelled) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null; held = false;
  if (!d.live) return;
  swallowClick = true;
  setTimeout(() => { swallowClick = false; }, 60);
  if (cancelled) return;
  const [t0, x0] = d.trail[0], v = (e.clientX - x0) / Math.max(16, e.timeStamp - t0);   // px per ms
  const dx = e.clientX - d.x;
  vel = reduced ? 0 : clamp((-v * 1000) / view.w, -4, 4);
  const flick = Math.abs(v) > 0.3 && Math.sign(v) === Math.sign(dx);
  if (flick || Math.abs(dx) > view.w * 0.2) go(current - Math.sign(dx));
}
stage.addEventListener('pointerup', (e) => release(e, false));
stage.addEventListener('pointercancel', (e) => release(e, true));
stage.addEventListener('click', (e) => { if (swallowClick) { e.stopPropagation(); e.preventDefault(); } }, true);

$('#next').addEventListener('click', () => go(current + 1));
$('#prev').addEventListener('click', () => go(current - 1));
$('#hint').addEventListener('click', () => go(1));
env.button.addEventListener('click', openEnvelope);
$('#again').addEventListener('click', startAgain);

addEventListener('keydown', (e) => {
  if (env.open || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowRight') go(current + 1);
  else if (e.key === 'ArrowLeft') go(current - 1);
});

// two-finger sideways swipe on a trackpad
let wheelRest = 0, wheelSum = 0;
stage.addEventListener('wheel', (e) => {
  if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
  e.preventDefault();
  if (e.timeStamp - wheelRest < 220) { wheelRest = e.timeStamp; return; }   // ignore the coasting tail
  wheelSum += e.deltaX;
  if (Math.abs(wheelSum) > 60) { go(current + Math.sign(wheelSum)); wheelSum = 0; wheelRest = e.timeStamp; }
}, { passive: false });

document.addEventListener('visibilitychange', () => (document.hidden ? rest() : wake()));
reduceQuery.addEventListener('change', () => location.reload());

let resizeTimer, lastW = 0, lastH = 0;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (innerWidth === lastW && innerHeight === lastH) return;
    lastW = innerWidth; lastH = innerHeight;
    layout();
    if (reduced) stillFrame(); else if (!reading) paintSky();
  }, 140);
});

/* ─────────────────────────────── begin ─────────────────────────────── */
(async function begin() {
  // the art is made of letters, so wait for them (but not forever)
  const fonts = Promise.all(['600 12px "IBM Plex Mono"', '400 12px "IBM Plex Mono"', '400 40px Anton', '400 19px Alegreya'].map((f) => document.fonts.load(f)));
  await Promise.race([fonts.catch(() => {}), wait(2500)]);
  lastW = innerWidth; lastH = innerHeight;
  cutSeal();
  layout();
  setStop(0, false);
  if (reduced) stillFrame();
  else wake();
  $('#stage').classList.add('is-ready');
  fonts.then(() => document.fonts.ready).then(() => { if (!env.open) { layout(); if (reduced) stillFrame(); } }).catch(() => {});
})();
