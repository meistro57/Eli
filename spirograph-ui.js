/* Hive Spirograph UI — all drawing, imports and exports are local. */
(() => {
  'use strict';
  const C = globalThis.HiveSpiro;
  if (!C) return;
  const $ = id => document.getElementById(id);
  const node = (tag, text, cls) => { const e=document.createElement(tag); if(text!=null)e.textContent=text;if(cls)e.className=cls;return e; };
  const btn = (text, action, cls) => {const b=node('button',text,cls);b.type='button';b.addEventListener('click',action);return b};
  const title = s => s.charAt(0).toUpperCase()+s.slice(1);
  const pressed = (el,on)=>el.setAttribute('aria-pressed',String(!!on));
  const copy = v=>JSON.parse(JSON.stringify(v));
  const canvas=$('canvas'),stage=$('stage'), ctx=canvas.getContext('2d');
  if(!ctx){$('stageHint').textContent='Canvas 2D is unavailable in this browser.';return}
  let state=C.freshDesign(true), undo=[],redo=[], playing=false, spinning=false, speedIndex=2, activeTab='pieces', focus=false;
  const speeds=[.25,.5,1,2,4,8];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let W=1,H=1,DPR=1,frame=0,last=0,toastTimer=0;
  const geometryCache=new Map(), layerCaches=new Map(), previewCache=new Map();
  const selected=()=>state.layers[state.selected];
  const snapshot=()=>JSON.stringify({layers:state.layers,selected:state.selected,depth:state.depth});
  const syncHistory=()=>{$('undo').disabled=!undo.length;$('redo').disabled=!redo.length};
  function remember(before){
    if(before!==snapshot()){undo.push(before);if(undo.length>80)undo.shift();redo=[];syncHistory()}
  }
  function edit(fn){
    const before=snapshot();playing=false;fn();remember(before);refresh();requestRender();
  }
  function undoRedo(from,to){
    if(!from.length)return;const prev=JSON.parse(from.pop());to.push(snapshot());playing=false;spinning=false;
    state.layers=prev.layers;state.selected=Math.min(prev.selected,prev.layers.length-1);state.depth=prev.depth;
    layerCaches.clear();refresh();requestRender();
  }
  function notify(message){
    const t=$('toast');t.textContent=message;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true},4200);
  }
  function geo(l){
    const key=[l.shape,l.ringTeeth,l.gearTeeth,l.pen,l.phase,l.outside].join('|');
    let g=geometryCache.get(key);
    if(!g){
      const track=C.makeTrack(l.shape,l.ringTeeth),points=C.trace(track,l),radius=Math.max(.01,...points.map(p=>Math.hypot(p.x,p.y)));
      g={key,track,points,radius,...C.closure(l.ringTeeth,l.gearTeeth)};
      geometryCache.set(key,g);if(geometryCache.size>32)geometryCache.delete(geometryCache.keys().next().value);
    }
    return g;
  }
  function progressCount(l,g,index){
    return index===state.selected?Math.floor(C.clamp(state.progress/1000,0,1)*(g.points.length-1)):g.points.length-1;
  }
  function exactEndpoint(l,g,index){
    return C.penAt(g.track,l.ringTeeth*g.laps*(index===state.selected?state.progress/1000:1),l);
  }
  function radius(includeGears=false){
    let max=1;state.layers.forEach((l,i)=>{
      if(!l.visible)return;const g=geo(l);
      const offset=Math.hypot(l.x,l.y)/100*l.ringTeeth/C.TAU,k=l.size/100;
      let r=g.radius;
      if(includeGears&&i===state.selected&&state.gears)r=Math.max(r,...g.track.points.map(p=>Math.hypot(p.x,p.y)))+l.gearTeeth/C.TAU*(l.outside?2:1);
      if(state.view==='3d')r*=1.15+state.depth.height/300;
      max=Math.max(max,k*r+offset);
    });return max;
  }
  function camera(w,h,{view=state.view,zoom=state.zoom,includeGears=false}={}){
    const max=radius(includeGears),scale=Math.min(w,h)*.44/max*zoom;
    if(view==='2d')return {scale,max,project:(p,z=0)=>({x:w/2+p.x*scale,y:h/2+p.y*scale,d:z})};
    const a=state.orbit.azimuth,e=state.orbit.elevation,ca=Math.cos(a),sa=Math.sin(a),ce=Math.cos(e),se=Math.sin(e);
    const project=(p,z=0)=>{
      const x=p.x*ca-p.y*sa,y=p.x*sa+p.y*ca,screenY=y*ce-z*se,d=y*se+z*ce;
      const perspective=C.clamp(1/(1-d/(max*6)),.65,1.6);
      return {x:w/2+x*scale*perspective,y:h/2+screenY*scale*perspective,d};
    };
    return {scale,max,project};
  }
  function projected(p,l,g,i,cam,is3d){
    const xy=C.transformPoint(p,l),z=is3d?C.depthAt(p,i,g.points.length,g.radius,state.depth,g.laps)*l.size/100:0;
    return cam.project(xy,z);
  }
  function strokeRun(c,pts,color,width,opacity,glow=0){
    if(pts.length<2)return;
    c.beginPath();c.moveTo(pts[0].x,pts[0].y);for(let j=1;j<pts.length;j++)c.lineTo(pts[j].x,pts[j].y);
    c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;
    if(glow>0){
      c.globalCompositeOperation='lighter';c.globalAlpha=opacity*glow*.10;c.lineWidth=width*5.5;c.stroke();
      c.globalAlpha=opacity*glow*.21;c.lineWidth=width*2.5;c.stroke();c.globalCompositeOperation='source-over';
    }
    c.globalAlpha=opacity;c.lineWidth=width;c.stroke();c.globalAlpha=1;
  }
  function paint2(c,l,g,from,to,cam,inkScale=1,exact=null){
    const points=g.points,chunk=Math.max(1,Math.ceil((points.length-1)/256));
    const width=Math.max(.25,l.width*inkScale),alpha=l.opacity/100,glow=l.glow/100;
    for(let i=from;i<to;){
      const end=Math.min(to,i+chunk),p=[];
      for(let k=i;k<=end;k++)p.push(projected(points[k],l,g,k,cam,false));
      strokeRun(c,p,C.colorAt(points[Math.floor((i+end)/2)],l),width,alpha,glow);i=end;
    }
    if(exact&&to>=0&&to<points.length-1)strokeRun(c,[projected(points[to],l,g,to,cam,false),projected(exact,l,g,to,cam,false)],C.colorAt(exact,l),width,alpha,glow);
  }
  function buildSegments(cam,limit=2000){
    const seg=[];
    state.layers.forEach((l,index)=>{
      if(!l.visible)return;const g=geo(l),end=progressCount(l,g,index),step=Math.max(1,Math.ceil((end||1)/limit));
      let i=0,a=projected(g.points[0],l,g,0,cam,true);
      while(i<end){const j=Math.min(end,i+step),b=projected(g.points[j],l,g,j,cam,true);
        seg.push({a,b,d:(a.d+b.d)/2,color:C.colorAt(g.points[(i+j)>>1],l),l});a=b;i=j}
      if(index===state.selected&&state.progress%1000!==0){const p=exactEndpoint(l,g,index),b=projected(p,l,g,end,cam,true);seg.push({a,b,d:(a.d+b.d)/2,color:C.colorAt(p,l),l})}
    });
    seg.sort((a,b)=>a.d-b.d);
    return seg;
  }
  function paint3(c,cam,inkScale=1,limit=1800){
    const seg=buildSegments(cam,limit);
    for(const s of seg){
      const dim=C.clamp(.68+s.d/cam.max*.24,.35,1),w=Math.max(.25,s.l.width*inkScale);
      strokeRun(c,[s.a,s.b],s.color,w,s.l.opacity/100*dim,s.l.glow/100*.65);
    }
  }
  function offscreen(w,h){
    const el=document.createElement('canvas');el.width=Math.max(1,Math.round(w*DPR));el.height=Math.max(1,Math.round(h*DPR));
    const c=el.getContext('2d');c.setTransform(DPR,0,0,DPR,0,0);return {el,c};
  }
  function paintGears(c,l,g,cam){
    if(!l.visible)return;
    const ringPoints=g.track.points,scale=cam.scale*l.size/100;
    const P=p=>cam.project(C.transformPoint(p,l));
    c.save();c.strokeStyle='#f6e9d280';c.lineWidth=1.15;c.beginPath();
    ringPoints.forEach((p,i)=>{if(i%4!==0)return;const q=P(p);if(i===0)c.moveTo(q.x,q.y);else c.lineTo(q.x,q.y)});c.closePath();c.stroke();
    c.strokeStyle='#f6e9d267';c.lineWidth=.8;c.beginPath();
    for(let t=0;t<l.ringTeeth;t++){
      const p=g.track.at(t),n={x:-Math.sin(p.angle),y:Math.cos(p.angle)};
      const a=P({x:p.x-n.x*.13,y:p.y-n.y*.13}),b=P({x:p.x+n.x*.13,y:p.y+n.y*.13});
      c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);
    }c.stroke();
    const m=exactEndpoint(l,g,state.selected),center=P({x:m.cx,y:m.cy}),contact=P({x:m.contactX,y:m.contactY});
    const r=m.rho*scale,rotation=m.rot+l.rotation*Math.PI/180;
    c.translate(center.x,center.y);c.rotate(rotation);c.beginPath();
    for(let i=0;i<l.gearTeeth*4;i++){const a=i/(l.gearTeeth*4)*C.TAU,rad=r*(i%4===1||i%4===2?1.025:.975);
      const x=rad*Math.cos(a),y=rad*Math.sin(a);if(i)c.lineTo(x,y);else c.moveTo(x,y)}c.closePath();c.fillStyle='#b9742a24';c.fill();c.strokeStyle='#f2a93bc0';c.lineWidth=1.2;c.stroke();
    for(const frac of [.25,.55,.85])for(let i=0;i<6;i++){
      const a=i*C.TAU/6,px=Math.cos(a)*r*frac,py=Math.sin(a)*r*frac;hex(c,px,py,Math.max(1.4,Math.min(4.5,r*.04)),'#f2a93b60','#100b0950');
    }
    c.restore();
    const pen=P(m);c.beginPath();c.moveTo(center.x,center.y);c.lineTo(pen.x,pen.y);c.strokeStyle='#ffd27a';c.lineWidth=1.6;c.stroke();
    c.beginPath();c.arc(contact.x,contact.y,2.8,0,C.TAU);c.fillStyle='#f6e9d2';c.fill();
    c.beginPath();c.arc(pen.x,pen.y,6,0,C.TAU);c.fillStyle='#b9a0f528';c.fill();c.beginPath();c.arc(pen.x,pen.y,3,0,C.TAU);c.fillStyle='#d9c8ff';c.fill();
  }
  function render(){
    ctx.setTransform(DPR,0,0,DPR,0,0);ctx.clearRect(0,0,W,H);
    const cam=camera(W,H,{includeGears:true});
    if(state.view==='3d'){const budget=innerWidth<700?2400:4000,visible=Math.max(1,state.layers.filter(l=>l.visible).length);paint3(ctx,cam,1,spinning?Math.max(220,Math.floor(budget/visible)):1800)}
    else {
      state.layers.forEach((l,index)=>{
        if(!l.visible)return;const g=geo(l),end=progressCount(l,g,index);
        const key=[JSON.stringify(l),W,H,DPR,cam.scale].join('|');let cache=layerCaches.get(index);
        if(!cache||cache.key!==key||cache.count>end){cache={...offscreen(W,H),key,count:0};layerCaches.set(index,cache)}
        if(end>cache.count){paint2(cache.c,l,g,cache.count,end,cam);cache.count=end}
        ctx.drawImage(cache.el,0,0,W,H);
        if(index===state.selected&&end<g.points.length-1)paint2(ctx,l,g,end,end,cam,1,exactEndpoint(l,g,index));
      });
      if(state.gears)paintGears(ctx,selected(),geo(selected()),cam);
    }
    refreshTransport();
  }
  function requestRender(){if(!frame)frame=requestAnimationFrame(tick)}
  function tick(now){
    frame=0;const dt=last?Math.min(50,now-last):0;last=now;
    if(playing){const g=geo(selected()),duration=Math.max(7,Math.min(48,g.laps*1.5))*1000;
      state.progress=Math.min(1000,state.progress+dt*1000/duration*speeds[speedIndex]);
      if(state.progress>=1000){playing=false;state.progress=1000}
    }
    if(spinning&&state.view==='3d')state.orbit.azimuth=C.wrap(state.orbit.azimuth+dt*.00025+Math.PI)-Math.PI;
    render();
    if((playing||spinning)&&!document.hidden)requestRender();else last=0;
  }
  function resize(){
    const r=canvas.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);
    DPR=Math.min(devicePixelRatio||1,innerWidth<700?1.5:2);canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);
    layerCaches.clear();requestRender();
  }
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(stage);else window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){playing=false;spinning=false;if(frame)cancelAnimationFrame(frame);frame=0;last=0}else requestRender();refreshTransport()});
  reduced.addEventListener?.('change',e=>{if(e.matches){playing=false;spinning=false;requestRender()}});
  function hex(c,x,y,r,fill,stroke){
    c.beginPath();for(let i=0;i<6;i++){const t=i*C.TAU/6,px=x+r*Math.cos(t),py=y+r*Math.sin(t);if(!i)c.moveTo(px,py);else c.lineTo(px,py)}c.closePath();
    if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=.8;c.stroke()}
  }
  function thumbnail(cv,l,outline=false){
    const c=cv.getContext('2d');if(!c)return;
    const w=cv.width,h=cv.height;c.clearRect(0,0,w,h);
    if(outline){
      const track=C.makeTrack(l.shape,96,512),rr=Math.max(...track.points.map(p=>Math.hypot(p.x,p.y))),k=Math.min(w,h)*.41/rr;
      c.beginPath();track.points.forEach((p,i)=>{const x=w/2+p.x*k,y=h/2+p.y*k;if(i)c.lineTo(x,y);else c.moveTo(x,y)});c.closePath();c.strokeStyle='#ffd27a';c.lineWidth=2.2;c.stroke();return;
    }
    const key=[l.shape,l.ringTeeth,l.gearTeeth,l.pen,l.phase,l.outside,l.palette,l.solid,l.hue,w,h].join('|');
    if(previewCache.has(key)){c.drawImage(previewCache.get(key),0,0);return}
    const g=geo(l),k=Math.min(w,h)*.44/g.radius,step=Math.max(1,Math.ceil(g.points.length/1000));
    let i=0;const end=g.points.length-1;while(i<end){
      const j=Math.min(end,i+step*8),pts=[];
      for(let q=i;q<j;q+=step)pts.push({x:w/2+g.points[q].x*k,y:h/2+g.points[q].y*k});
      const p=g.points[j];pts.push({x:w/2+p.x*k,y:h/2+p.y*k});
      strokeRun(c,pts,C.colorAt(g.points[(i+j)>>1],l),.9,.9,.13);i=j;
    }
    const cached=document.createElement('canvas');cached.width=w;cached.height=h;cached.getContext('2d').drawImage(cv,0,0);
    previewCache.set(key,cached);if(previewCache.size>70)previewCache.delete(previewCache.keys().next().value);
  }

  // Controls use shared state; a whole slider gesture is one undo transaction.
  const controls=[];
  function pair(parent,label,key,min,max,step,unit='',scope='layer'){
    const host=node('div',null,'control'),lab=node('label',label),id='control-'+parent.id+'-'+key;
    lab.htmlFor=id;const body=node('div',null,'control-inner'),range=node('input'),num=node('input'),suffix=node('span',unit,'unit');
    range.type='range';range.id=id;num.type='number';num.setAttribute('aria-label',label+' value');
    for(const e of [range,num]){e.min=min;e.max=max;e.step=step}
    body.append(range,num,suffix);host.append(lab,body);parent.append(host);
    let before=null;
    function apply(value){
      if(!Number.isFinite(value))return;
      playing=false;
      if(scope==='depth')state.depth={...state.depth,[key]:C.clamp(value,min,max)};
      else state.layers[state.selected]=C.normalizeLayer({...selected(),[key]:value},state.selected);
      syncLight();requestRender();
    }
    range.addEventListener('input',()=>{if(before===null)before=snapshot();apply(Number(range.value))});
    range.addEventListener('change',()=>{if(before!==null){remember(before);before=null;refresh()}});
    range.addEventListener('blur',()=>{if(before!==null){remember(before);before=null;refresh()}});
    num.addEventListener('change',()=>{const b=snapshot(),value=Number(num.value);if(num.value!==''&&Number.isFinite(value))apply(value);remember(b);refresh()});
    controls.push({range,num,key,scope,max,min});
  }
  pair($('ringTeethControl'),'Ring teeth','ringTeeth',24,192,1);
  pair($('gearTeethControl'),'Gear teeth','gearTeeth',6,95,1);
  pair($('penControls'),'Pen position','pen',0,150,1,'%');
  pair($('penControls'),'Phase','phase',0,360,1,'°');
  pair($('inkControls'),'Line width','width',.3,6,.05,'px');
  pair($('inkControls'),'Glow','glow',0,100,1,'%');
  pair($('inkControls'),'Opacity','opacity',5,100,1,'%');
  pair($('inkControls'),'Hue shift','hue',0,360,1,'°');
  pair($('transformControls'),'Size','size',10,180,1,'%');
  pair($('transformControls'),'Rotation','rotation',0,360,1,'°');
  pair($('transformControls'),'Horizontal','x',-100,100,1,'%');
  pair($('transformControls'),'Vertical','y',-100,100,1,'%');
  pair($('depthControls'),'Height','height',0,125,1,'%','depth');
  pair($('depthControls'),'Waves','waves',1,16,1,'','depth');
  pair($('holeControls'),'Pen position','pen',0,150,1,'%');
  pair($('holeControls'),'Phase','phase',0,360,1,'°');
  function layerPatch(p){edit(()=>{state.layers[state.selected]=C.normalizeLayer({...selected(),...p},state.selected)})}
  function syncLight(){
    const l=selected();for(const c of controls){
      const v=(c.scope==='depth'?state.depth:l)[c.key];
      if(c.key==='gearTeeth'){c.range.max=String(l.ringTeeth-1);c.num.max=String(l.ringTeeth-1)}
      c.range.value=String(v);if(document.activeElement!==c.num)c.num.value=String(v);
    }
    const ratio=C.closure(l.ringTeeth,l.gearTeeth);
    $('gearInfo').textContent=ratio.laps+' laps to close · Gear ratio '+ratio.ratio.join(' / ');
    $('stageReadout').textContent=ratio.laps+' laps · '+l.ringTeeth+' / '+l.gearTeeth+' teeth';
    $('designName').textContent=l.name;$('stageHint').textContent=state.view==='3d'?'Drag to orbit · scroll to zoom':'Drag in circles to draw by hand';
    pressed($('inside'),!l.outside);pressed($('outside'),l.outside);
    for(const b of document.querySelectorAll('[data-ring]'))pressed(b,b.dataset.ring===l.shape);
    for(const b of document.querySelectorAll('[data-gear]')){b.disabled=Number(b.dataset.gear)>=l.ringTeeth;pressed(b,Number(b.dataset.gear)===l.gearTeeth)}
    for(const b of document.querySelectorAll('[data-palette]'))pressed(b,b.dataset.palette===l.palette);
    for(const b of document.querySelectorAll('[data-profile]'))pressed(b,b.dataset.profile===state.depth.profile);
    if($('holeDialog').open)drawHole();
  }
  function refreshTransport(){
    stage.dataset.view=state.view;pressed($('view2d'),state.view==='2d');pressed($('view3d'),state.view==='3d');
    $('depth').hidden=state.view!=='3d';if(state.view!=='3d'){$('depthPanel').hidden=true;pressed($('depth'),false);$('depth').setAttribute('aria-expanded','false')}
    $('zoomReset').textContent=Math.round(state.zoom*100)+'%';$('zoomOut').disabled=state.zoom<=.2;$('zoomIn').disabled=state.zoom>=5;
    $('draw').textContent=playing?'Ⅱ Pause':'▷ Draw';pressed($('draw'),playing);$('progress').value=Math.round(state.progress);$('progressReadout').textContent=Math.round(state.progress/10)+'%';
    $('speed').textContent=speeds[speedIndex]+'×';$('motionOption').textContent=state.view==='3d'?'Spin':'Gears';pressed($('motionOption'),state.view==='3d'?spinning:state.gears);
    $('focus').setAttribute('aria-label',focus?'Exit focus view (F)':'Focus view (F)');pressed($('focus'),focus);
  }
  function refresh(){
    syncLight();syncHistory();refreshTransport();
    $('layerCount').textContent=String(state.layers.length);$('capacity').textContent=state.layers.length+' / 8';$('addLayer').disabled=$('duplicateLayer').disabled=state.layers.length>=8;
    $('layerName').value=selected().name;$('solidPicker').value=selected().solid;$('solidHex').value=selected().solid;
    const list=$('layerList');list.replaceChildren();
    state.layers.forEach((l,i)=>{
      const row=node('div',null,'layer'+(i===state.selected?' active':''));
      const b=btn(null,()=>{playing=false;state.selected=i;state.progress=1000;refresh();requestRender()},'layer-select');
      b.setAttribute('aria-label','Select '+l.name);pressed(b,i===state.selected);
      const cv=node('canvas');cv.width=cv.height=64;thumbnail(cv,l);
      const text=node('div'),name=node('strong',l.name),spec=node('small',title(l.shape)+' · '+l.ringTeeth+' / '+l.gearTeeth);
      text.append(name,spec);b.append(cv,text);
      const vis=btn(l.visible?'◉':'○',()=>edit(()=>{state.layers[i]={...state.layers[i],visible:!l.visible}}));vis.title=l.visible?'Hide layer':'Show layer';vis.setAttribute('aria-label',(l.visible?'Hide ':'Show ')+l.name);pressed(vis,l.visible);
      const del=btn('×',()=>edit(()=>{state.layers.splice(i,1);if(state.selected>i)state.selected--;else if(state.selected===i)state.selected=Math.min(i,state.layers.length-1);state.progress=1000}));del.setAttribute('aria-label','Delete '+l.name);del.disabled=state.layers.length===1;row.append(b,vis,del);list.append(row);
    });
    for(const b of document.querySelectorAll('.preset')){const p=C.PRESETS[Number(b.dataset.preset)],l=selected();pressed(b,['shape','ringTeeth','gearTeeth','pen','outside','palette','phase'].every(k=>p[k]===l[k]))}
  }

  const dialogs=[...document.querySelectorAll('dialog')],dialogOpeners=new Map();
  function openDialog(d){if(d.open)return;dialogOpeners.set(d,document.activeElement);d.showModal()}
  for(const d of dialogs){d.addEventListener('close',()=>{const opener=dialogOpeners.get(d);if(opener&&opener.isConnected)opener.focus();dialogOpeners.delete(d)});d.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>d.close()))}
  function ringButton(shape,dialog=null){
    const b=btn(null,()=>{layerPatch({shape});if(dialog)dialog.close()},'ring-choice');b.dataset.ring=shape;
    const cv=node('canvas');cv.width=cv.height=64;thumbnail(cv,{shape},true);b.append(cv,node('span',title(shape)));return b;
  }
  for(const shape of ['circle','oval','hexagon','star'])$('ringChoices').append(ringButton(shape));
  for(const shape of C.SHAPES)$('ringGrid').append(ringButton(shape,$('ringDialog')));
  for(const gear of [18,24,30,34,40,48,56,64]){const b=btn(String(gear),()=>layerPatch({gearTeeth:gear}));b.dataset.gear=gear;$('gearChoices').append(b)}
  $('allRings').addEventListener('click',()=>{syncLight();openDialog($('ringDialog'))});
  $('allGears').addEventListener('click',()=>{
    const group=$('gearGrid');group.replaceChildren();$('gearDialogInfo').textContent='Available gears: 6 to '+(selected().ringTeeth-1)+' teeth.';
    for(let gear=6;gear<selected().ringTeeth;gear++){const b=btn(String(gear),()=>{layerPatch({gearTeeth:gear});$('gearDialog').close()});b.dataset.gear=gear;pressed(b,gear===selected().gearTeeth);group.append(b)}
    openDialog($('gearDialog'));
  });
  $('inside').addEventListener('click',()=>layerPatch({outside:false}));$('outside').addEventListener('click',()=>layerPatch({outside:true}));
  function paletteGradient(p){return 'linear-gradient(135deg,'+C.PALETTES[p].join(',')+')'}
  for(const p of Object.keys(C.PALETTES)){
    const b=btn(null,()=>layerPatch({palette:p}),'palette');b.dataset.palette=p;const sample=node('i');sample.style.setProperty('--swatch',paletteGradient(p));b.append(sample,node('span',p));$('paletteChoices').append(b);
  }
  for(const p of ['Honey','Hive','Royal Jelly','Nectar','Ultraviolet','Prism']){
    const b=btn(null,()=>layerPatch({palette:p}),'swatch');b.dataset.palette=p;b.title=p;b.setAttribute('aria-label',p+' palette');b.style.setProperty('--swatch',paletteGradient(p));$('quickInk').append(b);
  }
  $('solidPicker').addEventListener('input',e=>{$('solidHex').value=e.target.value});
  $('useSolid').addEventListener('click',()=>{const v=$('solidHex').value.trim();if(!/^#[0-9a-f]{6}$/i.test(v)){notify('Use a six-digit hex colour, for example #ffd27a.');return}layerPatch({solid:v,palette:'Solid'})});
  for(const p of C.PROFILES){const b=btn(p,()=>edit(()=>state.depth={...state.depth,profile:p}));b.dataset.profile=p;$('depthProfiles').append(b)}

  const tabs=[['pieces','tabPieces'],['ink','tabInk'],['layers','tabLayers']];
  function selectTab(id,focusTab=false){activeTab=id;tabs.forEach(([panel,button])=>{$(panel).hidden=panel!==id;$(button).setAttribute('aria-selected',String(panel===id));$(button).tabIndex=panel===id?0:-1;if(focusTab&&panel===id)$(button).focus()})}
  tabs.forEach(([panel,button],i)=>{$(button).addEventListener('click',()=>selectTab(panel));$(button).addEventListener('keydown',e=>{
    let j=i;if(e.key==='ArrowRight')j=(i+1)%3;else if(e.key==='ArrowLeft')j=(i+2)%3;else if(e.key==='Home')j=0;else if(e.key==='End')j=2;else return;e.preventDefault();selectTab(tabs[j][0],true);
  })});
  $('editInk').addEventListener('click',()=>selectTab('ink',true));$('editPieces').addEventListener('click',()=>selectTab('pieces',true));
  $('layerName').addEventListener('change',e=>layerPatch({name:e.target.value}));
  $('addLayer').addEventListener('click',()=>{if(state.layers.length<8)edit(()=>{state.layers.push(C.normalizeLayer({...C.DEFAULTS,name:'Layer '+(state.layers.length+1)},state.layers.length));state.selected=state.layers.length-1;state.progress=1000})});
  $('duplicateLayer').addEventListener('click',()=>{if(state.layers.length<8)edit(()=>{state.layers.push(C.normalizeLayer({...selected(),name:selected().name+' copy'},state.layers.length));state.selected=state.layers.length-1;state.progress=1000})});
  $('resetTransform').addEventListener('click',()=>layerPatch({size:100,rotation:0,x:0,y:0}));
  $('fresh').addEventListener('click',()=>edit(()=>{const next=C.freshDesign(false);state.layers=next.layers;state.selected=0;state.depth=next.depth;state.progress=1000}));
  $('openDesign').addEventListener('click',()=>$('fileInput').click());
  $('fileInput').addEventListener('change',async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    try{if(f.size>1000000)throw Error('Design exceeds the 1 MB limit.');const next=C.parseDesign(await f.text());
      const before=snapshot();playing=false;spinning=false;state=next;layerCaches.clear();remember(before);refresh();requestRender();notify('Design opened.');
    }catch(err){notify('Could not open design: '+err.message)}
  });
  C.PRESETS.forEach((p,i)=>{
    const b=btn(null,()=>edit(()=>{state.layers[state.selected]=C.applyPreset(selected(),p);state.progress=1000}),'preset');b.dataset.preset=i;
    const cv=node('canvas');cv.width=120;cv.height=108;thumbnail(cv,C.normalizeLayer(p));b.append(cv,node('span',p.name));$('presetStrip').append(b);
  });
  $('presetsPrev').addEventListener('click',()=>$('presetStrip').scrollBy({left:-320,behavior:reduced.matches?'auto':'smooth'}));
  $('presetsNext').addEventListener('click',()=>$('presetStrip').scrollBy({left:320,behavior:reduced.matches?'auto':'smooth'}));

  // Interactive gear picker: 150% maximum; angle measured from the contact direction.
  const hc=$('holeCanvas'),hctx=hc.getContext('2d');let holeBefore=null;
  function drawHole(){
    if(!hctx)return;const w=hc.width,h=hc.height,cx=w/2,cy=h/2,r=Math.min(w,h)*.285,l=selected();
    hctx.clearRect(0,0,w,h);
    hctx.beginPath();hctx.arc(cx,cy,r*1.5,0,C.TAU);hctx.setLineDash([5,5]);hctx.strokeStyle='#b9a0f580';hctx.stroke();hctx.setLineDash([]);
    hctx.beginPath();for(let i=0;i<l.gearTeeth*4;i++){const a=i/(l.gearTeeth*4)*C.TAU,rr=r*(i%4===1||i%4===2?1.04:.97),x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr;if(i)hctx.lineTo(x,y);else hctx.moveTo(x,y)}hctx.closePath();hctx.fillStyle='#f2a93b24';hctx.fill();hctx.strokeStyle='#f2a93b';hctx.stroke();
    for(const frac of [.2,.45,.7,.95])for(let i=0;i<12;i++){const a=i*C.TAU/12;hex(hctx,cx+Math.cos(a)*r*frac,cy+Math.sin(a)*r*frac,4,'#160d18','#e9b45c77')}
    const a=l.phase*Math.PI/180-(l.outside?-1:1)*Math.PI/2,px=cx+Math.cos(a)*r*l.pen/100,py=cy+Math.sin(a)*r*l.pen/100;
    hctx.beginPath();hctx.moveTo(cx,cy);hctx.lineTo(px,py);hctx.strokeStyle='#ffd27a';hctx.lineWidth=2;hctx.stroke();hctx.beginPath();hctx.arc(px,py,7,0,C.TAU);hctx.fillStyle='#b9a0f5';hctx.fill();hctx.lineWidth=1;
  }
  $('pickHole').addEventListener('click',()=>{openDialog($('holeDialog'));drawHole()});
  function moveHole(e){
    const rect=hc.getBoundingClientRect(),x=(e.clientX-rect.left)*hc.width/rect.width-hc.width/2,y=(e.clientY-rect.top)*hc.height/rect.height-hc.height/2,r=Math.min(hc.width,hc.height)*.285;
    const phase=C.wrap(Math.atan2(y,x)+(selected().outside?-1:1)*Math.PI/2)*180/Math.PI;
    state.layers[state.selected]=C.normalizeLayer({...selected(),pen:Math.round(C.clamp(Math.hypot(x,y)/r*100,0,150)),phase:Math.round(phase)});syncLight();requestRender();
  }
  hc.addEventListener('pointerdown',e=>{if(holeBefore!==null)return;playing=false;holeBefore=snapshot();hc.setPointerCapture(e.pointerId);moveHole(e)});
  hc.addEventListener('pointermove',e=>{if(holeBefore!==null&&hc.hasPointerCapture(e.pointerId))moveHole(e)});
  function finishHole(){if(holeBefore!==null){remember(holeBefore);holeBefore=null;refresh()}}
  hc.addEventListener('pointerup',finishHole);hc.addEventListener('pointercancel',finishHole);$('holeDialog').addEventListener('close',finishHole);

  function toggleDraw(){if(playing){playing=false}else{if(state.progress>=1000)state.progress=0;playing=true;last=0}requestRender();refreshTransport()}
  function zoomBy(mult){state.zoom=C.clamp(state.zoom*mult,.2,5);requestRender();refreshTransport()}
  function selectView(view){state.view=view;spinning=false;layerCaches.clear();syncLight();refreshTransport();requestRender()}
  function toggleFocus(){focus=!focus;document.body.classList.toggle('focus-mode',focus);refreshTransport();resize()}
  $('view2d').addEventListener('click',()=>selectView('2d'));$('view3d').addEventListener('click',()=>selectView('3d'));
  $('depth').addEventListener('click',()=>{const b=$('depthPanel');b.hidden=!b.hidden;pressed($('depth'),!b.hidden);$('depth').setAttribute('aria-expanded',String(!b.hidden))});
  $('zoomOut').addEventListener('click',()=>zoomBy(1/1.2));$('zoomIn').addEventListener('click',()=>zoomBy(1.2));
  $('zoomReset').addEventListener('click',()=>{state.zoom=1;state.orbit={azimuth:-.38,elevation:.65};requestRender();refreshTransport()});
  $('focus').addEventListener('click',toggleFocus);$('draw').addEventListener('click',toggleDraw);
  $('restart').addEventListener('click',()=>{playing=false;state.progress=0;requestRender()});$('finish').addEventListener('click',()=>{playing=false;state.progress=1000;requestRender()});
  $('progress').addEventListener('input',e=>{playing=false;state.progress=Number(e.target.value);requestRender()});
  $('speed').addEventListener('click',()=>{speedIndex=(speedIndex+1)%speeds.length;refreshTransport()});
  $('motionOption').addEventListener('click',()=>{if(state.view==='2d'){state.gears=!state.gears;layerCaches.clear()}else{spinning=!spinning;last=0}requestRender();refreshTransport()});
  $('shuffle').addEventListener('click',()=>edit(()=>{state.layers[state.selected]=C.shuffleLayer(selected());state.progress=1000}));
  $('undo').addEventListener('click',()=>undoRedo(undo,redo));$('redo').addEventListener('click',()=>undoRedo(redo,undo));
  $('help').addEventListener('click',()=>openDialog($('helpDialog')));$('export').addEventListener('click',()=>openDialog($('exportDialog')));
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented)return;
    const dialog=dialogs.find(d=>d.open);if(dialog)return;
    if(e.target instanceof HTMLElement&&(e.target.matches('input,textarea,select,[contenteditable=true]')||e.target.closest('[contenteditable=true]')))return;
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();if(e.shiftKey)undoRedo(redo,undo);else undoRedo(undo,redo)}
    else if(e.key===' '&&!(e.target instanceof HTMLElement&&e.target.closest('button,a,[role=button]'))){e.preventDefault();toggleDraw()}
    else if(e.key.toLowerCase()==='f'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();toggleFocus()}
    else if(e.key==='?'){e.preventDefault();openDialog($('helpDialog'))}
    else if(e.key==='Escape'){if(!$('depthPanel').hidden){$('depthPanel').hidden=true;pressed($('depth'),false);$('depth').setAttribute('aria-expanded','false')}else if(focus)toggleFocus()}
  });
  const pointers=new Map();let pinch=0,prevAngle=null;
  const coords=e=>{const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
  function penAngle(p){const centre=camera(W,H,{includeGears:true}).project(C.transformPoint({x:0,y:0},selected()));return Math.atan2(p.y-centre.y,p.x-centre.x)}
  function distance(){const [a,b]=[...pointers.values()];return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0}
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0&&e.pointerType==='mouse')return;playing=false;spinning=false;canvas.setPointerCapture(e.pointerId);const p=coords(e);pointers.set(e.pointerId,p);
    if(pointers.size===2){pinch=distance();prevAngle=null}else if(pointers.size===1){prevAngle=penAngle(p)}
    requestRender();
  });
  canvas.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId),p=coords(e);pointers.set(e.pointerId,p);
    if(pointers.size>=2){const d=distance();if(pinch>2&&d>2)zoomBy(d/pinch);pinch=d;return}
    if(state.view==='3d'){state.orbit.azimuth=C.wrap(state.orbit.azimuth+(p.x-old.x)*.009+Math.PI)-Math.PI;state.orbit.elevation=C.clamp(state.orbit.elevation+(p.y-old.y)*.009,-1.45,1.45)}
    else {const a=penAngle(p);if(prevAngle!==null){const delta=C.wrap(a-prevAngle+Math.PI)-Math.PI;state.progress=C.clamp(state.progress+delta/C.TAU*1000/geo(selected()).laps,0,1000)}prevAngle=a}
    requestRender();
  });
  function releasePointer(e){pointers.delete(e.pointerId);pinch=0;prevAngle=pointers.size===1?penAngle([...pointers.values()][0]):null}
  canvas.addEventListener('pointerup',releasePointer);canvas.addEventListener('pointercancel',releasePointer);canvas.addEventListener('lostpointercapture',releasePointer);
  canvas.addEventListener('keydown',e=>{
    if(e.key==='+'||e.key==='='){e.preventDefault();zoomBy(1.2);return}
    if(e.key==='-'){e.preventDefault();zoomBy(1/1.2);return}
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();playing=false;spinning=false;
    if(state.view==='3d'){
      if(e.key==='ArrowLeft'||e.key==='ArrowRight')state.orbit.azimuth=C.wrap(state.orbit.azimuth+(e.key==='ArrowLeft'?-.12:.12)+Math.PI)-Math.PI;
      else state.orbit.elevation=C.clamp(state.orbit.elevation+(e.key==='ArrowUp'?-.12:.12),-1.45,1.45);
    }else state.progress=C.clamp(state.progress+(['ArrowLeft','ArrowDown'].includes(e.key)?-10:10),0,1000);
    requestRender();
  });
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoomBy(Math.exp(-e.deltaY*.0014))},{passive:false});

  // Original, local-only export pipeline; no service calls or external assets.
  const safeName=()=>('hive-'+selected().name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)).replace(/-$/,'')||'hive-spirograph';
  function download(blob,extension){
    const url=URL.createObjectURL(blob),a=node('a');a.href=url;a.download=safeName()+'.'+extension;
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    notify(extension.toUpperCase()+' export prepared.');
  }
  const exportCam=(w,h)=>camera(w,h,{zoom:1,includeGears:false});
  function exportPNG(){
    const out=node('canvas');out.width=out.height=3200;const c=out.getContext('2d');if(!c)throw Error('PNG canvas is unavailable.');
    if(document.querySelector('input[name=background]:checked').value==='dark'){c.fillStyle='#08070e';c.fillRect(0,0,3200,3200)}
    const cam=exportCam(3200,3200),inkScale=3200/Math.max(600,Math.min(W,H));
    if(state.view==='3d')paint3(c,cam,inkScale,3500);
    else state.layers.forEach((l,i)=>{if(!l.visible)return;const g=geo(l),n=progressCount(l,g,i);paint2(c,l,g,0,n,cam,inkScale,i===state.selected?exactEndpoint(l,g,i):null)});
    out.toBlob(blob=>{if(blob)download(blob,'png');else notify('PNG export failed. Try a smaller drawing.')},'image/png');
  }
  const fmt=n=>Number(n.toFixed(3));
  function svgLine(pts,color,width,alpha){
    const pos=pts.map(p=>fmt(p.x)+','+fmt(p.y)).join(' ');
    return '<polyline points="'+pos+'" fill="none" stroke="'+color+'" stroke-width="'+fmt(width)+'" stroke-opacity="'+fmt(alpha)+'" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function exportSVG(){
    const w=1600,h=1600,cam=exportCam(w,h),out=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1600" width="1600" height="1600"><title>Hive Spirograph</title>'];
    const inkScale=w/Math.max(600,Math.min(W,H));
    if(state.view==='3d'){
      for(const s of buildSegments(cam,3200)){const dim=C.clamp(.68+s.d/cam.max*.24,.35,1);out.push(svgLine([s.a,s.b],s.color,s.l.width*inkScale,s.l.opacity/100*dim))}
    }else state.layers.forEach((l,index)=>{
      if(!l.visible)return;const g=geo(l),end=progressCount(l,g,index),chunk=Math.max(1,Math.ceil(g.points.length/512));let i=0;
      while(i<end){const j=Math.min(end,i+chunk),pts=[];for(let q=i;q<=j;q++)pts.push(projected(g.points[q],l,g,q,cam,false));
        out.push(svgLine(pts,C.colorAt(g.points[(i+j)>>1],l),l.width*inkScale,l.opacity/100));i=j}
      if(index===state.selected&&state.progress<1000){const p=exactEndpoint(l,g,index);out.push(svgLine([projected(g.points[end],l,g,end,cam,false),projected(p,l,g,end,cam,false)],C.colorAt(p,l),l.width*inkScale,l.opacity/100))}
    });
    out.push('</svg>');download(new Blob(out,{type:'image/svg+xml;charset=utf-8'}),'svg');
  }
  const vec=(x,y,z)=>({x,y,z}), sub=(a,b)=>vec(a.x-b.x,a.y-b.y,a.z-b.z),
    cross=(a,b)=>vec(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x),
    norm=a=>{const len=Math.hypot(a.x,a.y,a.z)||1;return vec(a.x/len,a.y/len,a.z/len)};
  function exportOBJ(){
    const obj=['# Hive Spirograph — original coloured tube mesh\n# XYZ coordinates are virtual tooth units; RGB follows each vertex.\n'];
    let index=1,faces=0;const SIDES=6;
    state.layers.forEach((l,layerIndex)=>{
      if(!l.visible)return;
      const g=geo(l),end=progressCount(l,g,layerIndex),step=Math.max(1,Math.ceil(end/3000)),points=[];
      function add(p,i){const xy=C.transformPoint(p,l),z=C.depthAt(p,i,g.points.length,g.radius,state.depth,g.laps)*l.size/100,q={x:xy.x,y:-xy.y,z,color:C.colorAt(p,l)};
        if(!points.length||Math.hypot(q.x-points.at(-1).x,q.y-points.at(-1).y,q.z-points.at(-1).z)>1e-8)points.push(q)}
      for(let i=0;i<end;i+=step)add(g.points[i],i);
      add(layerIndex===state.selected?exactEndpoint(l,g,layerIndex):g.points[end],end);
      if(points.length<2)return;
      const first=points[0],endPoint=points.at(-1);
      const closed=points.length>3&&Math.hypot(first.x-endPoint.x,first.y-endPoint.y,first.z-endPoint.z)<1e-6;
      if(closed)points.pop();
      const base=index,rad=Math.max(.01,l.width*g.radius*l.size/100/500);obj.push('o layer_'+(layerIndex+1)+'\n');
      for(let i=0;i<points.length;i++){
        const p=points[i],before=points[closed?(i+points.length-1)%points.length:Math.max(0,i-1)],after=points[closed?(i+1)%points.length:Math.min(points.length-1,i+1)];
        const t=norm(sub(after,before)),up=Math.abs(t.z)>.93?vec(0,1,0):vec(0,0,1),u=norm(cross(t,up)),v=norm(cross(t,u));
        const rgb=[1,3,5].map(k=>fmt(parseInt(p.color.slice(k,k+2),16)/255)).join(' ');
        for(let side=0;side<SIDES;side++){const a=side*C.TAU/SIDES,co=Math.cos(a)*rad,si=Math.sin(a)*rad;
          obj.push('v '+[p.x+u.x*co+v.x*si,p.y+u.y*co+v.y*si,p.z+u.z*co+v.z*si].map(fmt).join(' ')+' '+rgb+'\n');index++}
      }
      for(let i=0;i<points.length-(closed?0:1);i++)for(let s=0;s<SIDES;s++){
        const j=(i+1)%points.length,a=base+i*SIDES+s,b=base+i*SIDES+(s+1)%SIDES,c=base+j*SIDES+(s+1)%SIDES,d=base+j*SIDES+s;
        obj.push('f '+[a,b,c,d].join(' ')+'\n');faces++;
      }
      // End caps keep partially drawn tubes usable as closed-ended surfaces.
      if(!closed){obj.push('f '+Array.from({length:SIDES},(_,i)=>base+SIDES-1-i).join(' ')+'\n');
      obj.push('f '+Array.from({length:SIDES},(_,i)=>base+(points.length-1)*SIDES+i).join(' ')+'\n')}
    });
    if(!faces){notify('Draw a visible layer before exporting a mesh.');return}
    download(new Blob(obj,{type:'text/plain;charset=utf-8'}),'obj');
  }
  for(const b of document.querySelectorAll('[data-export]'))b.addEventListener('click',()=>{
    try{
      playing=false;spinning=false;requestRender();
      switch(b.dataset.export){case 'png':exportPNG();break;case 'svg':exportSVG();break;case 'obj':exportOBJ();break;
        case 'json':download(new Blob([JSON.stringify(C.normalizeDesign(state),null,2)],{type:'application/json'}),'json');break}
      $('exportDialog').close();
    }catch(e){notify('Export failed: '+e.message)}
  });
  refresh();resize();
})();
