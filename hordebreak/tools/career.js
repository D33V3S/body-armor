'use strict';
// Plays several runs in a row per temperament, keeping saved progress between them, to check that the game
// adapts: what the gift-chooser learns, how the starting pressure settles, and how far permanent upgrades carry.
// Usage: node tools/career.js [runs] [style,...]
const HB=require('../src/sim.js'),{play}=require('./bots.js');
const n=+process.argv[2]||6,styles=(process.argv[3]||'novice,camper,collector,brawler,skilled').split(',');
for(const st of styles){const meta={coins:0,shop:{}};const line=[];
  for(let i=0;i<n;i++){const r=play(st,500+i*31,meta);HB.finish(r.R,meta);
    // spend coins the way a player would: cheapest upgrade first
    for(;;){let best=null,bc=1e9;for(const id in HB.SHOP){const l=meta.shop[id]||0;if(l>=HB.SHOP[id].max)continue;const c=HB.shopCost(id,l);if(c<bc){bc=c;best=id}}if(!best||meta.coins<bc)break;meta.coins-=bc;meta.shop[best]=(meta.shop[best]||0)+1}
    line.push(Math.round(r.t)+(r.win?'W':''))}
  const M=meta.model,arms=HB.ARMS.map(a=>[a,M.n[a]||0,M.n[a]?(M.s[a]/M.n[a]):0]).sort((a,b)=>b[1]-a[1]);
  console.log(st.padEnd(10),'times',line.join(' '),'| skill',meta.skill.toFixed(2),'| style',HB.style(meta.prof)[1],'| shop levels',Object.values(meta.shop).reduce((a,b)=>a+b,0),'| unlocked',(meta.unlocked||[]).length);
  console.log('           gifts given (count, mean response):',arms.map(a=>a[0]+' '+a[1]+' '+a[2].toFixed(2)).join(', '))}
