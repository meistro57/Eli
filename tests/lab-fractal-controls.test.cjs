const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const js=readFileSync('lab.js','utf8');
const html=readFileSync('lab.html','utf8');
const data=js.slice(js.indexOf('const JULIA_MAX_ZOOM='),js.indexOf('let exp=0,'));
const helpers=js.slice(js.indexOf('const FRACTAL_LOOKS_KEY='),js.indexOf('function addFractalTools('));
function fixture(){
  let stored=null;
  const storage={getItem(){return stored},setItem(key,value){stored=value}};
  const sandbox={localStorage:storage,$:()=>null};
  runInNewContext(data+'\n'+helpers+'\nthis.api={defaultFractalTweens,normalFractalLook,readFractalLooks,writeFractalLooks,tweenValue};',sandbox);
  return {api:sandbox.api,storage};
}
test('saved looks round-trip all five parameters, pan, palette, paused state and tween phase',()=>{
  const {api}=fixture();
  const params=[14.77,-.113,-.8,.68,0];
  const tweens=api.defaultFractalTweens(params);
  tweens[1]={enabled:true,from:-.113,to:-.13,seconds:20,elapsed:6.2};
  const look={params,panX:1e-14,panY:-2e-14,palette:0,paused:true,tweens};
  assert.equal(api.writeFractalLooks({'Golden boundary':api.normalFractalLook(look)}),true);
  const loaded=api.readFractalLooks()['Golden boundary'];
  assert.deepEqual(JSON.parse(JSON.stringify(loaded)),JSON.parse(JSON.stringify(look)));
});
test('bad stored settings are bounded and a corrupt or unavailable store is safe',()=>{
  const {api,storage}=fixture();
  const look=api.normalFractalLook({params:[Infinity,100,-100,2,-5],palette:900,panX:NaN,panY:Infinity,tweens:[{enabled:true,from:-20,to:500,seconds:0,elapsed:900}]});
  assert.deepEqual(Array.from(look.params),[0,.5,-.8,1,0]);
  assert.equal(look.palette,4);assert.equal(look.panX,0);
  assert.equal(look.tweens[0].seconds,1);assert.equal(look.tweens[0].to,80);
  storage.getItem=()=>'{';assert.equal(Object.keys(api.readFractalLooks()).length,0);
  storage.setItem=()=>{throw Error('Unavailable')};assert.equal(api.writeFractalLooks({}),false);
});
test('tweens ease A to B to A and keep independent clocks',()=>{
  const {api}=fixture();
  const a={from:-.4,to:.4,seconds:10,elapsed:0},b={from:0,to:1,seconds:4,elapsed:0};
  assert.equal(api.tweenValue(a,0),-.4);
  assert.ok(Math.abs(api.tweenValue(a,5))<1e-12);
  assert.equal(api.tweenValue(a,5),.4);
  assert.equal(api.tweenValue(a,10),-.4);
  assert.equal(api.tweenValue(b,4),1);
  assert.equal(a.elapsed,0);
  assert.equal(api.tweenValue(b,4),0);
});
test('native fullscreen requests the instrument (not the canvas), with fallback and panel controls',()=>{
  const classes=new Set(),bodyClasses=new Set(),listeners={};
  const classList=set=>({toggle(n,v){if(v===undefined)v=!set.has(n);v?set.add(n):set.delete(n);return v},remove(n){set.delete(n)}});
  const node=()=>({hidden:false,textContent:'',classList:classList(new Set()),setAttribute(){},addEventListener(e,f){this[e]=f},focus(){}});
  const nodes=Object.fromEntries(['instrument','fullscreen-tools','fullscreen-controls','fullscreen','fullscreen-exit'].map(k=>[k,node()]));
  nodes.instrument.classList=classList(classes);
  const doc={body:{classList:classList(bodyClasses)},fullscreenElement:null,addEventListener(e,f){listeners[e]=f}};
  const source=js.slice(js.indexOf("const instrument=$('instrument')"),js.indexOf("$('capture').addEventListener"));
  const sandbox={document:doc,$:k=>nodes[k],schedule(){},visible:true,last:0};
  runInNewContext(source+'\nthis.toggle=toggleFullscreen',sandbox);
  return (async()=>{await sandbox.toggle();assert.ok(classes.has('is-fullscreen'));assert.ok(bodyClasses.has('lab-fullscreen'));assert.equal(nodes['fullscreen-tools'].hidden,false);nodes['fullscreen-controls'].click();assert.ok(classes.has('controls-hidden'));nodes['fullscreen-controls'].click();assert.ok(!classes.has('controls-hidden'));await sandbox.toggle();assert.ok(!classes.has('is-fullscreen'));assert.equal(nodes['fullscreen-tools'].hidden,true);let requested=false;nodes.instrument.requestFullscreen=async()=>{requested=true;doc.fullscreenElement=nodes.instrument;listeners.fullscreenchange()};doc.exitFullscreen=async()=>{doc.fullscreenElement=null;listeners.fullscreenchange()};await sandbox.toggle();assert.ok(requested);assert.equal(doc.fullscreenElement,nodes.instrument);await sandbox.toggle();assert.equal(doc.fullscreenElement,null);assert.ok(!classes.has('is-fullscreen'));assert.match(html,/id="lab-panel"/);assert.match(html,/id="fullscreen-controls"/);})();
});
