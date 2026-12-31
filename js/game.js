// ════════════════════════════════════════════════════════════════
//  ProgressBar — reusable bg + fill + optional label
//  Usage:
//    const bar = new ProgressBar(scene, x, y, w, h, opts);
//    bar.setFraction(0.6).setFillStyle(0x44ccaa).setLabel('PREP').show();
//    bar.hide();
//  opts: { bgColor, bgAlpha, fillColor, depth, labelYOffset }
// ════════════════════════════════════════════════════════════════
class ProgressBar {
  constructor(scene, x, y, w, h, opts = {}) {
    const { bgColor = 0x07111b, bgAlpha = 0.85, fillColor = 0x5fd3ff,
            depth = 25, labelYOffset = -(h / 2 + 8) } = opts;
    this.w = w; this.h = h; this._labelYOffset = labelYOffset;
    this.bg   = scene.add.rectangle(x, y, w, h, bgColor, bgAlpha)
                  .setOrigin(0, 0.5).setAlpha(0).setDepth(depth).setStrokeStyle(1, 0x3a6b8c, 0.9);
    this.fill = scene.add.rectangle(x, y, 1, h, fillColor)
                  .setOrigin(0, 0.5).setAlpha(0).setDepth(depth + 1);
    this.lbl  = scene.add.text(x + w / 2, y + labelYOffset, '',
                  { font: fD(10, 700), color: '#e8f1f7', letterSpacing: 1, stroke: '#07111b', strokeThickness: 3 })
                  .setOrigin(0.5).setAlpha(0).setDepth(depth + 2);
  }
  setPosition(x, y) {
    this.bg.setPosition(x, y);
    this.fill.setPosition(x, y);
    this.lbl.setPosition(x + this.w / 2, y + this._labelYOffset);
    return this;
  }
  setFraction(f) {
    this.fill.setDisplaySize(Math.max(1, this.w * Phaser.Math.Clamp(f, 0, 1)), this.h);
    return this;
  }
  setFillStyle(color) { this.fill.setFillStyle(color); return this; }
  setLabel(text, color) {
    this.lbl.setText(text);
    if (color !== undefined) this.lbl.setStyle({ color });
    return this;
  }
  show() {
    this.bg.setAlpha(1); this.fill.setAlpha(1); this.lbl.setAlpha(1);
    return this;
  }
  hide() {
    this.bg.setAlpha(0); this.fill.setAlpha(0); this.lbl.setAlpha(0);
    return this;
  }
  destroy() { this.bg.destroy(); this.fill.destroy(); this.lbl.destroy(); }
}

// ════════════════════════════════════════════════════════════════
//  TutorialScene — 3-page intro shown on first launch
// ════════════════════════════════════════════════════════════════
class TutorialScene extends Phaser.Scene {
  constructor() { super('Tutorial'); }

  create() {
    document.getElementById('game-container').style.visibility = 'visible';
    TBFFx.enter(this);
    this.page = 0;
    this._po = [];   // page objects
    this._no = [];   // nav objects
    this._show();
  }

  // ── helpers ──────────────────────────────────────────────────
  _o(obj) { this._po.push(obj); return obj; }
  _n(obj) { this._no.push(obj); return obj; }
  _clear(arr) { arr.forEach(o => o.destroy()); arr.length = 0; }

  _show() {
    this._clear(this._po);
    this._clear(this._no);
    [this._page0, this._page1, this._page2][this.page].call(this);
    this._nav();
  }

  _bg() {
    this._o(TBFUI.backdrop(this, { glowY: GH * 0.32 }));
  }
  _header(t, sub) {
    TBFUI.header(this, t, sub).forEach(o => this._o(o));
    this._o(this.add.text(GW - 16, 34, VERSION, {font:fD(11, 500), color:TH.ink3}).setOrigin(1, 0.5));
  }
  // Vertical scale so every page fits short windows too.
  _k() { return Math.min(1, (GH - 40) / 820); }

  // Animated storage-ring emblem for the title page.
  _emblem(cx, cy, R) {
    const g = this._o(this.add.graphics());
    for (let i = 6; i >= 1; i--) { g.fillStyle(TH.cyan, 0.025); g.fillCircle(cx, cy, R + i * 14); }
    g.lineStyle(14, 0x0e2234, 1); g.strokeCircle(cx, cy, R);
    g.lineStyle(1, TH.lineHi, 0.9); g.strokeCircle(cx, cy, R + 8); g.strokeCircle(cx, cy, R - 8);
    // Beamlines leaving the ring tangentially.
    [45, 135, 225, 315].forEach((deg, i) => {
      const a = Phaser.Math.DegToRad(deg), t = a + Math.PI / 2;
      const sx = cx + Math.cos(a) * R, sy = cy + Math.sin(a) * R;
      const ex = sx + Math.cos(t) * R * 0.95, ey = sy + Math.sin(t) * R * 0.95;
      g.lineStyle(6, BL_HEX[i], 0.12); g.lineBetween(sx, sy, ex, ey);
      g.lineStyle(2, BL_HEX[i], 0.85); g.lineBetween(sx, sy, ex, ey);
      g.fillStyle(BL_HEX[i], 1); g.fillRoundedRect(ex - 9, ey - 9, 18, 18, 4);
    });
    g.lineStyle(6, TH.cyan, 0.18); g.strokeCircle(cx, cy, R);
    g.lineStyle(2, TH.beam, 0.95); g.strokeCircle(cx, cy, R);
    // Electron bunches circulating.
    const spin = this._o(this.add.container(cx, cy));
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      spin.add(this.add.circle(Math.cos(a) * R, Math.sin(a) * R, 7, TH.cyan, 0.25));
      spin.add(this.add.circle(Math.cos(a) * R, Math.sin(a) * R, 3.5, 0xffffff, 1));
    }
    this.tweens.add({ targets: spin, angle: 360, duration: 6000, repeat: -1 });
  }

  // ── Page 0: Title + overview ─────────────────────────────────
  _page0() {
    this._bg();
    const k = this._k();
    this._emblem(GW / 2, 40 + 150 * k, 92 * k);
    this._o(this.add.text(GW - 16, 22, VERSION, {font:fD(11, 500), color:TH.ink3}).setOrigin(1, 0.5));

    const title = this._o(this.add.text(GW/2, 40 + 312 * k, 'THE BRILLIANT FACILITY',
      {font:fD(Math.round(54 * Math.max(0.8, k)), 700), color:TH.ink, letterSpacing:6})
      .setOrigin(0.5).setShadow(0, 0, '#5fd3ff', 18, false, true));
    this._o(this.add.text(GW/2, 40 + 362 * k, 'RUN A WORLD-CLASS SYNCHROTRON LIGHT SOURCE',
      {font:fD(14, 600), color:TH.cyanS, letterSpacing:5}).setOrigin(0.5));
    this._o(this.add.text(GW/2, 40 + 400 * k,
      'Researchers worldwide compete for beam time. Run their samples through your beamlines and deliver results.',
      {font:fB(15), color:TH.ink2, align:'center', wordWrap:{width:Math.min(820, GW - 80)}}).setOrigin(0.5));

    const FLOW = [
      {icon:'doc',  title:'PROPOSALS',   body:'Pick the experiments\nworth your beam time', col:TH.cyan},
      {icon:'ring', title:'EXPERIMENTS', body:'Prep, align and measure\nsamples on four beamlines', col:BL_HEX[0]},
      {icon:'star', title:'REPUTATION',  body:'Deliver results to grow\nyour reputation and grant', col:TH.amber},
    ];
    const cw = Math.min(280, (GW - 160) / 3), gap = 34, cy = 40 + 530 * k, ch = 132 * Math.max(0.85, k);
    const cards = [];
    FLOW.forEach((f, i) => {
      const x = GW/2 + (i - 1) * (cw + gap);
      const p = this._o(TBFUI.panel(this, x - cw/2, cy - ch/2, cw, ch, {accent:f.col}));
      const ig = this._o(this.add.graphics());
      ig.fillStyle(f.col, 0.14); ig.fillCircle(x, cy - ch/2 + 34, 20);
      TBFIcon.draw(ig, f.icon, x, cy - ch/2 + 34, 20, f.col);
      const n = this._o(this.add.text(x - cw/2 + 14, cy - ch/2 + 14, `0${i+1}`, {font:fD(12, 700), color:TH.ink3}));
      const t = this._o(this.add.text(x, cy - ch/2 + 70, f.title, {font:fD(16, 700), color:TH.ink, letterSpacing:3}).setOrigin(0.5));
      const b = this._o(this.add.text(x, cy - ch/2 + 102, f.body, {font:fB(13), color:TH.ink2, align:'center', lineSpacing:4}).setOrigin(0.5));
      cards.push(p, ig, n, t, b);
      if (i < 2) {
        const ag = this._o(this.add.graphics());
        const ax = x + cw/2 + gap/2;
        ag.fillStyle(TH.lineHi, 1); ag.fillTriangle(ax - 5, cy - 8, ax + 6, cy, ax - 5, cy + 8);
      }
    });
    TBFFx.stagger(this, cards, { delay: 25 });

    const yy = 40 + 672 * k;
    this._o(TBFUI.panel(this, GW/2 - 400, yy - 28, 800, 56, {fill:TH.bg1, stroke:TH.line, shadow:false}));
    this._o(this.add.text(GW/2, yy,
      '3 proposal cycles per year   ·   each cycle ≈ 3 minutes   ·   reputation grows your annual grant',
      {font:fD(13, 600), color:TH.ink2, letterSpacing:1}).setOrigin(0.5));
  }

  // ── Page 1: Sample Workflow ───────────────────────────────────
  _page1() {
    this._bg();
    this._header('RUNNING AN EXPERIMENT', 'THE SAMPLE WORKFLOW · 4 STEPS');

    const STEPS = [
      {icon:'user',    name:'COLLECT FROM THE USER',  col:JOB_HEX[0],
       desc:'Walk up to a visiting researcher and press SPACE to collect their raw sample.'},
      {icon:'flask',   name:'PREP IN THE WET OR DRY LAB', col:TH.wet,
       desc:'Each sample needs the right lab, shown on its tag. Deposit it with SPACE, stay while it preps, then pick it up.'},
      {icon:'trefoil', name:'SET UP IN THE BEAMLINE HUTCH', col:TH.amber,
       desc:'At the hutch for the sample\'s technique, press SPACE and stay nearby while the setup bar fills.'},
      {icon:'monitor', name:'MEASURE IN THE CONTROL ROOM', col:TH.cyan,
       desc:'Start the scan from the control room next door, stay while data is acquired, then collect the result.'},
    ];

    const k = this._k();
    const SH = 92 * Math.max(0.78, k), GAP = 14 * k, W = Math.min(980, GW - 120);
    // Centre the steps and the note between the header and the nav bar.
    const blockH = 4 * (SH + GAP) + 46;
    const SY = 68 + Math.max(22 + 10 * k, (GH - 64 - 68 - blockH) / 2);
    const objs = [];
    STEPS.forEach((s, i) => {
      const y  = SY + i * (SH + GAP);
      const cy = y + SH / 2;
      const x0 = GW/2 - W/2;
      objs.push(this._o(TBFUI.panel(this, x0, y, W, SH, {fill:TH.bg2})));
      const g = this._o(this.add.graphics());
      g.fillStyle(s.col, 1); g.fillRoundedRect(x0, y, 5, SH, 2);
      g.fillStyle(s.col, 0.14); g.fillCircle(x0 + 62, cy, 28);
      g.lineStyle(1.5, s.col, 0.7); g.strokeCircle(x0 + 62, cy, 28);
      TBFIcon.draw(g, s.icon, x0 + 62, cy, 26, s.col);
      objs.push(g);
      objs.push(this._o(this.add.text(x0 + 112, cy - 16, `STEP ${i+1}`, {font:fD(11, 700), color:hexS(s.col), letterSpacing:3}).setOrigin(0, 0.5)));
      objs.push(this._o(this.add.text(x0 + 112, cy + 2, s.name, {font:fD(18, 700), color:TH.ink, letterSpacing:1}).setOrigin(0, 0.5)));
      objs.push(this._o(this.add.text(x0 + 112, cy + 24, s.desc, {font:fB(14), color:TH.ink2, wordWrap:{width:W - 140}}).setOrigin(0, 0.5)));
      if (i < STEPS.length - 1) {
        const ag = this._o(this.add.graphics());
        ag.fillStyle(TH.lineHi, 1);
        ag.fillTriangle(x0 + 55, y + SH + GAP/2 - 3, x0 + 69, y + SH + GAP/2 - 3, x0 + 62, y + SH + GAP/2 + 4);
      }
    });
    TBFFx.stagger(this, objs, { delay: 18 });

    const noteY = Math.min(GH - 74, SY + 4 * (SH + GAP) + 26);
    this._o(TBFUI.panel(this, GW/2 - 360, noteY - 20, 720, 40, {fill:TH.bg1, shadow:false}));
    this._o(this.add.text(GW/2, noteY,
      'Carry up to 3 samples at once   ·   Up to 3 proposals run at the same time',
      {font:fD(14, 600), color:TH.ink2, letterSpacing:1}).setOrigin(0.5));
  }

  // ── Page 2: Controls + Tips + Start ──────────────────────────
  _page2() {
    this._bg();
    this._header('READY TO BEGIN', 'CONTROLS & FIELD NOTES');
    const k = this._k();
    const colW = Math.min(460, (GW - 140) / 2);
    // Centre the two columns between the header and the start button.
    const listH = 30 + 4 * 66 * Math.max(0.82, k);
    const btnTop = GH - 118 * Math.max(0.85, k) - 40;
    const top = 68 + Math.max(36 + 6 * k, (btnTop - 68 - listH) / 2);
    const leftX = GW/2 - colW - 20, rightX = GW/2 + 20;

    this._o(this.add.text(leftX, top, 'CONTROLS', {font:fD(14, 700), color:TH.cyanS, letterSpacing:3}));
    const CTRL = [
      [['W','A','S','D'], 'Move around the facility'],
      [['SPACE'],         'Pick up, deposit, start and collect'],
      [['ESC'],           'Pause, or save and quit'],
      [['M'],             'Sound on or off'],
    ];
    const rowH = 56 * Math.max(0.82, k);
    CTRL.forEach(([keys, desc], i) => {
      const y = top + 30 + i * rowH;
      this._o(TBFUI.panel(this, leftX, y, colW, rowH - 10, {fill:TH.bg2, shadow:false}));
      let kx = leftX + 18;
      keys.forEach(key => {
        const cap = this._o(TBFUI.keycap(this, 0, y + (rowH - 10) / 2, key, {size:12}));
        const cw = cap.width || (key.length * 9 + 14);
        cap.setX(kx + cw / 2); kx += cw + 6;
      });
      this._o(this.add.text(leftX + 150, y + (rowH - 10) / 2, desc, {font:fB(14), color:TH.ink}).setOrigin(0, 0.5));
    });

    this._o(this.add.text(rightX, top, 'GOOD TO KNOW', {font:fD(14, 700), color:TH.amberS, letterSpacing:3}));
    const TIPS = [
      ['warn',  "Don't overcommit. Unfinished proposals cost reputation when the cycle ends."],
      ['user',  'Stations only work while someone stands at them, until you hire help.'],
      ['coin',  'Reputation grows your annual grant. Spend it on upgrades between cycles.'],
      ['ring',  'The storage ring decays every cycle. Keep stability above 60%.'],
    ];
    const tipH = 66 * Math.max(0.82, k);
    TIPS.forEach(([icon, tip], i) => {
      const y = top + 30 + i * tipH;
      this._o(TBFUI.panel(this, rightX, y, colW, tipH - 10, {fill:TH.bg2, shadow:false}));
      const g = this._o(this.add.graphics());
      TBFIcon.draw(g, icon, rightX + 26, y + (tipH - 10) / 2, 18, TH.amber);
      this._o(this.add.text(rightX + 50, y + (tipH - 10) / 2, tip, {font:fB(14), color:TH.ink, wordWrap:{width:colW - 66}, lineSpacing:3}).setOrigin(0, 0.5));
    });

    // START GAME / CONTINUE button
    const bx = GW / 2, by = GH - 118 * Math.max(0.85, k);
    const save = loadGame();
    const mkBtn = (label, fn) => {
      const glow = this._o(this.add.rectangle(bx, by, 340, 60, TH.cyan, 0.16));
      this.tweens.add({ targets: glow, scaleX: 1.06, scaleY: 1.25, alpha: 0.04, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      const bg = this._o(this.add.rectangle(bx, by, 320, 54, TH.cyan).setStrokeStyle(2, TH.beam));
      const tx = this._o(this.add.text(bx, by, label, {font:fD(20, 700), color:'#04131f', letterSpacing:4}).setOrigin(0.5));
      bg.setInteractive({useHandCursor:true});
      TBFUI.hover(bg, TH.cyan, 0x8fe3ff, { txt: tx });
      bg.on('pointerdown', () => { TBFSfx.play('start'); fn(); });
      return bg;
    };
    if (save) {
      mkBtn('CONTINUE  ›', () => this._continueGame());
      const genNum  = getGeneration(save.year || 1);
      const genName = GENERATION_DATA[genNum - 1].name;
      this._o(this.add.text(bx, by + 44,
        `Year ${save.year}  ·  Cycle ${save.cycleInYear}/3  ·  ${genName}  ·  ★ ${save.reputation}`,
        {font:fD(13, 600), color:TH.ink2, align:'center'}).setOrigin(0.5));
      const ng = this._o(this.add.text(bx, by + 70, 'New game (erases save)',
        {font:fB(13, 500), color:TH.ink3}).setOrigin(0.5));
      ng.setInteractive({useHandCursor:true});
      ng.on('pointerover', () => ng.setStyle({color:TH.redS}));
      ng.on('pointerout',  () => ng.setStyle({color:TH.ink3}));
      ng.on('pointerdown', () => this._startGame());
    } else {
      mkBtn('START GAME  ›', () => this._startGame());
    }
  }

  // ── Navigation bar ────────────────────────────────────────────
  _nav() {
    const TOTAL = 3, cy = GH - 30;
    for (let i = 0; i < TOTAL; i++) {
      const on = i === this.page;
      this._n(this.add.rectangle(GW/2 + (i - 1) * 26, cy, on ? 18 : 8, 6, on ? TH.cyan : TH.line));
    }
    const navBtn = (x, label, fn) => {
      const t = this._n(this.add.text(x, cy, label, {font:fD(13, 700), color:TH.ink2, letterSpacing:2}).setOrigin(0.5));
      t.setInteractive({useHandCursor:true});
      t.on('pointerover', () => t.setStyle({color:TH.cyanS}));
      t.on('pointerout',  () => t.setStyle({color:TH.ink2}));
      t.on('pointerdown', () => { TBFSfx.play('click'); fn(); });
      return t;
    };
    if (this.page > 0) navBtn(90, '‹  BACK', () => { this.page--; this._show(); });
    if (this.page < TOTAL - 1) {
      navBtn(GW - 90, 'NEXT  ›', () => { this.page++; this._show(); });
      const sk = navBtn(GW - 90, 'SKIP INTRO', () => this._startGame());
      sk.setY(cy - 30).setStyle({font:fD(11, 600), color:TH.ink3});
      sk.on('pointerout', () => sk.setStyle({color:TH.ink3}));
      this._n(this.add.text(GW/2, cy - 26, 'SPACE / ENTER to continue',
        {font:fD(11, 600), color:TH.ink3, letterSpacing:2}).setOrigin(0.5));
    }
    // Keyboard navigation
    this.input.keyboard.off('keydown-RIGHT');
    this.input.keyboard.off('keydown-LEFT');
    this.input.keyboard.off('keydown-ENTER');
    this.input.keyboard.off('keydown-SPACE');
    this.input.keyboard.on('keydown-RIGHT', () => {
      if (this.page < TOTAL - 1) { this.page++; this._show(); }
    });
    this.input.keyboard.on('keydown-LEFT', () => {
      if (this.page > 0) { this.page--; this._show(); }
    });
    this.input.keyboard.on('keydown-ENTER', () => {
      if (this.page === TOTAL - 1) this._startGame(); else { this.page++; this._show(); }
    });
    this.input.keyboard.on('keydown-SPACE', () => {
      if (this.page === TOTAL - 1) this._startGame(); else { this.page++; this._show(); }
    });
  }

  _startGame() {
    clearSave();
    this.scene.start('ProposalReview', {
      cycle:1, cycleInYear:1, year:1, reputation:RULES.start.reputation, ringBase:RULES.start.ringBase, funding:RULES.start.funding,
      upgrades:{prepCap:1, measCap:1, prepSpeedMap:{prep:1.0,prep2:1.0}, measSpeedMap:[1.0,1.0,1.0,1.0], extraJobSlots:0, postdocs:0, postdocLevels:[], postdocNames:[], ringMaint:false},
    });
  }

  _continueGame() {
    const save = loadGame();
    if (save) this.scene.start('ProposalReview', save);
    else this._startGame();
  }
}

class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    document.getElementById('game-container').style.visibility = 'visible';
    this.scene.start('Tutorial');
  }
}

// ════════════════════════════════════════════════════════════════
class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  init(d) {
    this.cycle           = (d&&d.cycle)           || 1;
    this.cycleInYear     = (d&&d.cycleInYear)     || 1;
    this.year            = (d&&d.year)            || 1;
    this.committedProposals = (d&&d.committedProposals) || [];
    this.carryRep   = (d&&d.reputation) || 0;
    this.carryRing  = (d&&d.ringBase)   || 100;
    this.funding    = (d&&d.funding)    !== undefined ? d.funding : 200000;
    this.upgrades   = (d&&d.upgrades)   || {
      prepCap:1, measCap:1,
      prepSpeedMap:{prep:1.0,prep2:1.0}, measSpeedMap:[1.0,1.0,1.0,1.0],
      extraJobSlots:0, postdocs:0, postdocLevels:[], postdocNames:[],
      ringMaint:false, npcPositioning:false,
    };
    // Migrate old saves: single postdocLevel → per-postdoc arrays
    if (!Array.isArray(this.upgrades.postdocLevels)) {
      const oldLv = this.upgrades.postdocLevel || 1;
      this.upgrades.postdocLevels = Array(this.upgrades.postdocs || 0).fill(oldLv);
    }
    if (!Array.isArray(this.upgrades.postdocNames)) {
      this.upgrades.postdocNames = [];
      const count = this.upgrades.postdocs || 0;
      for (let i = 0; i < count; i++)
        this.upgrades.postdocNames.push(pickPostdocName(this.upgrades.postdocNames));
    }
    this.beamlineTechs = (d&&d.beamlineTechs) || pickBeamlineTechs(this.year);
  }

  create() {
    // ── Core state ──
    this.yearTimer    = CYCLE_SEC;
    this.ringStab     = this.carryRing;
    this.reputation   = this.carryRep;
    this.totalSamples = 0;
    this.yearSamples  = 0;
    this.jobIdCtr     = 0;
    this.cycleProposalsDone = 0;
    this.cycleRepEarned     = 0;
    this.cycleStartWall     = Date.now();
    this.sampleLog          = [];   // per-sample completion events
    this.proposalLog        = [];   // per-proposal outcomes

    this.pending = [];  // rapid-review proposals during gameplay
    this.active  = [];  // jobs in flight

    // Speed multipliers must be set before _rollJobDurations is called below
    // Per-room maps: prepSpeedMap keyed by prep table ('prep'/'prep2'), measSpeedMap indexed by blIdx
    this._prepSpeedMap = this.upgrades.prepSpeedMap || {prep:1.0, prep2:1.0};
    this._measSpeedMap = this.upgrades.measSpeedMap || [1.0,1.0,1.0,1.0];

    // Stable NPC slot assignment — each active job keeps a fixed NPC position
    this.npcSlotUsed = new Array(MAX_SLOTS).fill(false);

    const INITIAL_ACTIVE = 1;
    this.commitQueue = [];
    const shuffled = [...this.committedProposals].sort(() => Math.random() - 0.5);
    for (const p of shuffled) {
      const job = {
        id: this.jobIdCtr++, name: p.name, tech: p.tech,
        totalSamples: p.samples, rep: p.rep,
        done: 0, unstarted: p.samples,
        committed: true, labType: p.labType || 'dry',
      };
      if (this.active.length < INITIAL_ACTIVE) {
        this._rollJobDurations(job);
        job.npcSlot = this._claimNpcSlot(job);
        this.active.push(job);
      } else {
        this.commitQueue.push(job);
      }
    }
                        // unstarted = how many samples still need collecting from user

    // ── Player inventory ──
    // held[]: up to MAX_HELD items, each {jobId, stage:'raw'|'prepped'|'exp_setup_done'}
    this.held = [];
    this.sampleIdCtr = 0;
    this.setupSampleId = null;
    this.coopOther = null;

    // ── Station slot queues (autonomous processing) ──
    // Each slot: {jobId, doneAt, toStage}
    this.prepSlotsFor = { prep: [], prep2: [] };   // independent per-table, capacity = this.prepCap each
    this.measSlots   = [];   // capacity = this.measCap
    this.prepCap = this.upgrades.prepCap  || 1;
    this.measCap = this.upgrades.measCap  || 1;

    // Beam dump state
    this.beamDump        = false;   // is beam dump active?
    this.beamDumpTimer   = 0;       // seconds remaining
    this.beamDumpFrozeAt = null;    // Date.now() when dump started (to extend doneAt)

    // ── Experiment setup state (player-performed action) ──
    this.expSetupProg = 0;
    this.doingExpSetup = false;
    this._durExpSetup = (DUR_EXP_SETUP_MIN + DUR_EXP_SETUP_MAX) / 2;
    this.activeExpSetupIdx = -1;

    // Layout
    this.HUD_H  = 64;
    this.BOARD_W = 0;      // Removed left board
    this.JOBS_W  = 260;    // Widened right panel
    this.PLAY_W  = GW - this.BOARD_W - this.JOBS_W;
    this.CX = this.PLAY_W / 2;
    this.CY = this.HUD_H + (GH - this.HUD_H) / 2;
    this.RING_RAD = 190;   // Central storage ring radius
    this.PREP_RAD = 275;   // Prep room outer radius

    TBFFx.enter(this);
    this.buildFloor();
    this.buildLayout();
    this.buildStationGfx();
    this.buildUserNPCs();
    this.buildActivePanel();
    this.buildPlayer();       // player AFTER stations so it renders on top
    this.buildPostdocs();     // postdocs after player (depth 9, under player depth 10)
    this.buildRobots();       // robots.js — automation units bought in the shop
    this.buildProgressBar();  // progress bar AFTER player
    this.buildHUD();
    
    // Auto-fill the proposal hub to capacity now that UI exists
    this.restockProposalHub();
    this.refreshNPCs();

    this.cursors  = this.input.keyboard.createCursorKeys();
    this.wasd     = this.input.keyboard.addKeys({up:'W',down:'S',left:'A',right:'D'});
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.pKey     = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.passKey  = this.input.keyboard.addKey('E');
    this.gamePaused = false;

    this.buildPauseOverlay();
    this.buildBeamDumpOverlay();

    if (!window.coop?.isGuest) {
      this.time.addEvent({delay:1000, callback:this.onTick,    callbackScope:this, loop:true});
      this.schedulePotentialBeamStop();
      this.scheduleRobotFaults();
      this.scheduleSpawn(3000);
      // Seed one rapid-review proposal after a short delay
      this.time.delayedCall(20000, () => this.spawnProposal(), [], this);

      // Show NPCs for any pre-loaded committed proposals
      this.time.delayedCall(100, () => this.refreshNPCs(), [], this);
    }
    if (!window.coop?.enabled && new URLSearchParams(window.location.search).has('dev')) this.buildDevPanel();
  }

  buildPauseOverlay() {
    const cx = this.PLAY_W / 2, cy = this.HUD_H + (GH - this.HUD_H) / 2;
    this.pauseOverlay = this.add.rectangle(cx, cy, this.PLAY_W, GH - this.HUD_H, 0x02070c)
      .setAlpha(0).setDepth(50);
    this.pausePanel = TBFUI.panel(this, cx - 190, cy - 92, 380, 196, {fill:TH.bg2, accent:TH.cyan, depth:50.5}).setAlpha(0);
    this.pauseTxt = this.add.text(cx, cy - 46, 'PAUSED',
      {font:fD(44, 700), color:TH.ink, letterSpacing:8})
      .setOrigin(0.5).setAlpha(0).setDepth(51);
    this.pauseHint = this.add.text(cx, cy + 4, 'ESC or SPACE to resume   ·   M to toggle sound',
      {font:fD(12, 600), color:TH.ink2, letterSpacing:1})
      .setOrigin(0.5).setAlpha(0).setDepth(51);

    // Save & Quit button
    const sqBg = this.add.rectangle(cx, cy + 54, 240, 40, TH.bg3)
      .setStrokeStyle(1, TH.lineHi).setAlpha(0).setDepth(51).setInteractive({ useHandCursor: true });
    const sqTxt = this.add.text(cx, cy + 54, 'SAVE & QUIT TO MENU',
      {font:fD(14, 700), color:TH.ink, letterSpacing:2})
      .setOrigin(0.5).setAlpha(0).setDepth(52);
    sqBg.on('pointerover',  () => sqBg.setFillStyle(TH.bg4));
    sqBg.on('pointerout',   () => sqBg.setFillStyle(TH.bg3));
    sqBg.on('pointerdown',  () => this._saveAndQuit());

    sqBg.disableInteractive();
    this.pauseSaveBtn  = sqBg;
    this.pauseSaveTxt  = sqTxt;

    // Prevent browser default ESC behaviour (e.g. exiting fullscreen) from bubbling
    this.input.keyboard.addCapture(Phaser.Input.Keyboard.KeyCodes.ESC);
  }

  togglePause() {
    if (window.coop?.blocked) return;
    this.gamePaused = !this.gamePaused;
    const a = this.gamePaused ? 1 : 0;
    this.pauseOverlay.setAlpha(this.gamePaused ? 0.72 : 0);
    this.pausePanel.setAlpha(a);
    this.pauseTxt.setAlpha(a);
    this.pauseHint.setAlpha(a);
    this.pauseSaveBtn.setAlpha(a);
    this.pauseSaveTxt.setAlpha(a);
    if (this.gamePaused) this.pauseSaveBtn.setInteractive({ useHandCursor: true });
    else this.pauseSaveBtn.disableInteractive();
    if (window.coop?.enabled) this.time.paused = this.gamePaused;
  }

  _saveAndQuit() {
    if (window.coop?.enabled) { window.coop.leave(); return; }
    saveGame({
      cycle: this.cycle, cycleInYear: this.cycleInYear, year: this.year,
      reputation: this.reputation,
      ringBase: this.carryRing,
      funding: this.funding,
      upgrades: this.upgrades,
      beamlineTechs: this.beamlineTechs,
    });
    this.scene.start('Tutorial');
  }

  buildBeamDumpOverlay() {
    // Beam dump: hazard banner just below the HUD, no mid-screen overlay
    const bannerY = this.HUD_H + 16;
    this.dumpBanner = this.add.rectangle(GW/2, bannerY, GW, 28, 0x3a0b0f, 0.94)
      .setOrigin(0.5).setAlpha(0).setDepth(31).setStrokeStyle(1, TH.red, 0.9);

    this.dumpTitle = this.add.text(GW/2 - 150, bannerY, 'BEAM DUMP',
      {font:fD(14, 700), color:TH.redS, letterSpacing:4})
      .setOrigin(0.5).setAlpha(0).setDepth(32);

    this.dumpCountdown = this.add.text(GW/2 + 60, bannerY, '',
      {font:fD(13, 600), color:'#ffd9a0', letterSpacing:1})
      .setOrigin(0.5).setAlpha(0).setDepth(32);

    this.dumpSub = this.add.text(GW/2 - 10, bannerY + 0, '',  // unused but kept for showDumpOverlay compat
      {font:fB(12), color:'#ffcccc'}).setAlpha(0).setDepth(32);

    // Subtle HUD tint only — no dimmer over the play field
    this.dumpHudStripe = this.add.rectangle(GW/2, this.HUD_H/2, GW, this.HUD_H, TH.red, 0.12)
      .setOrigin(0.5).setAlpha(0).setDepth(14);

    // dumpDimmer kept as null so showDumpOverlay doesn't break
    this.dumpDimmer = null;
  }

  triggerBeamDump() {
    if (this.beamDump) return;
    // Duration grows by 0.5 real seconds each cycle; 1 game day = 2 real seconds
    // Cycle 1: 1–2s (0.5–1 day), Cycle 2: 1–2.5s, Cycle 3: 1–3s, ...
    const minSec = 1;
    const maxSec = 2 + (this.cycle - 1) * 0.5;
    const dur     = Math.max(1, Math.round(Phaser.Math.FloatBetween(minSec, maxSec)));
    this.beamDump        = true;
    this.beamDumpTimer   = dur;
    this.beamDumpFrozeAt = this.time.now;
    this.showDumpOverlay(true);
    this.redrawBeam();
    TBFSfx.play('alarm'); TBFFx.shake(this, 0.006, 260);
    if (this.dumpBanner.scene) this.tweens.add({ targets: this.dumpTitle, alpha: 0.35, duration: 380, yoyo: true, repeat: Math.max(1, dur * 2) });
    this.flash(`💥 BEAM STOP! ${(dur / 2).toFixed(1)}-day downtime`, '#cc1100');
  }

  endBeamDump() {
    // Measurements will automatically resume ticking via update() now that beamDump is false
    this.beamDump        = false;
    this.beamDumpTimer   = 0;
    this.beamDumpFrozeAt = null;
    this.showDumpOverlay(false);
    this.redrawBeam();
    this.flash('✅ Beam restored — measurements resuming', '#1a7a3a');
  }

  showDumpOverlay(on) {
    const a = on ? 1 : 0;
    if (!on) this.tweens.killTweensOf(this.dumpTitle);
    if (this.dumpDimmer) this.dumpDimmer.setAlpha(on ? 0.13 : 0);
    this.dumpBanner.setAlpha(a);
    this.dumpTitle.setAlpha(a);
    this.dumpSub.setAlpha(a);
    this.dumpCountdown.setAlpha(a);
    this.dumpHudStripe.setAlpha(on ? 1 : 0);
  }

  scheduleSpawn(delay) {
    this.time.addEvent({ delay, callback:()=>{
      this.spawnProposal();
      this.scheduleSpawn(Phaser.Math.Between(10000,20000));
    }, callbackScope:this});
  }

  // ── Permanent floor (never rebuilt) ──────────────────────
  buildFloor() {
    const g = this.add.graphics();
    const top = this.HUD_H, W = this.PLAY_W;
    // Experimental hall: deep slate with a soft glow under the ring and a blueprint grid.
    g.fillStyle(TH.bg0); g.fillRect(0, top, W, GH - top);
    for (let i = 8; i >= 1; i--) { g.fillStyle(0x1a4566, 0.04); g.fillCircle(this.CX, this.CY, this.PREP_RAD * 0.35 * i); }
    g.lineStyle(1, 0x2a5578, 0.12);
    for (let x = 0; x < W; x += 32) g.lineBetween(x, top, x, GH);
    for (let y = top; y < GH; y += 32) g.lineBetween(0, y, W, y);
    g.lineStyle(1, 0x2a5578, 0.2);
    for (let x = 0; x < W; x += 160) g.lineBetween(x, top, x, GH);
    for (let y = top; y < GH; y += 160) g.lineBetween(0, y, W, y);
    // Jobs panel
    g.fillStyle(C.jobsBg); g.fillRect(GW - this.JOBS_W, top, this.JOBS_W, GH - top);
    g.fillStyle(0x000000, 0.25); g.fillRect(GW - this.JOBS_W - 8, top, 8, GH - top);
    g.lineStyle(1, TH.line); g.lineBetween(GW - this.JOBS_W, top, GW - this.JOBS_W, GH);
    // HUD bar sits above the floor art.
    const h = this.add.graphics().setDepth(14);
    h.fillStyle(C.hudBg, 1); h.fillRect(0, 0, GW, top);
    h.fillStyle(0x000000, 0.3); h.fillRect(0, top, GW, 6);
    h.fillStyle(TH.cyan, 0.85); h.fillRect(0, top - 2, GW, 2);
  }

  // Filled rotated rectangle (rooms and magnets).
  _fillRot(g, cx, cy, w, h, rad) { g.fillPoints(tbfRotRect(cx, cy, w, h, rad), true); }
  _strokeRot(g, cx, cy, w, h, rad) { g.strokePoints(tbfRotRect(cx, cy, w, h, rad), true); }

  // ── Board graphics (rebuilt when sliders change) ──────────
  buildLayout() {
    this.boardGroup = this.boardGroup || [];
    const bg = obj => { this.boardGroup.push(obj); return obj; };
    const CX = this.CX, CY = this.CY, RR = this.RING_RAD, PR = this.PREP_RAD;

    // Experimental hall floor
    const g = bg(this.add.graphics());
    g.fillStyle(0x000000, 0.4); g.fillCircle(CX + 4, CY + 9, PR + 4);
    g.fillStyle(C.prepRoom); g.fillCircle(CX, CY, PR);
    g.lineStyle(1, 0x1f3e57, 0.7);
    for (let r = RR + 30; r < PR - 4; r += 26) g.strokeCircle(CX, CY, r);
    for (let i = 0; i < 36; i++) {
      const a = i * Math.PI / 18, c = Math.cos(a), sn = Math.sin(a);
      g.lineBetween(CX + c * (RR + 4), CY + sn * (RR + 4), CX + c * PR, CY + sn * PR);
    }
    // Yellow safety walkway line around the shielding.
    g.lineStyle(2, TH.amber, 0.45);
    for (let i = 0; i < 90; i += 2) {
      const a0 = i * Math.PI / 45;
      g.beginPath(); g.arc(CX, CY, RR + 12, a0, a0 + Math.PI / 45 * 0.9); g.strokePath();
    }

    this.beamlineAngles = [45, 135, 225, 315].map(a => a + (this.beamlineRotOffset || 0));
    const ctrlLen = 60, ctrlWid = 76;
    const hutchLen = 60, hutchWid = 76;
    this.roomGeo = [];

    // Beam pipes run under the rooms, from the ring out to each hutch.
    const pipes = bg(this.add.graphics().setDepth(2));
    this.rayG = bg(this.add.graphics().setDepth(2));
    const rooms = bg(this.add.graphics().setDepth(3));
    const deco  = bg(this.add.graphics().setDepth(4));

    this.beamlineAngles.forEach((deg, idx) => {
      const rad = Phaser.Math.DegToRad(deg);

      // Sink slightly to ensure visual corners don't detach from the circle
      const dist = this.PREP_RAD + Math.max(ctrlLen, hutchLen)/2 - 10;
      const baseX = this.CX + Math.cos(rad) * dist;
      const baseY = this.CY + Math.sin(rad) * dist;

      // Tangent vector for side-by-side shift
      const tX = -Math.sin(rad);
      const tY = Math.cos(rad);
      const shiftDist = (ctrlWid + hutchWid) / 4; // place them exactly touching

      const x1 = baseX - tX * shiftDist;
      const y1 = baseY - tY * shiftDist;
      const x2 = baseX + tX * shiftDist;
      const y2 = baseY + tY * shiftDist;

      // Beam pipe from the ring (leaving almost tangentially) to the hutch.
      const sa = rad - Phaser.Math.DegToRad(28);
      const sx = CX + Math.cos(sa) * (RR - 11), sy = CY + Math.sin(sa) * (RR - 11);
      pipes.lineStyle(6, 0x0a1520, 1); pipes.lineBetween(sx, sy, x2, y2);
      pipes.lineStyle(2, 0x3b566c, 1); pipes.lineBetween(sx, sy, x2, y2);
      this.beamPipes = this.beamPipes || [];
      this.beamPipes[idx] = { sx, sy, ex: x2, ey: y2 };

      // Control room: lit consoles.
      rooms.fillStyle(0x000000, 0.4); this._fillRot(rooms, x1 + 3, y1 + 6, ctrlLen, ctrlWid, rad);
      rooms.fillStyle(0x163450, 1); this._fillRot(rooms, x1, y1, ctrlLen, ctrlWid, rad);
      rooms.fillStyle(0x1d4466, 1); this._fillRot(rooms, x1, y1, ctrlLen - 10, ctrlWid - 10, rad);
      rooms.lineStyle(2, TH.cyan, 0.55); this._strokeRot(rooms, x1, y1, ctrlLen, ctrlWid, rad);

      // Hutch: radiation enclosure with an amber interlock border.
      rooms.fillStyle(0x000000, 0.4); this._fillRot(rooms, x2 + 3, y2 + 6, hutchLen, hutchWid, rad);
      rooms.fillStyle(TH.amber, 0.9); this._fillRot(rooms, x2, y2, hutchLen, hutchWid, rad);
      rooms.fillStyle(0x1a1d22, 1); this._fillRot(rooms, x2, y2, hutchLen - 8, hutchWid - 8, rad);
      rooms.fillStyle(0x222a33, 1); this._fillRot(rooms, x2, y2, hutchLen - 16, hutchWid - 16, rad);
      // Hazard chevrons on the inner edge corners.
      const hc = tbfRotRect(x2, y2, hutchLen - 8, hutchWid - 8, rad);
      rooms.fillStyle(0x1a1d22, 1);
      for (const c of hc) rooms.fillCircle(c.x, c.y, 3);

      // Calculate a corner offset relative to the room's rotation
      const lX = 14, lY = -22;
      const oX = lX * Math.cos(rad) - lY * Math.sin(rad);
      const oY = lX * Math.sin(rad) + lY * Math.cos(rad);
      TBFIcon.draw(deco, 'monitor', x1 + oX, y1 + oY, 15, TH.cyan, 0.7);
      TBFIcon.draw(deco, 'trefoil', x2 + oX, y2 + oY, 15, TH.amber, 0.75);

      this.roomGeo.push(
        { key: `meas_${idx}`, cx: x1, cy: y1, w: ctrlLen, h: ctrlWid, rad },
        { key: `exp_setup_${idx}`, cx: x2, cy: y2, w: hutchLen, h: hutchWid, rad }
      );

      // BL badge sits radially outside the center of the pair
      const lbldist1 = Math.max(ctrlLen, hutchLen) / 2 + 30;
      const lblX1 = baseX + Math.cos(rad) * lbldist1;
      const lblY1 = baseY + Math.sin(rad) * lbldist1;
      const chip = bg(this.add.graphics().setDepth(6));
      chip.fillStyle(0x000000, 0.4); chip.fillRoundedRect(lblX1 - 30, lblY1 - 11, 62, 26, 7);
      chip.fillStyle(BL_HEX[idx], 1); chip.fillRoundedRect(lblX1 - 31, lblY1 - 13, 62, 26, 7);
      bg(this.add.text(lblX1, lblY1, `BL-${idx+1}`,
        {font:fD(16, 700), color:'#06121c', letterSpacing:1}).setOrigin(0.5).setDepth(6));

      // Technique name sits slightly further out
      const lbldist2 = Math.max(ctrlLen, hutchLen) / 2 + 52;
      const lblX2 = baseX + Math.cos(rad) * lbldist2;
      const lblY2 = baseY + Math.sin(rad) * lbldist2;
      bg(this.add.text(lblX2, lblY2, this.beamlineTechs[idx],
        {font:fD(13, 600), color:BL_TXT[idx], stroke:'#07111b', strokeThickness:4, align:'center'}).setOrigin(0.5).setDepth(6));
    });

    this.roomHighlightG = bg(this.add.graphics().setDepth(6));

    // Storage ring: concrete shielding tunnel with magnets, then the inner infield.
    const g2 = bg(this.add.graphics().setDepth(2));
    g2.fillStyle(0x000000, 0.35); g2.fillCircle(CX + 3, CY + 6, RR + 2);
    g2.fillStyle(0x24323f); g2.fillCircle(CX, CY, RR);
    g2.fillStyle(0x0d1822); g2.fillCircle(CX, CY, RR - 4);
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI / 16;
      const mx = CX + Math.cos(a) * (RR - 11), my = CY + Math.sin(a) * (RR - 11);
      if (i % 2 === 0) { g2.fillStyle(0x2f6fa8, 1); this._fillRot(g2, mx, my, 9, 22, a); }      // dipole
      else             { g2.fillStyle(0xd9a03a, 0.9); this._fillRot(g2, mx, my, 7, 10, a); }   // quadrupole
    }
    g2.fillStyle(0x24323f); g2.fillCircle(CX, CY, RR - 20);
    g2.fillStyle(0x0b1824); g2.fillCircle(CX, CY, RR - 24);
    g2.lineStyle(1, 0x1a3247, 0.8);
    for (let r = 26; r < RR - 30; r += 22) g2.strokeCircle(CX, CY, r);
    g2.lineBetween(CX - RR + 30, CY, CX + RR - 30, CY); g2.lineBetween(CX, CY - RR + 30, CX, CY + RR - 30);
    g2.lineStyle(2, TH.lineHi, 0.9); g2.strokeCircle(CX, CY, RR);
    g2.lineStyle(3, C.wall, 1); g2.strokeCircle(CX, CY, PR);
    g2.lineStyle(1, 0x5f8fb0, 0.35); g2.strokeCircle(CX, CY, PR - 5);

    bg(this.add.text(CX, CY - 26, 'STORAGE RING',
      {font:fD(12, 700), color:TH.ink3, letterSpacing:4}).setOrigin(0.5));
    this.ringCenterTxt = bg(this.add.text(CX, CY + 2, '', {font:fD(34, 700), color:TH.ink}).setOrigin(0.5));
    this.ringCenterSub = bg(this.add.text(CX, CY + 28, 'STABILITY', {font:fD(10, 600), color:TH.ink3, letterSpacing:3}).setOrigin(0.5));

    this.beamGfx = bg(this.add.graphics().setDepth(2));
    this.bunchG  = bg(this.add.graphics().setDepth(2));
    this.redrawBeam();
  }

  redrawBeam() {
    this.beamGfx.clear();
    const r = this.RING_RAD - 11;
    if (!this.beamDump) {
      // Glowing electron beam in the tunnel.
      this.beamGfx.lineStyle(12, TH.cyan, 0.08); this.beamGfx.strokeCircle(this.CX, this.CY, r);
      this.beamGfx.lineStyle(5,  TH.cyan, 0.28); this.beamGfx.strokeCircle(this.CX, this.CY, r);
      this.beamGfx.lineStyle(1.5, TH.beam, 0.95); this.beamGfx.strokeCircle(this.CX, this.CY, r);
    } else {
      this.beamGfx.lineStyle(2, TH.red, 0.35); this.beamGfx.strokeCircle(this.CX, this.CY, r);
    }
  }

  // Animated beam: circulating bunches and synchrotron light down busy beamlines.
  drawBeamFx() {
    if (!this.bunchG || !this.rayG) return;
    const t = this.time.now / 1000, g = this.bunchG, r = this.RING_RAD - 11;
    g.clear(); this.rayG.clear();
    if (this.beamDump) return;
    for (let i = 0; i < 8; i++) {
      const base = t * 2.4 + i * Math.PI / 4;
      for (let k = 0; k < 5; k++) {
        const a = base - k * 0.045;
        g.fillStyle(k ? TH.cyan : 0xffffff, k ? 0.5 - k * 0.09 : 1);
        g.fillCircle(this.CX + Math.cos(a) * r, this.CY + Math.sin(a) * r, k ? 2.6 - k * 0.3 : 2.4);
      }
    }
    (this.beamPipes || []).forEach((p, idx) => {
      if (!p) return;
      const slots = this.measSlots.filter(s => s.blIdx === idx);
      if (!slots.length) return;
      const running = slots.some(s => s.started && !s.toStage && !s.jammed);
      const col = BL_HEX[idx];
      const pulse = 0.5 + 0.5 * Math.sin(t * 6 + idx);
      this.rayG.lineStyle(running ? 8 : 4, col, running ? 0.12 + pulse * 0.1 : 0.06);
      this.rayG.lineBetween(p.sx, p.sy, p.ex, p.ey);
      this.rayG.lineStyle(running ? 2 : 1, running ? TH.beam : col, running ? 0.95 : 0.45);
      this.rayG.lineBetween(p.sx, p.sy, p.ex, p.ey);
      if (running) {
        for (let k = 0; k < 3; k++) {
          const f = (t * 1.6 + k / 3) % 1;
          this.rayG.fillStyle(0xffffff, 0.9);
          this.rayG.fillCircle(p.sx + (p.ex - p.sx) * f, p.sy + (p.ey - p.sy) * f, 2);
        }
      }
    });
  }

  // ── Station graphics ──────────────────────────────────────
  buildStationGfx() {
    const bg = obj => { this.boardGroup.push(obj); return obj; };

    // 1. Central Prep Tables (positioned right outside the ring)
    this.stDefs = {
      prep: {
        x: this.CX, y: this.CY - this.RING_RAD - 20, 
        w: 120, h: 36, base: 0x88aadd, hot: 0x88aadd,
        icon: '', label: 'Wet Lab 🧪', r: 50, labType: 'wet'
      },
      prep2: {
        x: this.CX, y: this.CY + this.RING_RAD + 20, 
        w: 120, h: 36, base: 0xccaa77, hot: 0xccaa77,
        icon: '', label: 'Dry Lab 🔩', r: 50, labType: 'dry'
      }
    };
    this.prepKeys = ['prep', 'prep2'];  // prep = wet lab, prep2 = dry lab
    
    // 2. Beamline components: 4 Experiment Setups and 4 Measurement Consoles
    this.beamlines = [];
    const ctrlLen = 60, ctrlWid = 76, hutchLen = 60, hutchWid = 76;
    
    this.beamlineAngles.forEach((deg, i) => {
      const rad = Phaser.Math.DegToRad(deg);
      
      const dist = this.PREP_RAD + Math.max(ctrlLen, hutchLen)/2 - 10;
      const baseX = this.CX + Math.cos(rad) * dist;
      const baseY = this.CY + Math.sin(rad) * dist;

      const tX = -Math.sin(rad);
      const tY = Math.cos(rad);
      const shiftDist = (ctrlWid + hutchWid) / 4; // place them exactly touching

      const x1 = baseX - tX * shiftDist;
      const y1 = baseY - tY * shiftDist;
      const x2 = baseX + tX * shiftDist;
      const y2 = baseY + tY * shiftDist;

      const sk = `meas_${i}`;
      this.stDefs[sk] = {
        blIdx: i, type: 'meas',
        x: x1, y: y1+10,
        w: 0, h: 0, // Hidden box, whole room is interactive
        base: C.measSt, hot: C.measSt,
        icon: '', label: '', r: 0,
        boxCX: x1, boxCY: y1, boxW: ctrlLen, boxH: ctrlWid, boxRad: rad
      };
      
      const lk = `exp_setup_${i}`;
      this.stDefs[lk] = {
        blIdx: i, type: 'exp_setup',
        x: x2, y: y2,
        w: 0, h: 0, // Hidden box, whole room is interactive
        base: C.lockSt, hot: C.lockSt,
        icon: '', label: '', r: 0,
        boxCX: x2, boxCY: y2, boxW: hutchLen, boxH: hutchWid, boxRad: rad
      };
      
      this.beamlines.push({ idx: i, measKey: sk, lockKey: lk });
    });

    // Work zone markings around the prep benches (the area where prep runs).
    const zones = bg(this.add.graphics().setDepth(0));
    for (const pk of this.prepKeys) {
      const st = this.stDefs[pk], col = st.labType === 'wet' ? TH.wet : TH.dry;
      zones.fillStyle(col, 0.07); zones.fillCircle(st.x, st.y, st.r + 8);
      zones.lineStyle(1, col, 0.35);
      for (let i = 0; i < 40; i += 2) {
        const a0 = i * Math.PI / 20;
        zones.beginPath(); zones.arc(st.x, st.y, st.r + 8, a0, a0 + Math.PI / 20 * 0.8); zones.strokePath();
      }
    }

    this.stGfx = {};
    const labDeco = bg(this.add.graphics().setDepth(1));
    for (const [k,st] of Object.entries(this.stDefs)) {
      this.stGfx[k] = bg(this.add.graphics().setDepth(1));
      this.drawSt(k,false,null,false);
      if (st.label && st.w > 0) {
        const col = st.labType === 'wet' ? TH.wet : TH.dry;
        TBFIcon.draw(labDeco, st.labType === 'wet' ? 'flask' : 'gear', st.x - st.w/2 + 22, st.y, 16, col);
        bg(this.add.text(st.x + 10, st.y, st.labType === 'wet' ? 'WET LAB' : 'DRY LAB',
          {font:fD(14, 700), color:TH.ink, letterSpacing:2}).setOrigin(0.5).setDepth(2));
      }
    }
    labDeco.setDepth(2);

    // Station processing bars (shown while auto-processing)
    this.stBars = {};
    const barKeys = [...this.prepKeys, ...this.beamlines.map(b => b.measKey)];
    for (const k of barKeys) {
      const st = this.stDefs[k];
      const bw = k.startsWith('meas') ? 96 : 90;
      const bx = (st.boxCX !== undefined ? st.boxCX : st.x) - bw / 2;
      // Lab benches: bar on the side away from the ring, label beyond it.
      const out = k.startsWith('meas') ? 1 : (st.y < this.CY ? -1 : 1);
      const by = k.startsWith('meas') ? (st.boxCY !== undefined ? st.boxCY : st.y) + 30
        : st.y + out * (st.h / 2 + 12);
      const bar = new ProgressBar(this, bx, by, bw, 6, k.startsWith('meas') ? {} : { labelYOffset: out * 11 });
      this.stBars[k] = bar;
      this.boardGroup.push(bar);
    }

    // "READY" indicators
    this.stReady = {};
    for (const k of barKeys) {
      const st = this.stDefs[k];
      const rdyX = st.boxCX !== undefined ? st.boxCX : st.x;
      const rdyY = st.boxCY !== undefined ? st.boxCY : st.y;
      this.stReady[k] = bg(this.add.text(rdyX, rdyY - 30,'✓ READY',
        {font:fD(12, 700),color:'#04131f',backgroundColor:'#5ee8aa',padding:{x:7,y:2},letterSpacing:1}).setOrigin(0.5).setAlpha(0).setDepth(27));
    }

    // Sample-loaded indicators for each hutch
    this.hutchSampleIcons = {};
    for (const bl of this.beamlines) {
      const st = this.stDefs[bl.lockKey];
      const ico = bg(this.add.circle(st.boxCX, st.boxCY + 4, 6, BL_HEX[bl.idx]).setStrokeStyle(2, 0xffffff, 0.9)
        .setAlpha(0).setDepth(4));
      const lbl = bg(this.add.text(st.boxCX, st.boxCY + 20, 'SAMPLE IN',
        {font:fD(9, 700),color:TH.ink,letterSpacing:1}).setOrigin(0.5).setAlpha(0).setDepth(4));
      this.hutchSampleIcons[bl.idx] = { ico, lbl };
    }
  }

  // ── Board rebuild (called by sliders) ────────────────────
  rebuildBoard() {
    for (const obj of (this.boardGroup || [])) {
      if (!obj) continue;
      if (typeof obj.destroy === 'function' && obj.bg === undefined) obj.destroy(); // Phaser object
      else if (obj.bg) obj.destroy(); // ProgressBar
    }
    this.boardGroup = [];
    this.stGfx = {}; this.stBars = {}; this.stReady = {};
    this.hutchSampleIcons = {}; this.beamlines = []; this.stDefs = {};
    this.buildLayout();
    this.buildStationGfx();
  }

  // ── Board layout sliders (HTML overlay) ──────────────────
  setupBoardSliders() {
    this.beamlineRotOffset = 0;

    const panel = document.createElement('div');
    panel.style.cssText = `
      position:absolute; top:${this.HUD_H + 8}px; left:8px;
      background:rgba(15,25,45,0.93); color:#aaddff;
      font:12px "Arial"; padding:12px 16px;
      border-radius:6px; border:1px solid #3a6088;
      display:none; z-index:100; width:230px; user-select:none;
    `;

    const title = document.createElement('div');
    title.textContent = '⚙ BOARD LAYOUT';
    title.style.cssText = 'font-weight:bold; margin-bottom:10px; color:#88ccff; letter-spacing:1px;';
    panel.appendChild(title);

    const addSlider = (label, min, max, step, value, onChange) => {
      const wrap = document.createElement('div');
      wrap.style.cssText = 'margin-bottom:10px;';
      const lbl = document.createElement('div');
      lbl.style.cssText = 'display:flex; justify-content:space-between; margin-bottom:3px;';
      const nameSpan = document.createElement('span'); nameSpan.textContent = label;
      const valSpan  = document.createElement('span'); valSpan.textContent = value;
      lbl.appendChild(nameSpan); lbl.appendChild(valSpan);
      const slider = document.createElement('input');
      slider.type = 'range'; slider.min = min; slider.max = max;
      slider.step = step; slider.value = value;
      slider.style.cssText = 'width:100%; cursor:pointer; accent-color:#4499cc;';
      slider.addEventListener('input', () => {
        const v = parseFloat(slider.value);
        valSpan.textContent = v;
        onChange(v);
      });
      wrap.appendChild(lbl); wrap.appendChild(slider);
      panel.appendChild(wrap);
    };

    addSlider('RING_RAD',     80,  180, 1, this.RING_RAD, v => { this.RING_RAD = v;           this.rebuildBoard(); });
    addSlider('PREP_RAD',    130,  260, 1, this.PREP_RAD, v => { this.PREP_RAD = v;           this.rebuildBoard(); });
    addSlider('BL rotation°', -45,  45, 1, 0,             v => { this.beamlineRotOffset = v;  this.rebuildBoard(); });

    const logBtn = document.createElement('button');
    logBtn.textContent = '📋 Log final values';
    logBtn.style.cssText = `
      margin-top:4px; background:#1a4a7a; color:#aaddff;
      border:1px solid #3a6088; padding:5px 0; cursor:pointer;
      font:12px "Arial"; width:100%; border-radius:3px;
    `;
    logBtn.addEventListener('click', () => {
      console.log('=== Board layout values ===');
      console.log(`  RING_RAD: ${this.RING_RAD}`);
      console.log(`  PREP_RAD: ${this.PREP_RAD}`);
      console.log(`  beamlineAngles: [${this.beamlineAngles.join(', ')}]`);
    });
    panel.appendChild(logBtn);

    this.sys.game.canvas.parentElement.style.position = 'relative';
    this.sys.game.canvas.parentElement.appendChild(panel);
    this.boardSliderPanel = panel;
  }

  drawSt(key, hot, jobHex, _busy) {
    const st=this.stDefs[key], g=this.stGfx[key];
    if (st._drawnHot === hot) return;           // only redraw when the hover state changes
    st._drawnHot = hot;
    g.clear();
    if (st.w <= 0 || st.h <= 0) return; // Skip rendering small boxes for whole-room zones
    const x = st.x - st.w/2, y = st.y - st.h/2, col = st.labType === 'wet' ? TH.wet : TH.dry;
    g.fillStyle(0x000000, 0.4); g.fillRoundedRect(x + 2, y + 5, st.w, st.h, 7);
    g.fillStyle(hot ? 0x21486a : 0x183550, 1); g.fillRoundedRect(x, y, st.w, st.h, 7);
    g.fillStyle(0xffffff, 0.05); g.fillRoundedRect(x + 3, y + 3, st.w - 6, st.h / 2 - 3, 5);
    g.fillStyle(col, 1); g.fillRoundedRect(x, y, 6, st.h, { tl: 7, bl: 7, tr: 0, br: 0 });
    g.lineStyle(hot ? 2 : 1, hot ? col : TH.lineHi, hot ? 1 : 0.8);
    g.strokeRoundedRect(x, y, st.w, st.h, 7);
  }

  // ── User NPCs ─────────────────────────────────────────────
  buildUserNPCs() {
    this._npcMinR = this.RING_RAD + 30;
    this._npcMaxR = this.PREP_RAD - 15;
    const midR = (this._npcMinR + this._npcMaxR) / 2;
    const prepStPos = this.prepKeys.map(k => ({ x: this.stDefs[k].x, y: this.stDefs[k].y }));
    const prepClearance = 80;

    // Build and cache the list of valid arc angles (same every game, depends only on layout).
    this._npcValidAngles = [];
    for (let deg = 0; deg < 360; deg++) {
      const a  = Phaser.Math.DegToRad(deg);
      const tx = this.CX + Math.cos(a) * midR;
      const ty = this.CY + Math.sin(a) * midR;
      if (prepStPos.every(p => Phaser.Math.Distance.Between(tx, ty, p.x, p.y) >= prepClearance)) {
        this._npcValidAngles.push(a);
      }
    }

    // Assign a random position to every slot (including any already claimed during create()).
    this.npcPos = [];
    for (let i = 0; i < MAX_SLOTS; i++) {
      this.npcPos.push(this._pickNpcPos());
    }
    this.npcR = 46;
    this.npcs = this.npcPos.map((pos,i)=>{
      const grp = this.add.container(pos.x,pos.y).setAlpha(0).setDepth(5);
      grp.add([
        this.add.ellipse(0,13,28,9,0x000000,0.4),
        this.add.circle(0,2,11,JOB_HEX[i]).setStrokeStyle(2,0x07111b,1),
        this.add.circle(0,-9,6.5,0xf1dcc8).setStrokeStyle(2,0x07111b,1),
        this.add.text(0,4,`U${i+1}`,{font:fD(9, 700),color:'#07111b'}).setOrigin(0.5),
      ]);
      const nameTag = this.add.text(0,24,'',
        {font:fD(11, 600),color:JOB_TXT[i],align:'center',wordWrap:{width:90},stroke:'#07111b',strokeThickness:3}).setOrigin(0.5);
      const ring = this.add.circle(0,2,19,0xffffff,0);
      ring.setStrokeStyle(1.5,JOB_HEX[i],0.4);
      // Leave timer bar — added to grp so it bobs with the NPC
      const leaveBarBg   = this.add.rectangle(-14,-22,28,4,0x07111b,0.9).setOrigin(0,0.5).setStrokeStyle(1,0x3a6b8c,0.8);
      const leaveBarFill = this.add.rectangle(-14,-22, 1,4,0x4fe0a0,1 ).setOrigin(0,0.5);
      grp.add([nameTag,ring,leaveBarBg,leaveBarFill]);
      return {grp,nameTag,ring,leaveBarBg,leaveBarFill};
    });
  }

  // Pick a single random valid position in the NPC arc band.
  _pickNpcPos() {
    const angles = this._npcValidAngles;
    const angle  = angles[Math.floor(Math.random() * angles.length)];
    const r      = this._npcMinR + Math.random() * (this._npcMaxR - this._npcMinR);
    return { x: this.CX + Math.cos(angle) * r, y: this.CY + Math.sin(angle) * r };
  }

  // With the npcPositioning upgrade: spawn halfway between the job's prep lab and its beamline hutch.
  _pickNpcPosForJob(job) {
    if (!this.upgrades.npcPositioning || !job) return this._pickNpcPos();
    const prepKey = job.labType === 'wet' ? 'prep' : 'prep2';
    const prep    = this.stDefs[prepKey];
    const bl      = this.beamlines.find(b => this.beamlineTechs[b.idx] === job.tech);
    if (!prep || !bl) return this._pickNpcPos();
    const hutch = this.stDefs[bl.lockKey];
    return { x: (prep.x + hutch.boxCX) / 2, y: (prep.y + hutch.boxCY) / 2 };
  }

  refreshNPCs() {
    // Only show NPCs for active jobs; each job owns a stable NPC slot via job.npcSlot
    for (let i = 0; i < MAX_SLOTS; i++) {
      const npc = this.npcs[i];
      if (!npc) continue;
      const j = this.active.find(a => a.npcSlot === i);
      const visible = !!j && j.done < j.totalSamples && !j.npcGone;
      npc.grp.setAlpha(visible ? 1 : 0);
      if (visible) npc.nameTag.setText(j.name.split(' ').slice(-1)[0]);
      // Leave bar visible whenever the NPC is visible (timer pre-rolled for all active jobs)
      const showBar = visible && j.leaveMs !== undefined;
      npc.leaveBarBg.setVisible(showBar);
      npc.leaveBarFill.setVisible(showBar);
    }
  }

  // ── Active jobs & Pending proposals panel ───────────────
  buildActivePanel() {
    const rx=GW-this.JOBS_W, bx=rx+this.JOBS_W/2;
    this.add.text(rx+14,this.HUD_H+16,'OPERATIONS',
      {font:fD(14, 700),color:TH.ink,letterSpacing:3}).setOrigin(0, 0.5);
    this.add.text(rx+14,this.HUD_H+33,'ACTIVE & PENDING PROPOSALS',
      {font:fD(10, 600),color:TH.ink3,letterSpacing:2}).setOrigin(0, 0.5);
    this.queueLbl = this.add.text(bx,this.HUD_H+44,'',
      {font:fB(11),color:TH.amberS}).setOrigin(0.5);

    // Layout 5 slots vertically
    const slotH=Math.floor((GH-this.HUD_H-52)/MAX_SLOTS);
    this.jobSlots=[];
    const W = this.JOBS_W-16, TX = rx+18;

    for(let i=0;i<MAX_SLOTS;i++){
      const sy=this.HUD_H+50+i*slotH;
      const sh=slotH-8;

      // Base bg wrapper
      const bg = this.add.rectangle(rx+8,sy,W,sh,TH.bg2).setOrigin(0,0).setStrokeStyle(1,TH.line);
      const stripe = this.add.rectangle(rx+8,sy,4,sh,JOB_HEX[i]).setOrigin(0,0);

      // -- ACTIVE JOB ELEMENTS --
      const dot   =this.add.circle(rx+W-8,sy+16,5,JOB_HEX[i]);
      const name  =this.add.text(TX,sy+9,'',{font:fD(14, 700),color:JOB_TXT[i],wordWrap:{width:W-36}});
      const tech  =this.add.text(TX,sy+30,'',{font:fD(11, 600),color:TH.ink2});
      const prog  =this.add.text(TX,sy+46,'',{font:fD(13, 700),color:TH.greenS});
      const state =this.add.text(TX,sy+63,'',{font:fB(12),color:TH.ink2,wordWrap:{width:W-20}});
      const pipBar = new ProgressBar(this, TX, sy+sh-14, W-20, 5,
        { fillColor:JOB_HEX[i], depth:0 });

      // -- PENDING PROPOSAL ELEMENTS --
      const pendTit = this.add.text(TX,sy+8, '',{font:fD(13, 700),color:TH.ink,wordWrap:{width:W-20}});
      const pendSub = this.add.text(TX,sy+27,'',{font:fD(11, 600),color:TH.ink2});
      const pendRep = this.add.text(TX,sy+43,'',{font:fD(13, 700),color:TH.amberS});
      const pendTim = this.add.text(TX,sy+60,'',{font:fB(12),color:TH.ink2});
      const pendBar = new ProgressBar(this, TX, sy+79, W-20, 4,
        { fillColor:TH.amber, depth:0 });
      const pendBtn = this.add.text(rx+8+W/2,sy+sh-20,'ACCEPT  ›',
        {font:fD(12, 700),color:'#04131f',backgroundColor:'#5fd3ff',padding:{x:14,y:4},letterSpacing:2})
        .setOrigin(0.5).setInteractive({useHandCursor:true});
      pendBtn.on('pointerover',()=>{ if (pendBtn._live) pendBtn.setStyle({backgroundColor:'#9be6ff'}); });
      pendBtn.on('pointerout', ()=>{ if (pendBtn._live) pendBtn.setStyle({backgroundColor:pendBtn._base}); });

      // Store index on the button to know which pending to accept
      pendBtn.on('pointerdown',() => this.acceptProposalBySlot(i));
      bg.setInteractive({useHandCursor:true}).on('pointerdown',() => this.acceptProposalBySlot(i));

      this.jobSlots.push({
        bg, stripe,
        dot,name,tech,prog,state,pipBar,
        pendTit,pendSub,pendRep,pendTim,pendBar,pendBtn,
        linkedPendingIdx: -1,
        linkedQueueIdx:   -1,
      });
    }
    this.refreshJobs();
  }

  // Style the accept/start pill on a job card.
  _pendBtnStyle(btn, label, kind) {
    const bgCol = kind === 'start' ? '#5fd3ff' : kind === 'accept' ? '#ffc261' : '#1d3c58';
    btn._base = bgCol; btn._live = kind !== 'off';
    btn.setText(label).setStyle({color: kind === 'off' ? TH.ink3 : '#04131f', backgroundColor: bgCol});
  }

  refreshJobs() {
    const effSlots = MAX_ACTIVE + (this.upgrades ? this.upgrades.extraJobSlots||0 : 0);
    if (this.queueLbl) this.queueLbl.setText('');
    const labTag = lt => lt === 'wet' ? 'WET' : 'DRY';

    let qIdx = 0; // index into this.commitQueue
    let pIdx = 0; // index into this.pending

    for(let i=0;i<MAX_SLOTS;i++){
      const d=this.jobSlots[i];
      const j=this.active.find(a => a.npcSlot === i);

      if(j){
        // ── Slot is ACTIVE JOB ──
        d.linkedPendingIdx = -1;
        d.linkedQueueIdx   = -1;
        d.bg.setAlpha(1).setFillStyle(TH.bg2).setStrokeStyle(1,TH.line);
        d.stripe.setAlpha(1).setFillStyle(JOB_HEX[i]);
        d.dot.setAlpha(1);
        [d.name,d.tech,d.prog,d.state].forEach(o=>o.setVisible(true));
        [d.pendTit,d.pendSub,d.pendRep,d.pendTim,d.pendBtn].forEach(o=>o.setVisible(false));
        d.pendBar.hide();

        d.name.setText(j.name);
        const blIdx = this.beamlineTechs.indexOf(j.tech);
        d.tech.setText(`${blIdx >= 0 ? `BL-${blIdx+1} · ` : ''}${j.tech} · ${labTag(j.labType)}`)
          .setStyle({color: blIdx >= 0 ? BL_TXT[blIdx] : TH.ink2});
        d.prog.setText(`${j.done} / ${j.totalSamples} done`);

        const inHand  = [...this.held, ...(this.coopOther?.held || [])].filter(h=>h.jobId===j.id).length;
        const inPrep  = this.prepKeys.reduce((n,pk) => n + this.prepSlotsFor[pk].filter(s=>s.jobId===j.id).length, 0);
        const inMeas  = this.measSlots.filter(s=>s.jobId===j.id).length;
        const parts   = [];
        if(j.unstarted>0) parts.push(`${j.unstarted} waiting`);
        if(inHand>0)       parts.push(`${inHand} in hand`);
        if(inPrep>0)       parts.push(`${inPrep} prepping`);
        if(inMeas>0)       parts.push(`${inMeas} measuring`);
        d.state.setText(parts.join(' · ') || '→ collect sample');
        d.pipBar.setFraction(j.done/j.totalSamples).setFillStyle(JOB_HEX[i]).show();
      } else if (qIdx < this.commitQueue.length) {
        // ── Slot is QUEUED COMMITTED PROPOSAL (click to activate) ──
        d.linkedPendingIdx = -1;
        d.linkedQueueIdx   = qIdx;
        const p = this.commitQueue[qIdx++];

        d.bg.setAlpha(1).setFillStyle(0x0f2638).setStrokeStyle(1,TH.cyan,0.7);
        d.stripe.setAlpha(1).setFillStyle(TH.cyan);
        d.dot.setAlpha(0);
        [d.name,d.tech,d.prog,d.state].forEach(o=>o.setVisible(false));
        [d.pendTit,d.pendSub,d.pendRep,d.pendTim,d.pendBtn].forEach(o=>o.setVisible(true));
        d.pipBar.hide();
        d.pendBar.hide();

        const slotsFull = this.active.length >= effSlots;
        d.pendTit.setText(p.name).setStyle({color:TH.ink});
        const blIdx = this.beamlineTechs.indexOf(p.tech);
        d.pendSub.setText(`${blIdx >= 0 ? `BL-${blIdx+1} · ` : ''}${p.tech} · ${p.labType === 'wet' ? 'WET' : 'DRY'}`)
          .setStyle({color: blIdx >= 0 ? BL_TXT[blIdx] : TH.ink2});
        d.pendRep.setText(`★ +${p.rep} rep`);
        d.pendTim.setText(`${p.totalSamples || p.samples} samples  ·  committed`).setStyle({color:TH.ink2});
        if (slotsFull) {
          this._pendBtnStyle(d.pendBtn, 'NO FREE SLOT', 'off');
          d.bg.setFillStyle(0x0d1824).setStrokeStyle(1,TH.line);
        } else {
          this._pendBtnStyle(d.pendBtn, 'START  ›', 'start');
        }
      } else if (pIdx < this.pending.length) {
        // ── Slot is PENDING RAPID-REVIEW PROPOSAL ──
        d.linkedPendingIdx = pIdx;
        d.linkedQueueIdx   = -1;
        const p = this.pending[pIdx++];
        const f = p.timeLeft / PROPOSAL_LIFE;
        const tc = f>0.5?TH.greenS:f>0.25?TH.amberS:TH.redS;

        d.bg.setAlpha(1).setFillStyle(0x221d10).setStrokeStyle(1,TH.amber,0.8);
        d.stripe.setAlpha(1).setFillStyle(TH.amber);
        d.dot.setAlpha(0);
        [d.name,d.tech,d.prog,d.state].forEach(o=>o.setVisible(false));
        [d.pendTit,d.pendSub,d.pendRep,d.pendTim,d.pendBtn].forEach(o=>o.setVisible(true));
        d.pipBar.hide();

        const slotsFull = this.active.length >= effSlots;
        d.pendTit.setText(`RAPID · ${p.name}`).setStyle({color:TH.ink});
        const blIdx = this.beamlineTechs.indexOf(p.tech);
        d.pendSub.setText(`${blIdx >= 0 ? `BL-${blIdx+1} · ` : ''}${p.tech} · ${p.labType === 'wet' ? 'WET' : 'DRY'}`)
          .setStyle({color: blIdx >= 0 ? BL_TXT[blIdx] : TH.ink2});
        d.pendRep.setText(`★ +${p.rep} rep bonus`);
        d.pendTim.setText(`${p.samples} sample${p.samples === 1 ? '' : 's'}  ·  ${p.timeLeft}s left`).setStyle({color:tc});
        d.pendBar.setFraction(f).setFillStyle(f>0.5?TH.green:f>0.25?TH.amber:TH.red).show();
        if (slotsFull) {
          this._pendBtnStyle(d.pendBtn, 'NO FREE SLOT', 'off');
          d.bg.setFillStyle(0x0d1824).setStrokeStyle(1,TH.line);
        } else {
          this._pendBtnStyle(d.pendBtn, 'ACCEPT  ›', 'accept');
        }
      } else {
        // ── Slot is COMPLETELY EMPTY ──
        d.linkedPendingIdx = -1;
        d.linkedQueueIdx   = -1;
        d.bg.setAlpha(0.45).setFillStyle(0x0b1825).setStrokeStyle(1,TH.line);
        d.stripe.setAlpha(0);
        d.dot.setAlpha(0);
        [d.name,d.tech,d.prog,d.state].forEach(o=>o.setVisible(true));
        [d.pendTit,d.pendSub,d.pendRep,d.pendTim,d.pendBtn].forEach(o=>o.setVisible(false));
        d.pendBar.hide();

        d.name.setText('Open slot').setStyle({color:TH.ink3});
        d.tech.setText(''); d.prog.setText(''); d.state.setText('');
        d.pipBar.bg.setAlpha(0); d.pipBar.fill.setAlpha(0); d.pipBar.lbl.setAlpha(0);
      }
      if (j) d.name.setStyle({color:JOB_TXT[i]});
    }
  }

  // ── Player sprite ─────────────────────────────────────────
  buildPlayer() {
    // Spawn inside the main central corridor ring
    const corridorMinR = this.RING_RAD + 20;
    const corridorMaxR = this.PREP_RAD - 20;
    let spawnX = this.CX + corridorMinR, spawnY = this.CY;
    for (let i = 0; i < 200; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = corridorMinR + Math.random() * (corridorMaxR - corridorMinR);
      const cx = this.CX + Math.cos(angle) * r;
      const cy = this.CY + Math.sin(angle) * r;
      
      const inRoom = Object.values(this.stDefs).some(st => this.isPointInSt(st, cx, cy));
      if (!inRoom) { spawnX = cx; spawnY = cy; break; }
    }
    this.px = spawnX;
    this.py = spawnY;
    this.playerMoveAngle = Math.PI / 2;  // default: postdoc starts above player
    this.SPD = 172;

    // Selection ring + shadow under the player (follows in renderPlayer).
    this.pRing = this.add.ellipse(this.px, this.py + 12, 34, 12, 0x000000, 0.4).setDepth(9)
      .setStrokeStyle(2, TH.cyan, 0.8);
    this.tweens.add({ targets: this.pRing, scaleX: 1.15, scaleY: 1.15, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    // Keep this child order: online.js recolours list[1] (hard hat) and relabels list[2].
    this.pCon=this.add.container(this.px,this.py).setDepth(10);
    this.pCon.add([
      this.add.circle(0,2,12,C.player).setStrokeStyle(2,0x07111b,1),
      this.add.circle(0,-9,7,C.hat).setStrokeStyle(2,0x07111b,1),
      this.add.text(0,23,'YOU',{font:fD(11, 700),color:TH.cyanS,letterSpacing:1,stroke:'#07111b',strokeThickness:3}).setOrigin(0.5),
      this.add.rectangle(0,3,3,12,0x5fd3ff,0.9),
    ]);


    // Inventory dots above player head
    this.invDots=[];
    for(let i=0;i<MAX_HELD;i++){
      const d=this.add.circle(0,0,7,0xaaaaaa).setVisible(false).setDepth(20).setStrokeStyle(2,0x07111b,1);
      const t=this.add.text(0,0,'',{font:fD(9, 700),color:'#07111b'}).setOrigin(0.5).setVisible(false).setDepth(21);
      this.invDots.push({d,t});
    }


    const cx=this.BOARD_W+this.PLAY_W/2;
    // Context prompt: a key cap plus the action, docked at the bottom of the floor.
    this.promptBg = this.add.rectangle(cx, GH-28, 10, 34, TH.bg1, 0.92).setStrokeStyle(1, TH.lineHi, 0.9)
      .setDepth(19).setVisible(false);
    this.promptKey = TBFUI.keycap(this, cx, GH-28, 'SPACE', {size:11, depth:20}).setVisible(false);
    this.promptTxt=this.add.text(cx,GH-28,'',
      {font:fD(14, 600),color:TH.ink,align:'center'}).setOrigin(0.5).setDepth(20);
    // Toast for game events (beam stop, results, warnings) under the HUD.
    this.toastBg = this.add.rectangle(cx, this.HUD_H + 58, 10, 36, TH.bg1, 0.94).setDepth(33).setAlpha(0);
    this.toastBar = this.add.rectangle(cx, this.HUD_H + 58, 4, 36, TH.cyan, 1).setDepth(34).setAlpha(0);
    this.statusTxt=this.add.text(cx,this.HUD_H + 58,'',
      {font:fD(14, 600),color:TH.ink,align:'center',stroke:'#07111b',strokeThickness:3}).setOrigin(0.5).setDepth(35);
  }

  // ── Postdoc NPCs ─────────────────────────────────────────────
  buildPostdocs() {
    this.postdocs = [];
    const count = this.upgrades.postdocs || 0;
    for (let i = 0; i < count; i++) {
      const angle = Math.PI * (i === 0 ? 0.75 : 0.25);
      const r = this.PREP_RAD - 30;
      const x = this.CX + Math.cos(angle) * r;
      const y = this.CY + Math.sin(angle) * r;
      const name  = (this.upgrades.postdocNames  || [])[i] || `PD${i+1}`;
      const level = (this.upgrades.postdocLevels || [])[i] || 1;
      const badge = name.slice(0, 3).toUpperCase();
      const grp = this.add.container(x, y).setDepth(9);
      grp.add([
        this.add.ellipse(0, 12, 26, 8, 0x000000, 0.4),
        this.add.circle(0, 2, 10.5, 0x3d7fe0).setStrokeStyle(2, 0x07111b, 1),
        this.add.circle(0, -8, 6, 0xf1dcc8).setStrokeStyle(2, 0x07111b, 1),
        this.add.text(0, 4, badge, {font:fD(8, 700), color:'#ffffff'}).setOrigin(0.5),
      ]);
      const label = this.add.text(0, -22, 'idle', {font:fD(10, 600), color:'#8fc2ff', stroke:'#07111b', strokeThickness:3}).setOrigin(0.5);
      grp.add(label);
      this.postdocs.push({ x, y, grp, label, targetX: x, targetY: y, targetKey: null, thinkTimer: 0,
                            state: 'idle', assignedAction: null, followAngle: angle, stuckTimer: 0,
                            name, level });
    }
  }

  updatePostdocs(delta) {
    const SPD = this.SPD, dt = delta / 1000;
    for (const pd of this.postdocs) {
      // L2 idle: trail behind the player, opposite to their movement direction
      if (pd.level >= 2 && pd.state === 'idle') {
        const FOLLOW_DIST = 50;
        const trailAngle = this.playerMoveAngle + Math.PI;
        pd.targetX = this.px + Math.cos(trailAngle) * FOLLOW_DIST;
        pd.targetY = this.py + Math.sin(trailAngle) * FOLLOW_DIST;
      }

      // Both levels use the same action logic; think-timer drives it
      pd.thinkTimer -= delta;
      if (pd.thinkTimer <= 0) {
        pd.thinkTimer = 1500;
        const t = this._postdocTargetL1(pd);
        if (t) {
          pd.targetKey = t.key; pd.targetX = t.x; pd.targetY = t.y;
          pd.assignedAction = t.action;
          pd.state = 'moving';
          pd.label.setText('▶ helping');
        } else {
          // Clear assignment if the action we were helping with is no longer active
          if (pd.assignedAction) {
            pd.assignedAction = null;
            pd.state = 'idle';
          }
          if (pd.state === 'idle') {
            pd.targetKey = null;
            if (pd.level >= 2) {
              // L2: idle target is already updated continuously above; just clear label
              pd.label.setText('');
            } else {
              // L1: wander randomly within the ring corridor
              const a = Math.random() * Math.PI * 2;
              const r = this.RING_RAD + 30 + Math.random() * (this.PREP_RAD - this.RING_RAD - 50);
              pd.targetX = Phaser.Math.Clamp(this.CX + Math.cos(a) * r, 14, this.PLAY_W - 14);
              pd.targetY = Phaser.Math.Clamp(this.CY + Math.sin(a) * r, this.HUD_H + 14, GH - 14);
              pd.label.setText('idle');
            }
          }
        }
      }
      const dx = pd.targetX - pd.x, dy = pd.targetY - pd.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 4) {
        let moved = false;

        // Proactively orbit when the straight path to target crosses the inner ring —
        // avoids the case where one axis still has a sliver of movement and the postdoc
        // inches along without making real progress toward the target.
        if (this._pathCrossesRing(pd.x, pd.y, pd.targetX, pd.targetY)) {
          moved = this._orbitRing(pd, SPD * dt);
        } else {
          const stepX = (dx / dist) * SPD * dt;
          const stepY = (dy / dist) * SPD * dt;
          let movedX = false, movedY = false;
          if (this.isValidPos(pd.x + stepX, pd.y, 8)) { pd.x += stepX; movedX = true; }
          if (this.isValidPos(pd.x, pd.y + stepY, 8)) { pd.y += stepY; movedY = true; }
          moved = movedX || movedY;

          // Fallback: orbit when completely blocked near the ring
          if (!movedX && !movedY) {
            const toCenter = Phaser.Math.Distance.Between(pd.x, pd.y, this.CX, this.CY);
            if (toCenter < this.RING_RAD + 80) moved = this._orbitRing(pd, SPD * dt);
          }
        }

        // Stuck safety valve: if the postdoc hasn't moved in 2 s, force a re-think
        if (moved) {
          pd.stuckTimer = 0;
        } else {
          pd.stuckTimer += delta;
          if (pd.stuckTimer > 2000) { pd.thinkTimer = 0; pd.stuckTimer = 0; }
        }

        pd.grp.setPosition(pd.x, pd.y);
      } else if (pd.state === 'moving' && pd.assignedAction) {
        // Arrived at target — start working (L1 only)
        pd.state = 'working';
        pd.label.setText('⚙ working');
      }
    }
  }

  // True if line segment (x1,y1)→(x2,y2) passes through the inner ring (+ postdoc margin)
  _pathCrossesRing(x1, y1, x2, y2) {
    const r = this.RING_RAD + 8;
    const ddx = x2 - x1, ddy = y2 - y1;
    const fx = x1 - this.CX, fy = y1 - this.CY;
    const a = ddx * ddx + ddy * ddy;
    if (a === 0) return false;
    const b = 2 * (fx * ddx + fy * ddy);
    const c = fx * fx + fy * fy - r * r;
    const disc = b * b - 4 * a * c;
    if (disc < 0) return false;
    const sq = Math.sqrt(disc);
    const t1 = (-b - sq) / (2 * a), t2 = (-b + sq) / (2 * a);
    return (t1 > 0 && t1 < 1) || (t2 > 0 && t2 < 1);
  }

  // Orbit the inner ring tangentially; returns true if any movement happened
  _orbitRing(pd, step) {
    const radAngle = Math.atan2(pd.y - this.CY, pd.x - this.CX);
    const cwX  = Math.cos(radAngle + Math.PI / 2), cwY  = Math.sin(radAngle + Math.PI / 2);
    const ccwX = Math.cos(radAngle - Math.PI / 2), ccwY = Math.sin(radAngle - Math.PI / 2);
    const dCW  = (pd.x + cwX  - pd.targetX) ** 2 + (pd.y + cwY  - pd.targetY) ** 2;
    const dCCW = (pd.x + ccwX - pd.targetX) ** 2 + (pd.y + ccwY - pd.targetY) ** 2;
    const orbitX = (dCW < dCCW ? cwX : ccwX) * step;
    const orbitY = (dCW < dCCW ? cwY : ccwY) * step;
    let moved = false;
    if (this.isValidPos(pd.x + orbitX, pd.y, 8)) { pd.x += orbitX; moved = true; }
    if (this.isValidPos(pd.x, pd.y + orbitY, 8)) { pd.y += orbitY; moved = true; }
    return moved;
  }

  // Level 1 AI: only react to player-initiated actions in rooms
  _postdocTargetL1(pd) {
    const candidates = [];

    // 1. Prep rooms — player is in a prep station AND there's an active prep slot
    for (const pk of this.prepKeys) {
      const st = this.stDefs[pk];
      const playerInPrep = this.isPointInSt(st, this.px, this.py);
      const hasActiveSlot = this.prepSlotsFor[pk].some(s => !s.toStage);
      if (!playerInPrep || !hasActiveSlot) continue;
      if (this.postdocs.some(p => p !== pd && p.targetKey === pk)) continue;
      candidates.push({ key: pk, x: st.x, y: st.y, action: { type: 'prep', key: pk } });
    }

    // 2. Experiment setup — player is actively doing experiment setup at a hutch
    if (this.doingExpSetup && this.activeExpSetupIdx >= 0) {
      const bl = this.beamlines[this.activeExpSetupIdx];
      const st = this.stDefs[bl.lockKey];
      const lk = bl.lockKey;
      if (!this.postdocs.some(p => p !== pd && p.targetKey === lk)) {
        candidates.push({ key: lk, x: st.boxCX, y: st.boxCY,
                          action: { type: 'expSetup', key: lk, blIdx: bl.idx } });
      }
    }

    // 3. Scan / measurement — player is in a control room AND there's a started measurement
    for (const bl of this.beamlines) {
      const st = this.stDefs[bl.measKey];
      const playerInMeas = this.isPointInSt(st, this.px, this.py);
      const hasActiveMeas = this.measSlots.some(s => s.blIdx === bl.idx && !s.toStage && s.started);
      if (!playerInMeas || !hasActiveMeas) continue;
      if (this.postdocs.some(p => p !== pd && p.targetKey === bl.measKey)) continue;
      candidates.push({ key: bl.measKey, x: st.boxCX, y: st.boxCY,
                        action: { type: 'scan', key: bl.measKey, blIdx: bl.idx } });
    }

    // If postdoc is already working and its action is still valid, keep it
    if (pd.state === 'working' && pd.assignedAction) {
      const a = pd.assignedAction;
      if (a.type === 'prep') {
        if (this.prepSlotsFor[a.key]?.some(s => !s.toStage)) return { key: a.key, x: pd.targetX, y: pd.targetY, action: a };
      } else if (a.type === 'expSetup') {
        if (this.doingExpSetup && this.activeExpSetupIdx === a.blIdx) return { key: a.key, x: pd.targetX, y: pd.targetY, action: a };
      } else if (a.type === 'scan') {
        if (this.measSlots.some(s => s.blIdx === a.blIdx && !s.toStage && s.started)) return { key: a.key, x: pd.targetX, y: pd.targetY, action: a };
      }
      // Action is no longer valid — will fall through to null
    }

    if (!candidates.length) return null;
    return candidates.sort((a, b) =>
      Phaser.Math.Distance.Between(pd.x, pd.y, a.x, a.y) -
      Phaser.Math.Distance.Between(pd.x, pd.y, b.x, b.y)
    )[0];
  }


  // ── Progress bar (created AFTER player so it renders on top) ─
  buildProgressBar() {
    this.expSetupBar = new ProgressBar(this, 0, 0, 60, 6, {
      fillColor: TH.amber, depth: 22,
    });
  }

  // ── HUD ───────────────────────────────────────────────────
  buildHUD() {
    const hud = this.add.graphics().setDepth(15);
    const chip = (x, w, icon, col) => {
      hud.fillStyle(TH.bg2, 1); hud.fillRoundedRect(x, 14, w, 36, 8);
      hud.lineStyle(1, TH.line, 1); hud.strokeRoundedRect(x, 14, w, 36, 8);
      TBFIcon.draw(hud, icon, x + 19, 32, 16, col);
      return x + 36;
    };
    this.repTxt =this.add.text(chip(16, 112, 'star', TH.amber), 32,`${this.reputation} rep`,
      {font:fD(16, 700),color:TH.amberS}).setOrigin(0, 0.5).setDepth(16);
    this.sampTxt=this.add.text(chip(136, 128, 'hex', TH.cyan), 32,'0 samples',
      {font:fD(16, 700),color:TH.ink}).setOrigin(0, 0.5).setDepth(16);
    this.invLabel=this.add.text(chip(272, 104, 'vial', TH.wet), 32,`0/${MAX_HELD} held`,
      {font:fD(16, 700),color:TH.ink}).setOrigin(0, 0.5).setDepth(16);
    this.destLabel=this.add.text(392, 32,'',
      {font:fD(14, 700),color:TH.ink,backgroundColor:'#07111b',padding:{x:10,y:7}}).setOrigin(0, 0.5).setDepth(16);

    this.timerTxt=this.add.text(GW/2,22,this.daysLeft(this.yearTimer),
      {font:fD(24, 700),color:TH.ink,letterSpacing:1}).setOrigin(0.5).setDepth(16);
    this.cycleLbl=this.add.text(GW/2,45,this.cycleLabel(),
      {font:fD(11, 600),color:TH.cyanS,letterSpacing:3}).setOrigin(0.5).setDepth(16);
    this.cycleBarBg = this.add.rectangle(GW/2 - 80, 56, 160, 3, 0x07111b).setOrigin(0, 0.5).setDepth(16);
    this.cycleBar   = this.add.rectangle(GW/2 - 80, 56, 1, 3, TH.cyan).setOrigin(0, 0.5).setDepth(17);

    const ringX = GW - 175;
    this.ringLbl=this.add.text(ringX,16,'RING STABILITY',
      {font:fD(10, 700),color:TH.ink3,letterSpacing:2}).setDepth(16);
    this.rBg  =this.add.rectangle(ringX,38,158,12,0x07111b).setOrigin(0,0.5).setDepth(16).setStrokeStyle(1,TH.lineHi,1);
    this.rFill=this.add.rectangle(ringX,38,158,12,TH.green).setOrigin(0,0.5).setDepth(16);
    const ticks = this.add.graphics().setDepth(17);
    ticks.fillStyle(0x07111b, 0.85);
    for (let i = 1; i < 10; i++) ticks.fillRect(ringX + i * 15.8 - 1, 32, 2, 12);
    ticks.fillStyle(TH.amber, 1); ticks.fillRect(ringX + 158 * 0.6 - 1, 30, 2, 16);   // 60% penalty line
    this.rPct =this.add.text(ringX+79,38,'100%',
      {font:fD(11, 700),color:TH.ink,stroke:'#07111b',strokeThickness:3}).setOrigin(0.5).setDepth(18);

    // Sound toggle (also the M key).
    const sx = ringX - 34;
    const sBtn = this.add.rectangle(sx, 32, 30, 30, TH.bg2).setStrokeStyle(1, TH.line).setDepth(16)
      .setInteractive({useHandCursor:true});
    const sIco = this.add.graphics().setDepth(17);
    const drawSound = () => {
      sIco.clear();
      TBFIcon.draw(sIco, 'sound', sx - 2, 32, 16, TBFSfx.muted ? 0x6f899b : TH.cyan);
      if (TBFSfx.muted) { sIco.lineStyle(2, TH.red, 1); sIco.lineBetween(sx - 9, 24, sx + 9, 40); }
      else { sIco.lineStyle(1.5, TH.cyan, 0.8); sIco.beginPath(); sIco.arc(sx + 2, 32, 6, -0.9, 0.9); sIco.strokePath(); }
    };
    drawSound();
    sBtn.on('pointerdown', () => { TBFSfx.unlock(); TBFSfx.toggleMute(); drawSound(); TBFSfx.play('click'); });
    window.onTbfMute = () => drawSound();
    this.events.once('shutdown', () => { window.onTbfMute = null; });

    this.setupLayoutMode();
  }

  // ── Layout drag mode (press ` to toggle) ─────────────────
  setupLayoutMode() {
    if (window.coop?.enabled) return;
    this.layoutMode = false;
    this.layoutObjects = [
      { obj: this.timerTxt, name: 'timerTxt' },
      { obj: this.cycleLbl, name: 'cycleLbl' },
      { obj: this.repTxt,   name: 'repTxt'   },
      { obj: this.sampTxt,  name: 'sampTxt'  },
      { obj: this.invLabel,  name: 'invLabel'  },
      { obj: this.destLabel, name: 'destLabel' },
      { obj: this.ringLbl,   name: 'ringLbl'   },
      { obj: this.rBg,      name: 'rBg'      },
      { obj: this.rFill,    name: 'rFill'    },
      { obj: this.rPct,     name: 'rPct'     },
    ];

    this.layoutBanner = this.add.text(GW/2, GH-18,
      '⚙ LAYOUT MODE  •  drag HUD elements  •  press ` to finish & log positions',
      { font:'12px Arial', color:'#ffffff',
        backgroundColor:'#223355', padding:{x:8,y:4} })
      .setOrigin(0.5).setDepth(99).setVisible(false);

    this.input.on('drag', (_p, obj, dragX, dragY) => {
      if (!this.layoutMode) return;
      obj.x = dragX; obj.y = dragY;
    });
    this.input.on('dragend', (_p, obj) => {
      if (!this.layoutMode) return;
      console.log(`${obj._layoutName}: x=${Math.round(obj.x)}, y=${Math.round(obj.y)}`);
    });

    this.input.keyboard.on('keydown', e => {
      if (e.key === '`') this.toggleLayoutMode();
    });

    this.setupBoardSliders();
  }

  toggleLayoutMode() {
    this.layoutMode = !this.layoutMode;
    this.layoutBanner.setVisible(this.layoutMode);
    if (this.boardSliderPanel)
      this.boardSliderPanel.style.display = this.layoutMode ? 'block' : 'none';
    for (const { obj, name } of this.layoutObjects) {
      obj._layoutName = name;
      if (this.layoutMode) {
        obj.setInteractive({ draggable: true, useHandCursor: true });
        this.input.setDraggable(obj);
      } else {
        this.input.setDraggable(obj, false);
        obj.disableInteractive();
      }
    }
    if (!this.layoutMode) {
      console.log('=== Final HUD positions ===');
      for (const { obj, name } of this.layoutObjects) {
        console.log(`  ${name}: x=${Math.round(obj.x)}, y=${Math.round(obj.y)}`);
      }
    }
  }

  // ── Timers ────────────────────────────────────────────────
  onTick() {
    if (this.gamePaused || window.coop?.blocked || window.coop?.isGuest) return;
    this.yearTimer=Math.max(0,this.yearTimer-(this.devTickMult||1));

    // Tick beam dump countdown
    if (this.beamDump) {
      this.beamDumpTimer--;
      this.dumpCountdown.setText(`measurements paused — ${(this.beamDumpTimer / 2).toFixed(1)} days remaining`);
      if (this.beamDumpTimer <= 0) this.endBeamDump();
    }
    for(let i=this.pending.length-1;i>=0;i--){
      if(--this.pending[i].timeLeft<=0){
        this.pending.splice(i,1); this.flash('Proposal expired!','#ff4433');
      }
    }
    if(this.pending.length<3&&this.yearTimer%15===0) this.spawnProposal();
    const t=this.yearTimer;
    this.timerTxt.setText(this.daysLeft(t))
      .setStyle({color:t<=30?TH.redS:t<=60?TH.amberS:TH.ink});
    if (this.cycleBar) this.cycleBar.setDisplaySize(Math.max(1, 160 * (1 - t / CYCLE_SEC)), 3)
      .setFillStyle(t<=30?TH.red:t<=60?TH.amber:TH.cyan);
    if (t <= 10 && t > 0) { TBFSfx.play('tick'); TBFFx.squash(this, this.timerTxt, 1.12); }
    this.cycleLbl.setText(this.cycleLabel());
    this.refreshJobs();
    if(t<=0) this.endYear();
  }

  spawnProposal() {
    if(this.gamePaused) return;
    const apps=getAvailableApps(this.year||1);
    const app=apps[Math.floor(Math.random()*apps.length)];
    const tech=this.beamlineTechs[Math.floor(Math.random()*this.beamlineTechs.length)];
    const n=Phaser.Math.Between(app.samples[0],app.samples[1]);
    this.pending.push({name:app.name,tech,samples:n,rep:app.rep+(n-1)*8+Phaser.Math.Between(-3,3),timeLeft:PROPOSAL_LIFE,labType:app.lab||'dry'});
    this.restockProposalHub();
  }

  schedulePotentialBeamStop() {
    // Roll once per cycle: chance = (100 - ringStab)%, e.g. 2% at 98%
    const chance = (100 - this.ringStab) / 100;
    if (Math.random() >= chance) return;
    // Schedule at a random time, avoiding the first and last 20s of the cycle
    const whenMs = Phaser.Math.FloatBetween(0, this.yearTimer) * 1000;
    this.time.delayedCall(whenMs, () => {
      if (!this.beamDump) this.triggerBeamDump();
    }, [], this);
  }

  restockProposalHub() {
    while (this.active.length + this.commitQueue.length + this.pending.length < MAX_SLOTS) {
      const apps=getAvailableApps(this.year||1);
      const app=apps[Math.floor(Math.random()*apps.length)];
      const tech=this.beamlineTechs[Math.floor(Math.random()*this.beamlineTechs.length)];
      const n=Phaser.Math.Between(app.samples[0],app.samples[1]);
      this.pending.push({name:app.name,tech,samples:n,rep:app.rep+(n-1)*8+Phaser.Math.Between(-3,3),timeLeft:PROPOSAL_LIFE,labType:app.lab||'dry'});
    }
    this.refreshJobs();
  }

  // ── Accept pending proposal by clicking its slot ────────
  acceptProposalBySlot(slotIdx) {
    const slotData = this.jobSlots[slotIdx];
    if (!slotData) return;
    const effMax = MAX_ACTIVE + (this.upgrades.extraJobSlots||0);
    if (this.active.length >= effMax) { this.flash('All job slots full!','#ff4433'); return; }

    // Queued committed proposal (player-initiated activation)
    if (slotData.linkedQueueIdx >= 0) {
      const qIdx = slotData.linkedQueueIdx;
      if (!this.commitQueue[qIdx]) return;
      const p = this.commitQueue.splice(qIdx, 1)[0];
      const freeSlot = this._claimNpcSlot(p);
      if (freeSlot < 0) { this.flash('No free user slot!','#ff4433'); return; }
      // commitQueue stores full job objects (built at game start) — reuse and re-roll durations
      p.done = 0;
      p.unstarted = p.totalSamples;
      p.npcGone = false;
      p.npcSlot = freeSlot;
      this._rollJobDurations(p);
      this.active.push(p);
      this.refreshJobs();
      this.refreshNPCs();
      this.flash(`📋 ${p.name} started`, '#0a8844');
      return;
    }

    // Rapid-review (ephemeral bonus) proposal
    if (slotData.linkedPendingIdx >= 0) {
      const pIdx = slotData.linkedPendingIdx;
      if (!this.pending[pIdx]) return;
      const p = this.pending.splice(pIdx, 1)[0];
      const job = {
        id: this.jobIdCtr++, name: p.name, tech: p.tech,
        totalSamples: p.samples, rep: p.rep,
        done: 0, unstarted: p.samples,
        committed: false,   // rapid review — no rep penalty
        labType: p.labType || 'dry',
      };
      const freeSlot = this._claimNpcSlot(job);
      if (freeSlot < 0) { this.flash('No free user slot!','#ff4433'); return; }
      job.npcSlot = freeSlot;
      this._rollJobDurations(job);
      this.active.push(job);
      this.refreshJobs();
      this.refreshNPCs();
      this.flash(`⚡ Rapid job accepted: ${p.name}`, '#0a8844');
    }
  }

  isPointInSt(st, px, py) {
    if (st.boxW !== undefined) {
      // Rotated rectangular collision check
      const cos = Math.cos(-st.boxRad);
      const sin = Math.sin(-st.boxRad);
      const dx = px - st.boxCX;
      const dy = py - st.boxCY;
      const lx = dx * cos - dy * sin;
      const ly = dx * sin + dy * cos;
      return Math.abs(lx) <= st.boxW / 2 && Math.abs(ly) <= st.boxH / 2;
    }
    // Standard circular collision
    return Phaser.Math.Distance.Between(px, py, st.x, st.y) < st.r;
  }

  // Prevents characters from walking into the grey void
  isValidPos(x, y, margin = 10) {
    const dist = Phaser.Math.Distance.Between(x, y, this.CX, this.CY);
    // 1. Cannot enter the inner storage ring
    if (dist < this.RING_RAD + margin) return false;
    // 2. Free movement inside the main circular corridor
    if (dist <= this.PREP_RAD - margin) return true;
    
    // 3. Seamless movement within combined beamline rooms (Control Room + Hutch are 1 large box)
    const ctrlLen = 60, ctrlWid = 76, hutchLen = 60, hutchWid = 76;
    const pairLen = Math.max(ctrlLen, hutchLen);
    const pairWid = ctrlWid + hutchWid; 

    for (let i = 0; i < this.beamlineAngles.length; i++) {
      const rad = Phaser.Math.DegToRad(this.beamlineAngles[i]);
      const centerDist = this.PREP_RAD + pairLen/2 - 10;
      const baseX = this.CX + Math.cos(rad) * centerDist;
      const baseY = this.CY + Math.sin(rad) * centerDist;
      
      const w = pairLen / 2 - margin;
      const h = pairWid / 2 - margin;
      if (w <= 0 || h <= 0) continue;
      
      const dx = x - baseX;
      const dy = y - baseY;
      const cos = Math.cos(-rad);
      const sin = Math.sin(-rad);
      const lx = dx * cos - dy * sin;
      const ly = dx * sin + dy * cos;
      
      // Extend the inner radial boundary inward by 80px to structurally bridge the gap 
      // between the flat inner wall of the room and the circular outer wall of the corridor ring
      if (lx >= -(w + 80) && lx <= w && Math.abs(ly) <= h) return true;
    }
    
    // 4. Otherwise, must be inside one of the other interactive rooms (like Prep lab)
    for (const k of Object.keys(this.stDefs)) {
      const st = this.stDefs[k];
      if (st.boxW === undefined) continue;
      // Skip the beamline rooms we just checked collectively
      if (st.type === 'meas' || st.type === 'exp_setup') continue;
      
      const w = st.boxW / 2 - margin;
      const h = st.boxH / 2 - margin;
      if (w <= 0 || h <= 0) continue;
      
      const dx = x - st.boxCX;
      const dy = y - st.boxCY;
      const cos = Math.cos(-st.boxRad);
      const sin = Math.sin(-st.boxRad);
      const lx = dx * cos - dy * sin;
      const ly = dx * sin + dy * cos;
      
      if (Math.abs(lx) <= w && Math.abs(ly) <= h) {
        return true;
      }
    }
    return false;
  }

  // ── SPACE key interactions ────────────────────────────────
  anyPlayerIn(st) {
    return this.isPointInSt(st, this.px, this.py)
      || !!(this.coopOther && this.isPointInSt(st, this.coopOther.px, this.coopOther.py));
  }

  passSample() {
    const other = this.coopOther;
    if (!other) return;
    if (Math.hypot(this.px-other.px, this.py-other.py) > 64)
      return this.flash('Move closer to your teammate to pass a sample.', '#aa6600');
    if (other.held.length >= MAX_HELD) return this.flash('Your teammate’s hands are full.', '#aa6600');
    const idx = this.held.findIndex(h => !this.doingExpSetup || h.sampleId !== this.setupSampleId);
    if (idx < 0) return this.flash('No free sample to pass.', '#aa6600');
    other.held.push(this.held.splice(idx, 1)[0]);
    this.refreshJobs();
    this.flash('Sample passed to your teammate.');
  }

  tryInteract() {
    // 1. Collect from user NPC — only if actually near one
    for (const j of this.active) {
      if (j.unstarted<=0 || j.npcSlot<0) continue;
      const pos=this.npcPos[j.npcSlot];
      const dist=Phaser.Math.Distance.Between(this.px,this.py,pos.x,pos.y);
      if(dist<this.npcR){
        if(this.held.length>=MAX_HELD){this.flash('Hands full — drop a sample at Prep Table first!','#ff4433');return;}
        const labIcon = j.labType === 'wet' ? '🧪' : '🔩';
        const labName = j.labType === 'wet' ? 'Wet Lab' : 'Dry Lab';
        this.held.push({sampleId: ++this.sampleIdCtr, jobId:j.id,stage:'raw',labType:j.labType||'dry'});
        j.unstarted--;
        this.refreshJobs(); this.refreshNPCs();
        this.flash(`Sample collected from ${j.name} — deposit at ${labName} ${labIcon}`,'#00dd88');
        TBFFx.burst(this, pos.x, pos.y, JOB_HEX[j.npcSlot] ?? TH.cyan);
        TBFFx.pop(this, pos.x, pos.y - 30, '+1 SAMPLE', JOB_TXT[j.npcSlot] ?? TH.ink);
        TBFSfx.play('pickup');
        return;
      }
    }

    // 2. Prep Table interactions — pick up ready output FIRST, then deposit
    for (const pk of this.prepKeys) {
      const prep=this.stDefs[pk];
      const mySlots=this.prepSlotsFor[pk];
      if(this.isPointInSt(prep, this.px, this.py)){
        // 2a. Pick up finished prepped sample (priority — always check this first)
        const readyIdx=mySlots.findIndex(s=>s.toStage==='prepped_ready');
        if(readyIdx>=0){
          if(this.held.length>=MAX_HELD){this.flash('Hands full — no room to pick up!','#ff4433');return;}
          const s=mySlots.splice(readyIdx,1)[0];
          this.held.push({sampleId:s.sampleId,jobId:s.jobId,stage:'prepped',degradeMs:s.degradeMs,degradeTotal:s.degradeTotal});
          this.refreshJobs();
          const _pj=this.active.find(a=>a.id===s.jobId);
          const _tbl=_pj?this.beamlineTechs.indexOf(_pj.tech):-1;
          const _tstr=_tbl>=0?`BL-${_tbl+1} (${_pj.tech})`:'matching beamline';
          this.flash(`Prepped — head to ${_tstr} → Experiment Setup`,'#44aaff');
          TBFFx.burst(this, prep.x, prep.y, prep.labType === 'wet' ? TH.wet : TH.dry);
          TBFSfx.play('pickup');
          return;
        }
        // 2b. Deposit a raw sample for processing — find one that matches this lab's type
        const rawIdx=this.held.findIndex(h=>h.stage==='raw' && (h.labType||'dry')===this.stDefs[pk].labType);
        if(rawIdx>=0){
          if(mySlots.length>=this.prepCap){
            this.flash(`${this.stDefs[pk].label} busy (capacity ${this.prepCap})`, '#ff8833'); return;
          }
          const item=this.held.splice(rawIdx,1)[0];
          const _pJob = this.active.find(a => a.id === item.jobId);
          const prepDur = (_pJob?.prepDurs?.length > 0)
            ? _pJob.prepDurs.shift()
            : Phaser.Math.FloatBetween(DUR_PREP_MIN, DUR_PREP_MAX) * (this._prepSpeedMap[pk] || 1.0);
          mySlots.push({sampleId:item.sampleId,jobId:item.jobId, remaining:prepDur*1000, total:prepDur*1000});
          this.refreshJobs(); this.refreshNPCs();
          this.flash('Sample deposited — prep in progress...','#44aaff');
          TBFFx.pop(this, prep.x, prep.y - 30, 'PREPPING', prep.labType === 'wet' ? TH.wetS : TH.dryS, { size: 13 });
          TBFSfx.play('drop');
          return;
        }
        // Has raw samples but none match this lab — give a helpful hint
        if(this.held.some(h=>h.stage==='raw')){
          const otherLab = this.stDefs[pk].labType === 'wet' ? 'Dry Lab 🔩' : 'Wet Lab 🧪';
          this.flash(`No matching samples — try the ${otherLab}`, '#ff8833');
          return;
        }
      }
    }

    // 3. Experiment setup (player action — Space while holding prepped sample near hutch)
    for (const bl of this.beamlines) {
      const lock = this.stDefs[bl.lockKey];
      if(this.isPointInSt(lock, this.px, this.py)){
        if (this.handToHutchBot(bl.idx)) return;
        const blTech = this.beamlineTechs[bl.idx];
        const prepIdx = this.held.findIndex(h => {
          if (h.stage !== 'prepped') return false;
          const job = this.active.find(a => a.id === h.jobId);
          return job && job.tech === blTech;
        });
        const blOccupied = this.measSlots.some(s => s.blIdx === bl.idx)
          || (this.coopOther?.doingExpSetup && this.coopOther.activeExpSetupIdx === bl.idx);
        if(prepIdx>=0 && this.activeExpSetupIdx < 0 && !blOccupied){
          const _sJob = this.active.find(a => a.id === this.held[prepIdx].jobId);
          this.setupSampleId = this.held[prepIdx].sampleId;
          this.activeExpSetupIdx = bl.idx;
          this.doingExpSetup=true;
          this.expSetupProg=0;
          this._durExpSetup = (_sJob?.setupDurs?.length > 0)
            ? _sJob.setupDurs.shift()
            : Phaser.Math.FloatBetween(DUR_EXP_SETUP_MIN, DUR_EXP_SETUP_MAX);
          TBFSfx.play('start');
          TBFFx.ripple(this, lock.boxCX, lock.boxCY, TH.amber, { r: 24 });
          return;
        }
        // Has a prepped sample but wrong technique
        if(this.held.some(h=>h.stage==='prepped') && !this.doingExpSetup){
          this.flash(`Wrong beamline! BL-${bl.idx+1} only runs ${blTech}`, '#ff4433');
          return;
        }
      }
    }

    // 4. Measurement console interactions — collect result FIRST, then deposit
    for (const bl of this.beamlines) {
      const meas = this.stDefs[bl.measKey];
      if(this.isPointInSt(meas, this.px, this.py)){
        // 4a. Collect finished measurement result (priority)
        if(this.measSlots.some(s=>s.toStage==='meas_ready' && s.blIdx === bl.idx)){
          this._collectMeasResult(bl.idx);
          return;
        }
        // 4b. Start a waiting measurement
        const waitIdx=this.measSlots.findIndex(s=>!s.started && !s.toStage && s.blIdx === bl.idx);
        if(waitIdx>=0){
          this.measSlots[waitIdx].started = true;
          this.flash(`BL-${bl.idx+1} measurement started!`,'#44ccff');
          TBFFx.burst(this, meas.boxCX, meas.boxCY, BL_HEX[bl.idx]);
          TBFSfx.play('start');
          return;
        }
        // 4b. Deposit an experiment-ready sample for measurement
        const lockIdx=this.held.findIndex(h=>h.stage==='exp_setup_done' && h.expBlIdx===bl.idx);
        if(lockIdx>=0){
          // Count how many samples are already measuring at THIS specific beamline
          const activeAtBL = this.measSlots.filter(m => m.blIdx === bl.idx).length;
          if(activeAtBL >= this.measCap){
            this.flash(`BL-${bl.idx+1} busy (capacity ${this.measCap}) — wait or try another`,'#ff8833'); return;
          }
          const item=this.held.splice(lockIdx,1)[0];
          const _mJob1 = this.active.find(a => a.id === item.jobId);
          const durMeas1 = (_mJob1?.measDurs?.length > 0)
            ? _mJob1.measDurs.shift()
            : Phaser.Math.FloatBetween(DUR_MEAS_MIN, DUR_MEAS_MAX) * (this._measSpeedMap[bl.idx] || 1.0);
          this.measSlots.push({sampleId:item.sampleId,jobId:item.jobId, remaining:durMeas1*1000, total:durMeas1*1000, blIdx: bl.idx, started: false});
          this._rollMotorSlip(this.measSlots[this.measSlots.length - 1]);
          this.redrawBeam();
          this.refreshJobs(); this.refreshNPCs();
          this.flash(`Sample loaded at BL-${bl.idx+1} — go to Control Room and press [Space] to measure`,'#44ccff');
          return;
        }
      }
    }

    this.flash('Nothing to do here right now','#888888');
  }

  // Shared measurement-result collection: called by player interaction and Lv3 postdoc auto-collect
  _collectMeasResult(blIdx, pdName = null) {
    const rdyIdx = this.measSlots.findIndex(s => s.toStage === 'meas_ready' && s.blIdx === blIdx);
    if (rdyIdx < 0) return;
    const s = this.measSlots.splice(rdyIdx, 1)[0];
    this.redrawBeam();
    const j = this.active.find(a => a.id === s.jobId);
    if (!j) return;
    j.done++;
    this.totalSamples++; this.yearSamples++;
    this.sampTxt.setText(`${this.totalSamples} samples`);
    this.sampleLog.push({
      year: this.year, cycle: this.cycle, cycleInYear: this.cycleInYear,
      jobName: j.name, tech: j.tech, labType: j.labType,
      blIdx: this.beamlineTechs.indexOf(j.tech),
      samplesRequired: j.totalSamples,
      completedAtSec: Math.round((Date.now() - this.cycleStartWall) / 1000),
    });
    const prefix = pdName ? `⚙ ${pdName}: ` : '';
    const _ms = this.stDefs[this.beamlines[blIdx]?.measKey];
    if (_ms) {
      TBFFx.burst(this, _ms.boxCX, _ms.boxCY, BL_HEX[blIdx] ?? TH.cyan);
      TBFFx.pop(this, _ms.boxCX, _ms.boxCY - 34, '+1 RESULT', BL_TXT[blIdx] ?? TH.ink);
    }
    if (j.done >= j.totalSamples) {
      if (_ms) TBFFx.pop(this, _ms.boxCX, _ms.boxCY - 62, `+${j.rep} ★`, TH.amberS, { size: 22, rise: 46, dur: 1300 });
      TBFFx.squash(this, this.repTxt, 1.25);
      TBFSfx.play('complete');
      this.reputation += j.rep;
      this.cycleProposalsDone++;
      this.cycleRepEarned += j.rep;
      this.repTxt.setText(`${this.reputation} rep`);
      this.flash(`${prefix}🎉 ${j.name} complete! +${j.rep} rep`, '#ffcc33');
      this.proposalLog.push({
        year: this.year, cycle: this.cycle, cycleInYear: this.cycleInYear,
        name: j.name, tech: j.tech, labType: j.labType,
        samplesRequired: j.totalSamples, samplesDone: j.totalSamples,
        repEarned: j.rep, penalty: 0, outcome: 'completed',
      });
      this._releaseNpcSlot(j.npcSlot);
      this.active.splice(this.active.indexOf(j), 1);
      this.restockProposalHub();
    } else {
      this.flash(`${prefix}${j.name}: ${j.done}/${j.totalSamples} done${pdName ? '' : ' — collect next sample'}`, '#00dd88');
    }
    this.refreshJobs(); this.refreshNPCs();
  }

  // ── Update ────────────────────────────────────────────────
  update(_,delta) {
    if (window.coop?.isGuest) { window.coop.updateGuest(this, delta); return; }
    if (window.coop?.blocked) return;
    delta = Math.min(delta, 100); // Avoid large movement jumps after a stalled frame.
    window.coop?.updateOther(this, delta);
    // ── Pause toggle (always active) ──
    if (Phaser.Input.Keyboard.JustDown(this.pKey)) this.togglePause();
    if (this.gamePaused) {
      if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) this.togglePause();
      return;
    }

    const dt=delta/1000;
    const now=this.time.now;

    // ── Tick station slots (proximity-gated unless automation upgrade) ──
    const hasAuto = this.upgrades && this.upgrades.automation;

    // Prep slots: tick while player or postdoc is near; pause if neither
    for (const pk of this.prepKeys) {
      const nearThis = hasAuto || this.anyPlayerIn(this.stDefs[pk]) || this.robotWorking('prepBot', pk)
        || this.postdocs.some(pd => this.isPointInSt(this.stDefs[pk], pd.x, pd.y));
      for (const s of this.prepSlotsFor[pk]) {
        if (!s.toStage && nearThis) {
          s.remaining -= delta;
          if (s.remaining <= 0) { s.toStage = 'prepped_ready'; this._startCryoClock(s); }
        }
      }
    }
    // Measurement slots: tick while player is in control room; pause if they leave; beam dump freezes them
    if (!this.beamDump) {
      const _l3AutoCollect = [];
      for(const s of this.measSlots){
        if(!s.toStage && s.started && !s.jammed){
          const bl = this.beamlines[s.blIdx];
          const playerNearMeas = hasAuto || this.anyPlayerIn(this.stDefs[bl.measKey]) || this.robotWorking('consoleBot', s.blIdx)
            || this.postdocs.some(pd => this.isPointInSt(this.stDefs[bl.measKey], pd.x, pd.y));
          if(playerNearMeas) {
            s.remaining -= delta;
            if (s.jamAt !== undefined && 1 - s.remaining / s.total >= s.jamAt) { this._jamMotor(s); continue; }
            if(s.remaining <= 0) {
              s.toStage = 'meas_ready';
              // Level 3: postdoc present auto-collects the result so the player doesn't have to return
              const l3pd = this.postdocs.find(pd =>
                pd.level >= 3 && this.isPointInSt(this.stDefs[bl.measKey], pd.x, pd.y));
              if (l3pd) _l3AutoCollect.push({ blIdx: bl.idx, pdName: l3pd.name });
            }
          }
        }
      }
      // Process after the loop to avoid mutating measSlots mid-iteration
      for (const { blIdx, pdName } of _l3AutoCollect) this._collectMeasResult(blIdx, pdName);
    }

    // ── Update station bar visuals ──
    this.updateStationBars(now);

    // ── Movement ──
    let dx=0,dy=0;
    if(this.cursors.left.isDown  ||this.wasd.left.isDown)  dx-=1;
    if(this.cursors.right.isDown ||this.wasd.right.isDown) dx+=1;
    if(this.cursors.up.isDown    ||this.wasd.up.isDown)    dy-=1;
    if(this.cursors.down.isDown  ||this.wasd.down.isDown)  dy+=1;
    this.movePlayer(dx, dy, dt);

    this.pCon.setPosition(this.px,this.py);
    this.updatePostdocs(delta);
    this.updateRobots(delta);

    this.renderPlayer();

    // ── Beamline user NPC leave timers ──
    for (const j of this.active) {
      if (j.npcGone || j.leaveMs === undefined || j.npcSlot < 0) continue;
      const npc = this.npcs[j.npcSlot];
      if (!npc) continue;
      j.leaveMs -= delta;
      if (j.leaveMs <= 0) { this.userNpcLeaves(j); continue; }
      const frac = 1 - Math.max(0, j.leaveMs) / j.leaveMsTotal;
      const col = frac > 0.75 ? TH.red : frac > 0.5 ? TH.amber : TH.green;
      npc.leaveBarFill.setDisplaySize(Math.max(1, 28 * frac), 4).setFillStyle(col);
    }

    this.updateExperimentSetup(dt);
    this.updateMotorSlips(delta);
    this.updateDegradation(delta);

    // ── Space key (single press) ──
    if(Phaser.Input.Keyboard.JustDown(this.spaceKey)) this.tryInteract();
    if(Phaser.Input.Keyboard.JustDown(this.passKey)) this.passSample();

    this.renderWorld();
    window.coop?.renderOther(this);
  }

  movePlayer(dx, dy, dt) {
    if(dx&&dy){dx*=0.707;dy*=0.707;}

    // Restrict movement to valid facility areas using slide-enabled collision
    let stepX = dx * this.SPD * dt;
    let stepY = dy * this.SPD * dt;

    let tryMove = (sx, sy) => {
      let nx = this.px + sx, ny = this.py + sy;
      if (this.isValidPos(nx, ny, 12)) {
        this.px = nx; this.py = ny;
        return true;
      }
      return false;
    };

    if (dx !== 0 || dy !== 0) this.playerMoveAngle = Math.atan2(dy, dx);

    if (stepX !== 0 || stepY !== 0) {
      if (!tryMove(stepX, stepY)) {
        // Failed full vector. Try strictly horizontal or vertical
        let movedX = stepX !== 0 && tryMove(stepX, 0);
        let movedY = stepY !== 0 && tryMove(0, stepY);
        
        // Auto-slide: if we pressed ONLY one axis against a diagonal wall and it failed,
        // synthesize the diagonal vector perfectly along the 45-degree angle
        if (!movedX && !movedY) {
          let slid = false;

          // Near inner ring → slide tangentially in the player's intended direction.
          const _toCenter = Phaser.Math.Distance.Between(this.px, this.py, this.CX, this.CY);
          if (_toCenter < this.RING_RAD + 50) {
            const _rx = (this.px - this.CX) / _toCenter;
            const _ry = (this.py - this.CY) / _toCenter;
            const _ns = Math.max(Math.abs(stepX), Math.abs(stepY));
            if ((dx * (-_ry) + dy * _rx) >= 0) slid = tryMove(-_ry * _ns,  _rx * _ns);
            if (!slid)                          slid = tryMove( _ry * _ns, -_rx * _ns);
          }

          // 45° diagonal slide for beamline room walls.
          // Normalise by 0.707 so the diagonal step has the same magnitude as the
          // original single-axis step (prevents ~41% speed spike at room corners).
          if (!slid) {
            const _s = Math.max(Math.abs(stepX), Math.abs(stepY)) * 0.707;
            if (stepX === 0 && stepY !== 0) {
              slid = tryMove( _s, Math.sign(stepY) * _s);
              if (!slid) slid = tryMove(-_s, Math.sign(stepY) * _s);
            } else if (stepY === 0 && stepX !== 0) {
              slid = tryMove(Math.sign(stepX) * _s,  _s);
              if (!slid) slid = tryMove(Math.sign(stepX) * _s, -_s);
            }
          }

          // Last resort: if stuck in a beamline room, nudge radially inward.
          // Only fires when nothing else worked, preventing double-movement.
          if (!slid && Phaser.Math.Distance.Between(this.px, this.py, this.CX, this.CY) > this.PREP_RAD - 12) {
            const nudgeAngle = Math.atan2(this.CY - this.py, this.CX - this.px);
            const _ns = Math.max(Math.abs(stepX), Math.abs(stepY));
            tryMove(Math.cos(nudgeAngle) * _ns, Math.sin(nudgeAngle) * _ns);
          }
        }
      }
    }

  }

  renderPlayer() {
    if (this.pRing) this.pRing.setPosition(this.px, this.py + 12);
    // ── Inventory dot display ──
    this.invLabel.setText(`${this.held.length}/${MAX_HELD} held`);
    // Destination hint
    if (this.destLabel) {
      const raw     = this.held.find(h => h.stage === 'raw');
      const prepped = this.held.find(h => h.stage === 'prepped');
      const done    = this.held.find(h => h.stage === 'exp_setup_done');
      if (raw) {
        const labType = raw.labType || 'dry';
        const labName = labType === 'wet' ? 'WET LAB' : 'DRY LAB';
        const labCol  = labType === 'wet' ? TH.wetS : TH.dryS;
        this.destLabel.setText(`NEXT › ${labName}`).setStyle({color: labCol});
      } else if (prepped) {
        const pj = this.active.find(a => a.id === prepped.jobId);
        const bi = pj ? this.beamlineTechs.indexOf(pj.tech) : -1;
        this.destLabel.setText(bi >= 0 ? `NEXT › BL-${bi+1} HUTCH` : '').setStyle({color: bi >= 0 ? BL_TXT[bi] : TH.ink3});
      } else if (done) {
        const bi = done.expBlIdx;
        this.destLabel.setText(`NEXT › BL-${bi+1} CONTROL ROOM`).setStyle({color: BL_TXT[bi] ?? TH.ink3});
      } else {
        this.destLabel.setText('');
      }
    }
    for(let i=0;i<MAX_HELD;i++){
      const item=this.held[i];
      const {d,t}=this.invDots[i];
      if(item){
        // Colour by target beamline (so dot matches the BL label on the map)
        const _ij = this.active.find(a => a.id === item.jobId);
        let _blCol = 0xaaaaaa;
        if (_ij) {
          const _bi = item.stage === 'exp_setup_done' && item.expBlIdx !== undefined
            ? item.expBlIdx
            : this.beamlineTechs.indexOf(_ij.tech);
          if (_bi >= 0) _blCol = BL_HEX[_bi];
        }
        let stageIcon;
        if (item.stage === 'raw') {
          const lt = item.labType || 'dry';
          stageIcon = lt === 'wet' ? 'W' : 'D';
          // Colour raw sample dots by lab type
          _blCol = lt === 'wet' ? TH.wet : TH.dry;
        } else {
          stageIcon = {prepped:'P',exp_setup_done:'S'}[item.stage]||'?';
          if (item.degradeMs !== undefined) {
            stageIcon = '❄';
            const low = item.degradeMs <= item.degradeTotal * RULES.hazards.degradation.warnAt;
            if (low && Math.floor(this.time.now / 250) % 2 === 0) _blCol = TH.red;
          }
        }
        d.setPosition(this.px-15+i*15,this.py-30).setFillStyle(_blCol).setVisible(true);
        t.setPosition(this.px-15+i*15,this.py-30).setText(stageIcon).setVisible(true);
      } else {
        d.setVisible(false); t.setVisible(false);
      }
    }

    // ── Pulsing destination highlight on target hutch / control room / prep lab ──
    if (this.roomHighlightG) {
      this.roomHighlightG.clear();
      const pulse = Math.sin(this.time.now / 280) * 0.5 + 0.5; // 0..1
      const alpha = 0.12 + pulse * 0.28;                        // 0.12..0.40
      for (const s of this.measSlots) {
        if (!s.jammed) continue;
        const geo = this.roomGeo.find(r => r.key === `exp_setup_${s.blIdx}`);
        if (!geo) continue;
        const { cx, cy, w, h, rad } = geo;
        const cos = Math.cos(rad), sin = Math.sin(rad);
        const c = [[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([x,y]) => ({ x: cx + x*cos - y*sin, y: cy + x*sin + y*cos }));
        this.roomHighlightG.fillStyle(TH.red, alpha + 0.1);
        this.roomHighlightG.fillTriangle(c[0].x, c[0].y, c[1].x, c[1].y, c[2].x, c[2].y);
        this.roomHighlightG.fillTriangle(c[0].x, c[0].y, c[2].x, c[2].y, c[3].x, c[3].y);
      }
      for (const item of this.held) {
        const job = this.active.find(a => a.id === item.jobId);
        if (!job) continue;
        let targetKey = null;
        let blIdx = -1;
        let col = 0x00ccff;
        if (item.stage === 'raw') {
          // Highlight the correct prep lab
          const lt = item.labType || 'dry';
          targetKey = lt === 'wet' ? 'prep' : 'prep2';
          col = lt === 'wet' ? TH.wet : TH.dry;
          // Prep stations are small boxes, draw directly
          const st = this.stDefs[targetKey];
          if (st) {
            this.roomHighlightG.fillStyle(col, alpha);
            this.roomHighlightG.fillRoundedRect(st.x - st.w/2 - 4, st.y - st.h/2 - 4, st.w + 8, st.h + 8, 8);
            this.roomHighlightG.lineStyle(2, col, alpha + 0.45);
            this.roomHighlightG.strokeRoundedRect(st.x - st.w/2 - 4, st.y - st.h/2 - 4, st.w + 8, st.h + 8, 8);
          }
          continue;
        } else if (item.stage === 'prepped') {
          blIdx = this.beamlineTechs.indexOf(job.tech);
          if (blIdx >= 0) targetKey = `exp_setup_${blIdx}`;
          col = blIdx >= 0 ? BL_HEX[blIdx] : 0x00ccff;
        } else if (item.stage === 'exp_setup_done' && item.expBlIdx !== undefined) {
          blIdx = item.expBlIdx;
          targetKey = `meas_${blIdx}`;
          col = blIdx >= 0 ? BL_HEX[blIdx] : 0x00ccff;
        }
        if (!targetKey) continue;
        const geo = this.roomGeo.find(r => r.key === targetKey);
        if (!geo) continue;
        const { cx, cy, w, h, rad } = geo;
        const cos = Math.cos(rad), sin = Math.sin(rad);
        const corners = [[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]]
          .map(([x,y]) => ({ x: cx + x*cos - y*sin, y: cy + x*sin + y*cos }));
        this.roomHighlightG.fillStyle(col, alpha);
        this.roomHighlightG.fillTriangle(
          corners[0].x, corners[0].y, corners[1].x, corners[1].y, corners[2].x, corners[2].y);
        this.roomHighlightG.fillTriangle(
          corners[0].x, corners[0].y, corners[2].x, corners[2].y, corners[3].x, corners[3].y);
        this.roomHighlightG.lineStyle(2, col, alpha + 0.45);
        this.roomHighlightG.strokePoints(corners, true);
      }
    }

  }

  updateExperimentSetup(dt) {
    // ── Experiment setup progress (player holds Space near hutch with prepped sample) ──
    if (this.doingExpSetup && this.activeExpSetupIdx >= 0) {
      const bl = this.beamlines[this.activeExpSetupIdx];
      const lock = this.stDefs[bl.lockKey];
      const nearLock = Phaser.Math.Distance.Between(this.px, this.py, lock.boxCX, lock.boxCY) < 62
        || this.postdocs.some(pd => pd.state === 'working'
            && pd.assignedAction?.type === 'expSetup'
            && pd.assignedAction?.blIdx === this.activeExpSetupIdx);
      const hasPrepped=this.held.some(h=>h.stage==='prepped' && h.sampleId===this.setupSampleId);
      if (!hasPrepped) { this.doingExpSetup=false; this.activeExpSetupIdx=-1; this.expSetupProg=0; return; }

      if(nearLock&&hasPrepped){
        this.expSetupProg+=dt/this._durExpSetup;
      }
      if(this.expSetupProg>=1){
          // Complete experiment setup — auto-deposit sample into this beamline's measurement
          const idx=this.held.findIndex(h=>h.stage==='prepped' && h.sampleId===this.setupSampleId);
          const finishedBl = this.activeExpSetupIdx;
          if(idx>=0) {
            const activeAtBL = this.measSlots.filter(s => s.blIdx === finishedBl).length;
            if (activeAtBL < this.measCap) {
              // Auto-deposit into measurement
              const item = this.held.splice(idx, 1)[0];
              const _mJob2 = this.active.find(a => a.id === item.jobId);
              const durMeas2 = (_mJob2?.measDurs?.length > 0)
                ? _mJob2.measDurs.shift()
                : Phaser.Math.FloatBetween(DUR_MEAS_MIN, DUR_MEAS_MAX) * (this._measSpeedMap[finishedBl] || 1.0);
              this.measSlots.push({sampleId:item.sampleId,jobId:item.jobId, remaining:durMeas2*1000, total:durMeas2*1000, blIdx: finishedBl, started: false});
              this._rollMotorSlip(this.measSlots[this.measSlots.length - 1]);
              this.redrawBeam();
              this.flash(`Sample loaded at BL-${finishedBl+1} — go to Control Room and press [Space] to measure`,'#44ccff');
            } else {
              // Beamline full — keep in inventory, locked to this beamline's technique
              this.held[idx].stage='exp_setup_done';
              this.held[idx].expBlIdx=finishedBl;
              this.flash(`BL-${finishedBl+1} busy — wait for a slot to open`,'#ff8833');
            }
          }
          this.doingExpSetup=false; 
          this.expSetupProg=0;
          this.activeExpSetupIdx = -1;
          this.refreshJobs(); this.refreshNPCs();
        }
    }

  }

  renderWorld() {
    // ── Station highlights ── (renderPlayer runs first and clears this layer)
    this.drawBeamFx();
    for(const [k,st] of Object.entries(this.stDefs)){
      const near = this.isPointInSt(st, this.px, this.py);
      let busy = false;
      if (this.prepKeys.includes(k)) {
        const mySlots = this.prepSlotsFor[k];
        busy = mySlots.length>=this.prepCap && !mySlots.some(s=>s.toStage==='prepped_ready');
      } else if (st.type === 'meas') {
        busy = this.measSlots.filter(s=>s.blIdx===st.blIdx).length >= this.measCap 
               && !this.measSlots.some(s=>s.toStage==='meas_ready' && s.blIdx===st.blIdx);
      }
      this.drawSt(k,near,null,busy);
      // Draw orange highlight border when player is near a room
      if (near && this.roomGeo && this.roomHighlightG) {
        const rg = this.roomGeo.find(r => r.key === k);
        if (rg) {
          this.roomHighlightG.lineStyle(3, TH.beam, 0.95);
          const cos = Math.cos(rg.rad), sin = Math.sin(rg.rad);
          const c = [[-rg.w/2,-rg.h/2],[rg.w/2,-rg.h/2],[rg.w/2,rg.h/2],[-rg.w/2,rg.h/2]].map(([x,y])=>({
            x: rg.cx + x*cos - y*sin, y: rg.cy + x*sin + y*cos
          }));
          for (let i = 0; i < 4; i++) this.roomHighlightG.lineBetween(c[i].x, c[i].y, c[(i+1)%4].x, c[(i+1)%4].y);
        }
      }
    }

    // ── NPC ring highlight ──
    for (let i = 0; i < MAX_SLOTS; i++) {
      const npc = this.npcs[i];
      if (!npc) continue;
      const j = this.active.find(a => a.npcSlot === i);
      if (!j || j.unstarted <= 0) { npc.ring.setStrokeStyle(1.5, JOB_HEX[i], 0.3); continue; }
      const dist = Phaser.Math.Distance.Between(this.px, this.py, this.npcPos[i].x, this.npcPos[i].y);
      npc.ring.setStrokeStyle(dist < this.npcR ? 2.5 : 1.5, JOB_HEX[i], dist < this.npcR ? 0.9 : 0.4);
    }

    // ── Proximity prompt ──
    const prompt=this.getPrompt();
    if (prompt !== this._lastPrompt) {
      this._lastPrompt = prompt;
      const keyed = prompt.startsWith('[Space] ');
      const body = keyed ? prompt.slice(8) : prompt;
      this.promptTxt.setText(body);
      const cx = this.BOARD_W + this.PLAY_W / 2;
      const kw = keyed ? this.promptKey.width + 10 : 0;
      const w = (this.promptTxt.width || body.length * 7) + kw + 28;
      this.promptBg.setVisible(!!prompt).setSize(w, 34).setDisplaySize(w, 34);
      this.promptKey.setVisible(keyed).setX(cx - w / 2 + 14 + this.promptKey.width / 2);
      this.promptTxt.setX(cx + kw / 2);
      this.promptTxt.setColor(keyed ? TH.ink : TH.ink2);
    }

    // ── Progress bar (experiment setup action or station processing) ──
    if(this.doingExpSetup && this.activeExpSetupIdx >= 0){
      const _lockSt = this.stDefs[this.beamlines[this.activeExpSetupIdx].lockKey];
      const _lbx = _lockSt.boxCX - 30, _lby = _lockSt.boxCY + 26;
      const _nearLock = Phaser.Math.Distance.Between(this.px, this.py, _lockSt.boxCX, _lockSt.boxCY) < 62;
      this.expSetupBar.setPosition(_lbx, _lby + 4)
        .setFraction(this.expSetupProg)
        .setFillStyle(_nearLock ? TH.amber : 0x8a7a55)
        .setLabel(_nearLock ? 'ALIGNING' : 'PAUSED', _nearLock ? TH.amberS : TH.ink3)
        .show();
    } else {
      this.expSetupBar.hide();
    }

    // ── Ring stability bar ──
    const rs=Math.max(0,Math.min(100,this.ringStab));
    const rCol = rs>60?TH.green:rs>30?TH.amber:TH.red;
    this.rFill.setDisplaySize(Math.max(1, 158*rs/100),12).setFillStyle(rCol);
    this.rPct.setText(`${Math.round(rs)}%`);
    const rKey = this.beamDump ? 'DUMP' : `${Math.round(rs)}%`;
    if (this.ringCenterTxt && this._ringKey !== rKey + rCol) {
      this._ringKey = rKey + rCol;
      this.ringCenterTxt.setText(rKey).setColor(this.beamDump ? TH.redS : hexS(rCol));
    }
  }

  // Returns a context-sensitive prompt for what Space will do
  getPrompt() {
    const _fr = this.faultedRobot?.();
    if (_fr && Math.hypot(this.px - _fr.x, this.py - _fr.y) < 36) return 'Hold still — rebooting the robot...';
    // Near user with unstarted samples
    for(let i=0;i<MAX_SLOTS;i++){
      const j=this.active[i];
      if(!j||j.unstarted<=0) continue;
      if(Phaser.Math.Distance.Between(this.px,this.py,this.npcPos[i].x,this.npcPos[i].y)<this.npcR)
        return this.held.length<MAX_HELD?`[Space] Collect sample from ${j.name}`:'Hands full!';
    }
    // Near any prep table
    for (const pk of this.prepKeys) {
      const prep=this.stDefs[pk];
      const mySlots=this.prepSlotsFor[pk];
      if(this.isPointInSt(prep, this.px, this.py)){
        const labLabel = this.stDefs[pk].label;
        // Check if player has a matching raw sample
        const hasMatchingRaw = this.held.some(h => {
          if (h.stage !== 'raw') return false;
          const reqLab = h.labType || 'dry';
          return reqLab === this.stDefs[pk].labType;
        });
        const hasAnyRaw = this.held.some(h => h.stage === 'raw');
        if(mySlots.some(s=>s.toStage==='prepped_ready')) return `[Space] Pick up prepped sample ✅`;
        if(hasMatchingRaw && mySlots.length<this.prepCap) return `[Space] Deposit sample for prep`;
        if(hasAnyRaw && !hasMatchingRaw) return `Wrong lab — check sample type`;
        if(mySlots.length>=this.prepCap) return `${labLabel} busy`;
        return labLabel;
      }
    }
    
    // Near any experiment setup (hutch)
    for (const bl of this.beamlines) {
      const lock=this.stDefs[bl.lockKey];
      if(this.isPointInSt(lock, this.px, this.py)){
        const blTech = this.beamlineTechs[bl.idx];
        const _jam = this.measSlots.find(s => s.blIdx === bl.idx && s.jammed);
        if(_jam && !this.robotWorking('hutchBot', bl.idx)) return 'Hold still — realigning the detector arm...';
        if (this.robotWorking('hutchBot', bl.idx)) {
          const _mine = this.held.some(h => h.stage === 'prepped' && this.active.find(a => a.id === h.jobId)?.tech === blTech);
          return _mine ? `[Space] Hand sample to the BL-${bl.idx+1} Hutch Bot` : `BL-${bl.idx+1} Hutch Bot: ${blTech}`;
        }
        const _occupied = this.measSlots.some(s => s.blIdx === bl.idx);
        if(_occupied) return `BL-${bl.idx+1} hutch occupied — wait for measurement to finish`;
        if(this.doingExpSetup && this.activeExpSetupIdx === bl.idx) return 'Hold still — setting up experiment...';
        const hasMatch = !this.doingExpSetup && this.held.some(h => {
          if (h.stage !== 'prepped') return false;
          const job = this.active.find(a => a.id === h.jobId);
          return job && job.tech === blTech;
        });
        if(hasMatch) return `[Space] Begin BL-${bl.idx+1} experiment setup`;
        if(this.held.some(h=>h.stage==='prepped')&&!this.doingExpSetup) return `Wrong beamline — BL-${bl.idx+1} runs ${blTech}`;
        return `BL-${bl.idx+1}: ${blTech}`;
      }
    }
    
    // Near any measurement console
    for (const bl of this.beamlines) {
      const meas=this.stDefs[bl.measKey];
      if(this.isPointInSt(meas, this.px, this.py)){
        const activeBLMeas = this.measSlots.filter(s => s.blIdx === bl.idx);
        if(activeBLMeas.some(s=>s.toStage==='meas_ready')) return `[Space] Collect BL-${bl.idx+1} measurement result ✅`;
        if(activeBLMeas.some(s=>s.jammed)) return `BL-${bl.idx+1} detector jammed — realign it in the hutch!`;
        if(activeBLMeas.some(s=>!s.started && !s.toStage)) return `[Space] Start BL-${bl.idx+1} measurement`;
        if(activeBLMeas.some(s=>s.started && !s.toStage)) return `BL-${bl.idx+1} measuring...`;
        if(this.held.some(h=>h.stage==='exp_setup_done' && h.expBlIdx===bl.idx) && activeBLMeas.length<this.measCap) return `[Space] Load sample into BL-${bl.idx+1}`;
        if(activeBLMeas.length>=this.measCap) return `BL-${bl.idx+1} busy — capacity ${this.measCap}`;
        return `Load a sample at BL-${bl.idx+1} hutch first`;
      }
    }
    if(this.active.length===0) return 'Click proposals on the left board to start jobs';
    return '';
  }

  // Update station processing bar visuals
  updateStationBars(_now) {
    const barKeys = [...this.prepKeys, ...this.beamlines.map(b => b.measKey)];
    const hasAuto = this.upgrades && this.upgrades.automation;
    
    for(const k of barKeys){
      const st = this.stDefs[k];
      const isMeas = st.type === 'meas';
      const blIdx = isMeas ? st.blIdx : null;
      
      const isPrep = this.prepKeys.includes(k);
      const slots = isMeas ? this.measSlots.filter(s => s.blIdx === blIdx) : isPrep ? this.prepSlotsFor[k] : [];
      const bar = this.stBars[k];
      const rdy = this.stReady[k];

      // For meas stations: only show bar once scan is triggered (started); prep stations always show
      const active = slots.filter(s => !s.toStage && (isMeas ? s.started : true));
      const ready  = slots.some(s => s.toStage);

      const playerNear = hasAuto || this.anyPlayerIn(st)
        || this.postdocs.some(pd => this.isPointInSt(st, pd.x, pd.y));
      if (active.length > 0 && bar) {
        const s = active[0];
        const started = s.started !== false;  // always true here: meas filtered to started, prep has no flag
        const total = s.total || (isMeas ? (DUR_MEAS_MIN+DUR_MEAS_MAX)/2*1000 : (DUR_PREP_MIN+DUR_PREP_MAX)/2*1000);
        const frac = Math.min(1, Math.max(0, (total - Math.max(0, s.remaining)) / total));
        const paused = !playerNear && started;
        const label = s.jammed ? `JAMMED — REALIGN ${Math.ceil(s.jamLeftMs / 1000)}s` : paused ? 'PAUSED' : isMeas ? `ACQUIRING` : 'PREPPING';
        bar.setFraction(frac)
           .setFillStyle(s.jammed ? TH.red : !started ? 0x6f899b : paused ? 0x8a7a55 : isMeas ? TH.cyan : (st.labType === 'wet' ? TH.wet : TH.dry))
           .setLabel(label, s.jammed ? TH.redS : paused ? TH.ink3 : TH.ink)
           .show();
      } else if (bar) {
        bar.hide();
      }

      if (rdy) {
        // Celebrate the moment a station becomes ready.
        if (ready && !rdy._wasReady) {
          const rx = st.boxCX !== undefined ? st.boxCX : st.x, ry = st.boxCY !== undefined ? st.boxCY : st.y;
          TBFFx.ripple(this, rx, ry, TH.green, { r: 22 });
          TBFSfx.play('ready');
        }
        rdy._wasReady = ready;
        rdy.setAlpha(ready ? 1 : 0).setDepth(27);
        if (ready) rdy.setScale(1 + 0.05 * Math.sin(this.time.now / 160));
      }
    }

    // Update hutch sample-loaded indicators
    if (this.hutchSampleIcons) {
      for (const bl of this.beamlines) {
        const hasSample = this.measSlots.some(s => s.blIdx === bl.idx);
        const icons = this.hutchSampleIcons[bl.idx];
        if (icons) {
          icons.ico.setAlpha(hasSample ? 1 : 0);
          icons.lbl.setAlpha(hasSample ? 1 : 0);
        }
      }
    }
  }

  daysLeft(s) {
    // Map remaining seconds → remaining days (180s = 90 days)
    const days = Math.ceil(s / CYCLE_SEC * DAYS_PER_CYCLE);
    return `${Math.max(0, days)} days left`;
  }

  cycleLabel() {
    return `CYCLE ${this.cycleInYear} / YEAR ${this.year}`;
  }

  fmt(s){return `${Math.floor(s/60)}:${String(Math.max(0,s%60)).padStart(2,'0')}`;}

  flash(msg,color='#1a7a3a'){
    if (this._actingRemote) { this.remoteFeedback = { msg, color, at: Date.now() }; return; }
    if (!this.statusTxt) return;
    // Classify the message by its colour so the toast and sound match the event.
    const n = parseInt(String(color).replace('#', ''), 16) || 0;
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const kind = r > g * 1.35 && r > b ? (g > 110 ? 'warn' : 'bad') : g >= r && g > b ? 'good' : 'info';
    const accent = { good: TH.green, bad: TH.red, warn: TH.amber, info: TH.cyan }[kind];
    this.statusTxt.setText(msg).setStyle({color: TH.ink});
    const w = (this.statusTxt.width || msg.length * 8) + 40;
    this.toastBg.setSize(w, 36).setDisplaySize(w, 36).setStrokeStyle(1, accent, 0.9);
    this.toastBar.setFillStyle(accent).setX(this.statusTxt.x - w / 2 + 2);
    this.tweens.killTweensOf([this.toastBg, this.toastBar, this.statusTxt]);
    [this.toastBg, this.toastBar, this.statusTxt].forEach(o => { o.setAlpha(1); });
    this.statusTxt.setScale(0.92);
    this.tweens.add({ targets: this.statusTxt, scale: 1, duration: 160, ease: 'Back.Out' });
    TBFSfx.play({ good: 'success', bad: 'error', warn: 'error', info: 'click' }[kind]);
    if(this._ft) this._ft.remove();
    this._ft=this.time.delayedCall(2800,()=>{
      this.tweens.add({ targets: [this.toastBg, this.toastBar, this.statusTxt], alpha: 0, duration: 300,
        onComplete: () => this.statusTxt.setText('') });
    });
  }

  // Claim the first free NPC slot index for a newly-activated job.
  // Pass the job so the npcPositioning upgrade can place the NPC in the right spot.
  _claimNpcSlot(job = null) {
    for (let i = 0; i < this.npcSlotUsed.length; i++) {
      if (!this.npcSlotUsed[i]) {
        this.npcSlotUsed[i] = true;
        // Re-position on claim. Guard: npcs/validAngles aren't ready during early create() init pass;
        // buildUserNPCs() handles initial placement for those slots.
        if (this.npcs && this._npcValidAngles) {
          const pos = this._pickNpcPosForJob(job);
          this.npcPos[i] = pos;
          this.npcs[i].grp.setPosition(pos.x, pos.y);
        }
        return i;
      }
    }
    return -1;
  }

  _releaseNpcSlot(i) {
    if (i >= 0 && i < this.npcSlotUsed.length) this.npcSlotUsed[i] = false;
  }

  // Pre-roll all processing durations for a job and compute its precise leave window.
  // Called once when the job enters active. Durations are consumed in order as samples
  // are processed, so the leave timer reflects exactly the work this proposal requires.
  _rollJobDurations(job) {
    job.prepDurs  = [];
    job.setupDurs = [];
    job.measDurs  = [];
    let totalSec = 0;
    for (let k = 0; k < job.totalSamples; k++) {
      const prepKey = job.labType === 'wet' ? 'prep' : 'prep2';
      const measIdx = this.beamlineTechs.indexOf(job.tech);
      const prep  = Phaser.Math.FloatBetween(DUR_PREP_MIN,  DUR_PREP_MAX)  * (this._prepSpeedMap[prepKey] || 1.0);
      const setup = Phaser.Math.FloatBetween(DUR_EXP_SETUP_MIN, DUR_EXP_SETUP_MAX);
      const meas  = Phaser.Math.FloatBetween(DUR_MEAS_MIN,  DUR_MEAS_MAX)  * (measIdx >= 0 ? this._measSpeedMap[measIdx] : 1.0);
      job.prepDurs.push(prep);
      job.setupDurs.push(setup);
      job.measDurs.push(meas);
      totalSec += prep + setup + meas;
    }
    job.leaveMsTotal = totalSec * 2.5 * 1000;  // ×2.5 overhead for player movement between stations
    job.leaveMs      = job.leaveMsTotal;
  }

  // ── Hazards (M2) — numbers live in RULES.hazards in js/data.js ──
  _hazardOn(name) {
    if (this.victoryLap) return false;   // the robots handle everything on the victory lap
    const h = RULES.hazards[name];
    return !!h && h.enabled !== false && this.cycle >= (h.fromCycle || 1);
  }

  // Motor slip: rolled when a sample is loaded; the scan jams partway through.
  _rollMotorSlip(slot) {
    if (!slot || !this._hazardOn('motorSlip') || Math.random() >= RULES.hazards.motorSlip.chance) return;
    slot.jamAt = Phaser.Math.FloatBetween(0.25, 0.75);   // fraction of the scan where the arm jams
    slot.realignMs = 0;
  }

  _jamMotor(s) {
    s.jammed = true;
    s.jamLeftMs = RULES.hazards.motorSlip.timeoutSec * 1000;
    s.realignMs = 0;
    window.simEvent?.('motorSlip');
    this.flash(`🔧 BL-${s.blIdx+1} detector arm jammed! Realign it in the hutch within ${RULES.hazards.motorSlip.timeoutSec}s`, '#cc4400');
  }

  updateMotorSlips(delta) {
    const cfg = RULES.hazards.motorSlip;
    for (const s of this.measSlots) {
      if (s.jamAt === undefined || s.toStage) continue;
      const inHutch = this.anyPlayerIn(this.stDefs[this.beamlines[s.blIdx].lockKey]) || this.robotWorking('hutchBot', s.blIdx);
      if (inHutch && s.jammed) {
        s.realignMs += delta;
        if (s.realignMs >= cfg.realignSec * 1000) {
          delete s.jamAt;
          s.jammed = false;
          window.simEvent?.('motorSlipFixed');
          this.flash(`✅ BL-${s.blIdx+1} detector realigned — the scan can resume`, '#1a7a3a');
        }
        continue;
      }
      if (!inHutch) s.realignMs = 0;
      if (s.jammed) {
        s.jamLeftMs -= delta;
        if (s.jamLeftMs <= 0) {
          s.remaining = s.total;   // scan data is unusable; start over once realigned
          delete s.jamAt;
          s.jammed = false;
          window.simEvent?.('motorSlipTimeout');
          this.flash(`💥 BL-${s.blIdx+1} scan ruined by the jam — it restarts from 0%`, '#cc1100');
        }
      }
    }
  }

  // Sample degradation: prepped wet (biological) samples spoil unless loaded in time.
  _startCryoClock(slot) {
    if (!this._hazardOn('degradation') || this.upgrades.cryoActivator) return;
    const j = this.active.find(a => a.id === slot.jobId);
    if (!j || j.labType !== 'wet' || j.cryo === false) return;
    slot.degradeTotal = slot.degradeMs = RULES.hazards.degradation.lifeSec * 1000;
  }

  updateDegradation(delta) {
    if (this.upgrades.cryoActivator) return;
    const warnAt = RULES.hazards.degradation.warnAt;
    const spoiled = [];
    for (const pk of this.prepKeys) {
      for (const s of this.prepSlotsFor[pk]) {
        if (s.toStage !== 'prepped_ready' || s.degradeMs === undefined) continue;
        if ((s.degradeMs -= delta) <= 0) spoiled.push({ list: this.prepSlotsFor[pk], item: s });
      }
    }
    for (const who of [this, this.coopOther, ...(this.robots || [])]) {
      if (!who) continue;
      for (const h of who.held) {
        if (h.degradeMs === undefined) continue;
        if (who.doingExpSetup && h.sampleId === who.setupSampleId) continue;   // on the hutch cryostream
        const before = h.degradeMs;
        h.degradeMs -= delta;
        if (who === this && before > h.degradeTotal * warnAt && h.degradeMs <= h.degradeTotal * warnAt) {
          const j = this.active.find(a => a.id === h.jobId);
          this.flash(`❄ ${j ? j.name + ' sample' : 'Sample'} is warming up — load it into a beamline fast!`, '#cc7700');
        }
        if (h.degradeMs <= 0) spoiled.push({ list: who.held, item: h });
      }
    }
    for (const { list, item } of spoiled) this._loseSpoiledSample(list, item);
  }

  _loseSpoiledSample(list, item) {
    const i = list.indexOf(item);
    if (i < 0) return;
    list.splice(i, 1);
    window.simEvent?.('sampleDegraded');
    const j = this.active.find(a => a.id === item.jobId);
    if (!j) return;
    const total = j.totalSamples;
    j.totalSamples -= 1;
    const repLoss = Math.max(1, Math.round(j.rep * 0.5 / total));
    this.reputation = Math.max(0, this.reputation - repLoss);
    this.repTxt.setText(`${this.reputation} rep`);
    this.flash(`🫠 ${j.name} sample degraded and was lost  −${repLoss} rep`, '#ff4433');
    if (j.totalSamples <= 0) {
      this.proposalLog.push({
        year: this.year, cycle: this.cycle, cycleInYear: this.cycleInYear,
        name: j.name, tech: j.tech, labType: j.labType || 'dry',
        samplesRequired: total, samplesDone: 0, repEarned: 0, penalty: -repLoss, outcome: 'failed',
      });
      if (j.npcSlot >= 0) this._releaseNpcSlot(j.npcSlot);
      this.active.splice(this.active.indexOf(j), 1);
      this.restockProposalHub();
    } else if (j.done >= j.totalSamples) {
      // The spoiled sample was the last one outstanding — the rest are done
      this.reputation += j.rep;
      this.cycleProposalsDone++;
      this.cycleRepEarned += j.rep;
      this.repTxt.setText(`${this.reputation} rep`);
      this.proposalLog.push({
        year: this.year, cycle: this.cycle, cycleInYear: this.cycleInYear,
        name: j.name, tech: j.tech, labType: j.labType || 'dry',
        samplesRequired: total, samplesDone: j.done, repEarned: j.rep, penalty: -repLoss, outcome: 'completed',
      });
      if (j.npcSlot >= 0) this._releaseNpcSlot(j.npcSlot);
      this.active.splice(this.active.indexOf(j), 1);
      this.restockProposalHub();
    }
    this.refreshJobs(); this.refreshNPCs();
  }

  userNpcLeaves(j) {
    const lost = j.unstarted;
    const originalTotal = j.totalSamples;
    j.unstarted = 0;
    j.npcGone   = true;
    // Drop any samples from this job the player is currently holding
    const heldBefore = this.held.length;
    this.held = this.held.filter(h => h.jobId !== j.id);
    let heldLost = heldBefore - this.held.length + (this._dropRobotSamples?.(j.id) || 0);
    if (this.coopOther) {
      const before = this.coopOther.held.length;
      this.coopOther.held = this.coopOther.held.filter(h => h.jobId !== j.id);
      heldLost += before - this.coopOther.held.length;
    }
    const totalLost = lost + heldLost;
    // Shrink totalSamples to remaining in-flight samples — lets normal completion fire
    j.totalSamples = originalTotal - totalLost;
    // Rep penalty: proportional to fraction of samples lost
    const repLoss = Math.max(1, Math.round(totalLost / originalTotal * j.rep * 0.5));
    this.reputation = Math.max(0, this.reputation - repLoss);
    this.repTxt.setText(`${this.reputation} rep`);
    // Free the NPC slot — queued proposals do NOT auto-promote; player must accept via right panel
    this._releaseNpcSlot(j.npcSlot);
    j.npcSlot = -1;
    // Finalise job: remove if nothing remains, or complete if all remaining work was in-hand
    if (j.totalSamples <= 0) {
      this.active.splice(this.active.indexOf(j), 1);
    } else if (j.done >= j.totalSamples) {
      // No in-flight samples left — the held samples were the last ones; complete the job now
      this.reputation += j.rep;
      this.cycleProposalsDone++;
      this.cycleRepEarned += j.rep;
      this.proposalLog.push({
        year: this.year, cycle: this.cycle, cycleInYear: this.cycleInYear,
        name: j.name, tech: j.tech, labType: j.labType || 'dry',
        samplesRequired: originalTotal, samplesDone: j.done,
        repEarned: j.rep, penalty: repLoss, outcome: 'completed',
      });
      this.active.splice(this.active.indexOf(j), 1);
      this.restockProposalHub();
    }
    this.flash(`${j.name}'s user left — ${totalLost} sample${totalLost>1?'s':''} lost  −${repLoss} rep`, '#ff4433');
    this.refreshNPCs();
    this.refreshJobs();
  }

  endYear(){
    // Rep penalty for committed proposals where player did 0 samples
    // (includes still-queued proposals that never ran)
    const allCommitted = [
      ...this.active.filter(j => j.committed && j.done === 0),
      ...(this.commitQueue || []),
    ];
    const penalties = allCommitted.map(j => ({ name: j.name, penalty: -RULES.penalties.unfinishedCommitted }));
    for (const p of penalties) this.reputation = Math.max(0, this.reputation + p.penalty);

    const proposalsPartial = this.active.filter(j => j.done > 0 && j.done < j.totalSamples).length;

    // Log partial proposals (some samples done, not all)
    for (const j of this.active.filter(j => j.done > 0 && j.done < j.totalSamples)) {
      this.proposalLog.push({
        year: this.year, cycle: this.cycle, cycleInYear: this.cycleInYear,
        name: j.name, tech: j.tech, labType: j.labType || 'dry',
        samplesRequired: j.totalSamples, samplesDone: j.done,
        repEarned: 0, penalty: 0, outcome: 'partial',
      });
    }
    // Log failed proposals (committed, 0 samples done → −8 rep penalty each)
    for (const j of allCommitted) {
      this.proposalLog.push({
        year: this.year, cycle: this.cycle, cycleInYear: this.cycleInYear,
        name: j.name, tech: j.tech, labType: j.labType || 'dry',
        samplesRequired: j.totalSamples, samplesDone: 0,
        repEarned: 0, penalty: -RULES.penalties.unfinishedCommitted, outcome: 'failed',
      });
    }

    this.scene.start('CycleEnd',{
      cycle:this.cycle, cycleInYear:this.cycleInYear, year:this.year,
      yearSamples:this.yearSamples,
      reputation:this.reputation,
      ringBase:Math.min(RULES.ring.max,Math.max(RULES.ring.floor,this.carryRing - RULES.ring.decayPerCycle + (this.upgrades.ringMaint ? RULES.ring.maintBonus : 0))),
      funding: this.funding,
      upgrades: this.upgrades,
      victoryLap: !!this.victoryLap,
      beamlineTechs: this.beamlineTechs,
      penalties,
      proposalsDone:    this.cycleProposalsDone,
      proposalsPartial,
      repEarned:        this.cycleRepEarned,
      proposalLog:      this.proposalLog,
      sampleLog:        this.sampleLog,
      playDurationSec:  Math.round((Date.now() - this.cycleStartWall) / 1000),
    });
  }

  // ── Dev panel (enabled via ?dev URL param) ────────────────
  buildDevPanel() {
    const btnW = 58, btnH = 22, gap = 5;
    const buttons = [
      { label: '⏩ Cycle',  action: () => { this.yearTimer = 0; this.endYear(); } },
      { label: '+$100k',    action: () => { this.funding += 100000; } },
      { label: '+20 ⭐',   action: () => { this.reputation += 20; this.repTxt.setText(`${this.reputation} rep`); } },
      { label: '+1 Cy',     action: () => this._devAdvanceCycle() },
      { label: '+1 Yr',     action: () => this._devAdvanceYear() },
      { label: '1×',        action: () => this._cycleDevSpeed() },
    ];
    const panelW = buttons.length * (btnW + gap) + gap + 28;
    const panelH = btnH + 16;
    const px = GW - panelW - 4, py = GH - panelH - 4;

    const bg = this.add.graphics().setDepth(200);
    bg.fillStyle(0x001122, 0.88);
    bg.fillRoundedRect(px, py, panelW, panelH, 5);
    this.add.text(px + 5, py + panelH / 2, 'DEV', {
      font: 'bold 8px Arial', color: '#ff7700'
    }).setOrigin(0, 0.5).setDepth(201);

    buttons.forEach((btn, i) => {
      const bx = px + 28 + i * (btnW + gap);
      const by = py + 7;
      const btnBg = this.add.rectangle(bx + btnW / 2, by + btnH / 2, btnW, btnH, 0x1a3d6b)
        .setDepth(201).setInteractive({ useHandCursor: true });
      const txt = this.add.text(bx + btnW / 2, by + btnH / 2, btn.label, {
        font: '10px Arial', color: '#aaccff'
      }).setOrigin(0.5).setDepth(202);
      if (i === buttons.length - 1) this._devSpeedBtn = txt;
      btnBg.on('pointerdown', btn.action);
      btnBg.on('pointerover', () => btnBg.setFillStyle(0x2a5ea0));
      btnBg.on('pointerout',  () => btnBg.setFillStyle(0x1a3d6b));
    });
  }

  _cycleDevSpeed() {
    const speeds = [1, 2, 4, 8];
    const cur = this.devTickMult || 1;
    this.devTickMult = speeds[(speeds.indexOf(cur) + 1) % speeds.length];
    this._devSpeedBtn.setText(`${this.devTickMult}×`);
  }

  _devAdvanceCycle() {
    this.cycleInYear = (this.cycleInYear % 3) + 1;
    if (this.cycleInYear === 1) this.year += 1;
    this.cycle += 1;
    this.flash(`DEV: jumped to Cycle ${this.cycleInYear} / Year ${this.year}`, '#ff8800');
  }

  _devAdvanceYear() {
    this.year += 1;
    this.cycleInYear = 1;
    // Simulate the annual grant for the new year
    const grant = RULES.economy.grantBase + Math.floor(this.reputation * RULES.economy.grantPerRep);
    this.funding = Math.min(this.funding, RULES.economy.carryoverCap) + grant;
    this.flash(`DEV: jumped to Year ${this.year}  💰+${fmtK(grant)} grant`, '#ff8800');
  }
}



// ════════════════════════════════════════════════════════════════
// HiDPI fix: auto-set text resolution so text textures match canvas resolution
const _origTextFactory = Phaser.GameObjects.GameObjectFactory.prototype.text;
Phaser.GameObjects.GameObjectFactory.prototype.text = function(x, y, text, style) {
  const obj = _origTextFactory.call(this, x, y, text, style);
  obj.setResolution(DPR);
  return obj;
};

// ── Save / Load ───────────────────────────────────────────────
const SAVE_KEY = 'tbf_save';

function saveGame(data) {
  if (window.coop?.enabled) return;
  localStorage.setItem(SAVE_KEY, JSON.stringify({ ...data, savedAt: Date.now() }));
}

function loadGame() {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY)); }
  catch { return null; }
}

function clearSave() {
  if (window.coop?.enabled) return;
  localStorage.removeItem(SAVE_KEY);
  localStorage.removeItem('tbf_stats');
}

// ── Telemetry — sends cycle record to Discord webhook ─────────
function sendTelemetry(record) {
  if (window.coop?.enabled) return;
  if (!TELEMETRY_WEBHOOK) return;
  const upg = Object.keys(record.upgrades || {}).join(', ') || 'none';
  const embed = JSON.stringify({
    username: 'TBF Stats',
    embeds: [{
      title: `Y${record.year} C${record.cycleInYear} — ${record.samples} samples`,
      color: 0x1a6aaa,
      fields: [
        { name: 'Reputation', value: String(record.reputation), inline: true },
        { name: 'Funding',    value: `$${record.funding}`,      inline: true },
        { name: 'Rep earned', value: String(record.repEarned),  inline: true },
        { name: 'Proposals done',    value: String(record.proposalsDone),    inline: true },
        { name: 'Proposals partial', value: String(record.proposalsPartial), inline: true },
        { name: 'Failed',            value: String(record.failed),           inline: true },
        { name: 'Upgrades', value: upg },
      ],
      footer: { text: record.ts },
    }],
  });

  // Send embed card
  fetch(TELEMETRY_WEBHOOK, { method:'POST', headers:{'Content-Type':'application/json'}, body: embed })
    .catch(() => {});

  // Send raw JSON as a downloadable file attachment
  const filename = `tbf_Y${record.year}C${record.cycleInYear}_${record.ts.slice(0,19).replace(/:/g,'-')}.json`;
  const form = new FormData();
  form.append('file', new Blob([JSON.stringify(record, null, 2)], {type:'application/json'}), filename);
  fetch(TELEMETRY_WEBHOOK, { method:'POST', body: form })
    .catch(() => {});
}

// ── Upgrade name helper ───────────────────────────────────────
function _activeUpgradeNames(upg) {
  if (!upg) return [];
  const names = [];
  if (upg.ringMaint)                  names.push('ringMaint');
  if (upg.robots?.os)                 names.push('facilityOS');
  if (upg.cryoActivator)              names.push('cryoActivator');
  if (upg.prepSpeedMap) Object.entries(upg.prepSpeedMap).forEach(([k,v]) => { if (v < 1) names.push(`prepSpeed_${k}`); });
  if (upg.measSpeedMap) upg.measSpeedMap.forEach((v,i) => { if (v < 1) names.push(`measSpeed_bl${i}`); });
  if ((upg.prepCap    || 1)  > 1)     names.push('prepCap');
  if ((upg.measCap    || 1)  > 1)     names.push('measCap');
  if ((upg.extraJobSlots||0) > 0)     names.push('extraJobSlots');
  if ((upg.postdocs   || 0)  > 0)     names.push('postdocs');
  if ((upg.postdocLevels||[]).some(l => l > 1)) names.push('postdocLevel2');
  return names;
}

// ── Dev stats (localStorage) ──────────────────────────────────
function saveStatRecord(record) {
  if (window.coop?.enabled) return;
  const all = JSON.parse(localStorage.getItem('tbf_stats') || '[]');
  all.push(record);
  localStorage.setItem('tbf_stats', JSON.stringify(all));
}
function exportStats() {
  const data = JSON.parse(localStorage.getItem('tbf_stats') || '[]');
  if (!data.length) { alert('No stats recorded yet.'); return; }
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url;
  a.download = `tbf_stats_${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
function clearStats() {
  localStorage.removeItem('tbf_stats');
}

window.coop?.installScenes([TutorialScene, ProposalReviewScene, GameScene, CycleEndScene, YearEndScene]);

// Boot once the typefaces are loaded (immediately where there is no font API).
let game = null;
tbfWhenFontsReady(() => {
  game = new Phaser.Game({
    type:Phaser.AUTO,
    backgroundColor:'#07111b',
    parent:'game-container',
    scene:[BootScene,TutorialScene,ProposalReviewScene,GameScene,CycleEndScene,YearEndScene],
    scale:{
      mode:Phaser.Scale.FIT,
      autoCenter:Phaser.Scale.CENTER_BOTH,
      width:GW,
      height:GH,
      resolution:DPR,
    },
  });
  window.game = game;
  window.coop?.attach(game);
});

window.addEventListener('resize', () => {
  if (game) game.scale.refresh();
});
