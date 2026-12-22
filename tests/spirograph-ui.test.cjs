/* DOM/canvas contract test: not a substitute for a real browser render. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../spirograph-core.js');
const html=fs.readFileSync('hive-spirograph.html','utf8'),js=fs.readFileSync('spirograph-ui.js','utf8');
function boot(){
  const all=[],byId=new Map(),frames=new Map();let active=null,seq=0;
  const ctx=new Proxy({}, {get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>(t[k]=v,true)});
  class Element{
    constructor(tag='div'){this.tagName=tag.toUpperCase();this.dataset={};this.style={setProperty(){}};this.classList={toggle(){}};this.events={};this.attributes={};this.children=[];this.hidden=false;this.value='';this.width=330;this.height=330;this.open=false;this.disabled=false;this.isConnected=true;this.textContent='';all.push(this)}
    addEventListener(n,fn){(this.events[n]??=[]).push(fn)}
    fire(n,extra={}){for(const fn of this.events[n]||[])fn({target:this,preventDefault(){},...extra})}
    setAttribute(n,v){this.attributes[n]=String(v)}
    getAttribute(n){return this.attributes[n]}
    append(...children){this.children.push(...children)}
    replaceChildren(...children){this.children=children}
    querySelectorAll(){return []}
    getContext(){return ctx}
    getBoundingClientRect(){return {width:900,height:600,left:0,top:0}}
    click(){this.fire('click')}
    focus(){active=this}
    showModal(){this.open=true}
    close(){this.open=false;this.fire('close')}
    scrollBy(){}
    matches(){return false}
    closest(){return null}
  }
  for(const m of html.matchAll(/<([a-z]+)\b([^>]*?)\bid="([^"]+)"([^>]*?)>/gi)){
    const el=new Element(m[1]);el.id=m[3];el.hidden=/\bhidden\b/.test(m[2]+m[4]);byId.set(el.id,el)
  }
  for(const [_,type] of html.matchAll(/data-export="([^"]+)"/g)){const el=new Element('button');el.dataset.export=type}
  const document={
    getElementById:id=>byId.get(id),
    createElement:tag=>new Element(tag),
    querySelectorAll(sel){
      if(sel==='dialog')return all.filter(x=>x.tagName==='DIALOG');
      if(sel==='.preset')return all.filter(x=>x.className==='preset');
      const m=sel.match(/^\[data-(\w+)\]$/);return m?all.filter(e=>e.dataset[m[1]]!==undefined):[];
    },
    querySelector:()=>null,
    addEventListener(){},
    get activeElement(){return active},
    hidden:false,body:new Element('body')
  };
  const sandbox={HiveSpiro:C,document,HTMLElement:Element,matchMedia:()=>({matches:true,addEventListener(){}}),
    requestAnimationFrame:fn=>{const n=++seq;frames.set(n,fn);return n},cancelAnimationFrame:n=>frames.delete(n),
    ResizeObserver:class{observe(){}},innerWidth:1000,devicePixelRatio:1,window:{addEventListener(){}},setTimeout:()=>1,clearTimeout(){}};
  sandbox.globalThis=sandbox;
  vm.runInNewContext(js,sandbox);
  function render(){const events=[...frames.values()];frames.clear();events.forEach(fn=>fn(100))}
  render();
  return {get:id=>byId.get(id),all,render};
}
test('UI starts on Honeycomb, preset strip renders, and stage controls work against DOM/canvas contract',()=>{
  const {get,all,render}=boot();
  assert.equal(get('designName').textContent,'Honeycomb');assert.equal(get('layerCount').textContent,'1');
  assert.equal(all.filter(x=>x.className==='preset').length,12);
  get('restart').click();render();assert.equal(get('progressReadout').textContent,'0%');
  get('finish').click();render();assert.equal(get('progressReadout').textContent,'100%');
  get('view3d').click();render();assert.equal(get('stage').dataset.view,'3d');assert.equal(get('depth').hidden,false);
  get('depth').click();assert.equal(get('depthPanel').hidden,false);
  get('zoomIn').click();render();assert.equal(get('zoomReset').textContent,'120%');
  get('zoomReset').click();render();assert.equal(get('zoomReset').textContent,'100%');
  get('view2d').click();render();assert.equal(get('depthPanel').hidden,true);
});
test('UI adds layers, enforces eight-layer cap, supports undo/redo, and restores default ring',()=>{
  const {get,render}=boot();
  for(let i=0;i<7;i++)get('addLayer').click();
  assert.equal(get('layerCount').textContent,'8');assert.equal(get('addLayer').disabled,true);assert.equal(get('duplicateLayer').disabled,true);
  get('undo').click();assert.equal(get('layerCount').textContent,'7');get('redo').click();assert.equal(get('layerCount').textContent,'8');
  get('fresh').click();render();assert.equal(get('layerCount').textContent,'1');assert.equal(get('gearInfo').textContent,'17 laps to close · Gear ratio 48 / 17');
});
test('all explicitly referenced DOM controls exist and scripts are local',()=>{
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size);
  for(const m of js.matchAll(/\$\('([^']+)'\)/g))assert.ok(ids.includes(m[1]),m[1]);
  assert.ok(html.includes('src="./spirograph-core.js"'));assert.ok(html.includes('src="./spirograph-ui.js"'));
});
