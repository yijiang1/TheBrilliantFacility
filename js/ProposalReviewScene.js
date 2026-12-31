// ════════════════════════════════════════════════════════════════
//  PROPOSAL REVIEW SCENE
//  Player selects which proposals to commit to before the cycle.
// ════════════════════════════════════════════════════════════════
class ProposalReviewScene extends Phaser.Scene {
  constructor() { super('ProposalReview'); }

  init(d) {
    this.cycle       = (d&&d.cycle)       || 1;
    this.cycleInYear = (d&&d.cycleInYear) || 1;
    this.year        = (d&&d.year)        || 1;
    this.reputation  = (d&&d.reputation)  || 0;
    this.ringBase    = (d&&d.ringBase)    || 100;
    this.funding     = (d&&d.funding)     !== undefined ? d.funding : 400;
    this.upgrades    = (d&&d.upgrades)    || {prepCap:1,measCap:1,prepSpeed:1.0,measSpeed:1.0,extraJobSlots:0,postdocs:0,postdocLevel:1,ringMaint:false};
    // Beamline technique assignment: shuffled once per run, persists across cycles
    if (d && d.beamlineTechs) {
      this.beamlineTechs = d.beamlineTechs;
    } else {
      this.beamlineTechs = pickBeamlineTechs(this.year||1);
    }
  }

  create() {
    this.selected = [];   // indices of selected proposals
    this.proposals = this.onlineProposals || this.generateProposals(8);

    TBFFx.enter(this);
    TBFUI.backdrop(this, { top: 68, glowY: GH * 0.45 });
    TBFUI.header(this, 'PROPOSAL REVIEW', `YEAR ${this.year}  ·  CYCLE ${this.cycleInYear}`);

    // Briefing strip: what to do, and the rule that matters
    const k = Math.min(1, GH / 760);
    const brY = 68 + 44 * k;
    TBFUI.panel(this, GW / 2 - 470, brY - 22, 940, 44, { fill: TH.bg2, alpha: 0.9, radius: 8, shadow: false });
    const bi = this.add.graphics();
    TBFIcon.draw(bi, 'doc', GW / 2 - 448, brY, 16, TH.cyan);
    this.add.text(GW / 2 - 430, brY, 'Pick the proposals you will commit to this cycle.',
      { font: fB(14, 600), color: TH.ink }).setOrigin(0, 0.5);
    this.add.text(GW / 2 + 452, brY,
      'Up to 3 run at once, the rest queue  ·  unfinished work costs reputation',
      { font: fB(12, 500), color: TH.ink3 }).setOrigin(1, 0.5);

    // Funding / reputation chips
    const chipY = brY + 40 * k;
    const chip = (x, icon, col, label) => {
      const g = this.add.graphics();
      g.fillStyle(TH.bg1, 0.9); g.fillRoundedRect(x - 70, chipY - 13, 140, 26, 13);
      g.lineStyle(1, TH.line, 1); g.strokeRoundedRect(x - 70, chipY - 13, 140, 26, 13);
      TBFIcon.draw(g, icon, x - 52, chipY, 12, col);
      this.add.text(x - 38, chipY, label, { font: fD(12, 600), color: TH.ink2 }).setOrigin(0, 0.5);
    };
    chip(GW / 2 - 80, 'star', TH.amber, `${this.reputation} rep`);
    chip(GW / 2 + 80, 'coin', TH.green, `$${fmtK(this.funding)} funds`);

    // Proposal cards — 2 rows × 4 cols
    this.cards = [];
    const cols = 4, rows = 2;
    const pad = 16, cw = Math.min(272, (GW - 72 - 3*pad) / 4);
    const top = chipY + 24 * k, bottom = GH - 70;
    const ch = Math.min(236, (bottom - top - pad) / rows);
    const startX = (GW - (cols*cw + (cols-1)*pad)) / 2 + cw/2;
    const startY = top + Math.max(0, (bottom - top - (rows*ch + pad)) / 2) + ch / 2;

    for (let i = 0; i < this.proposals.length; i++) {
      const col = i % cols, row = Math.floor(i / cols);
      const cx  = startX + col*(cw+pad);
      const cy  = startY + row*(ch+pad);
      this.buildCard(i, cx, cy, cw, ch);
    }

    // Start button
    this.startGlow = this.add.rectangle(GW/2, GH-34, 384, 54, TH.cyan, 0);
    this.startBtnBg = this.add.rectangle(GW/2, GH-34, 372, 44, TH.bg3)
      .setStrokeStyle(1, TH.line);
    this.startBtn = this.add.text(GW/2, GH-34, 'SELECT A PROPOSAL TO START',
      {font:fD(15, 700), color:TH.ink3, letterSpacing:2})
      .setOrigin(0.5).setDepth(5);
    this.tweens.add({ targets: this.startGlow, alpha: { from: 0.05, to: 0.22 }, yoyo: true, repeat: -1, duration: 900 });
    this.startGlow.setVisible(false);

    this.refreshCards();

    if (window._bot?.enabled) window._bot._onProposalReviewReady(this);
  }

  generateProposals(n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const apps = getAvailableApps(this.year||1);
      const app  = apps[Math.floor(Math.random()*apps.length)];
      const tech = this.beamlineTechs[Math.floor(Math.random()*this.beamlineTechs.length)];
      const samples = Phaser.Math.Between(app.samples[0], app.samples[1]);
      const rep = app.rep + (samples-1)*8 + Phaser.Math.Between(-3,3);
      // Penalty for 0 done: proportional to rep value
      const penalty = Math.round(rep * 0.35);
      const sampleNames = pickSampleNames(app.name, samples);
      out.push({ name:app.name, tech, samples, sampleNames, rep, penalty, labType: app.lab || 'dry' });
    }
    return out;
  }

  buildCard(idx, cx, cy, cw, ch) {
    const p = this.proposals[idx];
    const blIdx = this.beamlineTechs.indexOf(p.tech);
    const blCol = blIdx >= 0 ? BL_HEX[blIdx] : 0x6f899b;
    const blTxt = blIdx >= 0 ? BL_TXT[blIdx] : TH.ink3;
    const wet = p.labType === 'wet';
    const L = cx - cw/2, T = cy - ch/2;

    const shadow = this.add.rectangle(cx + 3, cy + 5, cw, ch, 0x000000, 0.35);
    const bg   = this.add.rectangle(cx, cy, cw, ch, TH.bg2).setStrokeStyle(1, TH.line);
    const sel  = this.add.rectangle(cx, cy, cw, ch, TH.cyan, 0).setStrokeStyle(0);
    // Top accent bar in the beamline's colour
    const accent = this.add.rectangle(cx, T + 2, cw, 4, blCol).setOrigin(0.5);

    const deco = this.add.graphics();
    // Lab tag (wet / dry) top-left
    const tagCol = wet ? TH.wet : TH.dry;
    deco.fillStyle(tagCol, 0.16); deco.fillRoundedRect(L + 12, T + 14, 62, 20, 10);
    TBFIcon.draw(deco, wet ? 'flask' : 'gear', L + 25, T + 24, 11, tagCol);
    this.add.text(L + 34, T + 24, wet ? 'WET' : 'DRY', { font: fD(10, 700), color: wet ? TH.wetS : TH.dryS, letterSpacing: 1 }).setOrigin(0, 0.5);
    // Beamline chip
    this.add.text(L + 82, T + 24, blIdx >= 0 ? `BL-${blIdx+1}` : 'BL-?',
      { font: fD(10, 700), color: '#071521', backgroundColor: hexS(blCol), padding: { x: 6, y: 3 } }).setOrigin(0, 0.5);

    const name = this.add.text(L + 14, T + 46, p.name,
      {font:fD(17, 700), color:TH.ink, wordWrap:{width:cw-28}, lineSpacing: -2});
    const nameH = Math.min(44, name.height || 22);
    const tech = this.add.text(L + 14, T + 50 + nameH, p.tech,
      {font:fB(12, 600), color:blTxt, wordWrap:{width:cw-28}});

    // Upgrade hint for this beamline / lab
    const prepKey = p.labType === 'wet' ? 'prep' : 'prep2';
    const prepSpeedMap = this.upgrades.prepSpeedMap || {prep:1.0, prep2:1.0};
    const measSpeedMap = this.upgrades.measSpeedMap || [1.0,1.0,1.0,1.0];
    const prepPct = Math.round((1 - (prepSpeedMap[prepKey] || 1.0)) * 100);
    const measPct = blIdx >= 0 ? Math.round((1 - (measSpeedMap[blIdx] || 1.0)) * 100) : 0;
    const upgParts = [];
    if (prepPct > 0) upgParts.push(`prep −${prepPct}%`);
    if (measPct > 0) upgParts.push(`meas −${measPct}%`);
    // Divider (upgrade bonus, if any, sits on it at the right)
    const divY = T + 74 + nameH;
    deco.lineStyle(1, TH.line, 1); deco.lineBetween(L + 14, divY, L + cw - 14, divY);
    if (upgParts.length) this.add.text(L + cw - 14, divY, `▲ ${upgParts.join(' · ')}`,
      {font:fB(10, 600), color:TH.greenS, backgroundColor:hexS(TH.bg2), padding:{x:4, y:1}}).setOrigin(1, 0.5);

    // Samples list
    TBFIcon.draw(deco, 'vial', L + 20, divY + 15, 11, TH.ink3);
    const lineH = 15;
    const maxLines = Math.max(1, Math.floor((T + ch - 44 - (divY + 8)) / lineH));
    const names = p.sampleNames.length > maxLines
      ? [...p.sampleNames.slice(0, maxLines - 1), `+${p.sampleNames.length - maxLines + 1} more`]
      : p.sampleNames;
    const batchTxt = this.add.text(L + 32, divY + 8, names.join('\n'),
      {font:fB(12, 500), color:TH.ink2, lineSpacing: 1, wordWrap:{width:cw-46}});

    // Footer: reward and risk
    const fy = T + ch - 20;
    deco.fillStyle(TH.bg1, 0.9); deco.fillRect(L + 1, fy - 17, cw - 2, 36);
    TBFIcon.draw(deco, 'star', L + 22, fy, 13, TH.amber);
    const repTxt = this.add.text(L + 34, fy, `+${p.rep} rep`,
      {font:fD(15, 700), color:TH.amberS}).setOrigin(0, 0.5);
    const penTxt = this.add.text(L + cw - 14, fy, `−${p.penalty} if none done`,
      {font:fB(11, 600), color:TH.redS}).setOrigin(1, 0.5);

    // Selection tick (top-right check badge)
    const tick = this.add.text(L + cw - 22, T + 24, '',
      {font:fD(13, 700), color:'#071521', backgroundColor:hexS(TH.cyan), padding:{x:5, y:2}}).setOrigin(0.5);

    // Click to select/deselect
    bg.setInteractive({useHandCursor:true});
    bg.on('pointerover', () => { if(!this.selected.includes(idx)) { bg.setFillStyle(TH.bg3); bg.setStrokeStyle(1, TH.lineHi); TBFSfx.play('hover'); } });
    bg.on('pointerout',  () => { if(!this.selected.includes(idx)) { bg.setFillStyle(TH.bg2); bg.setStrokeStyle(1, TH.line); } });
    bg.on('pointerdown', () => this.toggleCard(idx));
    sel.setInteractive({useHandCursor:true});
    sel.on('pointerdown', () => this.toggleCard(idx));

    this.cards.push({bg, sel, name, tech, repTxt, batchTxt, penTxt, tick, accent, shadow});
  }

  toggleCard(idx) {
    if (this.selected.includes(idx)) {
      this.selected = this.selected.filter(i=>i!==idx);
      TBFSfx.play('drop');
    } else {
      this.selected.push(idx);
      TBFSfx.play('pickup');
      const c = this.cards[idx];
      if (c) TBFFx.squash(this, [c.bg, c.sel], 0.97);
    }
    this.refreshCards();
  }

  refreshCards() {
    this.cards.forEach((c, i) => {
      const on = this.selected.includes(i);
      c.bg.setFillStyle(on ? TH.bg3 : TH.bg2);
      c.bg.setStrokeStyle(on ? 2 : 1, on ? TH.cyan : TH.line);
      c.sel.setFillStyle(TH.cyan).setAlpha(on ? 0.07 : 0);
      c.tick.setText(on ? '✓' : '').setVisible(on);
    });

    const n = this.selected.length;
    if (n === 0) {
      this.startBtnBg.setFillStyle(TH.bg3).setStrokeStyle(1, TH.line);
      this.startBtn.setText('SELECT A PROPOSAL TO START').setStyle({color:TH.ink3});
      this.startGlow.setVisible(false);
      this.startBtn.removeInteractive();
      this.startBtnBg.removeInteractive();
    } else {
      this.startBtnBg.setFillStyle(TH.cyan).setStrokeStyle(1, TH.beam);
      this.startBtn.setText(`START CYCLE  ·  ${n} PROPOSAL${n>1?'S':''}  ›`)
        .setStyle({color:'#071521'});
      this.startGlow.setVisible(true);
      this.startBtn.setInteractive({useHandCursor:true});
      this.startBtn.off('pointerdown'); this.startBtn.off('pointerover'); this.startBtn.off('pointerout');
      this.startBtn.on('pointerover', ()=>{ this.startBtnBg.setFillStyle(TH.beam); TBFSfx.play('hover'); });
      this.startBtn.on('pointerout',  ()=>this.startBtnBg.setFillStyle(TH.cyan));
      this.startBtn.on('pointerdown', ()=>this.startCycle());
      this.startBtnBg.setInteractive({useHandCursor:true});
      this.startBtnBg.off('pointerdown');
      this.startBtnBg.on('pointerdown', ()=>this.startCycle());
    }
  }

  // ── Bot API ──────────────────────────────────────────────────

  // Replace the current selection with the provided index array.
  botSelectProposals(indices) {
    this.selected = indices.filter(i => i >= 0 && i < this.proposals.length);
    this.refreshCards();
  }

  // Begin the cycle. No-op if nothing is selected.
  botStartCycle() {
    if (this.selected.length === 0) return false;
    this.startCycle();
    return true;
  }

  startCycle() {
    TBFSfx.play('start');
    const committed = this.selected.map(i => this.proposals[i]);
    this.scene.start('Game', {
      cycle:       this.cycle,
      cycleInYear: this.cycleInYear,
      year:        this.year,
      reputation:  this.reputation,
      ringBase:    this.ringBase,
      funding:     this.funding,
      upgrades:    this.upgrades,
      beamlineTechs: this.beamlineTechs,
      committedProposals: committed,
    });
  }
}
