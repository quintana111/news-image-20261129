// THE WORLD IN ONE DAY — Sunday 29 November 2026
// make.fun bounty news-image-20261129. Stdlib-only TypeScript.
// Draws a 1024x1024 illustrated broadsheet PNG, fully deterministic:
// no network, no clock, no randomness. Own PNG encoder + 5x7 bitmap font.

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- palette
const CREAM = 0xf7f2e7;
const NAVY = 0x1b2a4a;
const NAVY2 = 0x24365e;
const RED = 0xb02a2a;
const GOLD = 0xc9a227;
const GOLD_LT = 0xe3c766;
const INK = 0x1c1c1c;
const GREY = 0x5f5a4e;
const WHITE = 0xffffff;
const SKY = 0xd7e6f0;
const SKY_DK = 0x9fc3d8;
const GREEN = 0x7fae7a;
const GREEN_DK = 0x5d8a58;
const SAND = 0xe8dcc3;
const ORANGE = 0xe07b2a;
const STEEL = 0x8a93a3;
const DARK = 0x2b2f38;

// ---------------------------------------------------------------- 5x7 font
// Each glyph: 7 rows, 5 bits (bit 4 = leftmost pixel). Uppercase only;
// text is uppercased before drawing.
const FONT: Record<string, number[]> = {
  " ": [0, 0, 0, 0, 0, 0, 0],
  "!": [4, 4, 4, 4, 4, 0, 4],
  '"': [10, 10, 10, 0, 0, 0, 0],
  "#": [10, 10, 31, 10, 31, 10, 10],
  $: [4, 15, 20, 14, 5, 30, 4],
  "%": [24, 25, 2, 4, 8, 19, 24],
  "&": [12, 18, 20, 8, 21, 18, 13],
  "'": [4, 4, 8, 0, 0, 0, 0],
  "(": [2, 4, 8, 8, 8, 4, 2],
  ")": [8, 4, 2, 2, 2, 4, 8],
  "*": [0, 4, 21, 14, 21, 4, 0],
  "+": [0, 4, 4, 31, 4, 4, 0],
  ",": [0, 0, 0, 0, 12, 4, 8],
  "-": [0, 0, 0, 14, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 12, 12],
  "/": [1, 2, 2, 4, 8, 8, 16],
  "0": [14, 17, 19, 21, 25, 17, 14],
  "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 2, 4, 8, 31],
  "3": [31, 2, 4, 2, 1, 17, 14],
  "4": [2, 6, 10, 18, 31, 2, 2],
  "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [6, 8, 16, 30, 17, 17, 14],
  "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14],
  "9": [14, 17, 17, 15, 1, 2, 12],
  ":": [0, 12, 12, 0, 12, 12, 0],
  ";": [0, 12, 12, 0, 12, 4, 8],
  "<": [2, 4, 8, 16, 8, 4, 2],
  "=": [0, 0, 31, 0, 31, 0, 0],
  ">": [8, 4, 2, 1, 2, 4, 8],
  "?": [14, 17, 1, 2, 4, 0, 4],
  "@": [14, 17, 1, 13, 21, 21, 14],
  A: [14, 17, 17, 17, 31, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 27, 17],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  "[": [14, 8, 8, 8, 8, 8, 14],
  "\\": [16, 8, 8, 4, 2, 2, 1],
  "]": [14, 2, 2, 2, 2, 2, 14],
  "^": [4, 10, 17, 0, 0, 0, 0],
  _: [0, 0, 0, 0, 0, 0, 31],
  "`": [8, 4, 2, 0, 0, 0, 0],
  "{": [6, 8, 8, 14, 8, 8, 6],
  "|": [4, 4, 4, 4, 4, 4, 4],
  "}": [12, 2, 2, 14, 2, 2, 12],
  "~": [0, 0, 14, 21, 8, 0, 0],
};

// ---------------------------------------------------------------- canvas
class Canvas {
  buf: Buffer;
  clip: { x0: number; y0: number; x1: number; y1: number } | null = null;
  constructor() {
    this.buf = Buffer.alloc(W * H * 3);
    this.fill(CREAM);
  }
  setClip(x: number, y: number, w: number, h: number): void {
    this.clip = { x0: x, y0: y, x1: x + w - 1, y1: y + h - 1 };
  }
  clearClip(): void {
    this.clip = null;
  }
  px(x: number, y: number, c: number): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    if (this.clip && (x < this.clip.x0 || x > this.clip.x1 || y < this.clip.y0 || y > this.clip.y1)) return;
    const i = (y * W + x) * 3;
    this.buf[i] = (c >> 16) & 255;
    this.buf[i + 1] = (c >> 8) & 255;
    this.buf[i + 2] = c & 255;
  }
  fill(c: number): void {
    for (let i = 0; i < W * H; i++) {
      this.buf[i * 3] = (c >> 16) & 255;
      this.buf[i * 3 + 1] = (c >> 8) & 255;
      this.buf[i * 3 + 2] = c & 255;
    }
  }
  rect(x: number, y: number, w: number, h: number, c: number): void {
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) this.px(xx, yy, c);
  }
  hline(x0: number, x1: number, y: number, c: number, t = 1): void {
    for (let t2 = 0; t2 < t; t2++)
      for (let x = x0; x <= x1; x++) this.px(x, y + t2, c);
  }
  vline(x: number, y0: number, y1: number, c: number, t = 1): void {
    for (let t2 = 0; t2 < t; t2++)
      for (let y = y0; y <= y1; y++) this.px(x + t2, y, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: number, t = 1): void {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    for (let s = 0; s <= steps; s++) {
      const x = Math.round(x0 + (dx * s) / steps);
      const y = Math.round(y0 + (dy * s) / steps);
      for (let a = 0; a < t; a++)
        for (let b = 0; b < t; b++) this.px(x + a, y + b, c);
    }
  }
  circle(cx: number, cy: number, r: number, c: number): void {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++)
        if (x * x + y * y <= r * r) this.px(cx + x, cy + y, c);
  }
  ring(cx: number, cy: number, r: number, c: number, t = 2): void {
    for (let a = 0; a < 360; a++) {
      const rad = (a * Math.PI) / 180;
      for (let k = 0; k < t; k++)
        this.px(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
    }
  }
  tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: number): void {
    const minX = Math.min(x0, x1, x2);
    const maxX = Math.max(x0, x1, x2);
    const minY = Math.min(y0, y1, y2);
    const maxY = Math.max(y0, y1, y2);
    const d = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
    for (let y = minY; y <= maxY; y++)
      for (let x = minX; x <= maxX; x++) {
        const d0 = (x1 - x0) * (y - y0) - (y1 - y0) * (x - x0);
        const d1 = (x2 - x1) * (y - y1) - (y2 - y1) * (x - x1);
        const d2 = (x0 - x2) * (y - y2) - (y0 - y2) * (x - x2);
        const inside = d >= 0 ? d0 >= 0 && d1 >= 0 && d2 >= 0 : d0 <= 0 && d1 <= 0 && d2 <= 0;
        if (inside) this.px(x, y, c);
      }
  }
  // flat starburst (explosion / sun rays)
  burst(cx: number, cy: number, rOuter: number, rInner: number, points: number, c: number): void {
    for (let i = 0; i < points * 2; i++) {
      const a0 = (i * Math.PI) / points;
      const a1 = ((i + 1) * Math.PI) / points;
      const r0 = i % 2 === 0 ? rOuter : rInner;
      const r1 = (i + 1) % 2 === 0 ? rOuter : rInner;
      this.tri(
        cx, cy,
        Math.round(cx + r0 * Math.cos(a0)), Math.round(cy + r0 * Math.sin(a0)),
        Math.round(cx + r1 * Math.cos(a1)), Math.round(cy + r1 * Math.sin(a1)),
        c,
      );
    }
  }
}

// ---------------------------------------------------------------- text
function norm(s: string): string {
  return s
    .toUpperCase()
    .replace(/[—–]/g, "-")
    .replace(/[·•]/g, ".")
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/€/g, "EUR ")
    .replace(/£/g, "GBP ")
    .replace(/¥/g, "YEN ");
}

function charW(scale: number, spacing: number, bold: boolean): number {
  return 5 * scale + spacing + (bold ? Math.max(1, Math.round(scale / 3)) : 0);
}

function textW(s: string, scale: number, spacing: number, bold = false): number {
  const t = norm(s);
  if (t.length === 0) return 0;
  return t.length * charW(scale, spacing, bold) - spacing;
}

function drawChar(cv: Canvas, ch: string, x: number, y: number, scale: number, c: number, bold: boolean): void {
  const g = FONT[ch] ?? FONT[" "];
  const off = bold ? Math.max(1, Math.round(scale / 3)) : 0;
  for (let row = 0; row < 7; row++) {
    const bits = g[row];
    for (let col = 0; col < 5; col++) {
      if ((bits >> (4 - col)) & 1) {
        cv.rect(x + col * scale, y + row * scale, scale, scale, c);
        if (bold) cv.rect(x + col * scale + off, y + row * scale, scale, scale, c);
      }
    }
  }
}

function drawText(cv: Canvas, s: string, x: number, y: number, scale: number, c: number, opts: { spacing?: number; bold?: boolean } = {}): number {
  const spacing = opts.spacing ?? (scale > 1 ? Math.max(1, Math.round(scale / 2)) : 1);
  const bold = opts.bold ?? false;
  const t = norm(s);
  let cx = x;
  for (const ch of t) {
    drawChar(cv, ch, cx, y, scale, c, bold);
    cx += charW(scale, spacing, bold);
  }
  return cx;
}

function drawCentered(cv: Canvas, s: string, cx: number, y: number, scale: number, c: number, opts: { spacing?: number; bold?: boolean } = {}): void {
  const spacing = opts.spacing ?? (scale > 1 ? Math.max(1, Math.round(scale / 2)) : 1);
  drawText(cv, s, cx - Math.floor(textW(s, scale, spacing, opts.bold ?? false) / 2), y, scale, c, opts);
}

function wrap(s: string, maxW: number, scale: number, spacing: number, bold = false): string[] {
  const words = norm(s).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (textW(test, scale, spacing, bold) <= maxW || !cur) cur = test;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawWrapped(cv: Canvas, s: string, x: number, y: number, maxW: number, scale: number, c: number, lineH: number, opts: { spacing?: number; bold?: boolean; maxLines?: number } = {}): number {
  const spacing = opts.spacing ?? (scale > 1 ? Math.max(1, Math.round(scale / 2)) : 1);
  const lines = wrap(s, maxW, scale, spacing, opts.bold ?? false);
  const n = opts.maxLines ? Math.min(lines.length, opts.maxLines) : lines.length;
  for (let i = 0; i < n; i++) drawText(cv, lines[i], x, y + i * lineH, scale, c, { spacing, bold: opts.bold ?? false });
  return y + n * lineH;
}

// ---------------------------------------------------------------- PNG
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

function encodePNG(cv: Canvas): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter none
    cv.buf.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- art
function flag(cv: Canvas, x: number, y: number, w: number, h: number, stripes: number[]): void {
  const sh = Math.floor(h / stripes.length);
  for (let i = 0; i < stripes.length; i++) cv.rect(x, y + i * sh, w, sh, stripes[i]);
  // border
  cv.hline(x, x + w - 1, y, INK);
  cv.hline(x, x + w - 1, y + h - 1, INK);
  cv.vline(x, y, y + h - 1, INK);
  cv.vline(x + w - 1, y, y + h - 1, INK);
}

function flagPole(cv: Canvas, x: number, yTop: number, yBot: number, w: number, h: number, stripes: number[]): void {
  cv.vline(x, yTop, yBot, INK, 3);
  flag(cv, x + 3, yTop, w, h, stripes);
}

function ballotBox(cv: Canvas, x: number, y: number, w: number, h: number, body: number, lid: number): void {
  cv.rect(x, y, w, h, body);
  cv.rect(x - 4, y - 10, w + 8, 14, lid);
  cv.rect(x + Math.floor(w / 2) - 14, y - 6, 28, 5, INK); // slot
  cv.rect(x, y, w, h, body); // restore body over slot edges
  cv.rect(x + Math.floor(w / 2) - 14, y - 6, 28, 5, CREAM);
  // ballot paper sticking out of the slot
  cv.tri(x + Math.floor(w / 2) - 16, y - 6, x + Math.floor(w / 2) + 10, y - 6, x + Math.floor(w / 2) - 2, y - 52, WHITE);
  cv.tri(x + Math.floor(w / 2) + 10, y - 6, x + Math.floor(w / 2) + 26, y - 44, x + Math.floor(w / 2) - 2, y - 52, WHITE);
  cv.line(x + Math.floor(w / 2) - 8, y - 34, x + Math.floor(w / 2) + 6, y - 30, RED, 3);
  cv.line(x + Math.floor(w / 2) - 6, y - 24, x + Math.floor(w / 2) + 8, y - 20, RED, 3);
  // red seal
  cv.circle(x + Math.floor(w / 2), y + Math.floor(h * 0.62), 12, RED);
  cv.circle(x + Math.floor(w / 2), y + Math.floor(h * 0.62), 6, WHITE);
}

// ---------------------------------------------------------------- story data
const MICRO: string[] = [
  "SAUDI ARABIA - MISSILE AT RIYADH DOWNED; JAZAN HIT",
  "FALKLANDS - COURT REJECTS ARGENTINA BID, 18-3",
  "USA - HACKERS BREACH AIR FORCE CLOUD ONE",
  "JAPAN - 56.3 TRILLION YEN DEFENCE PLAN EYED",
  "INDIA - LOK SABHA TO GROW TO 850 SEATS",
  "ALBANIA - STUDENT PROTEST TURNS VIOLENT",
  "KENYA - CULT LEADER GUILTY OVER 123 DEATHS",
  "CANADA - TOP COURT UPHOLDS QUEBEC BILL 21, 6-1",
  "PERU - HELICOPTER CRASH KILLS 8 IN VRAEM",
  "COSTA RICA - UN RAPPORTEUR BARRED, FLIES TO MEXICO",
  "GAZA - AL-HAYYA'S SON SURVIVES STRIKE",
  "CHESS - GUKESH DRAWS GAME 4; MATCH LEVEL 2-2",
  "FRANCE - IN TECHNICAL RECESSION, INSEE SAYS",
  "KUWAIT - DRONE ATTACK KILLS 2 ITALIANS",
  "AUSTRALIA - CONSERVATIVES WIN VICTORIA",
  "OIL - OPEC+ MEETS SUNDAY; OUTPUT TO HOLD",
  "SPORT - USC ROUTS UCLA 45-10, ENDS PLAYOFF HOPES",
  "BRITAIN - DWP CYBER INCIDENT HITS BENEFITS",
  "BRITAIN - PRINCESS OF WALES FILM 'HEAL' AIRS",
  "BRITAIN - NET MIGRATION FALLS TO 77,000",
  "BRITAIN - ENERGY BILLS TO RISE 26% IN JANUARY",
  "LONDON - LONDON MUSEUM OPENS AFTER REBUILD",
  "THE HAGUE - DUTERTE ICC TRIAL OPENS MONDAY",
  "RIYADH - PAKISTAN, TURKEY VOW TO DEFEND SAUDI",
  "SPAIN - 14 MIGRANTS DIE OFF CANARY ISLANDS",
  "NEW ZEALAND - LUXON WINS 65 OF 130 SEATS",
  "USA - THANKSGIVING STORM CUTS POWER TO 800,000",
  "WORLD - UN WARNS HUNGER TO WORSEN IN 16 HOTSPOTS",
  "EUROPE - EU SUMMIT ENDS WITH NO BUDGET DEAL",
  "AVIATION - NORSE ATLANTIC GOES BANKRUPT",
  "CHINA - J-35A STEALTH JET STARS AT ZHUHAI",
  "RUSSIA - PUTIN UNVEILS NEW NUCLEAR SUBMARINE",
  "MEXICO - SLAMS US CARTEL-REPORTING HOTLINE",
  "GAZA - ISRAEL KILLS FOUR AS CEASEFIRE STRAINS",
  "CHINA - STOCKS POST BIGGEST RISE IN 2 YEARS",
  "BRITAIN - TAKE THAT SCORE 10TH NO. 1 ALBUM",
  "GULF - US DISABLES SHIP BREACHING IRAN BLOCKADE",
  "PHILIPPINES - PROSECUTORS EYE DUTERTE TESTIMONY",
  "LIBYA - MIGRANT BOAT CAPSIZES OFF COAST",
  "BRITAIN - DRONE ATTACK AT RAF BASE REPELLED",
  "BRITAIN - FLU ADMISSIONS JUMP 80% IN A WEEK",
  "UKRAINE - TRUMP SEES DEAL AS 'STRONG POSSIBILITY'",
];

// ---------------------------------------------------------------- build
function build(): Buffer {
  const cv = new Canvas();

  // ---- masthead band (0..108 navy, gold rule 108..112)
  cv.rect(0, 0, W, 108, NAVY);
  cv.rect(0, 108, W, 4, GOLD);
  drawCentered(cv, "THE WORLD IN ONE DAY", 512, 22, 7, WHITE, { bold: true });
  cv.hline(352, 672, 84, GOLD, 2);
  drawCentered(cv, "SUNDAY - 29 NOVEMBER 2026", 512, 90, 2, GOLD_LT, { spacing: 2 });

  // ---- lead hero (120..468)
  const LX = 24;
  const LY = 120;
  const LW = 520;
  const LH = 348;
  // sky + hills + ground
  cv.rect(LX, LY, LW, LH, SKY);
  cv.setClip(LX, LY, LW, LH);
  cv.circle(LX + 448, LY + 52, 30, GOLD);
  cv.circle(LX + 448, LY + 52, 22, GOLD_LT);
  cv.circle(LX + 90, LY + 46, 16, WHITE);
  cv.circle(LX + 112, LY + 40, 20, WHITE);
  cv.circle(LX + 136, LY + 48, 14, WHITE);
  cv.circle(LX + 330, LY + 74, 12, WHITE);
  cv.circle(LX + 348, LY + 68, 16, WHITE);
  cv.circle(LX + 366, LY + 76, 11, WHITE);
  cv.circle(LX + 60, LY + 300, 150, GREEN);
  cv.circle(LX + 470, LY + 320, 170, GREEN_DK);
  cv.rect(LX, LY + 268, LW, 80, SAND);
  cv.hline(LX, LX + LW - 1, LY + 268, INK, 2);
  // three flags behind the box
  flagPole(cv, LX + 60, LY + 96, LY + 268, 64, 40, [RED, WHITE, RED]);
  flagPole(cv, LX + 400, LY + 96, LY + 268, 64, 40, [NAVY2, WHITE, NAVY2]);
  flagPole(cv, LX + 230, LY + 76, LY + 268, 64, 40, [GREEN_DK, WHITE, GREEN_DK]);
  // ballot box
  ballotBox(cv, LX + 176, LY + 196, 168, 72, NAVY, RED);
  cv.clearClip();
  // thin navy frame
  cv.hline(LX, LX + LW - 1, LY, NAVY, 3);
  cv.hline(LX, LX + LW - 1, LY + LH - 1, NAVY, 3);
  cv.vline(LX, LY, LY + LH - 1, NAVY, 3);
  cv.vline(LX + LW - 1, LY, LY + LH - 1, NAVY, 3);

  // lead text (right of panel)
  const TX = 576;
  const TW = 1000 - TX;
  drawText(cv, "TAIWAN - ELECTION", TX, 128, 2, RED, { bold: true });
  cv.hline(TX, TX + 120, 152, RED, 3);
  drawWrapped(cv, "TAIPEI STAYS BLUE, TAIWAN VOTES NUCLEAR BACK", TX, 168, TW, 4, INK, 38, { bold: true, maxLines: 4 });
  drawWrapped(
    cv,
    "KMT KEEPS TAIPEI AS CHIANG BEATS SHEN 53.8% TO 45.6%. THE DPP GAINS SIX SEATS, AND VOTERS END THE NUCLEAR-FREE POLICY.",
    TX, 330, TW, 2, GREY, 18, { maxLines: 5 },
  );
  drawText(cv, "TAIPEI, NOV 28 - AP", TX, 436, 2, GREY, { spacing: 1 });

  // ---- rule
  cv.hline(24, 1000, 478, NAVY, 2);

  // ---- mid row (490..676)
  const mid = [
    {
      x: 24, kicker: "SPAIN - ELECTION",
      head: "SPAIN VOTES IN A SNAP ELECTION",
      deck: "PP LEADS THE POLLS BUT NEEDS VOX TO GOVERN. 38.6M VOTERS DECIDE 350 SEATS.",
      kind: "spain",
    },
    {
      x: 524, kicker: "LOS ANGELES - QUAKE",
      head: "M5.0 QUAKE RATTLES LOS ANGELES",
      deck: "OFF MANHATTAN BEACH, DOZENS OF AFTERSHOCKS FOLLOW. NO MAJOR DAMAGE REPORTED.",
      kind: "quake",
    },
  ];
  for (const m of mid) {
    const w = 476;
    const y = 490;
    // illustration strip (88px)
    cv.rect(m.x, y, w, 88, m.kind === "spain" ? 0xf3e2c2 : SKY);
    cv.setClip(m.x, y, w, 88);
    if (m.kind === "spain") {
      cv.circle(m.x + 420, y + 26, 18, GOLD);
      flagPole(cv, m.x + 40, y + 14, y + 88, 58, 36, [RED, GOLD, RED]);
      ballotBox(cv, m.x + 200, y + 42, 96, 46, NAVY, RED);
      cv.rect(m.x, y + 80, w, 8, GREEN_DK);
    } else {
      cv.circle(m.x + 60, y + 62, 60, STEEL);
      cv.rect(m.x + 20, y + 28, 60, 60, STEEL);
      cv.rect(m.x + 100, y + 40, 48, 48, 0x6e7787);
      cv.rect(m.x + 330, y + 20, 70, 68, STEEL);
      cv.rect(m.x + 410, y + 46, 44, 42, 0x6e7787);
      cv.line(m.x, y + 88, m.x + 120, y + 72, INK, 3);
      cv.line(m.x + 120, y + 72, m.x + 210, y + 88, INK, 3);
      cv.line(m.x + 210, y + 88, m.x + 320, y + 74, INK, 3);
      cv.line(m.x + 320, y + 74, m.x + 476, y + 88, INK, 3);
      cv.burst(m.x + 250, y + 38, 16, 7, 8, ORANGE);
      cv.circle(m.x + 250, y + 38, 7, RED);
    }
    cv.clearClip();
    cv.hline(m.x, m.x + w - 1, y + 88, NAVY, 2);
    drawText(cv, m.kicker, m.x, y + 96, 2, RED, { bold: true });
    drawWrapped(cv, m.head, m.x, y + 114, w, 3, INK, 25, { bold: true, maxLines: 2 });
    drawWrapped(cv, m.deck, m.x, y + 164, w, 2, GREY, 14, { maxLines: 2 });
  }

  // ---- rule
  cv.hline(24, 1000, 686, NAVY, 2);

  // ---- small row (698..864)
  const small = [
    {
      x: 24, kicker: "AFGHANISTAN - BLAST",
      head: "BLAST AT SCHOOL KILLS 10",
      deck: "110 HURT, MOSTLY CHILDREN, IN A MINING BLAST.",
      kind: "school",
    },
    {
      x: 353, kicker: "MYANMAR - STRIKES",
      head: "MYANMAR STRIKES KILL DOZENS",
      deck: "WEDDING AND SCHOOL HIT IN THREE DAYS OF RAIDS.",
      kind: "temple",
    },
    {
      x: 682, kicker: "UKRAINE - WAR",
      head: "DRONE WAR KILLS 9 IN UKRAINE",
      deck: "SEVEN DIE IN NIZHYN; MOSCOW CLAIMS 1,246 DOWNED.",
      kind: "drone",
    },
  ];
  for (const s of small) {
    const w = 317;
    const y = 694;
    cv.rect(s.x, y, w, 72, SKY);
    cv.setClip(s.x, y, w, 72);
    if (s.kind === "school") {
      cv.rect(s.x + 16, y + 26, 120, 46, CREAM);
      cv.tri(s.x + 10, y + 28, s.x + 142, y + 28, s.x + 76, y + 6, RED);
      cv.rect(s.x + 30, y + 40, 18, 18, NAVY2);
      cv.rect(s.x + 62, y + 40, 18, 18, NAVY2);
      cv.rect(s.x + 94, y + 40, 18, 18, NAVY2);
      cv.burst(s.x + 250, y + 32, 28, 13, 10, ORANGE);
      cv.circle(s.x + 250, y + 32, 11, RED);
      cv.circle(s.x + 222, y + 16, 10, WHITE);
      cv.circle(s.x + 240, y + 10, 12, WHITE);
    } else if (s.kind === "temple") {
      cv.rect(s.x, y + 60, w, 12, GREEN_DK);
      cv.tri(s.x + 118, y + 66, s.x + 198, y + 66, s.x + 158, y + 18, GOLD);
      cv.rect(s.x + 138, y + 50, 40, 16, GOLD);
      cv.rect(s.x + 128, y + 36, 60, 14, GOLD);
      cv.circle(s.x + 158, y + 14, 5, GOLD);
      cv.circle(s.x + 60, y + 24, 12, WHITE);
      cv.circle(s.x + 80, y + 16, 14, WHITE);
      cv.circle(s.x + 250, y + 20, 11, WHITE);
      cv.burst(s.x + 268, y + 48, 12, 5, 8, ORANGE);
    } else {
      cv.rect(s.x, y, w, 72, 0x2c3a55);
      cv.rect(s.x + 16, y + 38, 40, 34, STEEL);
      cv.rect(s.x + 70, y + 26, 30, 46, 0x6e7787);
      cv.rect(s.x + 110, y + 44, 56, 28, STEEL);
      cv.rect(s.x + 180, y + 32, 36, 40, 0x6e7787);
      cv.rect(s.x + 230, y + 48, 60, 24, STEEL);
      // quadcopter drone
      cv.rect(s.x + 236, y + 12, 26, 10, WHITE);
      cv.line(s.x + 228, y + 10, s.x + 236, y + 14, WHITE, 2);
      cv.line(s.x + 262, y + 14, s.x + 272, y + 10, WHITE, 2);
      cv.circle(s.x + 226, y + 8, 5, GOLD_LT);
      cv.circle(s.x + 274, y + 8, 5, GOLD_LT);
      cv.burst(s.x + 60, y + 22, 12, 5, 8, ORANGE);
      cv.circle(s.x + 60, y + 22, 5, RED);
    }
    cv.clearClip();
    cv.hline(s.x, s.x + w - 1, y + 72, NAVY, 2);
    drawText(cv, s.kicker, s.x, y + 78, 2, RED, { bold: true });
    drawWrapped(cv, s.head, s.x, y + 96, w, 3, INK, 24, { bold: true, maxLines: 2 });
    drawWrapped(cv, s.deck, s.x, y + 144, w, 2, GREY, 14, { maxLines: 2 });
  }

  // ---- ALSO TODAY band (876..1006 navy)
  cv.rect(0, 876, W, 130, NAVY);
  cv.rect(0, 876, W, 3, GOLD);
  drawText(cv, "ALSO TODAY:", 24, 888, 2, GOLD_LT, { bold: true });
  const colX = [24, 352, 680];
  const colW = 320;
  for (let i = 0; i < MICRO.length; i++) {
    const col = Math.floor(i / 14);
    const row = i % 14;
    const x = colX[col];
    const y = 906 + row * 7;
    const line = norm(MICRO[i]);
    const dash = line.indexOf(" - ");
    const head = dash > 0 ? line.slice(0, dash) : line;
    const rest = dash > 0 ? line.slice(dash) : "";
    let cx = x;
    cx = drawText(cv, head, cx, y, 1, GOLD_LT, { spacing: 0, bold: false });
    if (rest) drawText(cv, rest, cx, y, 1, WHITE, { spacing: 0 });
  }

  // ---- footer
  drawCentered(cv, "SUNDAY 29 NOVEMBER 2026 - EVENTS REPORTED THAT DAY", 512, 1012, 1, GREY, { spacing: 1 });

  return encodePNG(cv);
}

// ---------------------------------------------------------------- output
function resolveOutput(): string {
  const envDir = process.env.MAKEFUN_OUTPUT_DIR;
  if (envDir) return join(envDir, "entry.png");
  const envPath = process.env.OUTPUT_PATH;
  if (envPath) return envPath.endsWith(".png") ? envPath : join(envPath, "entry.png");
  const arg = process.argv[2];
  if (arg) return arg.endsWith(".png") ? arg : join(arg, "entry.png");
  return "/output/entry.png";
}

function main(): void {
  const png = build();
  const out = resolveOutput();
  mkdirSync(dirname(resolve(out)), { recursive: true });
  writeFileSync(out, png);
}

main();
