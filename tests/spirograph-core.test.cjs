const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../spirograph-core.js');
const near=(a,b,t=1e-8)=>assert.ok(Math.abs(a-b)<=t,`${a} != ${b}`);
const layer=(o={})=>C.normalizeLayer({...C.DEFAULTS,...o});
test('96/34 reduces to 48/17 and closes after 17 laps',()=>{
  assert.equal(C.gcd(96,34),2);assert.deepEqual(C.closure(96,34),{laps:17,lobes:48,ratio:[48,17]});
  assert.throws(()=>C.closure(24,24));assert.throws(()=>C.closure(24,0));
});
test('analytic hypotrochoid and epitrochoid for the circle',()=>{
  const R=96,r=34,Rrad=R/C.TAU,rho=r/C.TAU,pen=.88;
  const track=C.makeTrack('circle',R);
  for(const outside of [false,true])for(const s of [0,1.23,48,95.99,96,202.12,1632,-57]){
    const l=layer({shape:'circle',outside,pen:88,phase:37}),p=C.penAt(track,s,l),a=s/Rrad,b=(outside?1:-1)*s/rho+a+37*Math.PI/180+(outside?1:-1)*Math.PI/2;
    const rr=Rrad+(outside?rho:-rho);
    near(p.x,rr*Math.sin(a)+rho*pen*Math.cos(b));near(p.y,-rr*Math.cos(a)+rho*pen*Math.sin(b));
  }
});
test('all eight tracks have perimeter equal to their tooth count, including noncircular stencils',()=>{
  for(const shape of C.SHAPES)for(const R of [24,96,192]){
    const t=C.makeTrack(shape,R);
    if(shape!=='circle'){let sum=0;for(let i=0;i<t.points.length;i++){
      const a=t.points[i],b=t.points[(i+1)%t.points.length];sum+=Math.hypot(b.x-a.x,b.y-a.y)}
      near(sum,R,1e-7);
    } else near(t.len,R);
    near(t.turn,C.TAU,1e-6);
  }
});
test('all rings roll on both sides, maintain contact distance, and close over multiple laps',()=>{
  for(const shape of C.SHAPES){
    const track=C.makeTrack(shape,96);
    for(const outside of [false,true])for(const gearTeeth of [6,13,34,95]){
      const l=layer({shape,outside,gearTeeth,pen:135,phase:39});
      const L=C.closure(96,gearTeeth).laps*96,p0=C.penAt(track,0,l),p1=C.penAt(track,L,l);
      near(p0.x,p1.x,1e-7);near(p0.y,p1.y,1e-7);
      for(const s of [-.2,0,.1,95.9,96,96.1,199.3]){
        const p=C.penAt(track,s,l);assert.ok(Object.values(p).every(Number.isFinite));
        near(Math.hypot(p.cx-p.contactX,p.cy-p.contactY),gearTeeth/C.TAU,1e-8);
        near(Math.hypot(p.x-p.cx,p.y-p.cy),gearTeeth/C.TAU*1.35,1e-8);
      }
    }
  }
});
test('traces are bounded, finite and closed for the most demanding ring ratios',()=>{
  const l=layer({shape:'star',ringTeeth:192,gearTeeth:95,pen:150,outside:true});
  const trace=C.trace(C.makeTrack(l.shape,l.ringTeeth),l);
  assert.ok(trace.length<=24001&&trace.length>=1801);assert.ok(trace.every(p=>Object.values(p).every(Number.isFinite)));
  near(trace[0].x,trace.at(-1).x,1e-7);near(trace[0].y,trace.at(-1).y,1e-7);
});
test('layer validation clamps ring, gear, pen, width and transform; only known palettes and shapes',()=>{
  const l=layer({ringTeeth:24,gearTeeth:99,phase:-8,pen:151,width:100,rotation:361,x:-140,shape:'wat',palette:'__proto__',solid:'#javascript',opacity:0});
  assert.equal(l.gearTeeth,23);assert.equal(l.phase,0);assert.equal(l.pen,150);assert.equal(l.width,6);assert.equal(l.rotation,360);assert.equal(l.x,-100);
  assert.equal(l.shape,'hexagon');assert.equal(l.palette,'Honey');assert.equal(l.solid,'#ffd27a');assert.equal(l.opacity,5);
});
test('JSON round trip includes all layers, view, depth, selected index and progress',()=>{
  const d=C.freshDesign(true);d.layers.push(layer({name:'Layer 2',rotation:20,visible:false,palette:'Solid',solid:'#123456'}));d.selected=1;d.view='3d';d.depth={profile:'Ripple',height:70,waves:5};d.progress=327;
  assert.deepEqual(C.parseDesign(JSON.stringify(d)),d);
});
test('oversized, wrong format/version, malformed and excess-layer imports rejected',()=>{
  assert.throws(()=>C.parseDesign('{bad'));assert.throws(()=>C.parseDesign(' '.repeat(1000001)));
  assert.throws(()=>C.parseDesign('é'.repeat(600000)));assert.throws(()=>C.normalizeDesign({format:'x'}));
  assert.throws(()=>C.normalizeDesign({...C.freshDesign(),version:2}));assert.throws(()=>C.normalizeDesign({...C.freshDesign(),layers:[]}));
  assert.throws(()=>C.normalizeDesign({...C.freshDesign(),layers:Array(9).fill(layer())}));assert.throws(()=>C.normalizeDesign({...C.freshDesign(),layers:[null]}));
  const d=C.normalizeDesign({...C.freshDesign(),selected:99,zoom:99,progress:-99,depth:{profile:'unknown',height:999,waves:0}});
  assert.equal(d.selected,0);assert.equal(d.zoom,5);assert.equal(d.progress,0);assert.deepEqual(d.depth,{profile:'Weave',height:125,waves:1});
});
test('presets preserve transforms, shuffle has 5–60 laps, colours are valid, depth finite',()=>{
  const l=layer({size:135,x:15,y:-20,rotation:47,visible:false});
  for(const p of C.PRESETS){
    const next=C.applyPreset(l,p);
    for(const k of ['size','x','y','rotation','visible'])assert.equal(next[k],l[k]);
    assert.match(C.colorAt({x:1,y:2},next),/^#[0-9a-f]{6}$/);
  }
  let seed=123;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  for(let i=0;i<80;i++){const next=C.shuffleLayer(l,rand),n=C.closure(next.ringTeeth,next.gearTeeth).laps;assert.ok(n>=5&&n<=60)}
  for(const profile of C.PROFILES)assert.ok(Number.isFinite(C.depthAt({x:2,y:3},40,300,5,{profile,height:125,waves:16},17)));
});
test('first preset is Honeycomb; fresh default remains 96/34',()=>{
  assert.equal(C.freshDesign(true).layers[0].ringTeeth,102);
  assert.equal(C.freshDesign(false).layers[0].ringTeeth,96);assert.equal(C.freshDesign(false).layers[0].gearTeeth,34);
});
