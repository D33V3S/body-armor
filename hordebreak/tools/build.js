// Joins the simulation and the presentation into one self-contained page: node tools/build.js
const fs=require('fs'),path=require('path'),d=path.join(__dirname,'..'),rd=f=>fs.readFileSync(path.join(d,'src',f),'utf8');
const sim=rd('sim.js').replace("if(typeof module!=='undefined')module.exports=HB;\n",'');
fs.writeFileSync(path.join(d,'index.html'),rd('shell.html').replace('/*SIM*/',()=>sim).replace('/*UI*/',()=>rd('ui.js')));
console.log('built index.html',fs.statSync(path.join(d,'index.html')).size,'bytes');
