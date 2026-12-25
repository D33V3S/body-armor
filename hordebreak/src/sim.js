'use strict';
// HORDEBREAK simulation core. No DOM and no wall clock: the same code runs in the page and headless,
// where scripted players of different temperaments are used to tune pacing.
const HB=(()=>{
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot;
function rng32(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// ---------------------------------------------------------------- tuning
const TUNE={rateBase:3.2,rateLin:.03,rateQuad:.1,hpLin:.9,hpQuad:.45,cap:330,xpA:1,xpB:3.5,xpC:1.25,startInt:.85,treatGap:34,cycle:45,
  bossAt:[180,360,540],bossHp:[1500,4500,10000]};

// ---------------------------------------------------------------- enemies
const ET={
  grunt:{hp:10,spd:33,dmg:8,r:5,xp:1,cost:1},
  runner:{hp:6,spd:60,dmg:6,r:4,xp:1,cost:1.2},
  swarm:{hp:3,spd:50,dmg:4,r:3,xp:1,cost:.45,pack:7},
  brute:{hp:75,spd:23,dmg:16,r:8,xp:6,cost:6,kb:.35},
  spitter:{hp:16,spd:30,dmg:6,r:5,xp:2,cost:3,shoot:true},
  bomber:{hp:12,spd:50,dmg:0,r:5,xp:2,cost:2.4,boom:true},
  gold:{hp:5,spd:30,dmg:0,r:4,xp:5,cost:0,orbit:true},
  goblin:{hp:55,spd:62,dmg:0,r:6,xp:0,cost:0,flee:true,kb:.5},
  boss:{hp:1,spd:30,dmg:22,r:14,xp:0,cost:0,kb:.04,boss:true}};
for(const k in ET)ET[k].id=k;

// ---------------------------------------------------------------- upgrades
// aff: which play habits a thing suits (brawl, mobile, greed, dash, still). The director leans offers toward the player's habits.
const WEAPONS={
  pistol:{name:'SIDEARM',evo:'HAND CANNON',aff:{},desc:['FIRES AT THE NEAREST THREAT','+DAMAGE  ROUNDS PIERCE','FIRES TWO ROUNDS','FASTER  +DAMAGE','+DAMAGE  +PIERCE','THREE EXPLOSIVE ROUNDS'],
    cd:[.5,.5,.48,.42,.4,.36],dmg:[12,16,16,20,25,30],n:[1,1,2,2,2,3],pierce:[0,1,1,1,2,2]},
  shotgun:{name:'BOOMSTICK',evo:'DRAGON BREATH',aff:{brawl:.9},desc:['CLOSE RANGE BLAST THAT SHOVES','+PELLETS','+DAMAGE  FASTER','+PELLETS','+DAMAGE  FASTER','BURNING PELLETS THAT PIERCE'],
    cd:[1.25,1.2,1.1,1,.95,.8],dmg:[7,8,10,11,13,15],n:[5,6,6,8,8,12]},
  smg:{name:'BUZZGUN',evo:'TWIN BUZZ',aff:{mobile:.4},desc:['A STREAM OF LIGHT ROUNDS','+DAMAGE','FASTER','+DAMAGE','FASTER  +DAMAGE','TWO STREAMS AT ONCE'],
    cd:[.125,.115,.1,.095,.082,.075],dmg:[4,5,5,6,7,8]},
  rail:{name:'RAIL LANCE',evo:'CROSS LANCE',aff:{still:.5,brawl:-.4},desc:['A BEAM THROUGH EVERYTHING IN LINE','+DAMAGE','FASTER  WIDER','+DAMAGE','FASTER  +DAMAGE','FIRES FRONT AND BACK'],
    cd:[2.4,2.2,2,1.8,1.6,1.3],dmg:[34,46,58,74,92,115],w:[5,5,6,7,8,10]},
  rocket:{name:'GRENADIER',evo:'CLUSTER BOMB',aff:{still:.3,brawl:-.3},desc:['LOBS A BLAST AT THE THICKEST CROWD','+DAMAGE  +RADIUS','FASTER','+DAMAGE  +RADIUS','FASTER  +DAMAGE','BLASTS SCATTER MORE BLASTS'],
    cd:[2.2,2,1.85,1.7,1.5,1.3],dmg:[28,36,42,54,66,78],rad:[30,33,35,39,43,48]},
  tesla:{name:'ARC COIL',evo:'STORM COIL',aff:{mobile:.2},desc:['LIGHTNING THAT JUMPS BETWEEN TARGETS','+JUMPS','+DAMAGE  FASTER','+JUMPS','+DAMAGE  FASTER','LONG CHAINS THAT STUN'],
    cd:[1.5,1.4,1.3,1.15,1,.8],dmg:[12,15,19,22,27,34],n:[3,4,5,6,7,11]},
  saws:{name:'HALO SAWS',evo:'DOUBLE HALO',aff:{brawl:.9},desc:['BLADES THAT ORBIT YOU','+DAMAGE','A THIRD BLADE','+DAMAGE  WIDER','A FOURTH BLADE','TWO RINGS OF BLADES'],
    dmg:[7,9,10,12,14,16],n:[2,2,3,3,4,7],rad:[30,32,34,38,40,44]},
  mines:{name:'BREADCRUMBS',evo:'GRAVITY MINES',aff:{mobile:1},desc:['DROPS MINES AS YOU MOVE','+DAMAGE  +RADIUS','DROPS MORE OFTEN','+DAMAGE  +RADIUS','DROPS MORE OFTEN','MINES DRAG ENEMIES IN FIRST'],
    gap:[70,66,54,50,42,36],dmg:[26,33,38,48,56,70],rad:[28,31,32,36,38,46]},
  flame:{name:'TORCH',evo:'BLUE TORCH',aff:{brawl:1.1},desc:['SHORT CONE OF FIRE THAT BURNS','+RANGE','+DAMAGE  WIDER','+RANGE','+DAMAGE  WIDER','HUGE WHITE-HOT CONE'],
    dmg:[3,3.5,4.5,5,6.5,9],range:[46,52,54,62,64,80],arc:[.42,.44,.52,.54,.62,.8]},
  sentry:{name:'PAL TURRET',evo:'PAL SQUAD',aff:{still:1},desc:['DEPLOYS A TURRET WHERE YOU STAND','+DAMAGE  LASTS LONGER','DEPLOYS MORE OFTEN','+DAMAGE  FIRES FASTER','DEPLOYS MORE OFTEN','THREE TURRETS, FASTER FIRE'],
    cd:[9,9,7.5,7.5,6,5],dmg:[8,11,11,14,15,19],life:[10,12,12,13,14,16],fcd:[.34,.32,.32,.26,.24,.17]}};
const PASSIVES={
  dmg:{name:'HOLLOW POINTS',desc:'+12% DAMAGE',max:5,aff:{}},
  rate:{name:'HAIR TRIGGER',desc:'+10% FIRE RATE',max:5,aff:{}},
  speed:{name:'STIMS',desc:'+8% MOVE SPEED',max:5,aff:{mobile:.8}},
  magnet:{name:'SCRAP MAGNET',desc:'+35% PICKUP RANGE',max:5,aff:{greed:1}},
  hp:{name:'PLATING',desc:'+20 MAX HEALTH, HEALS 20',max:5,aff:{brawl:.6}},
  regen:{name:'NANITES',desc:'+0.5 HEALTH PER SECOND',max:5,aff:{brawl:.4,still:.3}},
  crit:{name:'LASER SIGHT',desc:'+8% CRITICAL HITS',max:5,aff:{}},
  multi:{name:'TWIN FEED',desc:'+1 PROJECTILE',max:3,aff:{}},
  area:{name:'BIG BORE',desc:'+12% BLAST AND REACH',max:5,aff:{}},
  xp:{name:'BLACK BOX',desc:'+10% XP',max:5,aff:{greed:.6}},
  dash:{name:'AFTERBURNER',desc:'DASH RECHARGES FASTER AND BURNS',max:5,aff:{dash:1.3,mobile:.3}},
  luck:{name:'LUCKY COIN',desc:'RICHER CRATES, MORE GIFTS',max:3,aff:{greed:.5}}};
for(const k in WEAPONS)WEAPONS[k].id=k;for(const k in PASSIVES)PASSIVES[k].id=k;
const SHOP={vigor:{name:'VIGOR',desc:'+10 MAX HEALTH',max:8},power:{name:'POWER',desc:'+4% DAMAGE',max:8},haste:{name:'HASTE',desc:'+3% FIRE RATE',max:8},reach:{name:'REACH',desc:'+10% PICKUP RANGE',max:5},
  greed:{name:'GREED',desc:'+10% COINS',max:8},reroll:{name:'REROLL',desc:'+1 REROLL EACH RUN',max:5},revive:{name:'SECOND WIND',desc:'+1 EXTRA LIFE',max:2},boost:{name:'HEAD START',desc:'BEGIN ONE LEVEL HIGHER',max:3}};
const shopCost=(id,l)=>Math.round((id==='revive'?150:id==='boost'?60:20)*Math.pow(l+1,1.55));
const ARMS=['magnet','nuke','surge','chrono','goblin','meteor','gold'];
const COMBO=[[25,'HEATING UP'],[60,'ON FIRE'],[120,'MELTDOWN'],[220,'CATACLYSM'],[360,'EXTINCTION'],[550,'HORDEBREAKER'],[800,'BEYOND COUNTING']];

// ---------------------------------------------------------------- run state
const GS=32,GN=44,GH=GN*GS/2;
function newRun(o={}){const meta=o.meta||{},sh=meta.shop||{},seed=(o.seed|0)||1;
  const R={seed,threat:clamp(o.threat|0,1,9)||1,rng:rng32(seed),t:0,state:'play',ev:[],en:[],bul:[],ebul:[],drops:[],mines:[],turrets:[],booms:[],later:[],grid:Array.from({length:GN*GN},()=>[]),gx:0,gy:0,eid:1,
    p:{x:0,y:0,hp:100,inv:0,face:0,fx:1,dashT:0,dashCd:0,dx:0,dy:0,moving:false,mineD:0},sh,
    weapons:[],passives:{},st:{},lvl:1,xp:0,xpNext:0,pend:0,offer:null,chest:null,rerolls:1+(sh.reroll||0),lives:1+(sh.revive||0),
    kills:0,coins:0,combo:0,comboT:0,maxCombo:0,comboTier:0,brk:0,brkT:0,chronoT:0,chain:0,chainT:0,grazes:0,bosses:0,boss:null,winT:0,
    nXp:0,dmgDone:0,dmgTaken:0,recentDmg:0,lastHurt:-99,nDash:0,levelTimes:[],
    dir:{int:clamp(meta.skill?.7+.3*(meta.skill-1):TUNE.startInt,.7,1.4),budget:0,adaptT:2,treatT:22,lastCyc:0,lastArm:null,intSum:0,intN:0,bossI:0,eliteT:0},
    prof:Object.assign({brawl:.3,mobile:.5,greed:.5,dash:.2,still:.2},meta.prof||{}),profT:0,pickAge:2,samp:[],sK:0,sP:0,sM:0,treat:null,
    model:{n:Object.assign({},meta.model&&meta.model.n),s:Object.assign({},meta.model&&meta.model.s)},treatLog:[]};
  R.lastChoice=-99;R.nChoice=0;R.xpNext=xpFor(1);addWeapon(R,o.start||'pistol');recalc(R);R.p.hp=R.st.maxHp;
  for(let i=0;i<9;i++){const a=R.rng()*TAU,d=95+i*16;spawn(R,'grunt',Math.cos(a)*d,Math.sin(a)*d*.72)}
  for(let i=0;i<(sh.boost||0);i++)R.pend++;if(R.pend){R.lvl+=R.pend;R.xpNext=xpFor(R.lvl);R.state='levelup';R.offer=makeOffer(R)}
  return R}
const xpFor=l=>Math.floor(TUNE.xpA+l*TUNE.xpB+l*l*TUNE.xpC);
function addWeapon(R,id){R.weapons.push({id,lvl:1,cd:0,a:0,tcd:0})}
function recalc(R){const P=R.passives,g=k=>P[k]||0,sh=R.sh,s=k=>sh[k]||0;
  R.st={dmg:1+.12*g('dmg')+.04*s('power'),rate:1+.1*g('rate')+.03*s('haste'),spd:1+.08*g('speed'),magnet:30*(1+.35*g('magnet')+.1*s('reach')),maxHp:100+20*g('hp')+10*s('vigor'),regen:.5*g('regen'),
    crit:.04+.08*g('crit'),multi:g('multi'),area:1+.12*g('area'),xp:1+.1*g('xp'),dashCd:1-.13*g('dash'),burnDash:g('dash'),luck:g('luck'),coin:1+.1*s('greed')}}
const ev=(R,...a)=>{if(R.ev.length<400)R.ev.push(a)};

// ---------------------------------------------------------------- space
function gridBuild(R){const g=R.grid,p=R.p;for(let i=0;i<g.length;i++)g[i].length=0;R.gx=p.x-GH;R.gy=p.y-GH;
  for(const e of R.en){const cx=Math.floor((e.x-R.gx)/GS),cy=Math.floor((e.y-R.gy)/GS);if(cx>=0&&cy>=0&&cx<GN&&cy<GN)g[cy*GN+cx].push(e)}}
function near(R,x,y,rad,fn){const m=rad+16,x0=Math.max(0,Math.floor((x-m-R.gx)/GS)),x1=Math.min(GN-1,Math.floor((x+m-R.gx)/GS)),y0=Math.max(0,Math.floor((y-m-R.gy)/GS)),y1=Math.min(GN-1,Math.floor((y+m-R.gy)/GS));
  for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){const c=R.grid[cy*GN+cx];for(let i=0;i<c.length;i++){const e=c[i];if(e.dead)continue;const dx=e.x-x,dy=e.y-y,rr=rad+e.r;if(dx*dx+dy*dy<=rr*rr)fn(e,dx,dy)}}}
function countNear(R,x,y,rad){let n=0;near(R,x,y,rad,()=>{n++});return n}
function nearest(R,x,y,maxR,skip){let b=null,bd=maxR*maxR;for(const e of R.en){if(e.dead||e===skip)continue;const dx=e.x-x,dy=e.y-y,d=dx*dx+dy*dy;if(d<bd){bd=d;b=e}}return b}

// ---------------------------------------------------------------- damage
function hit(R,e,dmg,kx,ky,raw,quiet){if(e.dead)return;let crit=false;if(!raw){crit=!quiet&&R.rng()<R.st.crit;dmg*=R.st.dmg*(crit?2:1)}
  e.hp-=dmg;if(quiet){R.dmgDone+=dmg;if(e.hp<=0)kill(R,e);return}e.flash=.09;if(kx||ky){const k=e.T.kb==null?1:e.T.kb;e.kx+=kx*k;e.ky+=ky*k}R.dmgDone+=dmg;ev(R,'hit',e.x,e.y,dmg,crit,raw);
  if(e.T.flee&&R.rng()<.07)drop(R,e.x,e.y,'coin',1);if(e.hp<=0)kill(R,e)}
function ignite(e,dps,t){e.burnT=Math.max(e.burnT,t);e.burnD=Math.max(e.burnD,dps)}
function explode(R,x,y,rad,dmg,hurtP,raw){near(R,x,y,rad,(e,dx,dy)=>{const d=hyp(dx,dy)||1;hit(R,e,dmg,dx/d*90,dy/d*90,raw)});
  if(hurtP){const p=R.p;if(hyp(p.x-x,p.y-y)<rad+4)hurt(R,hurtP)}ev(R,'boom',x,y,rad)}
function shock(R,rad,dmg){const p=R.p;near(R,p.x,p.y,rad,(e,dx,dy)=>{const d=hyp(dx,dy)||1;hit(R,e,dmg,dx/d*220,dy/d*220,true)});for(const b of R.ebul)if(hyp(b.x-p.x,b.y-p.y)<rad)b.life=0;ev(R,'shock',p.x,p.y,rad)}
function kill(R,e){if(e.dead)return;e.dead=true;const T=e.T,p=R.p;R.kills++;R.sK++;R.combo++;R.comboT=2.6;if(R.combo>R.maxCombo)R.maxCombo=R.combo;
  const tier=COMBO[R.comboTier];if(tier&&R.combo>=tier[0]){R.comboTier++;ev(R,'combo',tier[1],R.comboTier)}
  if(R.brkT<=0)R.brk=Math.min(1,R.brk+(.011+Math.min(R.combo,300)*.00004)/(1+R.t/260));
  ev(R,'die',e.x,e.y,T.id,e.elite?2:T.boss?3:e.r>6?1:0);
  if(T.boom||e.fuse>0)R.booms.push({x:e.x,y:e.y,r:36*(e.elite?1.4:1),dmg:34+R.t*.12,t:.07,hp:e.fuse>0&&e.fuse<=.02?14+R.t*.02:0});
  if(T.boss){R.bosses++;R.boss=null;for(let i=0;i<26;i++)drop(R,e.x,e.y,'xp',i<6?25:5,70);for(let i=0;i<10;i++)drop(R,e.x,e.y,'coin',1,60);drop(R,e.x,e.y,'heart',1,20);drop(R,e.x,e.y,'chest',3,0);
    ev(R,'bossdie',e.x,e.y);R.chronoT=Math.max(R.chronoT,2.2);if(R.bosses>=TUNE.bossAt.length)R.winT=3.2;return}
  if(T.flee){for(let i=0;i<5;i++)drop(R,e.x,e.y,'xp',25,55);for(let i=0;i<8;i++)drop(R,e.x,e.y,'coin',1,55);if(R.treat&&R.treat.arm==='goblin')R.treat.got=1,R.treat.lat=R.t-R.treat.t0;ev(R,'jackpot',e.x,e.y);return}
  if(T.id==='gold'&&R.treat&&R.treat.arm==='gold')R.treat.got++;
  if(e.elite){drop(R,e.x,e.y,'chest',1,0);for(let i=0;i<6;i++)drop(R,e.x,e.y,'xp',5,40);return}
  if(T.xp)drop(R,e.x,e.y,'xp',T.xp>=5?5:T.xp,T.xp>1?14:6);if(T.xp>5)drop(R,e.x,e.y,'xp',1,14);
  const r=R.rng(),hpf=p.hp/R.st.maxHp,L=1+R.st.luck*.25;
  if(r<.009*L)drop(R,e.x,e.y,'coin',1,10);else if(r<.009*L+(hpf<.35?.022:hpf<.7?.006:.0015))drop(R,e.x,e.y,'heart',1,8);else if(r>.9992-.0004*R.st.luck)drop(R,e.x,e.y,R.rng()<.6?'magnet':'nuke',1,0)}
function hurt(R,dmg){const p=R.p;if(p.inv>0||R.state!=='play')return;if(R.brkT>0)dmg*=.5;dmg=Math.min(dmg,R.st.maxHp*.34);p.hp-=dmg;R.dmgTaken+=dmg;R.recentDmg+=dmg;R.lastHurt=R.t;p.inv=.65;ev(R,'hurt',dmg);endCombo(R);
  if(p.hp<=0){if(R.lives>0){R.lives--;p.hp=R.st.maxHp*.35;p.inv=2.2;R.chronoT=Math.max(R.chronoT,2.6);shock(R,120,60+R.t*.3);ev(R,'clutch')}else{p.hp=0;R.state='dead';ev(R,'dead')}}}

function endCombo(R){if(R.combo>=25){const c=Math.min(12,Math.floor(R.combo/50)+1);R.coins+=c;ev(R,'bank',R.combo,c)}R.combo=0;R.comboTier=0}
// ---------------------------------------------------------------- drops
function drop(R,x,y,k,v,sc){const a=R.rng()*TAU,s=(sc||0)*(.4+R.rng()*.8);
  if(k==='xp'&&R.nXp>420){const d=R.drops[(R.rng()*R.drops.length)|0];if(d&&d.k==='xp'){d.v+=v;return}}
  if(k==='xp')R.nXp++;const d={x,y,k,v,t:0,vx:Math.cos(a)*s,vy:Math.sin(a)*s,pull:false,life:k==='xp'||k==='coin'||k==='chest'?1e9:k==='heart'?40:26};R.drops.push(d);return d}
function gainXp(R,v){R.xp+=v*R.st.xp*(1+Math.min(R.combo,200)/250);while(R.xp>=R.xpNext){R.xp-=R.xpNext;R.lvl++;R.xpNext=xpFor(R.lvl);R.pend++;R.levelTimes.push(R.t)}}
function collect(R,d){const p=R.p,tr=R.treat;
  switch(d.k){
    case'xp':gainXp(R,d.v);R.chain=R.chainT>0?R.chain+1:1;R.chainT=.5;R.sP++;R.pickAge+=(Math.min(d.t,8)-R.pickAge)*.03;if(d.met&&tr&&tr.arm==='meteor')tr.got++;ev(R,'xp',d.v,R.chain);break;
    case'coin':R.coins+=d.v*R.st.coin;ev(R,'coin');break;
    case'heart':p.hp=Math.min(R.st.maxHp,p.hp+25);ev(R,'heal');break;
    case'magnet':for(const o of R.drops)if(o.k==='xp'||o.k==='coin')o.pull=true;ev(R,'magnet');break;
    case'nuke':for(const e of R.en){if(e.dead)continue;if(hyp(e.x-p.x,e.y-p.y)<270){if(e.T.boss)hit(R,e,e.mhp*.12,0,0,true);else hit(R,e,1e6,0,0,true)}}R.ebul.length=0;ev(R,'nuke');break;
    case'surge':R.brk=1;ev(R,'charged');break;
    case'chrono':R.chronoT=7.5;ev(R,'chrono');break;
    case'chest':openChest(R,d.v);break}
  if(d.treat&&tr&&tr.arm===d.k&&!tr.got){tr.got=1;tr.lat=R.t-tr.t0}}

// ---------------------------------------------------------------- level-ups and crates
function pool(R,ownedOnly){const out=[],pr=R.prof,w8=aff=>{let s=0;for(const k in aff)s+=aff[k]*(pr[k]-.35);return clamp(1+2*s,.3,3)};
  const nW=R.weapons.length,nP=Object.keys(R.passives).length;
  for(const id in WEAPONS){const own=R.weapons.find(w=>w.id===id);if(own){if(own.lvl<6)out.push({kind:'w',id,lvl:own.lvl+1,wt:(own.lvl===5?2:1.35)*w8(WEAPONS[id].aff)})}else if(nW<5&&!ownedOnly)out.push({kind:'w',id,lvl:1,wt:(R.lvl<=4?2.2:1)*w8(WEAPONS[id].aff)})}
  for(const id in PASSIVES){const l=R.passives[id]||0;if(l>0){if(l<PASSIVES[id].max)out.push({kind:'p',id,lvl:l+1,wt:1.1*w8(PASSIVES[id].aff)})}else if(nP<6&&!ownedOnly)out.push({kind:'p',id,lvl:1,wt:.9*w8(PASSIVES[id].aff)})}
  return out}
function draw(R,list,n){const out=[];list=list.slice();while(out.length<n&&list.length){let tot=0;for(const o of list)tot+=o.wt;let r=R.rng()*tot,i=0;for(;i<list.length-1;i++){r-=list[i].wt;if(r<=0)break}out.push(list.splice(i,1)[0])}return out}
function makeOffer(R){const o=draw(R,pool(R),3);while(o.length<3)o.push(o.length?{kind:'coin',id:'coin',lvl:0}:{kind:'heal',id:'heal',lvl:0});return o}
function applyUp(R,o){if(o.kind==='w'){const w=R.weapons.find(w=>w.id===o.id);if(w)w.lvl=Math.max(w.lvl,o.lvl);else addWeapon(R,o.id)}
  else if(o.kind==='p'){R.passives[o.id]=o.lvl;recalc(R);if(o.id==='hp')R.p.hp=Math.min(R.st.maxHp,R.p.hp+20)}
  else if(o.kind==='heal')R.p.hp=Math.min(R.st.maxHp,R.p.hp+40);else R.coins+=6}
function openChest(R,tier){const r=R.rng(),L=R.st.luck,n=tier>=3?5:r<.05+.03*L?5:r<.3+.08*L?3:1,items=[];
  for(let i=0;i<n;i++){const o=draw(R,pool(R,true),1)[0];if(o){applyUp(R,o);items.push(o)}else{R.coins+=3;items.push({kind:'coin',id:'coin',lvl:0})}}
  const c=Math.round((3+R.rng()*5)*(tier>=3?4:1));R.coins+=c;R.chest={items,coins:c};R.state='chest';ev(R,'chest',n)}

// ---------------------------------------------------------------- weapons
function shot(R,x,y,a,spd,dmg,life,o){const b={x,y,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,dmg,life,r:2,pierce:0,kb:.12,hits:null,boom:0,burn:0,k:0};if(o)Object.assign(b,o);R.bul.push(b);return b}
const FIRE={
  pistol(R,w,W,L){const p=R.p,e=nearest(R,p.x,p.y,210);if(!e)return 0;const a=Math.atan2(e.y-p.y,e.x-p.x),n=W.n[L]+R.st.multi;
    for(let i=0;i<n;i++)shot(R,p.x,p.y,a+(i-(n-1)/2)*.13,270,W.dmg[L],.85,{pierce:W.pierce[L],boom:L===5?18*R.st.area:0,k:0});ev(R,'fire','pistol',a);return W.cd[L]},
  shotgun(R,w,W,L){const p=R.p,e=nearest(R,p.x,p.y,115);if(!e)return 0;const a=Math.atan2(e.y-p.y,e.x-p.x),n=W.n[L]+R.st.multi*2;
    for(let i=0;i<n;i++)shot(R,p.x,p.y,a+(R.rng()-.5)*.62,200+R.rng()*70,W.dmg[L],(.36+R.rng()*.1)*(L===5?1.35:1),{kb:.55,pierce:L===5?2:0,burn:L===5?10:0,k:1});ev(R,'fire','shotgun',a);return W.cd[L]},
  smg(R,w,W,L){const p=R.p,e=nearest(R,p.x,p.y,175);if(!e)return 0;const a=Math.atan2(e.y-p.y,e.x-p.x);shot(R,p.x,p.y,a+(R.rng()-.5)*.2,300,W.dmg[L],.6,{k:2});
    if(L===5||R.st.multi&&R.rng()<R.st.multi*.3){const o=nearest(R,p.x,p.y,175,e)||e;shot(R,p.x,p.y,Math.atan2(o.y-p.y,o.x-p.x)+(R.rng()-.5)*.2,300,W.dmg[L],.6,{k:2})}ev(R,'fire','smg',a);return W.cd[L]},
  rail(R,w,W,L){const p=R.p;let best=null,bn=0;for(let i=0;i<10;i++){const e=R.en[(R.rng()*R.en.length)|0];if(!e||e.dead)continue;const dx=e.x-p.x,dy=e.y-p.y,d=hyp(dx,dy);if(d>230||d<1)continue;
      const ux=dx/d,uy=dy/d;let n=0;for(const o of R.en){const ox=o.x-p.x,oy=o.y-p.y,pr=ox*ux+oy*uy;if(pr>0&&pr<300&&Math.abs(ox*uy-oy*ux)<12)n++}if(n>bn){bn=n;best=[ux,uy]}}
    if(!best)return 0;const wd=W.w[L]*R.st.area;for(const s of L===5?[1,-1]:[1]){const ux=best[0]*s,uy=best[1]*s;for(const o of R.en){if(o.dead)continue;const ox=o.x-p.x,oy=o.y-p.y,pr=ox*ux+oy*uy;if(pr>0&&pr<320&&Math.abs(ox*uy-oy*ux)<wd+o.r)hit(R,o,W.dmg[L],ux*60,uy*60)}
      ev(R,'rail',p.x,p.y,Math.atan2(uy,ux),wd)}return W.cd[L]},
  rocket(R,w,W,L){const p=R.p;let best=null,bn=-1;for(let i=0;i<7;i++){const e=R.en[(R.rng()*R.en.length)|0];if(!e||e.dead)continue;const d=hyp(e.x-p.x,e.y-p.y);if(d>200)continue;const n=countNear(R,e.x,e.y,30);if(n>bn){bn=n;best=e}}
    if(!best)return 0;const n=1+R.st.multi;for(let i=0;i<n;i++){const tx=best.x+(i?(R.rng()-.5)*50:0),ty=best.y+(i?(R.rng()-.5)*50:0),a=Math.atan2(ty-p.y,tx-p.x);shot(R,p.x,p.y,a,185,W.dmg[L],3,{boom:W.rad[L]*R.st.area,tx,ty,r:3,cluster:L===5,k:3})}ev(R,'fire','rocket',0);return W.cd[L]},
  tesla(R,w,W,L){const p=R.p;let e=nearest(R,p.x,p.y,135);if(!e)return 0;const pts=[p.x,p.y],seen=new Set();let x=p.x,y=p.y;
    for(let j=0,n=W.n[L]+R.st.multi*2;j<n&&e;j++){seen.add(e);pts.push(e.x,e.y);x=e.x;y=e.y;const t=e;let nb=null,bd=1e9;near(R,x,y,66*R.st.area,(o,dx,dy)=>{if(seen.has(o))return;const d=dx*dx+dy*dy;if(d<bd){bd=d;nb=o}});
      if(L===5)t.slowT=Math.max(t.slowT,.7);hit(R,t,W.dmg[L],0,0);e=nb}
    ev(R,'zap',pts);return W.cd[L]}};
function weapons(R,dt){const p=R.p,rate=R.st.rate*(R.brkT>0?1.8:1);
  for(const w of R.weapons){const W=WEAPONS[w.id],L=w.lvl-1;
    if(FIRE[w.id]){w.cd-=dt*rate;if(w.cd<=0){const c=FIRE[w.id](R,w,W,L);w.cd=c?w.cd+c:.12}continue}
    if(w.id==='saws'){w.a+=dt*3.3*Math.sqrt(rate);const n=W.n[L]+R.st.multi,inner=L===5?Math.ceil(n/2):n;w.pos=[];
      for(let i=0;i<n;i++){const ring=i<inner?0:1,cnt=ring?n-inner:inner,idx=ring?i-inner:i,rad=(ring?W.rad[L]+22:L===5?W.rad[L]-12:W.rad[L])*R.st.area,a=(ring?-w.a*.8:w.a)+idx/cnt*TAU,sx=p.x+Math.cos(a)*rad,sy=p.y+Math.sin(a)*rad;w.pos.push(sx,sy);
        near(R,sx,sy,6,(e,dx,dy)=>{if(e.sawT>0)return;e.sawT=.3;const d=hyp(e.x-p.x,e.y-p.y)||1;hit(R,e,W.dmg[L],(e.x-p.x)/d*70,(e.y-p.y)/d*70)})}}
    else if(w.id==='mines'){if(p.mineD>=W.gap[L]/(1+R.st.multi*.25)){p.mineD=0;if(R.mines.length>=16)R.mines.shift();R.mines.push({x:p.x,y:p.y,t:0,fuse:0,dmg:W.dmg[L],rad:W.rad[L]*R.st.area,pull:L===5});ev(R,'mine')}}
    else if(w.id==='flame'){const rng=W.range[L]*R.st.area,e=nearest(R,p.x,p.y,rng*1.25);w.on=!!e;if(e){const ta=Math.atan2(e.y-p.y,e.x-p.x);let da=ta-w.a;da=Math.atan2(Math.sin(da),Math.cos(da));w.a+=da*Math.min(1,dt*9);w.rng=rng;w.arc=W.arc[L];
        w.cd-=dt*rate;if(w.cd<=0){w.cd+=.1;near(R,p.x,p.y,rng,(o,dx,dy)=>{let d=Math.atan2(dy,dx)-w.a;d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(d)<W.arc[L]||dx*dx+dy*dy<144){hit(R,o,W.dmg[L],dx*.4,dy*.4);ignite(o,5+L*2.5,1.6)}})}}}
    else if(w.id==='sentry'){w.cd-=dt*rate;if(w.cd<=0){w.cd+=W.cd[L];const max=L===5?3:2;if(R.turrets.length>=max)R.turrets.shift();R.turrets.push({x:p.x,y:p.y,t:W.life[L],cd:.3,a:0,dmg:W.dmg[L],fcd:W.fcd[L],L});ev(R,'deploy',p.x,p.y)}}}
  for(let i=R.turrets.length-1;i>=0;i--){const t=R.turrets[i];t.t-=dt;if(t.t<=0){R.turrets.splice(i,1);continue}t.cd-=dt*rate;if(t.cd<=0){const e=nearest(R,t.x,t.y,150);if(e){t.a=Math.atan2(e.y-t.y,e.x-t.x);shot(R,t.x,t.y,t.a,280,t.dmg,.6,{k:2,pierce:t.L===5?1:0});t.cd=t.fcd;ev(R,'fire','turret',t.a)}else t.cd=.15}}
  for(let i=R.mines.length-1;i>=0;i--){const m=R.mines[i];m.t+=dt;if(m.fuse>0){m.fuse-=dt;if(m.pull)near(R,m.x,m.y,70,(e,dx,dy)=>{e.kx-=dx*4*dt*20;e.ky-=dy*4*dt*20});if(m.fuse<=0){explode(R,m.x,m.y,m.rad,m.dmg);R.mines.splice(i,1)}}
    else if(m.t>.4&&countNear(R,m.x,m.y,11)>0)m.fuse=m.pull?.4:.05;else if(m.t>24)R.mines.splice(i,1)}}

// ---------------------------------------------------------------- spawning and the director
const hpMul=t=>{const m=t/60;return 1+m*TUNE.hpLin+m*m*TUNE.hpQuad};
function spawn(R,id,x,y,o){const T=ET[id],th=1+.3*(R.threat-1),m=hpMul(R.t)*(.6+.4*R.dir.int)*th,e={T,x,y,hp:T.hp*m,mhp:T.hp*m,spd:T.spd*(.9+R.rng()*.2)*(1+Math.min(.3,R.t/1800)),r:T.r,dmg:T.dmg*(1+R.t/200)*(1+.15*(R.threat-1)),kx:0,ky:0,flash:0,slowT:0,burnT:0,burnD:0,burnA:0,sawT:0,cd:1+R.rng()*2,fuse:0,elite:false,dead:false,id:R.eid++,an:R.rng()*9,st:0,tm:0};
  if(o)Object.assign(e,o);if(e.elite){e.hp=e.mhp=T.hp*m*7+60;e.r=T.r+3;e.dmg*=1.4}R.en.push(e);return e}
// R.port: the view is taller than wide (a phone held upright), so the spawn ring is turned to match
function ringPos(R,rad,a){const p=R.p;a=a==null?R.rng()*TAU:a;return[p.x+Math.cos(a)*rad*(R.port?.72:1),p.y+Math.sin(a)*rad*(R.port?1:.72)]}
function pickType(R){const t=R.t,r=R.rng(),tb=[['grunt',1]];if(t>25)tb.push(['runner',.5+t/400]);if(t>50)tb.push(['swarm',.3]);if(t>80)tb.push(['brute',.12+t/2500]);if(t>110)tb.push(['bomber',.2]);if(t>140)tb.push(['spitter',.2+t/3000]);
  let tot=0;for(const x of tb)tot+=x[1];let v=r*tot;for(const x of tb){v-=x[1];if(v<=0)return x[0]}return'grunt'}
function chooseArm(R){const M=R.model;let N=0;for(const a of ARMS)N+=M.n[a]||0;let best=null,bs=-1;
  for(const a of ARMS){if(a===R.dir.lastArm)continue;const n=(M.n[a]||0)+2,mean=((M.s[a]||0)+1.1)/n,sc=mean+.55*Math.sqrt(Math.log(N+8)/n)+R.rng()*.08;if(sc>bs){bs=sc;best=a}}return best}
function engNow(R,n){let s=0,c=0;for(let i=Math.max(0,R.samp.length-n);i<R.samp.length;i++){s+=R.samp[i];c++}return c?s/c:0}
function startTreat(R,arm){const p=R.p;R.dir.lastArm=arm;R.treat={arm,t0:R.t,before:engNow(R,10),got:0,total:1,lat:0,done:false};ev(R,'treat',arm);
  if(arm==='goblin'){const[x,y]=ringPos(R,150),hp=70*Math.sqrt(hpMul(R.t));spawn(R,'goblin',x,y,{tm:18,hp,mhp:hp,spd:55})}
  else if(arm==='gold'){R.treat.total=26;const a0=R.rng()*TAU;for(let i=0;i<26;i++){const[x,y]=ringPos(R,185+R.rng()*45,a0+(R.rng()-.5)*1.1);spawn(R,'gold',x,y,{tm:13,cx:R.rng()<.5?1:-1})}}
  else if(arm==='meteor'){R.treat.total=36;for(let i=0;i<36;i++)R.later.push({t:R.t+.2+i*.05,f:()=>{const a=R.rng()*TAU,d=40+R.rng()*130,dd=drop(R,p.x+Math.cos(a)*d,p.y+Math.sin(a)*d*.75,'xp',3,0);if(dd){dd.met=true;dd.life=13;ev(R,'meteor',dd.x,dd.y)}}})}
  else{const[x,y]=ringPos(R,70+R.rng()*40),d=drop(R,x,y,arm,1,0);d.treat=true;d.life=16}}
function endTreat(R){const tr=R.treat,after=engNow(R,10),ratio=after/(tr.before+.05),eng=clamp((ratio-.7)/.9,0,1);let r;
  if(tr.arm==='meteor'||tr.arm==='gold')r=.75*clamp(tr.got/tr.total,0,1)+.25*eng;else r=(tr.got?.5+.5*clamp(1-tr.lat/14,0,1):0)*.7+.3*eng;
  R.model.n[tr.arm]=(R.model.n[tr.arm]||0)+1;R.model.s[tr.arm]=(R.model.s[tr.arm]||0)+r;R.treatLog.push([tr.arm,+r.toFixed(2)]);R.treat=null}
function director(R,dt){const D=R.dir,p=R.p,t=R.t,cyc=t%TUNE.cycle;
  // tension and release: a slow build, a short surge with something worth killing, then a breather
  const wave=cyc<30?.65+cyc/30*.75:cyc<38?1.75:.3;
  if(D.lastCyc<30&&cyc>=30&&t>25){ev(R,'surge');const a=R.rng()*TAU;if(!R.boss){const[x,y]=ringPos(R,300,a);spawn(R,t>200&&R.rng()<.5?'brute':'grunt',x,y,{elite:true})}
    const n=Math.min(40,8+t/14)|0;for(let i=0;i<n;i++){const[x,y]=ringPos(R,290+R.rng()*50,a+(R.rng()-.5)*.9);if(R.en.length<TUNE.cap)spawn(R,t>60&&R.rng()<.5?'runner':'grunt',x,y)}}
  D.lastCyc=cyc;
  const m=t/60,rate=(TUNE.rateBase+t*TUNE.rateLin+m*m*TUNE.rateQuad)*D.int*wave*(R.boss?.8:1)*(1+.2*(R.threat-1));D.budget+=rate*dt;
  let guard=0;while(D.budget>0&&R.en.length<TUNE.cap&&guard++<40){const id=pickType(R),T=ET[id],n=T.pack||1,a=R.rng()*TAU;D.budget-=T.cost*n;
    for(let i=0;i<n;i++){const[x,y]=ringPos(R,300+R.rng()*30,a+(R.rng()-.5)*.25);spawn(R,id,x,y)}}
  if(R.en.length>=TUNE.cap)D.budget=Math.min(D.budget,0);
  if(D.bossI<TUNE.bossAt.length&&t>=TUNE.bossAt[D.bossI]&&!R.boss){const[x,y]=ringPos(R,290),hp=TUNE.bossHp[D.bossI]*(.8+.2*Math.min(D.int,3))*(1+.3*(R.threat-1));R.boss=spawn(R,'boss',x,y,{hp,mhp:hp,tier:D.bossI,st:0,tm:4,dmg:18+D.bossI*6,r:14+D.bossI*2});D.bossI++;ev(R,'boss',D.bossI)}
  // keep the player at the edge of their ability: ease off when they are being hurt, push when they are untouched
  D.adaptT-=dt;if(D.adaptT<=0){D.adaptT=2;const hpf=p.hp/R.st.maxHp,df=R.recentDmg/R.st.maxHp;R.recentDmg*=.78;
    if(df>.2||hpf<.3)D.int*=.94;else if(t-R.lastHurt>9&&hpf>.55)D.int*=1.035;else if(t-R.lastHurt>5)D.int*=1.01;D.peak=Math.max(D.peak||0,D.int);D.int=clamp(D.int,Math.max(.45,D.peak*.4),5);D.intSum+=D.int;D.intN++}
  // gifts: which kind arrives is chosen by a bandit that keeps score of what this player actually goes for
  D.treatT-=dt;if(R.treat&&!R.treat.done&&t-R.treat.t0>=(R.treat.arm==='goblin'?17:13))endTreat(R);
  if(D.treatT<=0&&!R.treat&&!R.boss&&R.state==='play'){startTreat(R,chooseArm(R));D.treatT=TUNE.treatGap*(1-.08*R.st.luck)*(.8+R.rng()*.4)}}
function profile(R,dt){const p=R.p,pr=R.prof;R.sM+=p.moving?dt:0;R.profT+=dt;if(R.profT<1)return;R.profT-=1;const k=.04;
  pr.brawl+=(clamp(countNear(R,p.x,p.y,46)/7,0,1)-pr.brawl)*k;pr.mobile+=(R.sM-pr.mobile)*k;pr.still+=((R.sM<.25?1:0)-pr.still)*k;pr.greed+=(clamp(1-R.pickAge/5,0,1)-pr.greed)*k;pr.dash+=(clamp(R.nDash/(R.t/60+.5)/9,0,1)-pr.dash)*k;
  R.samp.push(R.sK*.5+R.sP*.25+R.sM*2);if(R.samp.length>40)R.samp.shift();R.sK=R.sP=R.sM=0}

// ---------------------------------------------------------------- enemies
function bossAI(R,e,dt,dx,dy,d){e.tm-=dt;const p=R.p,tier=e.tier;
  if(e.st===0){if(e.tm<=0){e.st=1;e.tm=.75;e.cx=dx/d;e.cy=dy/d;ev(R,'warn',e.x,e.y,Math.atan2(dy,dx))}return 1}
  if(e.st===1){if(e.tm<=0){e.st=2;e.tm=.6}return 0}
  if(e.st===2){e.x+=e.cx*270*dt;e.y+=e.cy*270*dt;if(e.tm<=0){e.st=0;e.tm=3.4-tier*.5;const n=12+tier*6,a0=R.rng()*TAU;for(let i=0;i<n;i++){const a=a0+i/n*TAU;R.ebul.push({x:e.x,y:e.y,vx:Math.cos(a)*(62+tier*8),vy:Math.sin(a)*(62+tier*8),life:5,gz:false})}ev(R,'burst',e.x,e.y);
      if(tier>0)for(let i=0;i<5+tier*3;i++){const[x,y]=ringPos(R,300);if(R.en.length<TUNE.cap)spawn(R,'runner',x,y)}}return 0}
  return 1}
function enemies(R,dt){const p=R.p,slow=R.chronoT>0?.3:1,edt=dt*slow;let nXp=0;
  for(const e of R.en){if(e.dead)continue;const T=e.T;let dx=p.x-e.x,dy=p.y-e.y,d=hyp(dx,dy)||1,ux=dx/d,uy=dy/d,sp=e.spd*(e.slowT>0?.35:1);e.slowT-=edt;e.sawT-=edt;e.flash-=dt;e.an+=edt*(4+sp*.08);
    if(T.boss){sp*=bossAI(R,e,edt,dx,dy,d)}
    else if(d>430){if(T.flee||T.orbit){e.dead=true;continue}const[x,y]=ringPos(R,300);e.x=x;e.y=y;continue}
    if(T.orbit){e.tm-=edt;if(e.tm<=0){e.dead=true;continue}const tx=-uy*e.cx,ty=ux*e.cx,k=d<60?-1:.15;ux=tx*.9+ux*k;uy=ty*.9+uy*k}
    if(T.flee){e.tm-=edt;if(e.tm<=0){e.dead=true;ev(R,'escaped');continue}const w=Math.sin(e.an*.35)*.9;ux=-(ux*Math.cos(w)-uy*Math.sin(w));uy=-(dx/d*Math.sin(w)+uy*Math.cos(w));if(d>170)sp*=.25}
    if(T.shoot){if(d<120)sp*=d<85?-.6:0;e.cd-=edt;if(e.cd<=0&&d<190){e.cd=2.7;R.ebul.push({x:e.x,y:e.y,vx:ux*72,vy:uy*72,life:4,gz:false});ev(R,'spit',e.x,e.y)}}
    if(T.boom&&d<24&&e.fuse<=0)e.fuse=.5;
    if(e.fuse>0){e.fuse-=edt;sp*=.25;e.flash=.05;if(e.fuse<=0){e.fuse=.01;kill(R,e);continue}}
    let sx=0,sy=0;near(R,e.x,e.y,e.r,(o,ox,oy)=>{if(o===e)return;const dd=hyp(ox,oy)||.01,push=e.r+o.r-dd;if(push>0){sx-=ox/dd*push;sy-=oy/dd*push}});
    e.x+=(ux*sp+e.kx)*edt+sx*.22;e.y+=(uy*sp+e.ky)*edt+sy*.22;const dk=Math.pow(.004,edt);e.kx*=dk;e.ky*=dk;
    if(e.burnT>0){e.burnT-=edt;e.burnA+=edt;if(e.burnA>=.3){e.burnA=0;hit(R,e,e.burnD*.3,0,0,false,true)}}
    if(e.dmg>0&&d<e.r+5)hurt(R,e.dmg)}
  // enemy shots: dodge them, or brush past them for a bonus
  for(let i=R.ebul.length-1;i>=0;i--){const b=R.ebul[i];b.x+=b.vx*edt;b.y+=b.vy*edt;b.life-=edt;const d=hyp(b.x-p.x,b.y-p.y);
    if(d<6&&p.inv<=0){hurt(R,9+R.t/50);b.life=0}else if(d<17&&!b.gz&&p.inv<=0){b.gz=true;R.grazes++;gainXp(R,1);if(R.brkT<=0)R.brk=Math.min(1,R.brk+.012);ev(R,'graze',b.x,b.y)}
    if(b.life<=0){R.ebul[i]=R.ebul[R.ebul.length-1];R.ebul.pop()}}
  let w=0;for(let i=0;i<R.en.length;i++){const e=R.en[i];if(!e.dead)R.en[w++]=e}R.en.length=w}
function bullets(R,dt){for(let i=R.bul.length-1;i>=0;i--){const b=R.bul[i];b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;let dead=b.life<=0;
    if(!dead&&b.tx!=null&&(b.tx-b.x)*b.vx+(b.ty-b.y)*b.vy<=0)dead=true;
    if(!dead)near(R,b.x,b.y,b.r,e=>{if(dead||(b.hits&&b.hits.includes(e.id)))return;if(b.boom){dead=true;return}hit(R,e,b.dmg,b.vx*b.kb,b.vy*b.kb);if(b.burn)ignite(e,b.burn,1.5);if(b.pierce>0){b.pierce--;(b.hits||(b.hits=[])).push(e.id)}else dead=true});
    if(dead){if(b.boom){explode(R,b.x,b.y,b.boom,b.dmg);if(b.cluster)for(let k=0;k<4;k++){const a=R.rng()*TAU,r=b.boom*.9;R.booms.push({x:b.x+Math.cos(a)*r,y:b.y+Math.sin(a)*r,r:b.boom*.6,dmg:b.dmg*.5,t:.12+k*.06,hp:0,own:true})}}
      R.bul[i]=R.bul[R.bul.length-1];R.bul.pop()}}}
function dropsUpd(R,dt){const p=R.p,mag=R.st.magnet*(R.brkT>0?3:1),dk=Math.pow(.02,dt);let n=0;
  for(let i=R.drops.length-1;i>=0;i--){const d=R.drops[i];d.t+=dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.vx*=dk;d.vy*=dk;const dx=p.x-d.x,dy=p.y-d.y,dist=hyp(dx,dy)||1,small=d.k==='xp'||d.k==='coin'||d.k==='heart';
    if(small&&(d.pull||dist<mag)&&d.t>.25){const s=Math.min(520,150+d.t*260)*(d.pull?1.3:1);d.x+=dx/dist*s*dt;d.y+=dy/dist*s*dt}
    if(dist<(small?9:13)&&d.t>.2){collect(R,d);d.life=-1}
    if(d.life<0||d.t>d.life){R.drops[i]=R.drops[R.drops.length-1];R.drops.pop()}else if(d.k==='xp')n++}R.nXp=n}

// ---------------------------------------------------------------- one tick
// inp: {mx,my,dash,brk,pick,reroll}. dash, brk, pick and reroll are single presses.
function step(R,dt,inp){inp=inp||{};
  if(R.state==='levelup'){if(inp.reroll&&R.rerolls>0){R.rerolls--;R.offer=makeOffer(R);ev(R,'reroll')}else if(inp.pick!=null&&R.offer[inp.pick]){const o=R.offer[inp.pick];applyUp(R,o);R.pend--;ev(R,'picked',o.kind,o.id,o.lvl);
      if(R.pend>0)R.offer=makeOffer(R);else{R.offer=null;R.state='play';R.p.inv=Math.max(R.p.inv,1);gridBuild(R);shock(R,75,12+R.t*.1)}}return}
  if(R.state==='chest'){if(inp.pick!=null){R.state='play';R.chest=null;R.p.inv=Math.max(R.p.inv,.8)}return}
  if(R.state!=='play')return;
  const p=R.p,st=R.st;R.t+=dt;
  let mx=inp.mx||0,my=inp.my||0;const ml=hyp(mx,my);if(ml>1){mx/=ml;my/=ml}p.moving=ml>.15;
  if(p.moving){p.face=Math.atan2(my,mx);if(Math.abs(mx)>.15)p.fx=mx>0?1:-1}
  if(inp.dash&&p.dashCd<=0){const a=p.face;p.dashT=.17;p.dx=Math.cos(a)*320;p.dy=Math.sin(a)*320;p.dashCd=2.1*st.dashCd;p.inv=Math.max(p.inv,.34);R.nDash++;ev(R,'dash')}
  if(inp.brk&&R.brk>=1&&R.brkT<=0){R.brk=0;R.brkT=7;p.inv=Math.max(p.inv,1);gridBuild(R);shock(R,125,70+R.t*.5);ev(R,'break')}
  const ox=p.x,oy=p.y;
  if(p.dashT>0){p.dashT-=dt;p.x+=p.dx*dt;p.y+=p.dy*dt}else{const sp=78*st.spd*(R.brkT>0?1.25:1);p.x+=mx*sp*dt;p.y+=my*sp*dt}
  p.mineD+=hyp(p.x-ox,p.y-oy);p.dashCd-=dt;p.inv-=dt;if(st.regen)p.hp=Math.min(st.maxHp,p.hp+st.regen*dt);
  R.brkT-=dt;R.chronoT-=dt;R.chainT-=dt;if(R.combo>0){R.comboT-=dt;if(R.comboT<=0)endCombo(R)}
  gridBuild(R);
  if(p.dashT>0&&st.burnDash)near(R,p.x,p.y,12,e=>{if(e.sawT<=0){e.sawT=.3;hit(R,e,10+st.burnDash*8,p.dx*.3,p.dy*.3);ignite(e,4+st.burnDash*3,2)}});
  for(let i=R.later.length-1;i>=0;i--)if(R.later[i].t<=R.t){R.later[i].f();R.later.splice(i,1)}
  for(let i=R.booms.length-1;i>=0;i--){const b=R.booms[i];b.t-=dt;if(b.t<=0){R.booms.splice(i,1);explode(R,b.x,b.y,b.r,b.dmg,b.hp,!b.own)}}
  weapons(R,dt);bullets(R,dt);enemies(R,dt);dropsUpd(R,dt);director(R,dt);profile(R,dt);
  if(R.winT>0){R.winT-=dt;if(R.winT<=0&&R.state==='play'){R.state='win';ev(R,'win')}}
  // Choice screens are spaced out so they do not keep stopping the fight. Between them a level upgrades something
  // you already carry, on its own and leaning toward your habits. New items and final forms are always your choice.
  if(R.pend>0&&R.state==='play'){const gap=R.nChoice<3?0:clamp(8+R.t*.03,8,15);
    if(R.t-R.lastChoice>=gap){if(pool(R).length){R.lastChoice=R.t;R.nChoice++;R.state='levelup';R.offer=makeOffer(R);ev(R,'levelup',R.lvl)}
      else{R.pend--;R.coins+=2;R.p.hp=Math.min(R.st.maxHp,R.p.hp+8);ev(R,'auto','coin','coin',0)}}
    else{const o=draw(R,pool(R,true).filter(o=>!(o.kind==='w'&&o.lvl===6)),1)[0];if(o){applyUp(R,o);R.pend--;ev(R,'auto',o.kind,o.id,o.lvl)}}}}

// ---------------------------------------------------------------- after a run
const STYLES=[['brawl','BRAWLER','YOU WADE IN AND LET THEM COME TO YOU'],['mobile','RUNNER','YOU NEVER STOP MOVING'],['greed','SCAVENGER','NOTHING ON THE GROUND STAYS THERE'],['dash','DANCER','YOU LIVE IN THE GAPS BETWEEN THEM'],['still','ANCHOR','YOU PICK A SPOT AND HOLD IT']];
const BASE={brawl:.3,mobile:.7,greed:.55,dash:.2,still:.15};
function style(prof){let b=null,bs=.06;for(const s of STYLES){const v=prof[s[0]]-BASE[s[0]];if(v>bs){bs=v;b=s}}return b||['','ALL-ROUNDER','YOU ADAPT TO WHATEVER COMES']}
function payout(R){const win=R.state==='win',m=1+.4*(R.threat-1);return{total:Math.round((Math.floor(R.coins)+Math.floor(R.t/12)+R.bosses*25+(win?120:0))*m)}}
function finish(R,meta){const pay=payout(R),D=R.dir,avg=D.intN?D.intSum/D.intN:D.int;meta.coins=(meta.coins||0)+pay.total;meta.runs=(meta.runs||0)+1;meta.wins=(meta.wins||0)+(R.state==='win'?1:0);
  meta.best=Math.max(meta.best||0,Math.floor(R.t));meta.bestKills=Math.max(meta.bestKills||0,R.kills);meta.bestCombo=Math.max(meta.bestCombo||0,R.maxCombo);meta.kills=(meta.kills||0)+R.kills;
  {const sk=avg*(R.state==='win'?1:clamp(R.t/540,.25,1));meta.skill=meta.skill?meta.skill*.5+sk*.5:sk}meta.prof=Object.assign({},R.prof);meta.model=R.model;
  // goals that outlast a run: push a weapon to its final form to start with it, win to open a harder threat level
  meta.unlocked=meta.unlocked||['pistol'];pay.unlocks=[];for(const w of R.weapons)if(w.lvl>=6&&!meta.unlocked.includes(w.id)){meta.unlocked.push(w.id);pay.unlocks.push(w.id)}
  meta.maxThreat=meta.maxThreat||1;if(R.state==='win'&&R.threat>=meta.maxThreat&&meta.maxThreat<9){meta.maxThreat++;pay.threat=meta.maxThreat}return pay}
return{TUNE,ET,WEAPONS,PASSIVES,SHOP,ARMS,shopCost,newRun,step,style,payout,finish,xpFor,hpMul,near,nearest,countNear,rng32}})();
if(typeof module!=='undefined')module.exports=HB;
