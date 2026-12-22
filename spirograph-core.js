/* Hive Spirograph — original virtual stencil geometry, independent of the DOM. */
(function (factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.HiveSpiro = api;
})(function () {
  'use strict';
  const TAU = 2 * Math.PI, FORMAT = 'hive-spirograph', VERSION = 1;
  const SHAPES = ['circle','oval','triangle','square','hexagon','capsule','heart','star'];
  const PALETTES = Object.freeze({
    Honey:['#a85a14','#f2a93b','#ffe6a8','#f2a93b','#a85a14'],
    Hive:['#f2a93b','#ffd27a','#b9a0f5','#7f5be0','#f2a93b'],
    'Royal Jelly':['#fff6dc','#ffd27a','#e9c6ff','#fff6dc'],
    Nectar:['#ff8a3d','#ffd27a','#ff6f91','#ff8a3d'],
    Ultraviolet:['#7f5be0','#d1b8ff','#5b8cff','#7f5be0'],
    Pollen:['#ffe14d','#b7d94c','#f2a93b','#ffe14d'],
    Smoker:['#8a7462','#f6e9d2','#c98b4a','#8a7462'],
    Prism:['#ffd27a','#ff7a59','#d65bd0','#6f7bff','#45d6c4','#ffd27a']
  });
  const PROFILES = ['Weave','Ripple','Saddle','Wave'];
  const DEFAULTS = Object.freeze({name:'Layer 1',shape:'hexagon',ringTeeth:96,gearTeeth:34,outside:false,pen:88,phase:0,
    palette:'Honey',solid:'#ffd27a',width:1.35,glow:60,opacity:100,hue:0,size:100,rotation:0,x:0,y:0,visible:true});
  const PRESETS = [
    ['Honeycomb','hexagon',102,38,85,false,'Honey'],['Waggle Dance','capsule',100,35,135,false,'Nectar'],
    ['Queen Cell','circle',126,80,72,false,'Hive'],['Nectar Bloom','circle',140,33,85,true,'Nectar'],
    ['Royal Jelly','oval',105,40,110,false,'Royal Jelly'],['Pollen Star','star',110,24,95,true,'Pollen'],
    ['Smoker','circle',132,55,62,false,'Smoker'],['Violet Swarm','square',104,44,120,false,'Ultraviolet'],
    ['Brood Frame','square',108,45,80,false,'Honey'],['Propolis','triangle',84,25,120,true,'Smoker'],
    ['Hive Heart','heart',100,21,80,true,'Prism'],['Night Forager','hexagon',150,64,105,false,'Hive']
  ].map(([name,shape,ringTeeth,gearTeeth,pen,outside,palette])=>Object.freeze({name,shape,ringTeeth,gearTeeth,pen,outside,palette,phase:0,hue:0,width:1.35,glow:60,opacity:100}));
  const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const number=(v,d,lo,hi,integer=false)=>{
    const n=typeof v==='number' && Number.isFinite(v)?v:d;
    return integer?Math.round(clamp(n,lo,hi)):clamp(n,lo,hi);
  };
  const wrap=(a,m=TAU)=>((a%m)+m)%m;
  const gcd=(a,b)=>{a=Math.abs(Math.trunc(a));b=Math.abs(Math.trunc(b));while(b){[a,b]=[b,a%b]}return a};
  function closure(R,r){
    if(!Number.isInteger(R)||!Number.isInteger(r)||R<1||r<1||r>=R)throw new RangeError('Invalid ring/gear teeth');
    const g=gcd(R,r);return {laps:r/g,lobes:R/g,ratio:[R/g,r/g]};
  }
  function normalizeLayer(o={},i=0){
    if(!o||typeof o!=='object'||Array.isArray(o))throw new TypeError('Invalid layer');
    const R=number(o.ringTeeth,96,24,192,true);
    return {name:typeof o.name==='string'&&o.name.trim()?o.name.trim().slice(0,64):'Layer '+(i+1),
      shape:SHAPES.includes(o.shape)?o.shape:DEFAULTS.shape,ringTeeth:R,gearTeeth:number(o.gearTeeth,34,6,R-1,true),
      outside:o.outside===true,pen:number(o.pen,88,0,150),phase:number(o.phase,0,0,360),
      palette:Object.hasOwn(PALETTES,o.palette)||o.palette==='Solid'?o.palette:'Honey',
      solid:typeof o.solid==='string'&&/^#[0-9a-f]{6}$/i.test(o.solid)?o.solid.toLowerCase():'#ffd27a',
      width:number(o.width,1.35,.3,6),glow:number(o.glow,60,0,100),opacity:number(o.opacity,100,5,100),hue:number(o.hue,0,0,360),
      size:number(o.size,100,10,180),rotation:number(o.rotation,0,0,360),x:number(o.x,0,-100,100),y:number(o.y,0,-100,100),
      visible:o.visible!==false};
  }
  function freshDesign(usePreset=false){
    return {format:FORMAT,version:VERSION,layers:[normalizeLayer(usePreset?{...DEFAULTS,...PRESETS[0]}:DEFAULTS)],selected:0,
      progress:1000,view:'2d',zoom:1,orbit:{azimuth:-.38,elevation:.65},depth:{profile:'Weave',height:44,waves:3},gears:false};
  }
  function normalizeDesign(o){
    if(!o||typeof o!=='object'||Array.isArray(o)||o.format!==FORMAT||o.version!==VERSION||
      !Array.isArray(o.layers)||o.layers.length<1||o.layers.length>8)throw new Error('Not a supported Hive Spirograph design (1–8 layers, version 1).');
    const layers=o.layers.map(normalizeLayer), orbit=o.orbit && typeof o.orbit==='object'?o.orbit:{}, depth=o.depth&&typeof o.depth==='object'?o.depth:{};
    return {format:FORMAT,version:VERSION,layers,selected:number(o.selected,0,0,layers.length-1,true),
      progress:number(o.progress,1000,0,1000,true),view:o.view==='3d'?'3d':'2d',zoom:number(o.zoom,1,.2,5),
      orbit:{azimuth:number(orbit.azimuth,-.38,-TAU,TAU),elevation:number(orbit.elevation,.65,-1.45,1.45)},
      depth:{profile:PROFILES.includes(depth.profile)?depth.profile:'Weave',height:number(depth.height,44,0,125),waves:number(depth.waves,3,1,16,true)},gears:o.gears===true};
  }
  function parseDesign(text){
    if(typeof text!=='string'||text.length>1000000||new TextEncoder().encode(text).byteLength>1000000)throw new Error('Design exceeds the 1 MB limit.');
    return normalizeDesign(JSON.parse(text));
  }
  const curve=(fn,N=2048)=>Array.from({length:N},(_,i)=>fn(TAU*i/N));
  function polygon(n,inner=1){
    const len=inner<1?n*2:n;
    return Array.from({length:len},(_,i)=>{
      const a=TAU*i/len-Math.PI/2,r=inner<1&&i%2?inner:1;
      return {x:r*Math.cos(a),y:r*Math.sin(a)};
    });
  }
  function capsule(){
    // Two exact semicircular ends joined by straight, parallel sides.
    const p=[], n=256;
    for(let i=0;i<=n;i++){const a=-Math.PI/2+Math.PI*i/n;p.push({x:1+Math.cos(a),y:Math.sin(a)})}
    for(let i=0;i<=n;i++){const a=Math.PI/2+Math.PI*i/n;p.push({x:-1+Math.cos(a),y:Math.sin(a)})}
    return p;
  }
  const outlines={
    oval:()=>curve(a=>({x:1.5*Math.sin(a),y:-Math.cos(a)})),
    triangle:()=>polygon(3),square:()=>polygon(4).map(p=>({x:(p.x-p.y)/Math.SQRT2,y:(p.y+p.x)/Math.SQRT2})),
    hexagon:()=>polygon(6),capsule,heart:()=>curve(a=>({x:16*Math.sin(a)**3,y:-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))})),
    star:()=>polygon(5,.55)
  };
  function lengths(points){
    const acc=[0];for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length];
      acc.push(acc[i]+Math.hypot(b.x-a.x,b.y-a.y));
    }return acc;
  }
  function sampleEven(pts,n){
    const acc=lengths(pts),L=acc.at(-1),out=[];let j=0;
    for(let i=0;i<n;i++){const s=i*L/n;
      while(j+1<pts.length&&acc[j+1]<=s)j++;
      const a=pts[j],b=pts[(j+1)%pts.length],f=(s-acc[j])/(acc[j+1]-acc[j]||1);
      out.push({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f});}
    return out;
  }
  function soften(p,radius){
    const n=p.length;return p.map((_,i)=>{
      let x=0,y=0;for(let k=-radius;k<=radius;k++){const q=p[(i+k+n)%n];x+=q.x;y+=q.y}
      return {x:x/(2*radius+1),y:y/(2*radius+1)};
    });
  }
  function makeTrack(shape,R,n=2048){
    if(!SHAPES.includes(shape)||!Number.isFinite(R)||R<=0)throw new RangeError('Invalid track');
    if(shape==='circle'){
      const rad=R/TAU;
      return {shape,R,len:R,n,turn:TAU,points:curve(a=>({x:rad*Math.sin(a),y:-rad*Math.cos(a)}),n),
        at(s){const a=TAU*s/R;return {x:rad*Math.sin(a),y:-rad*Math.cos(a),angle:a}}};
    }
    let points=sampleEven(outlines[shape](),n);
    if(shape!=='oval'){const r=Math.max(2,Math.round(n*.024));points=sampleEven(soften(soften(points,r),r),n)}
    const L=lengths(points).at(-1),cx=points.reduce((s,p)=>s+p.x,0)/n,cy=points.reduce((s,p)=>s+p.y,0)/n,k=R/L;
    points=points.map(p=>({x:(p.x-cx)*k,y:(p.y-cy)*k}));
    // The table is parameterized by the actual final polyline arc length, not a nominal sample index.
    const acc=lengths(points);const actual=acc.at(-1);
    const tangent=[];let prev=0;
    for(let i=0;i<=n;i++){
      const a=points[(i+n-1)%n],b=points[(i+1)%n];let theta=Math.atan2(b.y-a.y,b.x-a.x);
      if(i)theta+=TAU*Math.round((prev-theta)/TAU);
      tangent.push(theta);prev=theta;
    }
    return {shape,R,len:R,n,points,turn:tangent[n]-tangent[0],at(s){
      const lap=Math.floor(s/R),local=(s/R-lap)*actual;
      let lo=0,hi=n;while(hi-lo>1){const m=(lo+hi)>>1;if(acc[m]<=local)lo=m;else hi=m}
      const f=(local-acc[lo])/(acc[lo+1]-acc[lo]||1),a=points[lo],b=points[(lo+1)%n];
      return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,angle:tangent[lo]+(tangent[lo+1]-tangent[lo])*f+lap*(tangent[n]-tangent[0])};
    }};
  }
  function penAt(track,s,layer){
    const {x,y,angle:t}=track.at(s),rho=layer.gearTeeth/TAU,side=layer.outside?-1:1,
      cx=x-Math.sin(t)*rho*side,cy=y+Math.cos(t)*rho*side;
    const rot=t-side*s/rho+(layer.phase||0)*Math.PI/180-side*Math.PI/2,dist=rho*(layer.pen/100);
    return {x:cx+Math.cos(rot)*dist,y:cy+Math.sin(rot)*dist,cx,cy,rot,contactX:x,contactY:y,rho};
  }
  function trace(track,layer){
    const {laps,lobes}=closure(layer.ringTeeth,layer.gearTeeth);
    const total=laps*layer.ringTeeth,n=Math.min(24000,Math.max(1800,lobes*100,laps*180));
    return Array.from({length:n+1},(_,i)=>penAt(track,total*i/n,layer));
  }
  function transformPoint(p,layer){
    const a=layer.rotation*Math.PI/180,k=layer.size/100,unit=layer.ringTeeth/TAU;
    return {x:k*(p.x*Math.cos(a)-p.y*Math.sin(a))+layer.x/100*unit,
      y:k*(p.x*Math.sin(a)+p.y*Math.cos(a))+layer.y/100*unit};
  }
  function depthAt(p,i,n,maxRadius,depth,laps){
    const u=i/Math.max(1,n-1),a=Math.atan2(p.y,p.x),q=Math.hypot(p.x,p.y)/Math.max(.001,maxRadius),x=p.x/Math.max(.001,maxRadius),w=depth.waves;
    let h=0;
    switch(depth.profile){
      case 'Ripple':h=Math.cos(TAU*w*q);break;
      case 'Saddle':h=q*q*Math.cos(w*a);break;
      case 'Wave':h=Math.sin(Math.PI*w*x);break;
      default:h=Math.sin(TAU*w*(laps+1)*u);
    }
    return h*(depth.height/100)*maxRadius*.5;
  }
  function colorAt(p,layer){
    if(layer.palette==='Solid')return layer.solid;
    const stops=PALETTES[layer.palette]||PALETTES.Honey;
    const q=wrap(Math.atan2(p.y,p.x)+layer.hue*Math.PI/180)/TAU*(stops.length-1),i=Math.floor(q),f=q-i;
    const rgb=h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16));
    const a=rgb(stops[i]),b=rgb(stops[Math.min(i+1,stops.length-1)]);
    return '#'+a.map((v,k)=>Math.round(v+(b[k]-v)*f).toString(16).padStart(2,'0')).join('');
  }
  function applyPreset(layer,p){return normalizeLayer({...layer,...p,visible:layer.visible})}
  function shuffleLayer(layer,random=Math.random){
    for(let i=0;i<200;i++){
      const R=24+Math.floor(random()*169),r=6+Math.floor(random()*(R-6));
      if(r>=R)continue;
      const {laps}=closure(R,r);if(laps<5||laps>60)continue;
      return normalizeLayer({...layer,shape:SHAPES[Math.floor(random()*SHAPES.length)],ringTeeth:R,gearTeeth:r,
        outside:random()>.55,pen:Math.round(40+random()*110),phase:Math.round(random()*360),
        palette:Object.keys(PALETTES)[Math.floor(random()*Object.keys(PALETTES).length)]});
    }
    return normalizeLayer({...layer,ringTeeth:96,gearTeeth:34,shape:'hexagon',pen:88});
  }
  return {TAU,FORMAT,VERSION,SHAPES,PALETTES,PROFILES,DEFAULTS,PRESETS,clamp,wrap,gcd,closure,normalizeLayer,normalizeDesign,parseDesign,
    freshDesign,makeTrack,penAt,trace,transformPoint,depthAt,colorAt,applyPreset,shuffleLayer};
});
