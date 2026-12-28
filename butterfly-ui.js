(()=>{'use strict';
const B=window.Butterfly,$=id=>document.getElementById(id),table=$('table'),graph=$('graph'),ctx=table.getContext('2d'),gc=graph.getContext('2d'),keys=['angle','delta','speed','gravity','bounce'];
let sim,playing=false,raf=0,stamp=0,acc=0,paths=[[],[]],history=[],dirty=false;
const gold='#ffcb73',violet='#c6a5ff';
function values(){return {layout:$('layout').value,...Object.fromEntries(keys.map(k=>[k,Number($(k).value)]))}}
function labels(){const v=values();for(const k of keys)$(k+'V').textContent=k==='angle'?v[k]+'°':k==='delta'?v[k].toFixed(2)+'°':k==='bounce'?v[k].toFixed(2):String(v[k])}
function size(c){const b=c.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1),w=Math.max(1,Math.round(b.width*d)),h=Math.max(1,Math.round(b.height*d));if(c.width!==w||c.height!==h){c.width=w;c.height=h}return {w,h,d}}
function draw(){const {w,h,d}=size(table);ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);const scale=Math.min((w-32*d)/B.W,(h-58*d)/B.H),left=(w-B.W*scale)/2,top=(h-B.H*scale)/2+9*d;ctx.setTransform(scale,0,0,scale,left,top);
  const g=ctx.createLinearGradient(0,0,B.W,B.H);g.addColorStop(0,'#19141f');g.addColorStop(1,'#110e1a');ctx.fillStyle=g;ctx.fillRect(0,0,B.W,B.H);ctx.strokeStyle='#392e42';ctx.lineWidth=1;
  for(let x=30;x<B.W;x+=30){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,B.H);ctx.stroke()}for(let y=30;y<B.H;y+=30){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(B.W,y);ctx.stroke()}
  ctx.strokeStyle='#8d665b';ctx.lineWidth=2;ctx.strokeRect(0,0,B.W,B.H);
  for(const o of B.layouts[sim.p.layout]){const q=ctx.createRadialGradient(o.x-o.r*.25,o.y-o.r*.25,0,o.x,o.y,o.r);q.addColorStop(0,'#67452e');q.addColorStop(.72,'#392637');q.addColorStop(1,'#191420');ctx.fillStyle=q;ctx.strokeStyle='#b58a60';ctx.lineWidth=2;ctx.beginPath();ctx.arc(o.x,o.y,o.r,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#ffcb7335';ctx.beginPath();ctx.arc(o.x,o.y,o.r*.74,0,Math.PI*2);ctx.stroke()}
  for(const [i,color] of [gold,violet].entries()){const a=paths[i];ctx.strokeStyle=color;ctx.globalAlpha=.62;ctx.lineWidth=2;ctx.beginPath();for(let j=0;j<a.length;j++)j?ctx.lineTo(a[j].x,a[j].y):ctx.moveTo(a[j].x,a[j].y);ctx.stroke();ctx.globalAlpha=1;const b=i?sim.b:sim.a;ctx.shadowColor=color;ctx.shadowBlur=15;ctx.fillStyle=color;ctx.beginPath();ctx.arc(b.x,b.y,i?B.R*.72:B.R,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0}
  ctx.strokeStyle='#fff6';ctx.setLineDash([5,6]);ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(sim.a.x,sim.a.y);ctx.lineTo(sim.b.x,sim.b.y);ctx.stroke();ctx.setLineDash([]);
  const z=size(graph);gc.setTransform(1,0,0,1,0,0);gc.clearRect(0,0,z.w,z.h);gc.strokeStyle='#3a3147';for(let n=1;n<4;n++){gc.beginPath();gc.moveTo(0,z.h*n/4);gc.lineTo(z.w,z.h*n/4);gc.stroke()}const ymax=Math.hypot(B.W,B.H);gc.strokeStyle=violet;gc.lineWidth=2*z.d;gc.beginPath();history.forEach((v,i)=>{const x=v.t/B.MAX*z.w,y=z.h-4*z.d-v.sep/ymax*(z.h-8*z.d);i?gc.lineTo(x,y):gc.moveTo(x,y)});gc.stroke();
  $('time').textContent=(sim.tick*B.DT).toFixed(1)+' s';$('sep').textContent=B.separation(sim).toFixed(1);$('peak').textContent=sim.maxSep.toFixed(1);$('hits').textContent=sim.a.hits+' / '+sim.b.hits;
}
function sample(){if(sim.tick%4===0){paths[0].push({x:sim.a.x,y:sim.a.y});paths[1].push({x:sim.b.x,y:sim.b.y});history.push({t:sim.tick*B.DT,sep:B.separation(sim)})}}
function init(){stop();sim=B.create(values());paths=[[{x:sim.a.x,y:sim.a.y}],[{x:sim.b.x,y:sim.b.y}]];history=[{t:0,sep:0}];dirty=false;labels();draw();$('step').disabled=false;$('status').textContent='Ready. Launch the pair or advance in steps.'}
function stop(){playing=false;cancelAnimationFrame(raf);raf=0;stamp=0;acc=0;$('pause').textContent='Resume';$('pause').disabled=!sim||sim.tick===0||sim.tick*B.DT>=B.MAX||dirty}
function advance(n){for(let i=0;i<n&&sim.tick*B.DT<B.MAX;i++){B.step(sim);sample()}if(sim.tick*B.DT>=B.MAX){stop();$('step').disabled=true;$('status').textContent='Trial complete. Adjust a variable or launch again.'}draw()}
function loop(t){if(!playing)return;if(!stamp)stamp=t;acc+=Math.min(.1,(t-stamp)/1000);stamp=t;const n=Math.floor(acc/B.DT);if(n){acc-=n*B.DT;advance(n)}if(playing)raf=requestAnimationFrame(loop)}
function run(){if(playing||dirty||sim.tick*B.DT>=B.MAX)return;playing=true;$('pause').disabled=false;$('pause').textContent='Pause';$('status').textContent='Trial running.';raf=requestAnimationFrame(loop)}
$('launch').onclick=()=>{init();run()};$('pause').onclick=()=>{if(playing){stop();$('status').textContent='Trial paused.'}else run()};$('step').onclick=()=>{if(dirty)init();stop();advance(24);if(sim.tick*B.DT<B.MAX){$('pause').disabled=false;$('status').textContent='Stepped one tenth of a second.'}};$('reset').onclick=init;$('same').onclick=()=>{$('delta').value=0;init();run()};
for(const k of [...keys,'layout'])$(k).addEventListener('input',()=>{labels();dirty=true;stop();$('step').disabled=false;$('status').textContent='Parameters changed. Launch or step to start a new trial.'});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){stop();$('status').textContent='Paused while tab is hidden.'}});
window.addEventListener('resize',draw);init();
})();
