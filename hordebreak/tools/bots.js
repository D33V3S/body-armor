'use strict';
// Scripted players with different temperaments. They play the real simulation headless so pacing can be tuned
// against several kinds of player instead of one. Usage: node tools/bots.js [runsPerBot] [style,...]
const HB=require('../src/sim.js');
const hyp=Math.hypot;
function vecs(R){const p=R.p;let ax=0,ay=0,nearN=0,close=1e9,cx=0,cy=0,cn=0;
  for(const e of R.en){const dx=e.x-p.x,dy=e.y-p.y,d=hyp(dx,dy)||1;if(d<close)close=d;if(e.T.flee||e.T.id==='gold')continue;if(d<75){const w=(e.T.boss?4:1)/(d*d)*900;ax-=dx/d*w;ay-=dy/d*w;nearN++}if(d<150){cx+=e.x;cy+=e.y;cn++}}
  for(const b of R.ebul){const dx=b.x-p.x,dy=b.y-p.y,d=hyp(dx,dy)||1;if(d<45){const w=1400/(d*d);ax-=dx/d*w;ay-=dy/d*w}}
  let gx=0,gy=0,best=1e9,tx=0,ty=0,tb=1e9;
  for(const d of R.drops){const dx=d.x-p.x,dy=d.y-p.y,l=hyp(dx,dy)||1;if(d.k==='xp'||d.k==='coin'||d.k==='heart'){const v=l/(d.k==='heart'&&p.hp<R.st.maxHp*.6?6:Math.sqrt(d.v));if(v<best&&l<170){best=v;gx=dx/l;gy=dy/l}}else if(l<tb){tb=l;tx=dx/l;ty=dy/l}}
  let px=0,py=0;for(const e of R.en)if(e.T.flee||e.T.id==='gold'){const dx=e.x-p.x,dy=e.y-p.y,l=hyp(dx,dy)||1;px=dx/l;py=dy/l;break}
  return{ax,ay,nearN,close,gx,gy,tx,ty,hasT:tb<1e9,px,py,cx:cn?cx/cn-p.x:0,cy:cn?cy/cn-p.y:0,cn}}
const POL={
  skilled(R,v,m){let x=v.ax*2+v.gx*.9+(v.hasT?v.tx*1.6:0)+v.px*1.2,y=v.ay*2+v.gy*.9+(v.hasT?v.ty*1.6:0)+v.py*1.2;return{mx:x,my:y,dash:v.close<11,brk:v.nearN>8}},
  brawler(R,v,m){const low=R.p.hp<R.st.maxHp*.35;let x=low?v.ax*2:v.cx*.03+v.ax*.5+v.gx*.5,y=low?v.ay*2:v.cy*.03+v.ay*.5+v.gy*.5;return{mx:x,my:y,dash:low&&v.close<12,brk:v.nearN>6}},
  collector(R,v,m){let x=v.gx*2+v.ax*.9+(v.hasT?v.tx*2.5:0)+v.px*2,y=v.gy*2+v.ay*.9+(v.hasT?v.ty*2.5:0)+v.py*2;return{mx:x,my:y,dash:v.close<9&&m.r()<.5,brk:v.nearN>10}},
  camper(R,v,m){const thr=v.close<34;return{mx:thr?v.ax:v.gx*(v.nearN?0:.6),my:thr?v.ay:v.gy*(v.nearN?0:.6),dash:false,brk:v.nearN>8}},
  novice(R,v,m){m.t-=m.dt;if(m.t<=0){m.t=.6+m.r()*1.4;const a=m.r()*6.283;m.still=m.r()<.3;m.x=Math.cos(a);m.y=Math.sin(a)}
    const sc=v.close<26?1.2:0;return{mx:(m.still?0:m.x)+v.ax*sc+v.gx*.5,my:(m.still?0:m.y)+v.ay*sc+v.gy*.5,dash:v.close<8&&m.r()<.05,brk:R.brk>=1&&m.r()<.01}}};
function play(style,seed,meta,opt={}){const R=HB.newRun({seed,meta}),m={r:HB.rng32(seed*7+3),t:0,dt:1/60,x:0,y:0},dt=1/60,pol=POL[style];
  const s={style,seed,maxEn:0,low:0,lvlAt:{},cap:0,intMax:0,steps:0,rew:[],lastHi:0};let v=null;const BIG={auto:1,levelup:1,chest:1,treat:1,combo:1,break:1,bossdie:1,jackpot:1,clutch:1};
  const drain=()=>{for(const e of R.ev)if(BIG[e[0]])s.rew.push([R.t,e[0]]);R.ev.length=0};
  while(R.state!=='dead'&&R.state!=='win'&&R.t<(opt.maxT||700)){s.steps++;
    if(R.state==='levelup'){const o=R.offer;let i=0;if(style!=='novice'){let b=-1;o.forEach((u,k)=>{const sc=(u.kind==='w'?(u.lvl===1?3:2):1)+m.r();if(sc>b){b=sc;i=k}})}else i=(m.r()*3)|0;HB.step(R,dt,{pick:i});drain();continue}
    if(R.state==='chest'){HB.step(R,dt,{pick:0});drain();continue}
    if(s.steps%4===0||!v)v=vecs(R);const inp=pol(R,v,m);HB.step(R,dt,inp);drain();if(R.p.hp>R.st.maxHp*.6)s.lastHi=R.t;
    if(R.en.length>s.maxEn)s.maxEn=R.en.length;if(R.en.length>=HB.TUNE.cap)s.cap++;if(R.p.hp<R.st.maxHp*.3)s.low+=dt;if(R.dir.int>s.intMax)s.intMax=R.dir.int;
    for(const T of[60,180,300,420,540])if(!s.lvlAt[T]&&R.t>=T)s.lvlAt[T]=R.lvl}
  Object.assign(s,{t:R.t,win:R.state==='win',lvl:R.lvl,kills:R.kills,combo:R.maxCombo,int:R.dir.intN?R.dir.intSum/R.dir.intN:R.dir.int,lives:R.lives,taken:R.dmgTaken,bosses:R.bosses,grazes:R.grazes,
    sudden:R.state==='dead'?R.t-s.lastHi:null,first:R.levelTimes[0],weapons:R.weapons.map(w=>w.id+w.lvl).join(' '),treats:R.treatLog,prof:R.prof,style2:HB.style(R.prof)[1],pay:HB.payout(R).total,R});return s}
function cadence(rs){let gaps=[],dry=0,tot=0;for(const r of rs){let last=0;for(const[t]of r.rew){gaps.push(t-last);if(t-last>20)dry++;last=t}tot+=r.t}gaps.sort((a,b)=>a-b);
  return{perMin:gaps.length/tot*60,median:gaps[gaps.length>>1]||0,p95:gaps[Math.floor(gaps.length*.95)]||0,max:gaps[gaps.length-1]||0,dryPer10min:dry/tot*600}}
if(require.main===module){const n=+process.argv[2]||4,styles=(process.argv[3]||'novice,camper,collector,brawler,skilled').split(','),f=(x,d=0)=>x==null?'-':(+x).toFixed(d);
  for(const st of styles){const rs=[];const t0=Date.now();for(let i=0;i<n;i++)rs.push(play(st,101+i*17,{}));const avg=k=>rs.reduce((a,r)=>a+(typeof k==='function'?k(r):r[k]||0),0)/rs.length;
    console.log(st.padEnd(10),'time',f(avg('t')),'['+rs.map(r=>f(r.t)).join(' ')+']','wins',rs.filter(r=>r.win).length,'lvl',f(avg('lvl'),1),'lv@1/3/5m',f(avg(r=>r.lvlAt[60]||0),1),f(avg(r=>r.lvlAt[180]||0),1),f(avg(r=>r.lvlAt[300]||0),1),
      'first',f(avg('first'),1),'kills',f(avg('kills')),'combo',f(avg('combo')),'int',f(avg('int'),2),'maxEn',f(avg('maxEn')),'low%',f(avg(r=>r.low/r.t*100)),'boss',f(avg('bosses'),1),'pay',f(avg('pay')),'| '+rs[0].style2,'|',((Date.now()-t0)/1000).toFixed(1)+'s');
    const c=cadence(rs);console.log('           rewards/min',f(c.perMin,1),'median gap',f(c.median,1),'p95',f(c.p95,1),'max',f(c.max,1),'gaps>20s per 10min',f(c.dryPer10min,1),' death came',f(avg(r=>r.sudden||0),1),'s after last being above 60% health')}}
module.exports={play,POL,cadence};
