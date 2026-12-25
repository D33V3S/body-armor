// HORDEBREAK presentation: drawing, sound, input, menus and saved progress. All game rules live in sim.js.
(()=>{'use strict';
let W=480,H=270;const STEP=1/60,TAU=Math.PI*2,cv=document.getElementById('game'),ctx=cv.getContext('2d');
const clamp=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot,rnd=Math.random;
ctx.imageSmoothingEnabled=false;
// The view is 480x270 on a wide screen and 270x480 on a tall one (a phone held upright); both reach the same distance to the corners.
function fit(){const iw=innerWidth,ih=innerHeight,tall=ih>iw*1.12,nw=tall?270:480,nh=tall?480:270;
  if(nw!==W||nh!==H){cam.x+=(W-nw)/2;cam.y+=(H-nh)/2;W=nw;H=nh;cv.width=W;cv.height=H;ctx.imageSmoothingEnabled=false}
  // scale: whole device pixels when that costs little, otherwise fill the screen
  const dpr=window.devicePixelRatio||1;let s=Math.min(iw/W,ih/H);const snap=Math.floor(s*dpr+1e-6)/dpr;if(snap>=s*.92)s=snap;cv.style.width=Math.round(W*s)+'px';cv.style.height=Math.round(H*s)+'px'}
addEventListener('resize',fit);
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingEnabled=false;return[c,x]};
const R4=(x,a,b,w,h,c)=>{x.fillStyle=c;x.fillRect(a,b,w,h)};

// ---------------------------------------------------------------- 3x5 pixel font
const FONT={};
(()=>{const src={A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'001001001101010',K:'101101110101101',L:'100100100100111',M:'1000111011101011000110001',N:'10011101101110011001',O:'010101101101010',P:'110101110100100',Q:'010101101110011',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'1000110001101011101110001',X:'101101010101101',Y:'101101010010010',Z:'111001010100111',
0:'111101101101111',1:'010110010010111',2:'110001010100111',3:'110001010001110',4:'101101111001001',5:'111100110001110',6:'011100111101111',7:'111001010010010',8:'111101111101111',9:'111101111001110',
'.':'000000000000010',',':'000000000010100','!':'010010010000010','?':'110001010000010',':':'000010000010000','-':'000000111000000','+':'000010111010000','/':'001001010100100',"'":'010010000000000','(':'001010010010001',')':'100010010010100','%':'101001010100101','=':'000111000111000','<':'001010100010001','>':'100010001010100','*':'000101010101000','_':'000000000000111'};
for(const k in src){const a=[],w=src[k].length/5;for(let i=0;i<src[k].length;i++)if(src[k][i]==='1')a.push(i%w,(i/w)|0);a.w=w;FONT[k]=a}})();
function textW(s,sc=1){s=String(s).toUpperCase();let w=0;for(let i=0;i<s.length;i++)w+=((FONT[s[i]]||FONT.A).w+1)*sc;return w-sc}
function text(s,x,y,col,sc=1,al=0){s=String(s).toUpperCase();if(al===1)x-=textW(s,sc)>>1;else if(al===2)x-=textW(s,sc);x=Math.round(x);y=Math.round(y);ctx.fillStyle=col;
  for(let i=0;i<s.length;i++){const g=FONT[s[i]];if(g)for(let k=0;k<g.length;k+=2)ctx.fillRect(x+g[k]*sc,y+g[k+1]*sc,sc,sc);x+=((g?g.w:3)+1)*sc}}
// text with a dark edge so it reads over anything
function textO(s,x,y,col,sc=1,al=0){text(s,x+sc,y+sc,'#05060a',sc,al);text(s,x,y,col,sc,al)}
function wrap(s,maxW){const out=[];let line='';for(const w of s.split(' ')){const t=line?line+' '+w:w;if(textW(t)>maxW&&line){out.push(line);line=w}else line=t}if(line)out.push(line);return out}

// ---------------------------------------------------------------- pixel art, all generated here
const INK='#0a0b12';
function sprite(rows,pal){const[c,x]=mk(rows[0].length,rows.length);rows.forEach((r,y)=>{for(let i=0;i<r.length;i++)if(pal[r[i]])R4(x,i,y,1,1,pal[r[i]])});return c}
function whiteOf(img){const[c,x]=mk(img.width,img.height);x.drawImage(img,0,0);x.globalCompositeOperation='source-in';R4(x,0,0,img.width,img.height,'#ffffff');return c}
// round little monsters: body, belly shade, eyes, legs that swap between two frames
function creature(w,h,c1,c2,eye,o={}){const f=[];for(let fr=0;fr<2;fr++){const[c,x]=mk(w+2,h+3),ox=1,oy=1;
    for(let y=0;y<h;y++)for(let i=0;i<w;i++){const nx=(i+.5-w/2)/(w/2),ny=(y+.5-h/2)/(h/2),r=nx*nx+ny*ny;if(r<1)R4(x,ox+i,oy+y,1,1,r>.7?(o.rim||INK):ny>.25?c2:c1)}
    const ey=oy+Math.round(h*.36),e1=ox+Math.round(w*.28),e2=ox+w-1-Math.round(w*.28),es=w>10?2:1;R4(x,e1,ey,es,es,eye);R4(x,e2-(es-1),ey,es,es,eye);
    if(o.mouth)R4(x,ox+Math.round(w/2)-1,ey+es+1,2,o.mouth,INK);
    if(o.horn){R4(x,ox+1,oy-1,1,2,o.horn);R4(x,ox+w-2,oy-1,1,2,o.horn)}
    if(o.fuse){R4(x,ox+(w>>1),oy-1,1,1,'#f8e060')}
    if(o.sack){R4(x,ox+w-4,oy+1,4,4,o.sack);R4(x,ox+w-3,oy,2,1,o.sack)}
    const legs=o.legs||2;for(let l=0;l<legs;l++){const lx=ox+1+Math.round((w-3)*l/(legs-1||1));R4(x,lx,oy+h-1+((l+fr)%2),1,2,INK)}f.push(c)}
  return{f,w:whiteOf(f[0])}}
const ES={grunt:creature(9,9,'#6fbf5a','#3f8a3c','#ff3030'),runner:creature(7,8,'#e86a50','#a83a30','#fff2a0',{legs:3}),swarm:creature(5,5,'#b070e8','#7040a8','#ffffff'),
  brute:creature(15,14,'#c08040','#7a4a22','#ff4020',{mouth:2,horn:'#e8d8b0',legs:3}),spitter:creature(9,10,'#c8d850','#7a9a30','#20202a',{mouth:3}),bomber:creature(9,9,'#ff9838','#c85a18','#20202a',{fuse:1}),
  gold:creature(7,7,'#ffe060','#d89a20','#ffffff',{rim:'#8a5a10'}),goblin:creature(10,10,'#40d8c0','#208a80','#ffffff',{sack:'#d8a850'}),boss:creature(15,15,'#b03060','#601838','#ffe040',{mouth:3,horn:'#f0f0f0',legs:4})};
const PP={h:'#dfeaf2',v:'#22d8f0',s:'#f0b88a',t:'#2a86a6',u:'#1c5a74',p:'#2a3648',b:'#10141c',g:'#9aa6ba',k:INK};
const PL=[['..kkkkk....','.khhhhhk...','.khvvvvk...','.khvvvvk...','..kssssk...','.kttttttkgg','ktttttttggk','ktuuuuutk..','.kppkppk...','.kppkppk...','.kbbkbbk...'],
          ['..kkkkk....','.khhhhhk...','.khvvvvk...','.khvvvvk...','..kssssk...','.kttttttkgg','ktttttttggk','ktuuuuutk..','.kppkppk...','.kbbkppk...','....kbbk...']].map(r=>sprite(r,PP));
const PLW=whiteOf(PL[0]);
const gem=(a,b)=>sprite(['.a.','aba','.a.'],{a,b}),gemL=(a,b)=>sprite(['..a..','.aba.','abbba','.aba.','..a..'],{a,b});
const DS={xp1:gem('#38d878','#c8ffd8'),xp5:gemL('#3898ff','#d0ecff'),xp25:sprite(['..aaa..','.abbba.','abbcbba','abcccba','abbcbba','.abbba.','..aaa..'],{a:'#c88a10',b:'#ffd040',c:'#fff8c0'}),
  coin:sprite(['.aa.','abba','abba','.aa.'],{a:'#c88a10',b:'#ffe060'}),heart:sprite(['.aa.aa.','abbabba','abbbbba','.abbba.','..aba..','...a...'],{a:'#7a1020',b:'#ff4060'}),
  magnet:sprite(['kkk...kkk','kak...kak','krk...krk','krk...krk','krk...krk','krrk.krrk','.krrrrrk.','..kkkkk..'],{k:INK,a:'#f0f0f0',r:'#ff4040'}),
  nuke:sprite(['..kkkkk..','.kyykyyk.','kyyykyyyk','kykkkkkyk','kyyykyyyk','kyykkkyyk','.kykkkyk.','..kkkkk..'],{k:INK,y:'#ffe040'}),
  surge:sprite(['...kkkk..','..kppk...','.kppk....','kppppppk.','.kkkppk..','..kppk...','.kppk....','.kkk.....'],{k:INK,p:'#e070ff'}),
  chrono:sprite(['.kkkkkkk.','.kccccck.','..kccck..','...kck...','..kcwck..','.kcwwwck.','.kkkkkkk.'],{k:INK,c:'#60e8ff',w:'#ffffff'}),
  chest:sprite(['.kkkkkkkkkk.','kaaaaaaaaaak','kabbbbbbbbak','kkkkkyykkkkk','kabbbyybbbak','kabbbbbbbbak','kabbbbbbbbak','kkkkkkkkkkkk'],{k:INK,a:'#c88a30',b:'#8a5a22',y:'#ffe060'})};
const ICON={pistol:['.......','.ccccc.','.ccccca','.cc....','.bb....','.bb....','.......'],shotgun:['.......','ccccccc','ccccccc','.bbb...','.bb....','.b.....','.......'],smg:['.......','.ccccc.','ccccccc','.cc.b..','.cc.b..','.c..b..','.......'],
  rail:['......a','.....b.','cc..b..','cccb...','.cbc...','..ccc..','..cc...'],rocket:['...a...','..bb...','.bbbb..','bbbbbb.','bbbbbb.','.bbbb..','..bb...'],tesla:['...bb..','..bb...','.bbbb..','...bb..','..bb...','.bb....','.b.....'],
  saws:['.b.b.b.','bbbbbbb','.bb.bb.','bb...bb','.bb.bb.','bbbbbbb','.b.b.b.'],mines:['...a...','..bbb..','.bbbbb.','abbabba','.bbbbb.','..bbb..','...a...'],flame:['...b...','..bb...','..bbb..','.bbabb.','.baaab.','.baaab.','..bbb..'],
  sentry:['..ccc..','.ccccca','..ccc..','...c...','..bbb..','.b.b.b.','b..b..b']};
const WCOL={pistol:'#ffe060',shotgun:'#ff9838',smg:'#60e8ff',rail:'#b080ff',rocket:'#ff6040',tesla:'#70c8ff',saws:'#e0e8f0',mines:'#ff4060',flame:'#ffa030',sentry:'#70f090'};
const PCOL={dmg:'#ff6040',rate:'#ffe060',speed:'#70f090',magnet:'#ff70c0',hp:'#9ab0c8',regen:'#40e0a0',crit:'#ff4060',multi:'#60e8ff',area:'#ffa030',xp:'#b080ff',dash:'#ff9838',luck:'#ffd040',heal:'#ff4060',coin:'#ffe060'};
const IC={};for(const k in ICON)IC[k]=sprite(ICON[k],{a:'#ffffff',b:WCOL[k],c:'#8a96aa'});
function iconOf(o){if(IC[o.id])return IC[o.id];const key='p_'+o.id;if(!IC[key]){const[c,x]=mk(7,7);R4(x,1,0,5,7,PCOL[o.id]||'#888');R4(x,0,1,7,5,PCOL[o.id]||'#888');const g=FONT[(o.id==='hp'?'+':o.id[0]).toUpperCase()]||FONT.A;x.fillStyle=INK;for(let k=0;k<g.length;k+=2)x.fillRect(2+g[k],1+g[k+1],1,1);IC[key]=c}return IC[key]}
const SAW=[sprite(['..a..','.aba.','abcba','.aba.','..a..'],{a:'#e0e8f0',b:'#8a96aa',c:INK}),sprite(['a...a','.aba.','.bcb.','.aba.','a...a'],{a:'#e0e8f0',b:'#8a96aa',c:INK})];
const TUR=sprite(['.kkkkk.','kcccccK','kcgggck','kcgggck','kcccccK','.kkkkk.','.k.k.k.'],{k:INK,K:INK,c:'#3a6a50',g:'#70f090'});
// ground: one seamless tile of dark tarmac, cracks and grit
const GROUND=(()=>{const S=256,[c,x]=mk(S,S),r=HB.rng32(9);R4(x,0,0,S,S,'#10141c');
  for(let i=0;i<900;i++){const v=r();R4(x,(r()*S)|0,(r()*S)|0,1,1,v<.5?'#161b26':v<.85?'#0c0f16':'#1e2533')}
  for(let i=0;i<26;i++){let px=r()*S,py=r()*S,a=r()*TAU;for(let k=0;k<14+r()*20;k++){R4(x,(px+S)%S|0,(py+S)%S|0,1,1,'#090b11');a+=(r()-.5)*.9;px+=Math.cos(a);py+=Math.sin(a)}}
  for(let i=0;i<S;i+=64){for(let k=0;k<S;k+=4){R4(x,k,i,2,1,'#171d29');R4(x,i,k,1,2,'#171d29')}}
  for(let i=0;i<10;i++){const px=(r()*S)|0,py=(r()*S)|0;R4(x,px,py,3,2,'#1a2230');R4(x,px+1,py+2,2,1,'#141a25')}return c})();
let VIG=null;function vig(){if(!VIG||VIG.width!==W||VIG.height!==H){const[c,x]=mk(W,H),g=x.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.max(W,H)*.62);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.62)');x.fillStyle=g;x.fillRect(0,0,W,H);VIG=c}return VIG}

// ---------------------------------------------------------------- sound
let AC=null,master=null,musicG=null,muted=false,noiseBuf=null;const lastS={};
function initAudio(){if(AC){if(AC.state==='suspended')AC.resume();return}try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=muted?0:(meta.vol==null?.5:meta.vol);master.connect(AC.destination);
    musicG=AC.createGain();musicG.gain.value=.5;musicG.connect(master);noiseBuf=AC.createBuffer(1,AC.sampleRate*.5,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd()*2-1}catch(e){AC=null}}
function tone(f,dur,type='square',vol=.2,slide=0,when=0,dest){if(!AC)return;const t=AC.currentTime+when,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,f*slide),t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(dest||master);o.start(t);o.stop(t+dur+.02)}
function noise(dur,vol=.2,freq=1200,q=.7,when=0,type='lowpass',dest){if(!AC)return;const t=AC.currentTime+when,s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=noiseBuf;f.type=type;f.frequency.value=freq;f.Q.value=q;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(g);g.connect(dest||master);s.start(t);s.stop(t+dur+.02)}
const lim=(k,gap)=>{const t=performance.now();if(t-(lastS[k]||0)<gap)return false;lastS[k]=t;return true};
const PENT=[0,3,5,7,10,12,15,17,19,22,24,27,29,31,34,36];
const SFX={
  fire(w){if(w==='smg'||w==='turret'){if(lim('smg',45)){noise(.04,.07,2600,1,0,'highpass');tone(520,.03,'square',.03,.6)}}else if(w==='shotgun'){if(lim('sg',60)){noise(.16,.24,900);tone(120,.12,'sawtooth',.12,.4)}}
    else if(w==='rocket'){if(lim('rk',80)){noise(.2,.1,500);tone(180,.18,'triangle',.1,1.8)}}else if(lim('ps',50)){tone(660,.05,'square',.07,.45);noise(.05,.08,1800)}},
  hit(){if(lim('hit',38))noise(.03,.05,3000,1,0,'highpass')},die(big){if(big){if(lim('dieB',70)){noise(.25,.22,500);tone(110,.2,'sawtooth',.12,.4)}}else if(lim('die',34)){noise(.07,.1,1400+rnd()*900);tone(260+rnd()*120,.06,'square',.05,.5)}},
  boom(){if(lim('boom',55)){noise(.32,.3,380);tone(70,.28,'sine',.3,.5)}},xp(chain){if(lim('xp',24)){const n=PENT[Math.min(chain,PENT.length*2-1)%PENT.length]+12*Math.floor(Math.min(chain,31)/PENT.length);tone(523*Math.pow(2,n/12),.09,'triangle',.11)}},
  coin(){if(lim('coin',40)){tone(1568,.05,'square',.06);tone(2093,.09,'square',.06,0,.05)}},heal(){tone(523,.1,'sine',.15);tone(784,.16,'sine',.15,0,.09)},
  hurt(){noise(.2,.3,700);tone(160,.22,'sawtooth',.2,.4)},dash(){noise(.14,.12,2400,2,0,'bandpass');tone(300,.12,'sine',.08,2.4)},
  level(){[0,4,7,12,16].forEach((n,i)=>tone(523*Math.pow(2,n/12),.16,'square',.1,0,i*.06));noise(.5,.08,6000,1,0,'highpass')},pick(){tone(784,.07,'square',.1);tone(1175,.14,'square',.1,0,.06)},move(){tone(440,.03,'square',.05)},
  combo(t){for(let i=0;i<3;i++)tone(392*Math.pow(2,(t*2+i*4)/12),.14,'sawtooth',.08,0,i*.05)},treat(){[0,7,12].forEach((n,i)=>tone(880*Math.pow(2,n/12),.12,'triangle',.12,0,i*.07))},
  brk(){noise(.9,.34,300);tone(55,.9,'sawtooth',.26,.5);[0,7,12,19,24].forEach((n,i)=>tone(220*Math.pow(2,n/12),.3,'square',.1,0,i*.05))},charged(){tone(330,.1,'square',.09);tone(660,.2,'square',.09,0,.1)},
  nuke(){noise(1.2,.4,260);tone(50,1.1,'sine',.4,.4)},magnet(){tone(300,.4,'sine',.14,4)},chrono(){tone(900,.6,'sine',.14,.2)},zap(){if(lim('zap',60)){noise(.08,.12,5000,3,0,'bandpass');tone(1400,.07,'sawtooth',.05,.3)}},
  rail(){if(lim('rail',70)){tone(1800,.22,'sawtooth',.1,.08);noise(.12,.12,4000,1,0,'highpass')}},graze(){if(lim('gz',50))tone(2400,.04,'sine',.08)},warn(){tone(220,.18,'square',.14);tone(220,.18,'square',.14,0,.24)},
  boss(){for(let i=0;i<4;i++)tone(98,.3,'sawtooth',.2,.9,i*.36)},clutch(){noise(.6,.3,1200);[0,5,12].forEach((n,i)=>tone(294*Math.pow(2,n/12),.3,'square',.14,0,i*.1))},
  dead(){[0,-2,-5,-9,-12].forEach((n,i)=>tone(294*Math.pow(2,n/12),.3,'sawtooth',.14,0,i*.16))},win(){[0,4,7,12,16,19,24].forEach((n,i)=>tone(392*Math.pow(2,n/12),.3,'square',.12,0,i*.11))},
  chest(i){tone(523*Math.pow(2,PENT[i+2]/12),.2,'square',.12);noise(.1,.06,6000,1,0,'highpass')},spit(){if(lim('spit',90))tone(240,.1,'triangle',.05,.5)},mine(){if(lim('mine',120))tone(1200,.03,'square',.03)},deploy(){tone(500,.07,'square',.07);tone(750,.07,'square',.07,0,.07)}};
// a small step sequencer; layers come in as the fight heats up
const BASS=[0,0,12,0,3,0,12,3,5,0,12,5,7,7,10,12],ARP=[12,15,19,24,19,15,12,7,12,15,19,22,19,15,10,7];let stepI=0,nextT=0,heat=0;
function music(){if(!AC||mode!=='play'||!R||R.state!=='play')return;const spb=60/(118+heat*26)/4;if(nextT<AC.currentTime)nextT=AC.currentTime+.05;
  while(nextT<AC.currentTime+.12){const i=stepI%16,w=nextT-AC.currentTime,brk=R.brkT>0,root=R.boss?49:55;
    if(i%4===0){tone(120,.12,'sine',.5,.3,w,musicG);if(heat>.25)noise(.03,.08,5000,1,w,'highpass',musicG)}
    if(i%4===2&&heat>.12)noise(.05,.1,7000,1,w,'highpass',musicG);if(i%8===4&&heat>.35){noise(.12,.2,1800,.8,w,'bandpass',musicG)}
    tone(root*Math.pow(2,BASS[i]/12),spb*.9,'sawtooth',.13,1,w,musicG);
    if(heat>.5||brk)tone(root*4*Math.pow(2,ARP[(i+(brk?4:0))%16]/12),spb*.8,'square',brk?.07:.04,1,w,musicG);
    if(brk&&i%2===0)tone(root*8*Math.pow(2,ARP[i]/12),spb*.5,'triangle',.05,1,w,musicG);stepI++;nextT+=spb}}

// ---------------------------------------------------------------- state
const KEY='hordebreak.v1';let meta={coins:0,shop:{},runs:0},R=null,mode='title',pay=null,newBest=false,acc=0,last=0,T=0;
const fx={parts:[],nums:[],beams:[],rings:[],banners:[],shake:0,stop:0,flash:0,flashCol:'#ffffff',hurt:0,sel:1,lockT:0,chestT:0,shopSel:0,endT:0,tally:0,pulse:0,lvlFlash:0,note:null,noteT:0,toasts:[]};
const cam={x:0,y:0};
function save(){try{localStorage.setItem(KEY,JSON.stringify(meta))}catch(e){}}
function startRun(){initAudio();const un=meta.unlocked||['pistol'];if(!un.includes(meta.start))meta.start='pistol';meta.threat=clamp(meta.threat||1,1,meta.maxThreat||1);R=HB.newRun({seed:(rnd()*2**31)|0,meta,start:meta.start,threat:meta.threat});mode='play';acc=0;pay=null;stick.id=null;stick.mx=stick.my=0;Object.assign(fx,{parts:[],nums:[],beams:[],rings:[],banners:[],toasts:[],shake:0,stop:0,flash:0,hurt:0,sel:1,lockT:.4,chestT:0,pulse:0});cam.x=-W/2;cam.y=-H/2;stepI=0;
  banner(meta.runs?'BREAK THE HORDE':'STAY ALIVE','#60e8ff',2.2)}
function endRun(){const b=meta.best||0;pay=HB.finish(R,meta);newBest=Math.floor(R.t)>b;save();mode='end';fx.endT=0;fx.tally=0}

// ---------------------------------------------------------------- effects
function part(x,y,vx,vy,life,col,sz=1,drag=.04,glow=true){if(fx.parts.length<900)fx.parts.push({x,y,vx,vy,t:life,l:life,col,sz,drag,glow})}
function burst(x,y,n,col,sp,life=.4,sz=1){for(let i=0;i<n;i++){const a=rnd()*TAU,s=sp*(.3+rnd()*.9);part(x,y,Math.cos(a)*s,Math.sin(a)*s,life*(.5+rnd()*.7),col,sz)}}
function ring(x,y,r,col,life=.35,w=2){fx.rings.push({x,y,r,col,t:life,l:life,w})}
function banner(s,col,life=1.6,sc=2){fx.banners.push({s,col,t:life,l:life,sc});if(fx.banners.length>2)fx.banners.shift()}
function num(x,y,s,col,sc=1){if(fx.nums.length<70)fx.nums.push({x:x+(rnd()-.5)*6,y,s,col,t:.6,sc})}
const ECOL={grunt:'#6fbf5a',runner:'#e86a50',swarm:'#b070e8',brute:'#c08040',spitter:'#c8d850',bomber:'#ff9838',gold:'#ffe060',goblin:'#40d8c0',boss:'#ff4080'};
const TREAT={magnet:['SUPPLY DROP: MAGNET','#ff70c0'],nuke:['SUPPLY DROP: PURGE','#ffe040'],surge:['SUPPLY DROP: FULL CHARGE','#e070ff'],chrono:['SUPPLY DROP: SLOW TIME','#60e8ff'],goblin:['A LOOTER! RUN IT DOWN','#40d8c0'],meteor:['SCRAP RAIN','#3898ff'],gold:['GOLDEN SWARM','#ffe060']};
function events(){const p=R.p;for(const e of R.ev){switch(e[0]){
  case'hit':if(!e[5]&&(e[4]?fx.nums.length<26:e[3]>=40&&fx.nums.length<10))num(e[1],e[2]-6,Math.round(e[3]),e[4]?'#ffe040':'#ffffff');if(rnd()<.5)burst(e[1],e[2],1,'#ffffff',60,.15);SFX.hit();break;
  case'die':{const c=ECOL[e[3]]||'#fff',b=e[4];burst(e[1],e[2],b?24:6,c,b?130:70,b?.7:.4,b?2:1);burst(e[1],e[2],b?8:2,'#ffffff',90,.25);if(b){ring(e[1],e[2],b>1?50:24,c,.4);fx.shake=Math.max(fx.shake,b>1?6:2.5);if(b>1)fx.stop=.06}SFX.die(b);break}
  case'boom':ring(e[1],e[2],e[3],'#ffb040',.3,3);burst(e[1],e[2],16,'#ff8030',160,.45,2);burst(e[1],e[2],8,'#ffe890',110,.3);fx.shake=Math.max(fx.shake,3.5);SFX.boom();break;
  case'shock':ring(e[1],e[2],e[3],'#ffffff',.45,4);ring(e[1],e[2],e[3]*.7,'#60e8ff',.35,2);fx.shake=Math.max(fx.shake,5);break;
  case'fire':SFX.fire(e[1]);if(e[1]!=='turret'&&e[1]!=='rocket')for(let i=0;i<2;i++)part(p.x+Math.cos(e[2])*7,p.y+Math.sin(e[2])*7,Math.cos(e[2])*60+(rnd()-.5)*50,Math.sin(e[2])*60+(rnd()-.5)*50,.1,WCOL[e[1]],1);if(e[1]==='shotgun')fx.shake=Math.max(fx.shake,2);break;
  case'rail':fx.beams.push({k:'rail',x:e[1],y:e[2],a:e[3],w:e[4],t:.22,l:.22});fx.shake=Math.max(fx.shake,3);SFX.rail();break;
  case'zap':fx.beams.push({k:'zap',pts:e[1],t:.14,l:.14});SFX.zap();break;
  case'xp':SFX.xp(e[2]);fx.pulse=Math.min(1,fx.pulse+.12);break;case'coin':SFX.coin();num(p.x,p.y-12,'+1','#ffe060');break;case'heal':SFX.heal();burst(p.x,p.y,12,'#ff4060',70,.5);num(p.x,p.y-12,'+25','#ff6080');break;
  case'hurt':fx.hurt=.35;fx.shake=Math.max(fx.shake,6);SFX.hurt();burst(p.x,p.y,10,'#ff3040',100,.4);pad.rumble(.7,160);break;
  case'dash':SFX.dash();break;case'graze':burst(e[1],e[2],4,'#ff80ff',70,.25);num(e[1],e[2]-4,'CLOSE!','#ff80ff');SFX.graze();break;
  case'auto':fx.toasts.push({kind:e[1],id:e[2],lvl:e[3],t:2.8,l:2.8});if(fx.toasts.length>3)fx.toasts.shift();fx.lvlFlash=1;SFX.pick();ring(p.x,p.y,42,'#38d878',.35,2);num(p.x,p.y-16,'LEVEL UP','#58f098');break;
  case'levelup':fx.sel=1;fx.lockT=tch?.6:.45;fx.lvlFlash=1;SFX.level();ring(p.x,p.y,90,'#ffe040',.5,3);burst(p.x,p.y,30,'#ffe040',160,.6,2);break;
  case'picked':SFX.pick();break;case'reroll':SFX.move();fx.lockT=.15;break;
  case'combo':banner(e[1],['#ffe040','#ff9838','#ff5040','#ff40a0','#c060ff','#60e8ff','#ffffff'][Math.min(6,e[2]-1)],1.5,2+(e[2]>3?1:0));SFX.combo(e[2]);fx.shake=Math.max(fx.shake,2+e[2]);break;
  case'bank':num(p.x,p.y-18,'COMBO '+e[1]+'  +'+e[2]+' COINS','#ffe060');break;
  case'treat':banner(TREAT[e[1]][0],TREAT[e[1]][1],2.2);SFX.treat();break;
  case'surge':banner('THEY ARE COMING','#ff5040',1.6);SFX.warn();break;
  case'boss':banner('SOMETHING HUGE IS HERE','#ff4080',2.6,2);SFX.boss();fx.shake=8;break;
  case'bossdie':fx.stop=.25;fx.flash=.8;fx.flashCol='#ffffff';fx.shake=14;burst(e[1],e[2],90,'#ff4080',240,1.1,2);burst(e[1],e[2],50,'#ffe040',180,.9,2);ring(e[1],e[2],140,'#ffffff',.7,5);SFX.nuke();banner('IT IS DOWN','#ffe040',2.4,3);pad.rumble(1,500);break;
  case'warn':fx.beams.push({k:'warn',x:e[1],y:e[2],a:e[3],t:.75,l:.75});SFX.warn();break;
  case'burst':ring(e[1],e[2],30,'#ff4080',.3,2);SFX.boom();break;case'spit':SFX.spit();break;case'mine':SFX.mine();break;case'deploy':SFX.deploy();ring(e[1],e[2],14,'#70f090',.3,1);break;
  case'break':fx.flash=.6;fx.flashCol='#e070ff';fx.shake=12;fx.stop=.09;banner('HORDEBREAK!','#ffffff',1.5,3);SFX.brk();burst(p.x,p.y,60,'#e070ff',260,.8,2);pad.rumble(1,350);break;
  case'charged':banner('CHARGE FULL','#e070ff',1.2);SFX.charged();break;
  case'nuke':fx.flash=1;fx.flashCol='#fff8c0';fx.shake=16;fx.stop=.12;ring(p.x,p.y,270,'#ffe040',.8,6);SFX.nuke();pad.rumble(1,500);break;
  case'magnet':ring(p.x,p.y,200,'#ff70c0',.6,2);SFX.magnet();break;case'chrono':fx.flash=.4;fx.flashCol='#60e8ff';SFX.chrono();break;
  case'meteor':part(e[1],e[2]-60,0,420,.14,'#a0d0ff',2,0);ring(e[1],e[2],6,'#3898ff',.25,1);break;
  case'jackpot':banner('JACKPOT','#ffe040',1.8,3);burst(e[1],e[2],50,'#ffe060',200,.9,2);SFX.win();fx.stop=.08;break;case'escaped':banner('IT GOT AWAY','#8a96aa',1.4);break;
  case'chest':fx.chestT=0;fx.lockT=.3;break;
  case'clutch':fx.flash=.9;fx.flashCol='#ffffff';banner('SECOND WIND','#60e8ff',2,3);SFX.clutch();pad.rumble(1,400);break;
  case'dead':SFX.dead();fx.shake=14;burst(p.x,p.y,60,'#22d8f0',200,1,2);fx.stop=.3;break;case'win':SFX.win();banner('THE HORDE IS BROKEN','#ffe040',4,3);break}}
  R.ev.length=0}
function fxUpdate(dt){for(const a of[fx.parts,fx.nums,fx.beams,fx.rings,fx.banners,fx.toasts]){let w=0;for(let i=0;i<a.length;i++){const o=a[i];o.t-=dt;if(o.t>0)a[w++]=o}a.length=w}
  for(const q of fx.parts){q.x+=q.vx*dt;q.y+=q.vy*dt;const d=Math.pow(q.drag,dt);q.vx*=d;q.vy*=d}for(const n of fx.nums)n.y-=22*dt;
  fx.shake*=Math.pow(.002,dt);fx.flash-=dt*2.2;fx.hurt-=dt;fx.lockT-=dt;fx.pulse*=Math.pow(.1,dt);fx.lvlFlash-=dt*2;fx.noteT-=dt}

// ---------------------------------------------------------------- input
const K={},press=[],dbg={bot:null,speed:1};let lastPad=false,tch=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches);   // tch: show touch prompts and buttons
function toggleMute(){muted=!muted;if(master)master.gain.value=muted?0:(meta.vol==null?.5:meta.vol);fx.note=muted?'SOUND OFF':'SOUND ON';fx.noteT=1.2}
const pad={mx:0,my:0,prev:{},rumble(s,ms){try{for(const g of navigator.getGamepads?navigator.getGamepads():[])if(g&&g.vibrationActuator)g.vibrationActuator.playEffect('dual-rumble',{duration:ms,strongMagnitude:s,weakMagnitude:s*.6}).catch(()=>{});if(tch&&navigator.vibrate)navigator.vibrate(Math.min(70,ms/4))}catch(e){}}};
function act(a){initAudio();
  if(mode==='title'){const un=meta.unlocked||['pistol'],mt=meta.maxThreat||1;if(a==='ok')startRun();else if(a==='shop'){mode='shop';SFX.move()}
    else if((a==='left'||a==='right')&&un.length>1){meta.start=un[(un.indexOf(meta.start||'pistol')+(a==='left'?un.length-1:1))%un.length];SFX.move();save()}
    else if((a==='up'||a==='down')&&mt>1){meta.threat=clamp((meta.threat||1)+(a==='up'?1:-1),1,mt);SFX.move();save()}return}
  if(mode==='shop'){const ids=Object.keys(HB.SHOP);if(a==='up'){fx.shopSel=(fx.shopSel+ids.length-1)%ids.length;SFX.move()}else if(a==='down'){fx.shopSel=(fx.shopSel+1)%ids.length;SFX.move()}else if(a==='back'||a==='shop'){mode='title';SFX.move()}
    else if(a==='ok'){const id=ids[fx.shopSel],l=meta.shop[id]||0,c=HB.shopCost(id,l);if(l<HB.SHOP[id].max&&meta.coins>=c){meta.coins-=c;meta.shop[id]=l+1;save();SFX.pick();fx.flash=.25;fx.flashCol='#ffe040'}else SFX.hurt()}return}
  if(mode==='end'){if(fx.endT<1.2)return;if(a==='ok')startRun();else if(a==='shop'){mode='shop';SFX.move()}else if(a==='back')mode='title';return}
  if(mode==='pause'){if(a==='pause'||a==='ok')mode='play';else if(a==='quit'){endRun()}return}
  if(mode==='play'){if(a==='pause'&&R.state==='play'){mode='pause';return}
    if(R.state==='levelup'){if(a==='left'||a==='up'){fx.sel=(fx.sel+2)%3;SFX.move()}else if(a==='right'||a==='down'){fx.sel=(fx.sel+1)%3;SFX.move()}else if(fx.lockT<=0){if(a==='ok')press.push({pick:fx.sel});else if(a==='p1'||a==='p2'||a==='p3')press.push({pick:+a[1]-1});else if(a==='reroll')press.push({reroll:true})}}
    else if(R.state==='chest'){if(a==='ok'&&fx.chestT>.7+R.chest.items.length*.32)press.push({pick:0})}
    else if(a==='dash')press.push({dash:true});else if(a==='brk')press.push({brk:true})}}
const KMAP={Enter:'ok',NumpadEnter:'ok',Escape:'back',KeyP:'pause',KeyR:'reroll',Digit1:'p1',Digit2:'p2',Digit3:'p3',Numpad1:'p1',Numpad2:'p2',Numpad3:'p3',ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',KeyE:'brk',ShiftLeft:'brk',ShiftRight:'brk',KeyQ:'quit'};
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const c=e.code;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab','Enter'].includes(c))e.preventDefault();if(e.repeat)return;K[c]=true;lastPad=false;tch=false;
  if(c==='KeyM'){toggleMute();return}
  if(c==='Space'){if(mode!=='play')act('ok');else if(R.state==='play')act('dash');return}
  if(c==='Minus'||c==='Equal'||c==='NumpadSubtract'||c==='NumpadAdd'){meta.vol=clamp((meta.vol==null?.5:meta.vol)+(c==='Minus'||c==='NumpadSubtract'?-.1:.1),0,1);if(master&&!muted)master.gain.value=meta.vol;fx.note='VOLUME '+Math.round(meta.vol*10);fx.noteT=1.2;save();return}
  if(c==='Enter'&&mode==='play'&&R.state==='play'){act('brk');return}
  if(c==='Escape'&&(mode==='play'||mode==='pause')){act('pause');return}
  if(c==='KeyS'&&(mode==='title'||mode==='end')){act('shop');return}
  if(KMAP[c])act(KMAP[c])});
addEventListener('keyup',e=>{K[e.code]=false});
function autoPause(){for(const k in K)K[k]=false;fingers.clear();stick.id=null;stick.mx=stick.my=0;if(mode==='play'&&R&&R.state==='play')mode='pause'}
addEventListener('blur',autoPause);document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause()});
cv.addEventListener('pointerdown',()=>{initAudio();cv.focus()});
// ---- touch: drag anywhere and the fighter follows the drag, tap to dash, double tap for the Hordebreak.
// Menus register the areas that can be tapped as they draw (zones); a tap that lands on none of them is a game tap.
const zones=[],fingers=new Map(),JR=20,stick={id:null,ax:0,ay:0,x:0,y:0,mx:0,my:0};let lastTap=-9;
function zone(x,y,w,h,fn){if(tch)zones.push({x,y,w,h,fn})}
function toView(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]}
const where=()=>mode+(R?R.state:'');
function tap(x,y){for(let i=zones.length-1;i>=0;i--){const z=zones[i];if(x>=z.x&&x<z.x+z.w&&y>=z.y&&y<z.y+z.h){z.fn();return}}
  if(mode==='title')act('ok');else if(mode==='play'&&R.state==='chest')act('ok');
  else if(mode==='play'&&R.state==='play'){const now=performance.now();if(now-lastTap<340&&R.brk>=1&&R.brkT<=0){act('brk');lastTap=-9}else{act('dash');lastTap=now}}}
function tdown(e){if(e.pointerType==='mouse')return;e.preventDefault();initAudio();tch=true;lastPad=false;const[x,y]=toView(e);
  fingers.set(e.pointerId,{sx:x,sy:y,t:performance.now(),far:false,at:where(),locked:fx.lockT>0});
  if(stick.id==null&&mode==='play'&&R.state==='play'){stick.id=e.pointerId;stick.ax=stick.x=x;stick.ay=stick.y=y;stick.mx=stick.my=0}}
function tmove(e){const f=fingers.get(e.pointerId);if(!f)return;e.preventDefault();const[x,y]=toView(e);if(hyp(x-f.sx,y-f.sy)>9)f.far=true;
  if(e.pointerId!==stick.id)return;stick.x=x;stick.y=y;let dx=x-stick.ax,dy=y-stick.ay;const d=hyp(dx,dy);
  if(d>JR){stick.ax=x-dx/d*JR;stick.ay=y-dy/d*JR;dx=x-stick.ax;dy=y-stick.ay}   // the anchor trails the finger, so a change of direction is felt at once
  const m=hyp(dx,dy);if(m>JR*.3){stick.mx=dx/m;stick.my=dy/m}else stick.mx=stick.my=0}
function tup(e){const f=fingers.get(e.pointerId);if(!f)return;fingers.delete(e.pointerId);initAudio();if(e.pointerId===stick.id){stick.id=null;stick.mx=stick.my=0}
  if(e.type==='pointerup'&&!f.far&&!f.locked&&performance.now()-f.t<350&&f.at===where())tap(f.sx,f.sy)}
addEventListener('pointerdown',tdown,{passive:false});addEventListener('pointermove',tmove,{passive:false});addEventListener('pointerup',tup);addEventListener('pointercancel',tup);
for(const n of['touchstart','touchmove','gesturestart','contextmenu','dblclick'])document.addEventListener(n,e=>{if(tch||n.startsWith('touch'))e.preventDefault()},{passive:false});
function btn(label,cx,y,w,fn,col='#c8d0dc',h=15){const x=Math.round(cx-w/2);panel(x,y,w,h,col,'rgba(16,20,32,.96)');text(label,cx,y+((h-5)>>1),col,1,1);zone(x-3,y-3,w+6,h+6,fn)}
function pollPad(){let g=null;try{for(const q of navigator.getGamepads?navigator.getGamepads():[])if(q&&q.connected&&q.mapping==='standard'){g=q;break}}catch(e){}pad.mx=pad.my=0;if(!g)return;
  const b=i=>!!(g.buttons[i]&&g.buttons[i].pressed),ax=g.axes[0]||0,ay=g.axes[1]||0,now={};if(hyp(ax,ay)>.25){pad.mx=ax;pad.my=ay}if(b(14))pad.mx=-1;if(b(15))pad.mx=1;if(b(12))pad.my=-1;if(b(13))pad.my=1;
  const inMenu=mode!=='play'||R.state!=='play';now.ok=inMenu&&b(0);now.dash=!inMenu&&(b(0)||b(5)||b(7));now.brk=!inMenu&&(b(1)||b(2)||b(4)||b(6));now.back=inMenu&&b(1);now.reroll=b(3);now.pause=b(9);now.shop=inMenu&&b(2);now.quit=b(8);
  now.left=inMenu&&(ax<-.6||b(14));now.right=inMenu&&(ax>.6||b(15));now.up=inMenu&&(ay<-.6||b(12));now.down=inMenu&&(ay>.6||b(13));
  for(const k in now){if(now[k]&&!pad.prev[k]){lastPad=true;tch=false;act(k)}}pad.prev=now}
function input(){const o=press.length?press.shift():{};o.mx=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)+pad.mx+stick.mx;o.my=(K.KeyS||K.ArrowDown?1:0)-(K.KeyW||K.ArrowUp?1:0)+pad.my+stick.my;if(dbg.bot)Object.assign(o,dbg.bot(R));return o}

// ---------------------------------------------------------------- drawing: the fight
function img(i,x,y){ctx.drawImage(i,Math.round(x),Math.round(y))}
function drawWorld(){const p=R.p,sx=(rnd()-.5)*fx.shake,sy=(rnd()-.5)*fx.shake;cam.x+=(p.x-W/2-cam.x)*.18;cam.y+=(p.y-H/2-cam.y)*.18;const cx=Math.round(cam.x+sx),cy=Math.round(cam.y+sy);
  const gx=((cx%256)+256)%256,gy=((cy%256)+256)%256;for(let y=-gy;y<H;y+=256)for(let x=-gx;x<W;x+=256)ctx.drawImage(GROUND,x,y);
  if(R.brkT>0){ctx.fillStyle='rgba(160,60,220,'+(.1+.05*Math.sin(T*18))+')';ctx.fillRect(0,0,W,H)}if(R.chronoT>0){ctx.fillStyle='rgba(40,120,200,.16)';ctx.fillRect(0,0,W,H)}
  const on=(x,y,m)=>x>cx-m&&x<cx+W+m&&y>cy-m&&y<cy+H+m;
  for(const m of R.mines){if(!on(m.x,m.y,8))continue;const X=Math.round(m.x-cx),Y=Math.round(m.y-cy);R4(ctx,X-2,Y-1,5,3,INK);R4(ctx,X-1,Y-2,3,5,INK);R4(ctx,X-1,Y-1,3,3,m.fuse>0||Math.floor(T*4)%2?'#ff4060':'#7a1830');if(m.fuse>0)R4(ctx,X,Y,1,1,'#fff')}
  for(const t of R.turrets){const X=Math.round(t.x-cx),Y=Math.round(t.y-cy);if(t.t<2&&Math.floor(T*8)%2)continue;img(TUR,X-3,Y-3);ctx.fillStyle='#d8ffe0';for(let k=3;k<8;k++)ctx.fillRect(Math.round(X+Math.cos(t.a)*k),Math.round(Y+Math.sin(t.a)*k),1,1)}
  // pickups
  for(const d of R.drops){if(!on(d.x,d.y,12))continue;const X=d.x-cx,Y=d.y-cy;
    if(d.k==='xp'){const s=d.v>=25?DS.xp25:d.v>=5||d.met?DS.xp5:DS.xp1;if(d.life<1e8&&d.life-d.t<3&&Math.floor(T*10)%2)continue;img(s,X-(s.width>>1),Y-(s.height>>1)-(Math.sin(T*6+d.x)>.6?1:0))}
    else if(d.k==='coin')img(DS.coin,X-2,Y-2);
    else{const s=DS[d.k],bob=Math.sin(T*4+d.x)*1.5;if(d.life-d.t<4&&Math.floor(T*8)%2)continue;if(d.k!=='heart'){const c=d.k==='chest'?'#ffe060':TREAT[d.k][1];ctx.globalAlpha=.25+.15*Math.sin(T*6);R4(ctx,Math.round(X)-1,0,3,Math.round(Y),c);ctx.globalAlpha=1;
        ctx.strokeStyle=c;ctx.lineWidth=1;ctx.beginPath();ctx.arc(Math.round(X)+.5,Math.round(Y)+.5,9+((T*14)%8),0,TAU);ctx.globalAlpha=1-((T*14)%8)/8;ctx.stroke();ctx.globalAlpha=1}
      img(s,X-(s.width>>1),Y-(s.height>>1)+bob)}}
  // enemies
  for(const e of R.en){if(!on(e.x,e.y,36))continue;const S=ES[e.T.id],f=e.flash>0?S.w:S.f[Math.floor(e.an)%2],sc=e.T.boss?2+e.tier*.35:e.elite?1.6:1,w=f.width*sc,h=f.height*sc,X=Math.round(e.x-cx-w/2),Y=Math.round(e.y-cy-h/2);
    if(e.elite||e.T.boss){ctx.globalAlpha=.3+.2*Math.sin(T*8);ctx.fillStyle=e.T.boss?'#ff4080':'#ffe060';ctx.beginPath();ctx.ellipse(X+w/2,Y+h/2,w*.75,h*.75,0,0,TAU);ctx.fill();ctx.globalAlpha=1}
    if(sc===1)ctx.drawImage(f,X,Y);else ctx.drawImage(f,X,Y,Math.round(w),Math.round(h));
    if(e.burnT>0&&rnd()<.25)part(e.x+(rnd()-.5)*6,e.y-3,0,-30,.25,'#ff9030');if(e.slowT>0)R4(ctx,X+(w>>1),Y-2,1,1,'#70c8ff');
    if((e.elite||e.T.id==='goblin')&&e.hp<e.mhp){R4(ctx,X,Y-3,Math.round(w),2,INK);R4(ctx,X,Y-3,Math.round(w*clamp(e.hp/e.mhp,0,1)),2,'#ffe060')}}
  // flame cone and saw blades belong to the player
  for(const w of R.weapons){if(w.id==='flame'&&w.on){const hot=w.lvl===6;for(let i=0;i<4;i++){const a=w.a+(rnd()-.5)*2*w.arc,s=w.rng/.28*(.6+rnd()*.5);part(p.x+Math.cos(a)*6,p.y+Math.sin(a)*6,Math.cos(a)*s,Math.sin(a)*s,.26,hot?(rnd()<.5?'#a0e0ff':'#ffffff'):(rnd()<.5?'#ff9030':'#ffe060'),2,.5)}}
    if(w.id==='saws'&&w.pos)for(let i=0;i<w.pos.length;i+=2)img(SAW[Math.floor(T*20)%2],w.pos[i]-cx-2,w.pos[i+1]-cy-2)}
  // player
  {const X=Math.round(p.x-cx),Y=Math.round(p.y-cy),f=p.inv>0&&fx.hurt>0?PLW:PL[p.moving?Math.floor(T*9)%2:0];
    if(p.dashT>0||R.brkT>0)for(let i=0;i<2;i++)part(p.x+(rnd()-.5)*6,p.y+(rnd()-.5)*8,-p.dx*.1,-p.dy*.1,.25,R.brkT>0?'#e070ff':'#22d8f0',2);
    ctx.globalAlpha=.16+.05*Math.sin(T*5);ctx.fillStyle='#22d8f0';ctx.beginPath();ctx.ellipse(X,Y+1,13,10,0,0,TAU);ctx.fill();ctx.globalAlpha=.4;ctx.fillStyle='#000';ctx.beginPath();ctx.ellipse(X,Y+6,5,2,0,0,TAU);ctx.fill();ctx.globalAlpha=p.inv>0&&fx.hurt<=0&&Math.floor(T*20)%2?.55:1;
    if(p.fx<0){ctx.save();ctx.translate(X+5,Y-6);ctx.scale(-1,1);ctx.drawImage(f,0,0);ctx.restore()}else ctx.drawImage(f,X-5,Y-6);ctx.globalAlpha=1;
    const hp=clamp(p.hp/R.st.maxHp,0,1);R4(ctx,X-11,Y+9,23,4,INK);R4(ctx,X-10,Y+10,21,2,'#3a2030');R4(ctx,X-10,Y+10,Math.round(21*hp),2,hp<.3?'#ff3040':hp<.6?'#ffb040':'#50e880');
    if(p.dashCd>0){R4(ctx,X-7,Y+12,Math.round(15*clamp(1-p.dashCd/2.1,0,1)),1,'#3a7a90')}}
  // shots and sparks glow
  ctx.globalCompositeOperation='lighter';
  for(const b of R.bul){const X=b.x-cx,Y=b.y-cy,c=b.k===1?'#ff9838':b.k===2?'#60e8ff':b.k===3?'#ffffff':'#ffe060';ctx.fillStyle=c;if(b.k===3){ctx.fillRect(X-1|0,Y-1|0,3,3);if(rnd()<.6)part(b.x,b.y,(rnd()-.5)*20,(rnd()-.5)*20,.3,'#8a6a50',1,.1,false)}else{ctx.fillRect(X|0,Y|0,2,2);ctx.globalAlpha=.5;ctx.fillRect(X-b.vx*.012|0,Y-b.vy*.012|0,2,2);ctx.fillRect(X-b.vx*.024|0,Y-b.vy*.024|0,1,1);ctx.globalAlpha=1}}
  for(const q of fx.parts){if(!q.glow)continue;ctx.globalAlpha=clamp(q.t/q.l*1.6,0,1);ctx.fillStyle=q.col;ctx.fillRect(q.x-cx|0,q.y-cy|0,q.sz,q.sz)}ctx.globalAlpha=1;
  for(const b of fx.beams){const f=b.t/b.l;if(b.k==='rail'){ctx.save();ctx.translate(b.x-cx,b.y-cy);ctx.rotate(b.a);ctx.fillStyle='rgba(176,128,255,'+f+')';ctx.fillRect(4,-b.w*f,330,b.w*2*f);ctx.fillStyle='rgba(255,255,255,'+f+')';ctx.fillRect(4,-1,330,2);ctx.restore()}
    else if(b.k==='zap'){ctx.strokeStyle='rgba(140,210,255,'+f+')';ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<b.pts.length;i+=2){const X=b.pts[i]-cx+(i?(rnd()-.5)*5:0),Y=b.pts[i+1]-cy+(i?(rnd()-.5)*5:0);if(i)ctx.lineTo(X,Y);else ctx.moveTo(X,Y)}ctx.stroke();ctx.strokeStyle='rgba(255,255,255,'+f+')';ctx.lineWidth=1;ctx.stroke()}}
  for(const r of fx.rings){const f=r.t/r.l;ctx.strokeStyle=r.col;ctx.globalAlpha=f;ctx.lineWidth=r.w*f+.5;ctx.beginPath();ctx.arc(r.x-cx,r.y-cy,r.r*(1-f*f*.8),0,TAU);ctx.stroke()}ctx.globalAlpha=1;
  ctx.globalCompositeOperation='source-over';
  for(const q of fx.parts){if(q.glow)continue;ctx.globalAlpha=clamp(q.t/q.l,0,1)*.6;ctx.fillStyle=q.col;ctx.fillRect(q.x-cx|0,q.y-cy|0,2,2)}ctx.globalAlpha=1;
  for(const b of fx.beams)if(b.k==='warn'){ctx.save();ctx.translate(b.x-cx,b.y-cy);ctx.rotate(b.a);ctx.fillStyle='rgba(255,40,80,'+(.15+.25*(1-b.t/b.l))+')';ctx.fillRect(0,-14,220,28);ctx.restore()}
  // enemy shots stay sharp and bright so they can be read
  for(const b of R.ebul){const X=Math.round(b.x-cx),Y=Math.round(b.y-cy);R4(ctx,X-2,Y-1,5,3,'#ff3080');R4(ctx,X-1,Y-2,3,5,'#ff3080');R4(ctx,X-1,Y-1,3,3,'#ffd0e8')}
  for(const n of fx.nums)textO(n.s,n.x-cx,n.y-cy,n.col,n.sc,1);
  ctx.drawImage(vig(),0,0);
  if(fx.hurt>0||p.hp<R.st.maxHp*.3){const a=Math.max(fx.hurt,p.hp<R.st.maxHp*.3?.12+.08*Math.sin(T*7):0);const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.max(W,H)*.6);g.addColorStop(0,'rgba(255,0,40,0)');g.addColorStop(1,'rgba(255,0,40,'+clamp(a*1.6,0,.7)+')');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
  // arrows to things worth chasing that are off screen
  const arrow=(x,y,col)=>{const dx=x-(cx+W/2),dy=y-(cy+H/2);if(Math.abs(dx)<W/2-6&&Math.abs(dy)<H/2-6)return;const s=Math.min((W/2-10)/Math.abs(dx||1),(H/2-12)/Math.abs(dy||1)),X=W/2+dx*s,Y=H/2+dy*s,a=Math.atan2(dy,dx);ctx.save();ctx.translate(X,Y);ctx.rotate(a);ctx.fillStyle=INK;ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(-5,-6);ctx.lineTo(-5,6);ctx.fill();ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(4,0);ctx.lineTo(-4,-4);ctx.lineTo(-4,4);ctx.fill();ctx.restore()};
  if(Math.floor(T*5)%3){for(const d of R.drops)if(d.k!=='xp'&&d.k!=='coin'&&d.k!=='heart')arrow(d.x,d.y,d.k==='chest'?'#ffe060':TREAT[d.k][1]);let g=0;for(const e of R.en)if(e.T.boss||e.T.flee||e.elite||(e.T.orbit&&g++%9===0))arrow(e.x,e.y,e.T.boss?'#ff4080':e.T.flee?'#40d8c0':'#ffe060')}}
function bar(x,y,w,h,f,col,back='#0a0b12'){R4(ctx,x-1,y-1,w+2,h+2,back);R4(ctx,x,y,Math.round(w*clamp(f,0,1)),h,col)}
function drawHud(){const p=R.p,t=Math.floor(R.t),okk=lastPad?'B':'E';
  bar(0,0,W,4,R.xp/R.xpNext,fx.lvlFlash>0?'#ffffff':'#38d878','#0a0b12');textO('LV '+R.lvl,4,7,'#c8ffd8');if(R.threat>1)textO('THREAT '+R.threat,8+textW('LV '+R.lvl),7,'#ff5040');
  textO(String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0'),W/2,7,'#ffffff',2,1);
  textO(R.kills+' KILLS',W-4,7,'#ffffff',1,2);textO(Math.floor(R.coins)+' COINS',W-4,15,'#ffe060',1,2);
  {const mh=R.st.maxHp,f=clamp(p.hp/mh,0,1),low=f<.3,col=low?(Math.floor(T*5)%2?'#ff3040':'#ff8090'):f<.6?'#ffb040':'#50e880',bx=17,bw=84,by=H>W?21:15;
    fx.hpG=fx.hpG==null||fx.hpG<f?f:Math.max(f,fx.hpG-.006);textO('HP',4,by+1,low?'#ff8090':'#ffffff');
    R4(ctx,bx-1,by-1,bw+2,9,fx.hurt>0?'#ffffff':INK);R4(ctx,bx,by,bw,7,'#1a1420');R4(ctx,bx,by,Math.round(bw*fx.hpG),7,'#f4f0e0');R4(ctx,bx,by,Math.round(bw*f),7,col);R4(ctx,bx,by,Math.round(bw*f),2,'rgba(255,255,255,.28)');
    const n=Math.max(p.hp>0?1:0,Math.ceil(p.hp))+' / '+Math.round(mh);textO(n,bx+bw+4,by+1,low?'#ff8090':'#ffffff');for(let i=0;i<R.lives;i++)img(DS.heart,bx+bw+8+textW(n)+i*9,by)}
  if(R.boss){const b=R.boss,y=H>W?36:30;bar(W/2-90,y,180,4,b.hp/b.mhp,'#ff4080');textO('THE BIG ONE',W/2,y+6,'#ff9ab8',1,1)}
  const hy=H>W?33:27;if(tch&&R.state==='play'){R4(ctx,4,hy,13,13,INK);R4(ctx,7,hy+3,2,7,'#c8d0dc');R4(ctx,12,hy+3,2,7,'#c8d0dc');zone(0,hy-5,28,24,()=>act('pause'))}
  // levels that upgraded something without stopping play
  {let ty=hy+(tch?18:1);for(const o of fx.toasts){const u=upInfo(o),sl=Math.round(-60*clamp(1-(o.l-o.t)*7,0,1));ctx.globalAlpha=clamp(o.t*2,0,1);R4(ctx,3+sl,ty-1,9,9,INK);img(iconOf(o),4+sl,ty);textO(o.kind==='coin'?'LEVEL UP  +2 COINS':u.name+'  LV '+o.lvl,16+sl,ty+1,u.col);ctx.globalAlpha=1;ty+=11}}
  if(stick.id!=null&&R.state==='play'){ctx.globalAlpha=.3;ctx.strokeStyle='#ffffff';ctx.lineWidth=1;ctx.beginPath();ctx.arc(stick.ax,stick.ay,JR,0,TAU);ctx.stroke();ctx.globalAlpha=.45;ctx.fillStyle='#60e8ff';ctx.beginPath();ctx.arc(stick.x,stick.y,6,0,TAU);ctx.fill();ctx.globalAlpha=1}
  // combo
  if(R.combo>=5){const c=R.combo,sc=c>=120?3:2,col=c>=360?'#c060ff':c>=120?'#ff5040':c>=25?'#ff9838':'#ffe040',y=44+(fx.pulse>.5?-1:0);textO('x'+c,W-6,y,col,sc,2);bar(W-46,y+sc*5+3,40,2,R.comboT/2.6,col)}
  // charge meter
  {const full=R.brk>=1,on=R.brkT>0,x=W/2-50,y=H-12;bar(x,y,100,5,on?R.brkT/7:R.brk,on?'#ffffff':full?(Math.floor(T*6)%2?'#ffffff':'#e070ff'):'#8a40b0');textO(on?'HORDEBREAK':full?(tch?'DOUBLE TAP: HORDEBREAK':'PRESS '+okk+': HORDEBREAK'):'CHARGE',W/2,y-8,full||on?'#ffffff':'#8a6aa8',1,1)}
  // loadout
  let x=4;for(const w of R.weapons){R4(ctx,x-1,H-12,9,9,INK);img(IC[w.id],x,H-11);for(let i=0;i<w.lvl;i++)R4(ctx,x+i+(i>2?1:0),H-2,1,1,w.lvl===6?'#ffe040':'#c8d0dc');x+=12}
  x=4;for(const id in R.passives){R4(ctx,x-1,H-24,9,9,INK);img(iconOf({id}),x,H-23);x+=10}
  if(R.chronoT>0)textO('TIME SLOWED',W/2,H-32,'#60e8ff',1,1);
  let by=H>W?96:46;for(const b of fx.banners){const f=b.t/b.l,pop=f>.9?1+(f-.9)*6:1;let sc=Math.max(1,Math.round(b.sc*pop));while(sc>1&&textW(b.s,sc)>W-8)sc--;ctx.globalAlpha=clamp(b.t*3,0,1);textO(b.s,W/2,by,b.col,sc,1);ctx.globalAlpha=1;by+=sc*5+6}
  if(R.t<14&&!meta.runs&&R.state==='play'){ctx.globalAlpha=clamp(14-R.t,0,1);textO(tch?'DRAG ANYWHERE: MOVE   TAP: DASH':lastPad?'STICK: MOVE   A: DASH':'WASD OR ARROWS: MOVE   SPACE: DASH',W/2,H-52,'#c8d0dc',1,1);textO('YOUR WEAPONS FIRE ON THEIR OWN',W/2,H-42,'#c8d0dc',1,1);ctx.globalAlpha=1}}
function panel(x,y,w,h,col='#2a3448',fill='rgba(8,10,16,.93)'){R4(ctx,x,y,w,h,fill);ctx.strokeStyle=col;ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,w-1,h-1)}
function upInfo(o){if(o.kind==='w'){const Wp=HB.WEAPONS[o.id];return{name:o.lvl===6?Wp.evo:Wp.name,tag:o.lvl===1?'NEW WEAPON':o.lvl===6?'OVERCLOCK':'LEVEL '+o.lvl,desc:Wp.desc[o.lvl-1],col:WCOL[o.id]}}
  if(o.kind==='p'){const P=HB.PASSIVES[o.id];return{name:P.name,tag:o.lvl===1?'NEW GEAR':'LEVEL '+o.lvl,desc:P.desc,col:PCOL[o.id]}}
  return o.kind==='heal'?{name:'FIELD DRESSING',tag:'',desc:'HEAL 40',col:PCOL.heal}:{name:'LOOSE CHANGE',tag:'',desc:'+6 COINS',col:PCOL.coin}}
function card(o,x,y,w,h,sel,key){const u=upInfo(o),hot=o.kind==='w'&&(o.lvl===1||o.lvl===6);panel(x,y-(sel?4:0),w,h,sel?'#ffffff':u.col,sel?'rgba(20,26,40,.97)':'rgba(8,10,16,.93)');y-=sel?4:0;
  R4(ctx,x+1,y+1,w-2,3,u.col);if(key!=null)text(key,x+4,y+8,'#6a7890');const ic=iconOf(o);ctx.drawImage(ic,Math.round(x+w/2-14),y+12,28,28);
  text(u.name,x+w/2,y+46,'#ffffff',1,1);if(u.tag)text(u.tag,x+w/2,y+55,hot?'#ffe040':u.col,1,1);wrap(u.desc,w-10).forEach((l,i)=>text(l,x+w/2,y+67+i*8,'#b8c2d0',1,1))}
function drawLevelUp(){const tall=H>W,cw=tall?220:120,ch=tall?92:112;R4(ctx,0,0,W,H,'rgba(4,6,12,.7)');textO('LEVEL UP',W/2,tall?26:34,'#ffe040',4,1);textO(tch?'TAP ONE':'CHOOSE ONE',W/2,tall?52:60,'#c8d0dc',1,1);
  R.offer.forEach((o,i)=>{const x=tall?W/2-110:W/2-190+i*130,y=tall?70+i*100:84;card(o,x,y,cw,ch,!tch&&i===fx.sel,tch?null:i+1);zone(x,y,cw,ch,()=>{if(fx.lockT<=0)press.push({pick:i})})});
  let y=tall?376:212;if(tch){if(R.rerolls>0)btn('REROLL  ('+R.rerolls+' LEFT)',W/2,y,116,()=>act('reroll'),'#8a96aa');y+=10}
  else{textO(lastPad?'LEFT / RIGHT THEN A':'LEFT / RIGHT THEN ENTER, OR PRESS 1 2 3',W/2,y,'#c8d0dc',1,1);if(R.rerolls>0)textO((lastPad?'Y':'R')+': REROLL ('+R.rerolls+' LEFT)',W/2,y+12,'#8a96aa',1,1)}
  if(R.pend>1)textO('+'+(R.pend-1)+' MORE',W/2,y+24,'#ffe040',1,1)}
function drawChest(dt){fx.chestT+=dt;const c=R.chest,t=fx.chestT,n=c.items.length,tall=H>W;R4(ctx,0,0,W,H,'rgba(4,6,12,.72)');textO(n>=5?'MOTHERLODE':n>=3?'RICH CRATE':'CRATE',W/2,30,n>=5?'#ff40a0':n>=3?'#ffe040':'#c8a050',4,1);
  if(t<.7){const jx=(rnd()-.5)*t*8;ctx.drawImage(DS.chest,Math.round(W/2-24+jx),tall?200:110,48,32);return}
  const shown=Math.min(n,Math.floor((t-.7)/.32)+1),cw=n>3?84:110,gap=6,tw=n*cw+(n-1)*gap;if(shown>(fx.chestShown||0)){SFX.chest(shown);fx.flash=.2;fx.flashCol='#ffe040'}fx.chestShown=shown;
  for(let i=0;i<shown;i++){if(!tall)card(c.items[i],W/2-tw/2+i*(cw+gap),80,cw,112,false,null);else if(n>3)card(c.items[i],i===n-1&&n%2?W/2-64:W/2-131+(i%2)*134,66+(i>>1)*98,128,92,false,null);else card(c.items[i],W/2-110,(n===1?150:66)+i*100,220,92,false,null)}
  if(shown>=n&&t>.7+n*.32){const y=tall?376:204;textO('+'+c.coins+' COINS',W/2,y,'#ffe060',2,1);if(Math.floor(T*3)%2)textO(tch?'TAP TO CONTINUE':lastPad?'A: CONTINUE':'ENTER: CONTINUE',W/2,y+22,'#ffffff',1,1)}}

// ---------------------------------------------------------------- drawing: menus
function backdrop(){const o=(T*14)%256;for(let y=-256;y<H;y+=256)for(let x=-256;x<W;x+=256)ctx.drawImage(GROUND,x+o,y+o*.6);
  for(let i=0;i<26;i++){const k=Object.keys(ES)[i%6],s=ES[k].f[Math.floor(T*5+i)%2],x=((i*97+T*(18+i%5*6))%(W+40))-20,y=(i*53)%H;ctx.globalAlpha=.5;img(s,x,y);ctx.globalAlpha=1}ctx.drawImage(vig(),0,0);R4(ctx,0,0,W,H,'rgba(4,6,12,.45)')}
function logo(y){const s='HORDEBREAK';for(let i=3;i>0;i--)text(s,W/2+i,y+i,i===3?'#3a1050':'#8a40b0',6,1);text(s,W/2,y,'#ffffff',6,1);R4(ctx,W/2-118,y+34,236,2,'#e070ff')}
function drawTitle(){const tall=H>W,un=meta.unlocked||['pistol'],mt=meta.maxThreat||1,st=un.includes(meta.start)?meta.start:'pistol',thr=clamp(meta.threat||1,1,mt);backdrop();let y=tall?64:40;logo(y);y+=46;
  textO('THEY COME IN WAVES. YOU COME BACK STRONGER.',W/2,y,'#c8d0dc',1,1);y+=tall?44:32;
  if(Math.floor(T*2)%2)textO(tch?'TAP TO DEPLOY':lastPad?'PRESS A TO DEPLOY':'PRESS ENTER TO DEPLOY',W/2,y,'#ffe040',2,1);
  if(tch){y+=tall?26:14;btn('ARMORY   '+(meta.coins||0)+' COINS',W/2,y,130,()=>act('shop'),'#ffe060',13);y+=17;const two=un.length>1&&mt>1;
    if(un.length>1)btn('START: '+HB.WEAPONS[st].name+' >',two?W/2-66:W/2,y,126,()=>act('right'),'#60e8ff',11);if(mt>1)btn('THREAT '+thr+' OF '+mt+' >',two?W/2+66:W/2,y,126,()=>{meta.threat=thr%mt+1;SFX.move();save()},'#ff8070',11);y+=tall?26:11;
    btn(muted?'SOUND OFF':'SOUND ON',W-32,6,54,toggleMute,'#8a96aa',11)}
  else{y+=tall?26:20;textO((lastPad?'X':'S')+': ARMORY   '+(meta.coins||0)+' COINS',W/2,y,'#ffe060',1,1);let s='';if(un.length>1)s='< START WITH '+HB.WEAPONS[st].name+' >';if(mt>1)s+=(s?'     ':'')+'UP / DOWN: THREAT '+thr+' OF '+mt;if(s)textO(s,W/2,y+11,'#60e8ff',1,1);y+=tall?34:22}
  const pw=Math.min(300,W-12),x0=W/2-pw/2;panel(x0,y,pw,72);
  const L=tch?[['DRAG ANYWHERE','MOVE'],['TAP','DASH THROUGH DANGER'],['DOUBLE TAP','HORDEBREAK WHEN CHARGED'],['TOP LEFT','PAUSE']]:lastPad?[['STICK','MOVE'],['A','DASH THROUGH DANGER'],['B','HORDEBREAK WHEN CHARGED'],['START','PAUSE']]:[['WASD / ARROWS','MOVE'],['SPACE','DASH THROUGH DANGER'],['E OR ENTER','HORDEBREAK WHEN CHARGED'],['P','PAUSE'],['M  - +','SOUND, VOLUME']];
  L.forEach((r,i)=>{text(r[0],x0+10,y+8+i*9,'#ffe040');text(r[1],x0+(tall?74:90),y+8+i*9,'#c8d0dc')});text('YOUR WEAPONS AIM AND FIRE ON THEIR OWN.',x0+10,y+8+5*9+4,'#8a96aa');y+=84;
  if(meta.runs){const b=meta.best||0,a='RUNS '+meta.runs+'   BEST '+Math.floor(b/60)+':'+String(b%60).padStart(2,'0')+(meta.wins?'   WINS '+meta.wins:''),c='MOST KILLS '+(meta.bestKills||0)+'   BEST COMBO '+(meta.bestCombo||0);
    if(tall){textO(a,W/2,y,'#8a96aa',1,1);textO(c,W/2,y+10,'#8a96aa',1,1)}else textO(a+'   '+c,W/2,y,'#8a96aa',1,1)}}
function drawShop(){const tall=H>W,pw=Math.min(340,W-12),x0=W/2-pw/2,rh=tall?27:20;backdrop();textO('ARMORY',W/2,18,'#ffe040',4,1);textO((meta.coins||0)+' COINS',W/2,46,'#ffe060',2,1);const ids=Object.keys(HB.SHOP);
  ids.forEach((id,i)=>{const S=HB.SHOP[id],l=meta.shop[id]||0,y=68+i*rh,sel=i===fx.shopSel,c=HB.shopCost(id,l),maxed=l>=S.max;panel(x0,y,pw,rh-2,sel?'#ffffff':'#2a3448',sel?'rgba(26,32,48,.97)':'rgba(8,10,16,.9)');
    text(S.name,x0+8,y+6,sel?'#ffffff':'#c8d0dc');text(S.desc,tall?x0+8:x0+72,tall?y+15:y+6,'#8a96aa');for(let k=0;k<S.max;k++)R4(ctx,(tall?x0+96:W/2+50)+k*6,y+6,4,5,k<l?'#ffe040':'#2a3448');text(maxed?'MAX':c+' C',x0+pw-8,y+6,maxed?'#50e880':meta.coins>=c?'#ffe060':'#a04050',1,2);
    zone(x0,y,pw,rh-2,()=>{if(fx.shopSel===i)act('ok');else{fx.shopSel=i;SFX.move()}})});
  if(tch){textO('TAP TO SELECT   TAP AGAIN TO BUY',W/2,H-36,'#8a96aa',1,1);btn('BACK',W/2,H-25,80,()=>act('back'))}
  else{textO(lastPad?'UP / DOWN   A: BUY   B: BACK':'UP / DOWN   ENTER: BUY   ESC: BACK',W/2,H-26,'#c8d0dc',1,1);textO('UPGRADES ARE PERMANENT',W/2,H-14,'#8a96aa',1,1)}}
function drawEnd(dt){fx.endT+=dt;const win=R.state==='win',t=Math.floor(R.t),st=HB.style(R.prof),tall=H>W,pw=Math.min(300,W-12),x0=W/2-pw/2,y0=tall?86:62;R4(ctx,0,0,W,H,'rgba(4,6,12,'+clamp(fx.endT*1.2,0,.8)+')');if(fx.endT<.5)return;
  textO(win?'HORDE BROKEN':'OVERRUN',W/2,y0-42,win?'#ffe040':'#ff4060',5,1);if(newBest&&!win)textO('NEW BEST TIME',W/2,y0-10,'#60e8ff',1,1);
  panel(x0,y0,pw,tall?154:104);const rows=[['SURVIVED',Math.floor(t/60)+':'+String(t%60).padStart(2,'0')],['KILLS',R.kills],['BEST COMBO','x'+R.maxCombo],['LEVEL',R.lvl],['CLOSE CALLS',R.grazes]];
  rows.forEach((r,i)=>{text(r[0],x0+12,y0+10+i*10,'#8a96aa');text(r[1],tall?x0+pw-12:W/2-20,y0+10+i*10,'#ffffff',1,2)});
  {const lx=tall?x0+12:W/2+4,ly=tall?y0+64:y0+10;text('LOADOUT',lx,ly,'#8a96aa');R.weapons.forEach((w,i)=>{img(IC[w.id],lx+i*12,ly+10);text(w.lvl,lx+2+i*12,ly+20,w.lvl===6?'#ffe040':'#c8d0dc')});Object.keys(R.passives).forEach((id,i)=>img(iconOf({id}),lx+i*10,ly+32))}
  {const sy=tall?y0+114:y0+66;text('YOUR STYLE:',x0+12,sy,'#8a96aa');text(st[1],x0+12+textW('YOUR STYLE: ')+4,sy,'#e070ff');text(st[2],x0+12,sy+10,'#c8d0dc');
    const u=[];for(const id of pay.unlocks||[])u.push('UNLOCKED: START WITH '+HB.WEAPONS[id].name+'.');if(pay.threat)u.push('UNLOCKED: THREAT '+pay.threat+'.');wrap(u.length?u.join(' '):'TAKE A WEAPON TO ITS FINAL FORM TO START WITH IT.',pw-24).slice(0,2).forEach((l,i)=>text(l,x0+12,sy+22+i*8,u.length?'#60e8ff':'#5a6478'))}
  let y=tall?y0+172:178;fx.tally=Math.min(pay.total,fx.tally+Math.max(1,pay.total/50));textO('+'+Math.floor(fx.tally)+' COINS',W/2,y,'#ffe060',3,1);if(fx.tally<pay.total&&lim('tally',50))tone(900+fx.tally/pay.total*900,.04,'square',.05);
  textO('TOTAL '+meta.coins,W/2,y+22,'#c8a050',1,1);
  if(fx.endT>1.2){if(tch){btn('GO AGAIN',W/2,y+36,130,()=>act('ok'),'#ffe040',19);btn('ARMORY',W/2-45,y+62,80,()=>act('shop'));btn('TITLE',W/2+45,y+62,80,()=>act('back'))}
    else{if(Math.floor(T*2)%2)textO(lastPad?'A: GO AGAIN':'ENTER: GO AGAIN',W/2,y+42,'#ffffff',2,1);textO(lastPad?'X: ARMORY   B: TITLE':'S: ARMORY   ESC: TITLE',W/2,y+64,'#c8d0dc',1,1)}}}

// ---------------------------------------------------------------- frame loop
function frame(ts){const dt=Math.min(.05,(ts-last)/1000||0);last=ts;T+=dt;pollPad();zones.length=0;
  if(mode==='play'){R.port=H>W;if(fx.stop>0)fx.stop-=dt;else{acc+=dt*dbg.speed;let n=0;const mx=4*dbg.speed;while(acc>=STEP&&n++<mx){HB.step(R,STEP,input());events();acc-=STEP;if(R.state==='dead'||R.state==='win'){endRun();break}}if(n>=mx)acc=0}
    heat+=(clamp(R.en.length/160+R.combo/300,0,1)-heat)*.02;music();
    if(R.state==='play'&&R.p.hp<R.st.maxHp*.3&&lim('heart',850)){tone(58,.12,'sine',.5,.6);tone(52,.14,'sine',.4,.6,.17)}}
  fxUpdate(dt);
  if(mode==='title')drawTitle();else if(mode==='shop')drawShop();
  else{drawWorld();if(mode!=='end')drawHud();if(mode==='play'&&R.state==='levelup')drawLevelUp();else if(mode==='play'&&R.state==='chest')drawChest(dt);else fx.chestShown=0;
    if(mode==='pause'){R4(ctx,0,0,W,H,'rgba(4,6,12,.7)');textO('PAUSED',W/2,90,'#ffffff',5,1);if(tch){btn('RESUME',W/2,134,120,()=>act('pause'),'#ffe040',19);btn(muted?'SOUND OFF':'SOUND ON',W/2,162,120,toggleMute);btn('END RUN',W/2,186,120,()=>act('quit'),'#ff8070')}else textO(lastPad?'START: RESUME   BACK: END RUN':'P OR ENTER: RESUME   Q: END RUN',W/2,140,'#c8d0dc',1,1)}
    if(mode==='end')drawEnd(dt)}
  if(fx.flash>0){ctx.globalAlpha=clamp(fx.flash,0,1)*.7;R4(ctx,0,0,W,H,fx.flashCol);ctx.globalAlpha=1}
  if(fx.noteT>0)textO(fx.note,W/2,H-60,'#ffffff',1,1);
  requestAnimationFrame(frame)}
function boot(d){let m=d&&d.meta;if(!m){try{m=JSON.parse(localStorage.getItem(KEY))}catch(e){}}if(m&&typeof m==='object'){meta=Object.assign({coins:0,shop:{},runs:0},m);if(!meta.shop)meta.shop={}}
  fit();try{cv.focus()}catch(e){}requestAnimationFrame(frame)}
const hot=window.claude&&window.claude.hot;
if(hot&&hot.snapshot)hot.snapshot(()=>({meta}));
if(hot&&hot.ready)hot.ready(boot);else boot((hot&&hot.data)||{});
// small hook for automated checks
window.__hb={stick,zones,get tch(){return tch},get size(){return[W,H]},dbg,get R(){return R},get mode(){return mode},get meta(){return meta},fx,act,K,press,start:startRun};
})();
