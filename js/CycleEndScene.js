// ════════════════════════════════════════════════════════════════
//  CYCLE END — shown after every cycle (quick summary + upgrade shop)
// ════════════════════════════════════════════════════════════════
class CycleEndScene extends Phaser.Scene {
  constructor(){super('CycleEnd');}
  init(d){
    this.d = d;
    this.upgrades = JSON.parse(JSON.stringify(d.upgrades || {
      prepCap:1, measCap:1,
      prepSpeedMap:{prep:1.0,prep2:1.0}, measSpeedMap:[1.0,1.0,1.0,1.0],
      extraJobSlots:0, postdocs:0, postdocLevels:[], postdocNames:[], ringMaint:false, npcPositioning:false,
    }));
    // Migrate old single-value format from saved games
    if (typeof this.upgrades.prepSpeedMap !== 'object' || Array.isArray(this.upgrades.prepSpeedMap)) {
      const v = this.upgrades.prepSpeed || 1.0;
      this.upgrades.prepSpeedMap = {prep:v, prep2:v};
    }
    if (!Array.isArray(this.upgrades.measSpeedMap)) {
      const v = this.upgrades.measSpeed || 1.0;
      this.upgrades.measSpeedMap = [v,v,v,v];
    }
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
    this.upgrades.robots = Object.assign(emptyRobots(), this.upgrades.robots || {});
    // Calculate available funding
    const isYearEnd = d.cycleInYear === 3;
    if (isYearEnd) {
      // Award new yearly funding, cap carryover from last year
      const carryover = Math.min(d.funding || 0, RULES.economy.carryoverCap);
      const newFunding = RULES.economy.grantBase + Math.floor((d.reputation||0) * RULES.economy.grantPerRep);
      const postdocCost = (this.upgrades.postdocs || 0) * RULES.economy.postdocSalary;
      this.funding = carryover + newFunding - postdocCost;
      const breakdown = `carryover: 💰${fmtK(carryover)}${postdocCost > 0 ? `  postdocs: -💰${fmtK(postdocCost)}` : ''}`;
      this.newFundingMsg = `New year grant: 💰${fmtK(newFunding)}\n${breakdown}`;
    } else {
      this.funding = d.funding || 0;
      this.newFundingMsg = null;
    }
    this.spent = 0;
  }
  create(){
    const d = this.d;
    TBFFx.enter(this);
    TBFUI.backdrop(this, { top: 68, glowX: GW * 0.62, glowY: GH * 0.5 });
    TBFUI.header(this, `CYCLE ${d.cycleInYear} COMPLETE`, 'CHOOSE ACTION  ›  OPTIONAL UPGRADES  ›  CONTINUE');
    if (d.cycleInYear===3)
      this.add.text(GW-24,34,'YEAR END',
        {font:fD(11,700),color:'#071521',backgroundColor:TH.amberS,padding:{x:8,y:4},letterSpacing:2}).setOrigin(1,0.5);
    // Separate the required decision from the optional shop.
    TBFUI.panel(this, 42, 80, 308, GH-148, { radius: 10, accent: TH.cyan });
    TBFUI.panel(this, 358, 80, GW-378, GH-148, { radius: 10, accent: TH.violet });

    // Quick stats (left column)
    const LX = 60, SY = 80;
    this.add.text(LX,SY+6,'CYCLE RESULTS',{font:fD(12,700),color:TH.ink3,letterSpacing:2});
    const stats=[
      [`Samples done:`,  String(d.yearSamples)],
      [`Reputation:`,    `★ ${d.reputation}`],
      [`Ring stability:`,`${Math.round(d.ringBase)}%`],
    ];
    stats.forEach(([k,v],i)=>{
      this.add.text(LX,    SY+28+i*21, k, {font:fB(13,500),color:TH.ink2});
      const valTxt = this.add.text(LX+272,SY+28+i*21, v, {font:fD(14,700),color:TH.ink}).setOrigin(1,0);
      if (i === 1) this.repValTxt = valTxt; // reputation row — keep ref for live update
    });

    let nextY = SY + 90;

    // Penalties
    if(d.penalties&&d.penalties.length>0){
      this.add.text(LX,nextY,'Unfulfilled:',{font:fB(12,600),color:TH.redS});
      d.penalties.forEach((p,i)=>
        this.add.text(LX+110,nextY+i*14,`${p.name} ${p.penalty} rep`,
          {font:fB(12,500),color:TH.redS}));
      nextY += 20 + d.penalties.length * 14;
    }

    // Cycle analytics (auto-instrumentation)
    if (d.proposalsDone !== undefined) {
      this.add.text(LX, nextY, 'CYCLE ANALYTICS',
        {font:fD(10,700), color:TH.ink3, letterSpacing:2});
      const effTime   = d.yearSamples > 0 ? (CYCLE_SEC / d.yearSamples).toFixed(1) : '—';
      const repPerSmp = d.yearSamples > 0 ? ((d.repEarned||0) / d.yearSamples).toFixed(1) : '—';
      const aRows = [
        `${d.proposalsDone} done  ·  ${d.proposalsPartial} partial  ·  ${d.penalties.length} failed`,
        `${effTime}s/samp  ·  ${repPerSmp} rep/samp`,
      ];
      aRows.forEach((v, i) => {
        this.add.text(LX, nextY+15+i*16, v, {font:fB(11,600), color:TH.ink2});
      });
      nextY += 14 + aRows.length * 16 + 18;
    }

    // Paper outcome
    const outcomes=[
      {min:8,txt:'📄 Nature / Science likely'},
      {min:5,txt:'📄 High-impact journal'},
      {min:3,txt:'📄 Journal paper'},
      {min:1,txt:'📄 Conference abstract'},
      {min:0,txt:'❌ No publication'},
    ];
    const out=outcomes.find(o=>d.yearSamples>=o.min);
    const outIco = this.add.graphics();
    TBFIcon.draw(outIco, d.yearSamples > 0 ? 'doc' : 'warn', LX + 8, nextY + 9, 14, d.yearSamples > 0 ? TH.amber : TH.red);
    this.add.text(LX + 22, nextY + 9, out.txt, {font:fB(13,600),color:d.yearSamples > 0 ? TH.amberS : TH.redS}).setOrigin(0,0.5);
    nextY += 28;


    // ── BETWEEN-CYCLE ACTION CHOICE ──────────────────────────
    const AY = nextY;
    this.add.circle(LX+12,AY+10,12,TH.cyan);
    this.add.text(LX+12,AY+10,'1',{font:fD(13,700),color:'#071521'}).setOrigin(0.5);
    this.add.text(LX+32, AY+2, 'CHOOSE AN ACTION', {font:fD(14,700),color:TH.ink,letterSpacing:1});
    this.add.text(LX+32, AY+20, 'Required before continuing', {font:fB(10,600),color:TH.amberS});

    this.actionChosen = false;
    const repGain = Math.min(RULES.paper.max, RULES.paper.base + (d.yearSamples || 0) * RULES.paper.perSample);
    const hasPostdoc = (this.upgrades.postdocs || 0) > 0;
    const pdLevels = this.upgrades.postdocLevels || [];
    const pdNames  = this.upgrades.postdocNames  || [];
    const trainable = pdLevels.map((_, i) => i).filter(i => pdLevels[i] < 3);
    const canTrain = hasPostdoc && trainable.length > 0;

    const trainDesc = () => {
      if (!hasPostdoc) return 'No postdoc hired';
      if (!canTrain)   return 'All at max level';
      return trainable.map(i => `${pdNames[i]} Lv${pdLevels[i]}→${pdLevels[i]+1}`).join('\n');
    };

    const actions = [
      {
        key: 'paper', icon: 'doc', label: 'Write Paper',
        desc: `+${repGain} reputation`,
        available: true,
        selectMode: false,
        apply: () => {
          this.d.reputation = (this.d.reputation || 0) + repGain;
          if (this.repValTxt) { this.repValTxt.setText(`★ ${this.d.reputation}`).setStyle({color:TH.greenS}); TBFFx.squash(this, this.repValTxt, 0.85); }
          return `✓ Paper published! +${repGain} rep (now ${this.d.reputation})`;
        },
      },
      {
        key: 'train', icon: 'cap', label: 'Train Postdoc',
        desc: trainDesc(),
        available: canTrain,
        // selectMode=true when >1 trainable postdoc so the player picks
        selectMode: canTrain && trainable.length > 1,
        apply: () => {
          const idx = trainable[0];
          this.upgrades.postdocLevels[idx]++;
          return `✓ ${pdNames[idx]} trained to Lv2!`;
        },
        applySelect: (pdIdx) => {
          this.upgrades.postdocLevels[pdIdx]++;
          return `✓ ${pdNames[pdIdx]} trained to Lv2!`;
        },
        selectOptions: trainable.map(i => ({ name: pdNames[i], pdIdx: i })),
      },
    ];

    this.actionCards = [];
    this._pdSelectObjs = [];
    const CW = 138, CH = 98;  // must fit 2 cards + 12px gap left of divider at RX-12=358
    actions.forEach((act, i) => {
      const cx = LX + i * (CW + 12);
      const cy = AY + 42;
      const bg = this.add.rectangle(cx, cy, CW, CH, act.available ? TH.bg3 : TH.bg1)
        .setOrigin(0, 0).setStrokeStyle(act.available ? 2 : 1, act.available ? TH.cyan : TH.line);
      const icon = this.add.graphics();
      TBFIcon.draw(icon, act.icon, cx + CW/2, cy + 18, 20, act.available ? TH.cyan : TH.ink3);
      const lbl = this.add.text(cx + CW/2, cy + 42, act.label, {font:fD(13,700), color: act.available ? TH.ink : TH.ink3}).setOrigin(0.5);
      const dsc = this.add.text(cx + CW/2, cy + 56, act.desc, {font:fB(10,500), color: act.available ? TH.greenS : TH.ink3, wordWrap:{width:CW-10}, align:'center'}).setOrigin(0.5, 0);
      const selectHint = this.add.text(cx + CW/2, cy + CH - 10, act.available ? 'CLICK TO SELECT' : 'UNAVAILABLE',
        {font:fD(9,700), color: act.available ? TH.cyanS : TH.ink3, letterSpacing:1}).setOrigin(0.5);
      const result = this.add.text(cx + CW/2, cy + CH + 8, '', {font:fB(10,600), color:TH.greenS}).setOrigin(0.5);

      const completeChoice = (msg) => {
        this.actionChosen = true;
        result.setText(msg);
        bg.setFillStyle(0x123a33).setStrokeStyle(2, TH.green);
        selectHint.setText('✓ SELECTED').setStyle({color:TH.greenS});
        TBFSfx.play('success');
        TBFFx.burst(this, cx + CW/2, cy + CH/2, TH.green, { n: 12, dist: 40 });
        this.actionCards.forEach((c, j) => {
          if (j === i) return;
          c.bg.setFillStyle(TH.bg1).setStrokeStyle(1, TH.line);
          c.lbl.setStyle({color:TH.ink3});
          c.icon.setAlpha(0.4);
          c.selectHint.setText('NOT SELECTED').setStyle({color:TH.ink3});
        });
        this.contBtnBg.setFillStyle(TH.cyan).setStrokeStyle(1, TH.beam);
        this.contGlow.setVisible(true);
        const nextCycleNo = (this.d.cycleInYear % 3) + 1;
        const nextYearNo = nextCycleNo === 1 ? this.d.year + 1 : this.d.year;
        this.contBtn.setText(`CONTINUE TO YEAR ${nextYearNo} · CYCLE ${nextCycleNo}  ›`).setStyle({color:'#071521'});
        this.contBtn.setInteractive({useHandCursor:true});
        this.contBtnBg.setInteractive({useHandCursor:true});
        this.contBtn.on('pointerover',()=>{ this.contBtnBg.setFillStyle(TH.beam); TBFSfx.play('hover'); });
        this.contBtn.on('pointerout', ()=>this.contBtnBg.setFillStyle(TH.cyan));
        this.contBtn.on('pointerdown',()=>this.nextScene());
        this.contBtnBg.on('pointerdown',()=>this.nextScene());
      };

      if (act.available) {
        bg.setInteractive({useHandCursor:true});
        bg.on('pointerover', () => { if (!this.actionChosen) { bg.setFillStyle(TH.bg4); TBFSfx.play('hover'); } });
        bg.on('pointerout', () => { if (!this.actionChosen) bg.setFillStyle(TH.bg3); });
        bg.on('pointerdown', () => {
          if (this.actionChosen) return;

          if (act.selectMode) {
            // Show postdoc-selection sub-panel below the action cards
            bg.setFillStyle(TH.bg4);
            result.setText('Choose postdoc ↓');
            this._pdSelectObjs.forEach(o => o.destroy());
            this._pdSelectObjs = [];

            const selY = cy + CH + 26;
            const prompt = this.add.text(cx, selY, 'Train which postdoc?',
              {font:fB(10,600), color:TH.ink2}).setOrigin(0, 0);
            this._pdSelectObjs.push(prompt);

            act.selectOptions.forEach((opt, si) => {
              const bx = cx + si * 72;
              const by = selY + 16;
              const sbg = this.add.rectangle(bx, by, 66, 26, TH.bg3)
                .setOrigin(0, 0).setStrokeStyle(1, TH.cyan);
              const stxt = this.add.text(bx + 33, by + 13, opt.name,
                {font:fD(10,700), color:TH.ink}).setOrigin(0.5);
              sbg.setInteractive({useHandCursor:true});
              sbg.on('pointerover', () => sbg.setFillStyle(TH.bg4));
              sbg.on('pointerout',  () => sbg.setFillStyle(TH.bg3));
              sbg.on('pointerdown', () => {
                this._pdSelectObjs.forEach(o => o.destroy());
                this._pdSelectObjs = [];
                completeChoice(act.applySelect(opt.pdIdx));
              });
              this._pdSelectObjs.push(sbg, stxt);
            });
          } else {
            completeChoice(act.apply());
          }
        });
      }
      this.actionCards.push({bg, icon, lbl, dsc, selectHint, result, act, completeChoice});
    });

    // ── UPGRADE SHOP (right side) ────────────────────────────
    const RX = 370;
    this.add.circle(RX+12,SY+10,12,TH.violet);
    this.add.text(RX+12,SY+10,'2',{font:fD(13,700),color:'#071521'}).setOrigin(0.5);
    this.add.text(RX+32,SY+2,'OPTIONAL UPGRADES',{font:fD(14,700),color:TH.ink,letterSpacing:1});
    this.add.text(RX+32,SY+21,'Buy what you can afford, or save your funding for later.',
      {font:fB(11,500),color:TH.ink3});
    this.fundingTxt = this.add.text(GW-30,SY+8,`$${fmtK(this.funding)} AVAILABLE`,
      {font:fD(13,700),color:TH.greenS,backgroundColor:'#0d2a24',padding:{x:10,y:6}}).setOrigin(1,0.5);

    const PREP_LABS = [
      { pk:'prep',  label:'Wet Lab' },
      { pk:'prep2', label:'Dry Lab' },
    ];
    const BL_LABELS = (d.beamlineTechs || ['BL-1','BL-2','BL-3','BL-4'])
      .map((tech, i) => ({ idx:i, label:`BL-${i+1} (${tech})` }));

    this.boughtThisCycle = new Set();

    const nextPostdocName = pickPostdocName(this.upgrades.postdocNames || []);

    const UPGRADES = [
      // ── Per-lab prep speed (2 cards) ──
      ...PREP_LABS.map(lab => ({
        key: `prepSpeed_${lab.pk}`,
        label: `Faster Prep — ${lab.label}`,
        desc: () => {
          const pct = Math.round((1 - this.upgrades.prepSpeedMap[lab.pk]) * 100);
          return `Prep time −5% per purchase\n${pct}% faster (max 50%)`;
        },
        cost: RULES.upgrades.prepSpeed.cost,
        oncePerCycle: true,
        canBuy: () => this.upgrades.prepSpeedMap[lab.pk] > 0.51 && !this.boughtThisCycle.has(`prepSpeed_${lab.pk}`),
        apply:  () => { this.upgrades.prepSpeedMap[lab.pk] = Math.max(0.50, this.upgrades.prepSpeedMap[lab.pk] - 0.05); },
      })),
      // ── Per-beamline measurement speed (4 cards) ──
      ...BL_LABELS.map(bl => ({
        key: `measSpeed_${bl.idx}`,
        label: `Faster Meas — ${bl.label}`,
        desc: () => {
          const pct = Math.round((1 - this.upgrades.measSpeedMap[bl.idx]) * 100);
          return `Measurement −5% per purchase\n${pct}% faster (max 50%)`;
        },
        cost: RULES.upgrades.measSpeed.cost,
        oncePerCycle: true,
        canBuy: () => this.upgrades.measSpeedMap[bl.idx] > 0.51 && !this.boughtThisCycle.has(`measSpeed_${bl.idx}`),
        apply:  () => { this.upgrades.measSpeedMap[bl.idx] = Math.max(0.50, this.upgrades.measSpeedMap[bl.idx] - 0.05); },
      })),
      // ── Other upgrades ──
      { key:'extraJob',  label:'Hire Postdoc',
        desc:()=>{
          const names = this.upgrades.postdocNames || [];
          if (names.includes(nextPostdocName)) return `${nextPostdocName} is on your team`;
          return names.length
            ? `${nextPostdocName} joins\nTeam: ${names.join(', ')}`
            : `${nextPostdocName} joins your lab`;
        },
        ownedLabel:'✓ TEAM FULL', cost:RULES.upgrades.hire.cost,
        oncePerCycle: true,
        canBuy:()=>!this.boughtThisCycle.has('extraJob') && (this.upgrades.postdocs || 0) < RULES.upgrades.hireMax,
        apply:()=>{
          this.upgrades.postdocs = (this.upgrades.postdocs || 0) + 1;
          (this.upgrades.postdocNames  = this.upgrades.postdocNames  || []).push(nextPostdocName);
          (this.upgrades.postdocLevels = this.upgrades.postdocLevels || []).push(1);
        } },
      { key:'prepCap',   label:'Prep Room × 2',   desc:'Handle 2 samples at once',     cost:RULES.upgrades.prepCap.cost,
        show:()=>d.year >= RULES.upgrades.prepCap.fromYear,
        canBuy:()=>this.upgrades.prepCap<2,       apply:()=>this.upgrades.prepCap=2 },
      { key:'ringMaint', label:'Ring Maintenance', desc:`Restores +${RULES.ring.maintBonus}% ring stability/cycle\n(net +${RULES.ring.maintBonus - RULES.ring.decayPerCycle}% after −${RULES.ring.decayPerCycle} decay)`, cost:RULES.upgrades.ringMaint.cost,
        show:()=>d.year >= RULES.upgrades.ringMaint.fromYear,
        canBuy:()=>!this.upgrades.ringMaint,      apply:()=>this.upgrades.ringMaint=true },
      { key:'cryoActivator', label:'Cryo Auto-Activator', desc:'Keeps prepped wet samples cold —\nthey no longer degrade', cost:RULES.upgrades.cryoActivator.cost,
        show:()=>d.year >= RULES.upgrades.cryoActivator.fromYear,
        canBuy:()=>!this.upgrades.cryoActivator, apply:()=>this.upgrades.cryoActivator=true },
      ...this._robotCards(d),
    ];

    const visibleUpgrades = UPGRADES.filter(u => !u.show || u.show());

    this.upgButtons = [];
    // Fit 2 columns within the right panel without overflowing the canvas
    const COL_GAP = 14;
    const CARD_W  = Math.floor((GW - RX - COL_GAP - 20) / 2); // right margin 20px
    const CARD_H  = 86;
    const ROW_H   = CARD_H + 12;

    // New year grant banner (year-end only)
    let cardOffsetY = 48;
    if (this.newFundingMsg) {
      const [grantLine, breakdownLine] = this.newFundingMsg.split('\n');
      const BW = GW - RX - 8;
      this.add.rectangle(RX-4, SY+36, BW - 20, 32, 0x2a2210).setOrigin(0,0).setStrokeStyle(1,TH.amber);
      this.add.text(RX+6, SY+40, grantLine,    {font:fB(11,700), color:TH.amberS}).setOrigin(0,0);
      this.add.text(RX+6, SY+54, breakdownLine,{font:fB(10,500), color:TH.ink2}).setOrigin(0,0);
      cardOffsetY = 74;
    }

    // Lab / Robots tabs — every card stays in upgButtons (the bot buys by key), only one tab shows.
    const hasRobotTab = visibleUpgrades.some(u => u.tab === 'robots');
    this.shopTab = 'lab';
    this.tabBtns = [];
    if (hasRobotTab) {
      [['lab', 'LAB'], ['robots', 'ROBOTS']].forEach(([tab, name], ti) => {
        const tx = RX + ti * 132, ty = SY + cardOffsetY;
        const tbg = this.add.rectangle(tx, ty, 124, 26, TH.bg1).setOrigin(0, 0).setStrokeStyle(1, TH.line);
        const ttx = this.add.text(tx + 62, ty + 13, name, {font:fD(12,700), color:TH.ink2, letterSpacing:2}).setOrigin(0.5);
        tbg.setInteractive({useHandCursor:true});
        tbg.on('pointerdown', () => { TBFSfx.play('click'); this.showShopTab(tab); });
        this.tabBtns.push({tab, tbg, ttx, name});
      });
      this.robotTabNote = this.add.text(RX + 270, SY + cardOffsetY + 13, '', {font:fB(11,600), color:TH.greenS}).setOrigin(0, 0.5);
      cardOffsetY += 32;
    }
    const tabIndex = { lab: 0, robots: 0 };

    visibleUpgrades.forEach((u) => {
      u.tab = u.tab || 'lab';
      const i = tabIndex[u.tab]++;
      const col = i % 2;
      const row = Math.floor(i / 2);
      const ux  = RX + col * (CARD_W + COL_GAP);
      const uy  = SY + cardOffsetY + row * ROW_H;

      const bg    = this.add.rectangle(ux, uy, CARD_W, CARD_H, TH.bg3)
                             .setOrigin(0, 0).setStrokeStyle(1, TH.line);
      const lbl   = this.add.text(ux + 12, uy + 10, u.label,
                      {font:fD(14,700), color:TH.ink});
      const getDesc = () => typeof u.desc === 'function' ? u.desc() : u.desc;
      const dsc   = this.add.text(ux + 12, uy + 30, getDesc(),
                      {font:fB(11,500), color:TH.ink2, lineSpacing:1,
                       wordWrap:{width: CARD_W - 112}});
      // Price sits under the buy button so descriptions get the full height.
      const cst   = this.add.text(ux + CARD_W - 12, uy + CARD_H - 15, `$${fmtK(u.cost)}`,
                      {font:fD(13,700), color:TH.amberS}).setOrigin(1, 0.5);
      const btn   = this.add.text(ux + CARD_W - 12, uy + CARD_H / 2 - 2, 'BUY  ›',
                      {font:fD(12,700), color:'#071521', backgroundColor:hexS(TH.green), padding:{x:10,y:6}}).setOrigin(1, 0.5);
      const ownedLabel = u.ownedLabel ?? (typeof u.desc === 'function' ? '✕ MAX' : '✓ OWNED');
      const owned = this.add.text(ux + CARD_W - 12, uy + CARD_H / 2 - 2, ownedLabel,
                      {font:fD(11,700), color:TH.ink3}).setOrigin(1, 0.5).setAlpha(0);

      bg.setInteractive({useHandCursor:true});
      btn.setInteractive({useHandCursor:true});
      const doClick = () => {
        if (!u.canBuy()) { return; }
        if (this.funding - this.spent < u.cost) {
          this.fundingTxt.setText(`$${fmtK(this.funding-this.spent)}  NOT ENOUGH`).setStyle({color:TH.redS});
          TBFSfx.play('error'); TBFFx.squash(this, this.fundingTxt, 0.9);
          this.time.delayedCall(1200, () => this.fundingTxt.setText(`$${fmtK(this.funding-this.spent)} AVAILABLE`).setStyle({color:TH.greenS}));
          return;
        }
        this.spent += u.cost;
        u.apply();
        if (u.oncePerCycle) this.boughtThisCycle.add(u.key);
        this.fundingTxt.setText(`$${fmtK(this.funding-this.spent)} AVAILABLE`);
        dsc.setText(getDesc());
        TBFSfx.play('coin');
        TBFFx.pop(this, ux + CARD_W - 50, uy + 18, `−$${fmtK(u.cost)}`, TH.amberS, { size: 13 });
        TBFFx.squash(this, this.fundingTxt, 0.9);
        this.refreshUpgButtons();
      };
      bg.on('pointerdown', doClick); btn.on('pointerdown', doClick);
      bg.on('pointerover', () => {
        if (u.canBuy() && this.funding - this.spent >= u.cost) { bg.setFillStyle(TH.bg4); TBFSfx.play('hover'); }
      });
      bg.on('pointerout',  () => this.refreshUpgButtons());
      this.upgButtons.push({u, bg, lbl, dsc, cst, btn, owned});
    });
    this.showShopTab('lab');
    this.refreshUpgButtons();
    // First fully automated cycle: celebrate once (later cycles keep running automated).
    if (d.victoryLap && !this.upgrades.robots.finaleSeen) { this.upgrades.robots.finaleSeen = true; this._showFinale(); }

    // Auto-save cycle stats to localStorage + remote telemetry
    const _statRecord = {
      ts:              new Date().toISOString(),
      year:            d.year,
      cycle:           d.cycle,
      cycleInYear:     d.cycleInYear,
      samples:         d.yearSamples,
      proposalsDone:   d.proposalsDone   ?? null,
      proposalsPartial:d.proposalsPartial ?? null,
      failed:          d.penalties?.length ?? 0,
      repEarned:       d.repEarned        ?? null,
      reputation:      d.reputation,
      funding:         d.funding,
      ring:            d.ringBase,
      upgrades:        d.upgrades,
      activeUpgrades:  _activeUpgradeNames(d.upgrades),
      playDurationSec: d.playDurationSec ?? null,
      proposalLog:     d.proposalLog     ?? [],
      sampleLog:       d.sampleLog       ?? [],
    };
    saveStatRecord(_statRecord);
    sendTelemetry(_statRecord);

    // Export / Clear stats buttons (developer tools, shown with ?dev in the URL)
    const devMode = typeof location !== 'undefined' && /[?&]dev\b/.test(location.search || '');
    if (devMode) {
      const expBtn = this.add.text(LX, GH-44, '[ Export Stats JSON ]',
        {font:fB(10,500), color:TH.ink3})
        .setInteractive({useHandCursor:true});
      expBtn.on('pointerover',  () => expBtn.setStyle({color:TH.cyanS}));
      expBtn.on('pointerout',   () => expBtn.setStyle({color:TH.ink3}));
      expBtn.on('pointerdown',  () => exportStats());

      const clrBtn = this.add.text(LX, GH-30, '[ Clear Stats ]',
        {font:fB(10,500), color:TH.ink3})
        .setInteractive({useHandCursor:true});
      clrBtn.on('pointerover',  () => clrBtn.setStyle({color:TH.redS}));
      clrBtn.on('pointerout',   () => clrBtn.setStyle({color:TH.ink3}));
      clrBtn.on('pointerdown',  () => { clearStats(); clrBtn.setText('[ Cleared ]'); });
    }

    // Continue button — starts disabled until an action is chosen.
    this.contGlow = this.add.rectangle(GW/2, GH-36, 532, 56, TH.cyan, 0).setVisible(false);
    this.tweens.add({ targets: this.contGlow, alpha: { from: 0.05, to: 0.22 }, yoyo: true, repeat: -1, duration: 900 });
    this.contBtnBg = this.add.rectangle(GW/2, GH-36, 520, 44, TH.bg3)
      .setStrokeStyle(1, TH.line);
    this.contBtn = this.add.text(GW/2, GH-36, 'CHOOSE AN ACTION TO CONTINUE',
      {font:fD(15,700),color:TH.ink3,letterSpacing:2})
      .setOrigin(0.5);

    if (window._bot?.enabled) window._bot._onCycleSceneReady(this);
  }

  // ── Bot API ───────────────────────────────────────────────────

  // Choose between-cycle action by key ('paper' or 'train').
  // For 'train' with multiple eligible postdocs, picks the lowest-level one
  // so all postdocs level up evenly rather than maxing a single one.
  botChooseAction(key) {
    if (this.actionChosen) return false;
    const cardIdx = this.actionCards.findIndex(c => c.act?.key === key);
    if (cardIdx < 0) return false;
    const { act, completeChoice } = this.actionCards[cardIdx];
    if (!act.available) return false;
    if (act.selectMode) {
      const best = act.selectOptions.reduce((a, b) =>
        (this.upgrades.postdocLevels[a.pdIdx] ?? 0) <= (this.upgrades.postdocLevels[b.pdIdx] ?? 0) ? a : b
      );
      completeChoice(act.applySelect(best.pdIdx));
    } else {
      completeChoice(act.apply());
    }
    return true;
  }

  // Attempt to purchase one upgrade by key. Returns true if purchased.
  botBuyUpgrade(key) {
    const entry = this.upgButtons.find(e => e.u.key === key);
    if (!entry || !entry.u.canBuy()) return false;
    if (this.funding - this.spent < entry.u.cost) return false;
    this.spent += entry.u.cost;
    entry.u.apply();
    if (entry.u.oncePerCycle) this.boughtThisCycle.add(entry.u.key);
    this.fundingTxt.setText(`$${fmtK(this.funding - this.spent)} AVAILABLE`);
    entry.dsc.setText(typeof entry.u.desc === 'function' ? entry.u.desc() : entry.u.desc);
    this.refreshUpgButtons();
    return true;
  }

  // Advance to the next scene. Only works after an action has been chosen.
  botContinue() {
    if (!this.actionChosen) return false;
    this.nextScene();
    return true;
  }

  showShopTab(tab) {
    this.shopTab = tab;
    for (const e of this.upgButtons) {
      const vis = (e.u.tab || 'lab') === tab;
      for (const o of [e.bg, e.lbl, e.dsc, e.cst, e.btn, e.owned]) o.setVisible(vis);
      if (e.bg.input) e.bg.input.enabled = vis;
      if (e.btn.input) e.btn.input.enabled = vis;
    }
    for (const t of this.tabBtns || []) {
      const on = t.tab === tab;
      t.tbg.setFillStyle(on ? TH.violet : TH.bg1).setStrokeStyle(1, on ? TH.violet : TH.line);
      t.ttx.setStyle({color: on ? '#071521' : TH.ink2});
    }
  }

  // Robots tab: the automation path. Numbers live in RULES.robots; behaviour in robots.js.
  _robotCards(d) {
    const R = RULES.robots;
    const rb = () => this.upgrades.robots;
    const nextCycle = d.cycle + 1;
    const show = cfg => () => nextCycle >= cfg.fromCycle;
    const LAB = { prep: 'Wet Lab', prep2: 'Dry Lab' };
    const nextLab  = () => ['prep', 'prep2'].find(pk => !rb().prep[pk]);
    const nextBL   = arr => arr.indexOf(false);
    const blName   = i => `BL-${i+1}${d.beamlineTechs?.[i] ? ` (${d.beamlineTechs[i]})` : ''}`;
    const ownedOf  = (n, max) => `Owned ${n}/${max}`;
    return [
      { key:'prepBot', tab:'robots', label:'Prep Bot', cost:R.prepBot.cost, show:show(R.prepBot), ownedLabel:'✓ ALL OWNED',
        desc:()=>{ const pk = nextLab(); const n = (rb().prep.prep?1:0)+(rb().prep.prep2?1:0);
          return `${pk ? `Runs prep at the ${LAB[pk]} with\nnobody standing there` : 'Both labs prep on their own'}\n${ownedOf(n, R.prepBot.max)}`; },
        canBuy:()=>!!nextLab(), apply:()=>{ rb().prep[nextLab()] = true; } },
      { key:'consoleBot', tab:'robots', label:'Console Bot', cost:R.consoleBot.cost, show:show(R.consoleBot), ownedLabel:'✓ ALL OWNED',
        desc:()=>{ const i = nextBL(rb().console);
          return `${i >= 0 ? `Starts and collects scans at\n${blName(i)}` : 'Every control room is staffed'}\n${ownedOf(rb().console.filter(Boolean).length, R.consoleBot.max)}`; },
        canBuy:()=>nextBL(rb().console) >= 0, apply:()=>{ rb().console[nextBL(rb().console)] = true; } },
      { key:'hutchBot', tab:'robots', label:'Hutch Bot', cost:R.hutchBot.cost, show:show(R.hutchBot), ownedLabel:'✓ ALL OWNED',
        desc:()=>{ const i = nextBL(rb().hutch);
          return `${i >= 0 ? `Sets up and loads ${blName(i)},\nrealigns motor slips` : 'Every hutch is staffed'}\n${ownedOf(rb().hutch.filter(Boolean).length, R.hutchBot.max)}`; },
        canBuy:()=>nextBL(rb().hutch) >= 0, apply:()=>{ rb().hutch[nextBL(rb().hutch)] = true; } },
      { key:'courierBot', tab:'robots', label:'Courier Bot', cost:R.courierBot.cost, show:show(R.courierBot), ownedLabel:'✓ ALL OWNED',
        desc:()=>`Carries prepped samples from the\nlabs to Hutch Bots\n${ownedOf(rb().courier, R.courierBot.max)}`,
        canBuy:()=>rb().courier < R.courierBot.max, apply:()=>{ rb().courier++; } },
      { key:'receptionBot', tab:'robots', label:'Reception Bot', cost:R.receptionBot.cost, show:show(R.receptionBot), ownedLabel:'✓ ALL OWNED',
        desc:()=>`Collects samples from users and\nstarts them in a lab\n${ownedOf(rb().reception, R.receptionBot.max)}`,
        canBuy:()=>rb().reception < R.receptionBot.max, apply:()=>{ rb().reception++; } },
      { key:'sampleChanger', tab:'robots', label:'Sample Changer', cost:R.sampleChanger.cost, show:show(R.sampleChanger),
        desc:'Every beamline holds 2 samples\nat once (optional)',
        canBuy:()=>(this.upgrades.measCap || 1) < 2, apply:()=>{ this.upgrades.measCap = 2; } },
      { key:'facilityOS', tab:'robots', label:'Facility OS', cost:R.facilityOS.cost, show:()=>nextCycle >= osStageCycle(0),
        oncePerCycle: true,
        desc:()=>{ const p = robotProgress(rb()); const n = rb().osStages || 0, N = R.facilityOS.stages;
          if (rb().os) return 'The facility runs itself';
          if (!p.complete) return `Accepts proposals and brings in users.\nNeeds every robot: ${p.owned}/${p.needed}`;
          return `Install stage ${n+1}/${N}, one per shop.\n${n+1 === N ? 'Last stage: next cycle is the victory lap!' : 'Accepts proposals and brings in users.'}`; },
        lockedText:()=>{ if (rb().os) return null;
          if (!robotProgress(rb()).complete) return 'NEEDS ALL ROBOTS';
          const i = rb().osStages || 0;
          return nextCycle < osStageCycle(i) ? `STAGE ${i+1} AFTER C${osStageCycle(i)-1}` : null; },
        canBuy:()=>!rb().os && robotProgress(rb()).complete && !this.boughtThisCycle.has('facilityOS')
          && nextCycle >= osStageCycle(rb().osStages || 0),
        apply:()=>{ rb().osStages = (rb().osStages || 0) + 1; if (rb().osStages >= R.facilityOS.stages) rb().os = true; } },
    ];
  }

  // The cycle that just ended was the victory lap: the facility ran itself.
  _showFinale() {
    const d = this.d;
    const objs = [];
    const D = 50, cx = GW/2, cy = GH/2;
    objs.push(this.add.rectangle(0, 0, GW, GH, 0x03080d, 0.86).setOrigin(0, 0).setDepth(D).setInteractive());
    // Rotating light rays behind the panel
    const rays = this.add.graphics().setDepth(D).setPosition(cx, cy - 20);
    for (let i = 0; i < 16; i++) {
      const a0 = i * Math.PI / 8, a1 = a0 + Math.PI / 20;
      rays.fillStyle(i % 2 ? TH.cyan : TH.amber, 0.07);
      rays.fillTriangle(0, 0, Math.cos(a0) * 700, Math.sin(a0) * 700, Math.cos(a1) * 700, Math.sin(a1) * 700);
    }
    this.tweens.add({ targets: rays, angle: 360, duration: 40000, repeat: -1 });
    objs.push(rays);
    const panel = TBFUI.panel(this, cx - 300, cy - 140, 600, 280, { radius: 14, accent: TH.amber, depth: D + 1 });
    objs.push(...[].concat(panel || []));
    const ico = this.add.graphics().setDepth(D + 2);
    TBFIcon.draw(ico, 'trophy', cx, cy - 92, 44, TH.amber);
    objs.push(ico);
    objs.push(this.add.text(cx, cy - 42, 'FULLY AUTOMATED', {font:fD(32,700), color:TH.ink, letterSpacing:4}).setOrigin(0.5).setDepth(D + 2));
    objs.push(this.add.text(cx, cy + 6,
      `Year ${d.year}, cycle ${d.cycleInYear}: the robots ran every task.\nThe Brilliant Facility runs itself.`,
      {font:fB(15,500), color:TH.ink2, align:'center', lineSpacing:4}).setOrigin(0.5).setDepth(D + 2));
    objs.push(this.add.text(cx, cy + 48, `★ ${d.reputation} reputation`,
      {font:fD(16,700), color:TH.amberS}).setOrigin(0.5).setDepth(D + 2));
    const mkBtn = (x, label, fill, ink, fn) => {
      const b = this.add.rectangle(x, cy + 100, 220, 44, fill).setDepth(D + 2).setInteractive({useHandCursor:true});
      const t = this.add.text(x, cy + 100, label, {font:fD(14,700), color:ink, letterSpacing:2}).setOrigin(0.5).setDepth(D + 3);
      TBFUI.hover(b, fill, fill === TH.cyan ? TH.beam : TH.bg4, { txt: t });
      b.on('pointerdown', fn);
      objs.push(b, t);
    };
    mkBtn(cx - 120, 'KEEP RUNNING  ›', TH.cyan, '#071521', () => objs.forEach(o => o.destroy()));
    mkBtn(cx + 120, 'NEW GAME', TH.bg3, TH.ink, () => { clearSave(); this.scene.start('Tutorial'); });
    // Confetti in the theme colours
    const cols = [TH.cyan, TH.amber, TH.green, TH.violet, TH.beam];
    for (let i = 0; i < 70; i++) {
      const c = this.add.rectangle(tbfVisBetween(0, GW), -20 - tbfVisRand() * 200, 6, 10, cols[i % cols.length]).setDepth(D + 4);
      this.tweens.add({ targets: c, y: GH + 30, angle: tbfVisBetween(180, 720), x: c.x + tbfVisBetween(-80, 80),
        duration: tbfVisBetween(2200, 4200), delay: tbfVisRand() * 1200, onComplete: () => c.destroy() });
    }
    TBFSfx.play('complete');
    TBFFx.stagger(this, objs.slice(2), { dy: 10, delay: 30 });
    this.finaleObjs = objs;
  }

  refreshUpgButtons(){
    const remaining = this.funding - this.spent;
    if (this.robotTabNote) {
      const p = robotProgress(this.upgrades.robots);
      this.robotTabNote.setText(this.upgrades.robots.os ? 'Facility OS online'
        : `Robots: ${p.owned}/${p.needed}  ·  Facility OS: ${this.upgrades.robots.osStages || 0}/${RULES.robots.facilityOS.stages}`);
    }
    this.upgButtons.forEach(({u,dsc}) => { if (u.tab === 'robots') dsc.setText(typeof u.desc === 'function' ? u.desc() : u.desc); });
    this.upgButtons.forEach(({u,bg,btn,owned})=>{
      const available = u.canBuy();
      const affordable = available && remaining >= u.cost;
      bg.setFillStyle(!available ? TH.bg1 : affordable ? TH.bg3 : TH.bg2);
      bg.setStrokeStyle(affordable ? 2 : 1, affordable ? TH.lineHi : TH.line);
      if (!available) {
        btn.setAlpha(0);
        const boughtNow = u.oncePerCycle && this.boughtThisCycle.has(u.key);
        const ownTxt = boughtNow ? '✓ BOUGHT' : (u.lockedText?.() || u.ownedLabel || (typeof u.desc === 'function' ? '✕ MAX' : '✓ OWNED'));
        owned.setText(ownTxt).setStyle({color: /✓/.test(ownTxt) ? TH.greenS : TH.ink3}).setAlpha(1);
      } else {
        owned.setAlpha(0);
        btn.setAlpha(1)
          .setText(affordable ? 'BUY  ›' : `NEED $${fmtK(u.cost)}`)
          .setStyle({color:affordable ? '#071521' : TH.ink3, backgroundColor: affordable ? hexS(TH.green) : hexS(TH.bg1)});
      }
    });
  }

  nextScene(){
    TBFSfx.play('whoosh');
    const nextCycleInYear = (this.d.cycleInYear % 3) + 1;
    const nextYear        = nextCycleInYear === 1 ? this.d.year + 1 : this.d.year;
    const nextCycle       = this.d.cycle + 1;
    const saveData = {
      cycle:nextCycle, cycleInYear:nextCycleInYear, year:nextYear,
      reputation:this.d.reputation, ringBase:this.d.ringBase,
      funding: this.funding - this.spent,
      upgrades: this.upgrades,
      beamlineTechs: this.d.beamlineTechs,
    };
    saveGame(saveData);
    this.scene.start('ProposalReview', saveData);
  }
}
