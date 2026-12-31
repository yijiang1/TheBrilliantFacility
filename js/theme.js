// ════════════════════════════════════════════════════════════════
//  THEME — the game's look and feel.
//
//  Palette, typefaces, drawn vector icons, shared UI pieces, small
//  animations ("juice") and synthesized sound effects. Nothing in this
//  file changes game rules: scenes only call it to draw and to play
//  feedback. Loads after data.js and before every scene.
//
//  Direction: a synchrotron control room at night. Deep blue-slate
//  surfaces, synchrotron-light cyan for the beam and for "go", amber
//  for money and caution, green for done, red for faults.
// ════════════════════════════════════════════════════════════════

const TH = {
  bg0: 0x07111b, bg1: 0x0b1825, bg2: 0x102131, bg3: 0x16304a, bg4: 0x1d3c58,
  line: 0x22425b, lineHi: 0x3a6b8c,
  ink: '#e8f1f7', ink2: '#a3bccd', ink3: '#6f899b',
  cyan: 0x5fd3ff, cyanS: '#5fd3ff', beam: 0xc8f6ff,
  amber: 0xffb84d, amberS: '#ffc261',
  green: 0x4fe0a0, greenS: '#5ee8aa',
  red: 0xff5d5d, redS: '#ff7676',
  violet: 0xb07cff,
  wet: 0x47b5ff, wetS: '#7cccff', dry: 0xe8b04f, dryS: '#f2c46e',
};

// Family names have no spaces: Phaser splits a style's font string on spaces.
const FONT_D = 'TBFDisplay,Arial,sans-serif';   // Chakra Petch — titles, labels, numbers
const FONT_B = 'TBFBody,Arial,sans-serif';      // Inter — body copy
const fD = (px, w = 600) => `${w} ${px}px ${FONT_D}`;
const fB = (px, w = 400) => `${w} ${px}px ${FONT_B}`;
const hexS = n => '#' + (n >>> 0).toString(16).padStart(6, '0');

// ── Text: one typeface everywhere, emoji swapped for clean glyphs ──
// Colour emoji render differently on every OS and clash with the art,
// so text keeps only monochrome symbols that take the text colour.
const TBF_EMOJI_ANY = /[☀-➿⭐▶◀⏩⏱\uD83C-\uD83E]/;
const TBF_EMOJI = [
  [/⭐️?/g, '★'],
  [/💰️? ?/g, '$'],                        // 💰 → $
  [/✅️?/g, '✓'],
  [/❌️?|✗/g, '✕'],
  [/⚠️?/g, '⚠︎'],
  [/❄️?/g, '❄︎'],
  [/▶️?/g, '›'],
  [/◀️?/g, '‹'],
  [/(?:🧪|🔩|📄|🤖|⚡|⚙|🔒|📦|📋|🏆|💥|🔬|🎓|💾|💻|⏱|🎉|🔧|🫠|⏩)️? ?/g, ''],
];
function tbfCleanText(t) {
  if (Array.isArray(t)) return t.map(tbfCleanText);
  if (typeof t !== 'string' || !TBF_EMOJI_ANY.test(t)) return t;
  for (const [re, rep] of TBF_EMOJI) t = t.replace(re, rep);
  return t;
}
function tbfStyle(style) {
  if (!style || typeof style.font !== 'string' || style.font.includes('TBF')) return style;
  if (!/\bArial\b/.test(style.font)) return style;
  return { ...style, font: style.font.replace(/\bArial\b/, FONT_B) };
}
(function patchTextForTheme() {
  const F = Phaser.GameObjects.GameObjectFactory.prototype;
  const origText = F.text;
  F.text = function (x, y, text, style) {
    return origText.call(this, x, y, tbfCleanText(text), tbfStyle(style));
  };
  const proto = (Phaser.GameObjects.Text || Phaser.GameObjects.GameObject || {}).prototype;
  if (proto && proto.setText && !proto.__tbfThemed) {
    const origSet = proto.setText, origStyle = proto.setStyle;
    proto.setText = function (v) { return origSet.call(this, tbfCleanText(v)); };
    if (origStyle) proto.setStyle = function (s) { return origStyle.call(this, tbfStyle(s)); };
    proto.__tbfThemed = true;
  }
})();

// Cosmetic randomness (particles, blinking) uses its own generator so it
// never shifts the game's Math.random stream; simulator runs stay identical.
const tbfVisRand = (() => {
  let a = 0x2f6b5c1d;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
})();
const tbfVisBetween = (lo, hi) => lo + Math.floor(tbfVisRand() * (hi - lo + 1));

// Start the game once the typefaces are ready, so text is measured with
// the right glyphs. Without a font API (the simulator) it starts at once.
function tbfWhenFontsReady(start) {
  const fonts = typeof document !== 'undefined' && document.fonts;
  if (!fonts || typeof fonts.load !== 'function') { start(); return; }
  let done = false;
  const go = () => { if (!done) { done = true; start(); } };
  Promise.all([fD(16, 500), fD(16, 600), fD(16, 700), fB(16, 400), fB(16, 700)].map(f => fonts.load(f)))
    .then(go, go);
  setTimeout(go, 2500);
}

// ── Geometry ────────────────────────────────────────────────────
function tbfRotRect(cx, cy, w, h, rad) {
  const c = Math.cos(rad), s = Math.sin(rad);
  return [[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([x, y]) => ({ x: cx + x*c - y*s, y: cy + x*s + y*c }));
}

// ── Drawn icons ─────────────────────────────────────────────────
// TBFIcon.draw(graphics, kind, x, y, size, colour, alpha)
const TBFIcon = {
  draw(g, kind, x, y, s = 16, col = 0xffffff, a = 1) {
    const r = s / 2;
    g.fillStyle(col, a); g.lineStyle(Math.max(1.5, s / 9), col, a);
    switch (kind) {
      case 'star': {
        const pts = [];
        for (let i = 0; i < 10; i++) {
          const rr = i % 2 ? r * 0.45 : r, an = -Math.PI / 2 + i * Math.PI / 5;
          pts.push({ x: x + Math.cos(an) * rr, y: y + Math.sin(an) * rr });
        }
        g.fillPoints(pts, true); break;
      }
      case 'coin':
        g.fillCircle(x, y, r);
        g.fillStyle(0x000000, 0.28 * a); g.fillCircle(x, y, r * 0.62);
        g.fillStyle(col, a); g.fillRect(x - r * 0.12, y - r * 0.45, r * 0.24, r * 0.9);
        break;
      case 'flask':                                      // wet lab
        g.fillRect(x - r * 0.22, y - r, r * 0.44, r * 0.7);
        g.fillTriangle(x - r * 0.22, y - r * 0.35, x + r * 0.22, y - r * 0.35, x + r * 0.85, y + r * 0.85);
        g.fillTriangle(x - r * 0.22, y - r * 0.35, x - r * 0.85, y + r * 0.85, x + r * 0.85, y + r * 0.85);
        break;
      case 'gear': {                                     // dry lab
        const teeth = 8, pts = [];
        for (let i = 0; i < teeth * 2; i++) {
          const rr = i % 2 ? r * 0.72 : r, an = i * Math.PI / teeth;
          pts.push({ x: x + Math.cos(an) * rr, y: y + Math.sin(an) * rr });
        }
        g.fillPoints(pts, true);
        g.fillStyle(0x000000, 0.45 * a); g.fillCircle(x, y, r * 0.32);
        break;
      }
      case 'hex': {
        const pts = [];
        for (let i = 0; i < 6; i++) { const an = Math.PI / 6 + i * Math.PI / 3; pts.push({ x: x + Math.cos(an) * r, y: y + Math.sin(an) * r }); }
        g.strokePoints(pts, true);
        g.fillCircle(x, y, r * 0.3);
        break;
      }
      case 'vial':                                       // sample held
        g.strokeRoundedRect(x - r * 0.38, y - r, r * 0.76, r * 2, r * 0.3);
        g.fillRect(x - r * 0.38, y, r * 0.76, r * 0.8);
        break;
      case 'monitor':                                    // control room
        g.strokeRect(x - r, y - r * 0.7, s, r * 1.2);
        g.fillRect(x - r * 0.15, y + r * 0.5, r * 0.3, r * 0.3);
        g.fillRect(x - r * 0.5, y + r * 0.8, r, r * 0.16);
        g.fillStyle(col, 0.5 * a); g.fillRect(x - r * 0.75, y - r * 0.45, r * 1.5, r * 0.7);
        break;
      case 'trefoil': {                                  // radiation area (hutch)
        g.fillCircle(x, y, r * 0.18);
        for (let i = 0; i < 3; i++) {
          const a0 = -Math.PI / 2 + i * 2 * Math.PI / 3 - Math.PI / 6;
          g.slice(x, y, r, a0, a0 + Math.PI / 3, false); g.fillPath();
        }
        g.fillStyle(0x000000, 0.55 * a); g.fillCircle(x, y, r * 0.3);
        g.fillStyle(col, a); g.fillCircle(x, y, r * 0.16);
        break;
      }
      case 'clock':
        g.strokeCircle(x, y, r * 0.9);
        g.lineBetween(x, y, x, y - r * 0.55); g.lineBetween(x, y, x + r * 0.4, y);
        break;
      case 'doc':
        g.strokeRect(x - r * 0.7, y - r, r * 1.4, s);
        g.lineBetween(x - r * 0.4, y - r * 0.4, x + r * 0.4, y - r * 0.4);
        g.lineBetween(x - r * 0.4, y, x + r * 0.4, y);
        g.lineBetween(x - r * 0.4, y + r * 0.4, x + r * 0.15, y + r * 0.4);
        break;
      case 'cap':                                        // graduate cap (train postdoc)
        g.fillTriangle(x - r, y - r * 0.2, x, y - r * 0.7, x + r, y - r * 0.2);
        g.fillTriangle(x - r, y - r * 0.2, x, y + r * 0.3, x + r, y - r * 0.2);
        g.fillRect(x - r * 0.5, y, r, r * 0.45);
        break;
      case 'robot':
        g.fillRoundedRect(x - r * 0.8, y - r * 0.5, r * 1.6, r * 1.3, r * 0.25);
        g.fillRect(x - r * 0.06, y - r, r * 0.12, r * 0.5);
        g.fillCircle(x, y - r, r * 0.16);
        g.fillStyle(0x000000, 0.5 * a);
        g.fillCircle(x - r * 0.35, y, r * 0.18); g.fillCircle(x + r * 0.35, y, r * 0.18);
        break;
      case 'trophy':
        g.fillRect(x - r * 0.6, y - r, r * 1.2, r * 0.9);
        g.fillTriangle(x - r * 0.6, y - r * 0.1, x + r * 0.6, y - r * 0.1, x, y + r * 0.35);
        g.fillRect(x - r * 0.1, y + r * 0.2, r * 0.2, r * 0.5);
        g.fillRect(x - r * 0.5, y + r * 0.7, r, r * 0.25);
        g.strokeCircle(x - r * 0.7, y - r * 0.5, r * 0.3); g.strokeCircle(x + r * 0.7, y - r * 0.5, r * 0.3);
        break;
      case 'check':
        g.lineStyle(Math.max(2, s / 6), col, a);
        g.beginPath(); g.moveTo(x - r * 0.7, y); g.lineTo(x - r * 0.15, y + r * 0.55); g.lineTo(x + r * 0.75, y - r * 0.55); g.strokePath();
        break;
      case 'warn':
        g.fillTriangle(x, y - r, x + r, y + r * 0.8, x - r, y + r * 0.8);
        g.fillStyle(0x000000, 0.7 * a);
        g.fillRect(x - r * 0.09, y - r * 0.35, r * 0.18, r * 0.6); g.fillRect(x - r * 0.09, y + r * 0.38, r * 0.18, r * 0.18);
        break;
      case 'user':
        g.fillCircle(x, y - r * 0.4, r * 0.42);
        g.fillEllipse(x, y + r * 0.62, r * 1.5, r * 0.9);
        break;
      case 'sound':
        g.fillRect(x - r * 0.85, y - r * 0.3, r * 0.45, r * 0.6);
        g.fillTriangle(x - r * 0.45, y - r * 0.3, x + r * 0.1, y - r * 0.8, x + r * 0.1, y + r * 0.8);
        g.fillTriangle(x - r * 0.45, y - r * 0.3, x - r * 0.45, y + r * 0.3, x + r * 0.1, y + r * 0.8);
        break;
      case 'ring':
        g.strokeCircle(x, y, r * 0.8); g.fillCircle(x + r * 0.8, y, r * 0.22);
        break;
      default:
        g.fillCircle(x, y, r * 0.5);
    }
    return g;
  },
};

// ── UI pieces ───────────────────────────────────────────────────
const TBFUI = {
  // Full-screen backdrop: deep gradient, faint blueprint grid, soft glow.
  backdrop(scene, { top = 0, glowX = GW / 2, glowY = GH / 2, depth = 0 } = {}) {
    const g = scene.add.graphics().setDepth(depth);
    g.fillStyle(TH.bg0, 1); g.fillRect(0, top, GW, GH - top);         // canvas renderer ignores gradients
    g.fillGradientStyle(TH.bg1, TH.bg1, TH.bg0, TH.bg0, 1);
    g.fillRect(0, top, GW, GH - top);
    for (let i = 7; i >= 1; i--) {
      g.fillStyle(0x1b4a6e, 0.035);
      g.fillCircle(glowX, glowY, Math.max(GW, GH) * 0.09 * i);
    }
    g.lineStyle(1, 0x2a5578, 0.13);
    for (let x = 0; x < GW; x += 32) g.lineBetween(x, top, x, GH);
    for (let y = top; y < GH; y += 32) g.lineBetween(0, y, GW, y);
    g.lineStyle(1, 0x2a5578, 0.22);
    for (let x = 0; x < GW; x += 160) g.lineBetween(x, top, x, GH);
    for (let y = top; y < GH; y += 160) g.lineBetween(0, y, GW, y);
    return g;
  },

  // Rounded panel with a drop shadow and an optional coloured top edge.
  panel(scene, x, y, w, h, { fill = TH.bg2, alpha = 0.96, stroke = TH.line, radius = 10, accent = null, shadow = true, depth = 0 } = {}) {
    const g = scene.add.graphics().setDepth(depth);
    if (shadow) { g.fillStyle(0x000000, 0.35); g.fillRoundedRect(x + 3, y + 6, w, h, radius); }
    g.fillStyle(fill, alpha); g.fillRoundedRect(x, y, w, h, radius);
    g.lineStyle(1, stroke, 1); g.strokeRoundedRect(x, y, w, h, radius);
    if (accent !== null) { g.fillStyle(accent, 1); g.fillRect(x + radius, y, w - radius * 2, 3); }
    return g;
  },

  // Standard top bar used by the menu screens.
  header(scene, title, sub, { h = 68 } = {}) {
    const g = scene.add.graphics();
    g.fillStyle(TH.bg1, 0.96); g.fillRect(0, 0, GW, h);
    g.fillStyle(TH.cyan, 0.9); g.fillRect(0, h - 2, GW, 2);
    g.fillStyle(TH.cyan, 0.12); g.fillRect(0, h, GW, 6);
    TBFUI.logoMark(g, 34, h / 2, 13);
    const objs = [g,
      scene.add.text(64, h / 2, 'THE BRILLIANT FACILITY', { font: fD(14, 700), color: TH.ink, letterSpacing: 2 }).setOrigin(0, 0.5),
      scene.add.text(GW / 2, h / 2 - 9, title, { font: fD(22, 700), color: TH.ink, letterSpacing: 3 }).setOrigin(0.5),
    ];
    if (sub) objs.push(scene.add.text(GW / 2, h / 2 + 15, sub, { font: fD(11, 600), color: TH.cyanS, letterSpacing: 3 }).setOrigin(0.5));
    return objs;
  },

  // The game's mark: a storage ring with one beamline tangent.
  logoMark(g, x, y, r) {
    g.lineStyle(3, TH.cyan, 1); g.strokeCircle(x, y, r);
    g.lineStyle(2, TH.beam, 0.9); g.lineBetween(x + r * 0.7, y - r * 0.7, x + r * 1.7, y - r * 1.7 + r);
    g.fillStyle(TH.beam, 1); g.fillCircle(x + r * 0.7, y - r * 0.7, 2.5);
    g.fillStyle(TH.amber, 1); g.fillCircle(x - r, y, 2.5);
  },

  // Keyboard key glyph: a small rounded cap with the key's name.
  keycap(scene, x, y, label, { size = 12, depth = 0 } = {}) {
    return scene.add.text(x, y, label, {
      font: fD(size, 700), color: '#071521', backgroundColor: '#cfe9f7',
      padding: { x: 7, y: 3 },
    }).setOrigin(0.5).setDepth(depth);
  },

  // Give a rectangle-based button hover colours and a press squash.
  hover(rect, base, over, { txt = null, enabled = () => true } = {}) {
    rect.on('pointerover', () => { if (enabled()) { rect.setFillStyle(over); TBFSfx.play('hover'); } });
    rect.on('pointerout', () => { if (enabled()) rect.setFillStyle(base); });
    rect.on('pointerdown', () => { if (enabled() && txt && rect.scene) TBFFx.squash(rect.scene, [rect, txt]); });
    return rect;
  },
};

// ── Juice: small animations that make actions feel good ───────────
const TBFFx = {
  // Floating text that rises and fades — "+12 ★", "SAMPLE COLLECTED".
  pop(scene, x, y, text, color = TH.ink, { size = 15, rise = 34, dur = 900, depth = 40 } = {}) {
    const t = scene.add.text(x, y, text, {
      font: fD(size, 700), color, stroke: '#04101a', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(depth);
    t.setScale(0.6);
    scene.tweens.add({ targets: t, scale: 1, duration: 140, ease: 'Back.Out' });
    scene.tweens.add({ targets: t, y: y - rise, alpha: 0, delay: dur * 0.35, duration: dur * 0.65, ease: 'Sine.In',
      onComplete: () => t.destroy() });
    return t;
  },

  // A ring of sparks bursting outward.
  burst(scene, x, y, color = TH.cyan, { n = 10, dist = 26, depth = 39 } = {}) {
    for (let i = 0; i < n; i++) {
      const an = (i / n) * Math.PI * 2 + tbfVisRand() * 0.4;
      const d = scene.add.circle(x, y, 2.5, color).setDepth(depth);
      scene.tweens.add({ targets: d, x: x + Math.cos(an) * dist, y: y + Math.sin(an) * dist, alpha: 0, scale: 0.3,
        duration: 420 + tbfVisRand() * 160, ease: 'Cubic.Out', onComplete: () => d.destroy() });
    }
    const ring = scene.add.circle(x, y, 6, color, 0).setStrokeStyle(2, color, 0.9).setDepth(depth);
    scene.tweens.add({ targets: ring, scale: 4, alpha: 0, duration: 420, ease: 'Cubic.Out', onComplete: () => ring.destroy() });
  },

  // An expanding outline — used when a station becomes ready.
  ripple(scene, x, y, color = TH.green, { r = 18, depth = 26 } = {}) {
    const c = scene.add.circle(x, y, r, color, 0).setStrokeStyle(2, color, 0.9).setDepth(depth);
    scene.tweens.add({ targets: c, scale: 2.2, alpha: 0, duration: 600, ease: 'Sine.Out', onComplete: () => c.destroy() });
  },

  squash(scene, targets, amount = 0.94) {
    scene.tweens.add({ targets, scaleX: amount, scaleY: amount, duration: 70, yoyo: true, ease: 'Sine.InOut' });
  },

  shake(scene, intensity = 0.004, dur = 180) {
    const cam = scene.cameras && scene.cameras.main;
    if (cam && cam.shake) cam.shake(dur, intensity);
  },

  // Scene entrance: fade up from the backdrop colour.
  enter(scene, dur = 260) {
    const cam = scene.cameras && scene.cameras.main;
    if (cam && cam.fadeIn) cam.fadeIn(dur, 7, 17, 27);
  },

  // Bring a list of objects in with a short stagger.
  stagger(scene, objs, { dy = 14, delay = 40, dur = 260 } = {}) {
    objs.forEach((o, i) => {
      if (!o || o.alpha === 0) return;
      const ty = o.y, ta = o.alpha;
      o.y = ty + dy; o.alpha = 0;
      scene.tweens.add({ targets: o, y: ty, alpha: ta, delay: i * delay, duration: dur, ease: 'Cubic.Out' });
    });
  },
};

// ── Sound: tiny synthesized effects, no audio files ─────────────
// Starts on the first key press or click (browsers require a gesture).
// M toggles mute; the choice is remembered.
const TBFSfx = {
  ctx: null, master: null, _last: {},
  muted: (() => { try { return localStorage.getItem('tbf_muted') === '1'; } catch { return false; } })(),
  _init() {
    if (this.ctx) return true;
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return false;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.22;
      this.master.connect(this.ctx.destination);
    } catch { this.ctx = null; return false; }
    return true;
  },
  unlock() { if (this._init() && this.ctx.state === 'suspended') this.ctx.resume(); },
  toggleMute() {
    this.muted = !this.muted;
    try { localStorage.setItem('tbf_muted', this.muted ? '1' : '0'); } catch {}
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.22;
    return this.muted;
  },
  _tone(freq, dur, { type = 'sine', vol = 0.5, at = 0, slide = 0 } = {}) {
    const c = this.ctx, t = c.currentTime + at;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  },
  play(name) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (now - (this._last[name] || 0) < 0.05) return;     // no machine-gun repeats
    this._last[name] = now;
    const T = (f, d, o) => this._tone(f, d, o);
    switch (name) {
      case 'hover':   T(1400, 0.03, { type: 'sine', vol: 0.06 }); break;
      case 'click':   T(880, 0.05, { type: 'triangle', vol: 0.25 }); T(1320, 0.04, { type: 'sine', vol: 0.12, at: 0.02 }); break;
      case 'pickup':  T(520, 0.08, { type: 'triangle', vol: 0.35, slide: 360 }); break;
      case 'drop':    T(700, 0.09, { type: 'triangle', vol: 0.32, slide: -260 }); break;
      case 'start':   T(330, 0.12, { type: 'sawtooth', vol: 0.12 }); T(495, 0.16, { type: 'triangle', vol: 0.22, at: 0.06 }); break;
      case 'ready':   T(988, 0.1, { type: 'sine', vol: 0.25 }); T(1319, 0.14, { type: 'sine', vol: 0.2, at: 0.08 }); break;
      case 'success': [523, 659, 784].forEach((f, i) => T(f, 0.16, { type: 'triangle', vol: 0.28, at: i * 0.07 })); break;
      case 'complete':[523, 659, 784, 1047].forEach((f, i) => T(f, 0.22, { type: 'triangle', vol: 0.3, at: i * 0.08 })); break;
      case 'coin':    T(1175, 0.06, { type: 'square', vol: 0.12 }); T(1568, 0.16, { type: 'square', vol: 0.12, at: 0.05 }); break;
      case 'error':   T(220, 0.16, { type: 'square', vol: 0.12 }); T(185, 0.2, { type: 'square', vol: 0.12, at: 0.1 }); break;
      case 'alarm':   [0, 0.22, 0.44].forEach(at => T(660, 0.16, { type: 'sawtooth', vol: 0.12, at, slide: -220 })); break;
      case 'tick':    T(1760, 0.025, { type: 'square', vol: 0.06 }); break;
      case 'whoosh':  T(200, 0.3, { type: 'sawtooth', vol: 0.06, slide: 900 }); break;
      default: break;
    }
  },
};
if (typeof window !== 'undefined' && window.addEventListener) {
  const unlock = () => TBFSfx.unlock();
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', e => {
    unlock();
    if ((e.key === 'm' || e.key === 'M') && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) {
      TBFSfx.toggleMute();
      if (typeof window.onTbfMute === 'function') window.onTbfMute(TBFSfx.muted);
    }
  });
}
