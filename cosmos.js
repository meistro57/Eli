/* ELI / COSMOS. Original procedural WebGL art. No external engines or live service calls. */
(()=>{'use strict';
const $=id=>document.getElementById(id),root=$('cosmos'),canvas=$('cosmos-canvas');if(!root||!canvas)return;
const scenes=[
['01 / MACROCOSM','A universe of questions','A galaxy of possibilities. Each light is an artistic signal, not a measured astronomical object.'],
['02 / THE HIVE','Intelligence, connected.','The galaxy crystallizes into a luminous honeycomb: separate capabilities, one collaborative system.'],
['03 / THE ATLAS','A constellation of abilities.','Ten capability families orbit a common centre. Each has a different role.'],
['04 / THE INSTRUMENT','One question. One tool.','Focus on a single golden cell. Select a specific capability for a specific purpose.'],
['05 / MICROCOSM','Evidence becomes insight.','An information lattice represents the smallest scale: individual records, relationships and evidence.']];
const N=matchMedia('(max-width:700px)').matches?3600:8500,TAU=2*Math.PI,G=2.3999632297;
let seed=932731;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const forms=Array.from({length:5},()=>new Float32Array(N*3)),meta=new Float32Array(N*2);
const put=(a,i,x,y,z)=>{a[i*3]=x;a[i*3+1]=y;a[i*3+2]=z};
const centers=[];for(let q=-3;q<=3;q++)for(let r=-3;r<=3;r++)if(Math.abs(q+r)<=3)centers.push([q*.405,(r+q*.5)*.46765]);
for(let i=0;i<N;i++){
 const u=rand(),v=rand(),w=rand(),a=i*G,rad=Math.sqrt(u)*1.82,theta=i%4*TAU/4+rad*2.65+(v-.5)*(.4+rad*.32);
 put(forms[0],i,rad*Math.cos(theta),rad*Math.sin(theta)*.72,(w-.5)*(.16+rad*.24));
 const c=centers[i%centers.length],k=Math.floor(v*6)*TAU/6,t=w,rr=.27,j=(u-.5)*.035;
 put(forms[1],i,c[0]+rr*((1-t)*Math.cos(k)+t*Math.cos(k+TAU/6))+j,c[1]+rr*((1-t)*Math.sin(k)+t*Math.sin(k+TAU/6))+j,(i%3-1)*.12+.06*Math.sin(c[0]*4));
 const node=i%11,ang=(node-1)*TAU/10,ring=node===0?0:1.26,small=(node===0?.24:.13)+.08*v;
 if(i%4===0&&node!==0)put(forms[2],i,ring*Math.cos(ang)*u,ring*Math.sin(ang)*u,(v-.5)*.06);
 else put(forms[2],i,ring*Math.cos(ang)+small*Math.cos(a),ring*Math.sin(ang)+small*Math.sin(a),.2*(w-.5));
 const phi=i%6*TAU/6,tt=rand(),edge=1.36+i%4*.045;
 if(i%5===0)put(forms[3],i,Math.cos(a)*Math.sqrt(u)*.62,Math.sin(a)*Math.sqrt(u)*.62,(w-.5)*.25);
 else put(forms[3],i,edge*((1-tt)*Math.cos(phi)+tt*Math.cos(phi+TAU/6)),edge*((1-tt)*Math.sin(phi)+tt*Math.sin(phi+TAU/6)),(v-.5)*.7);
 const ix=i%15,iy=Math.floor(i/15)%15,iz=Math.floor(i/225)%12;
 put(forms[4],i,(ix-7)*.185+j,(iy-7)*.185+j,(iz-5.5)*.2+j);
 meta[i*2]=rand();meta[i*2+1]=rand();
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),tabs=[...root.querySelectorAll('[data-scale]')];
const range=$('cosmos-range'),prev=$('cosmos-prev'),next=$('cosmos-next'),play=$('cosmos-play'),pause=$('cosmos-pause');
let current=new Float32Array(forms[0]),origin=new Float32Array(current),level=0,start=0,morph=1,frame=0,visible=true,paused=false,playing=false,advance=0,px=0,py=0,sx=0,sy=0,clock=0,last=0;
function sample(now){if(morph===1)return;morph=Math.min(1,Math.max(0,(now-start)/1450));const t=morph*morph*(3-2*morph),to=forms[level];for(let i=0;i<current.length;i++)current[i]=origin[i]+(to[i]-origin[i])*t}
function stop(){playing=false;play.textContent='Play cinematic journey';play.setAttribute('aria-pressed','false')}
function choose(n){n=Math.max(0,Math.min(4,n));sample(performance.now());origin.set(current);level=n;start=performance.now();morph=paused||reduced.matches?1:0;if(morph===1)current.set(forms[n]);$('cosmos-label').textContent=scenes[n][0];$('cosmos-title').textContent=scenes[n][1];$('cosmos-desc').textContent=scenes[n][2];range.value=n;range.setAttribute('aria-valuetext',scenes[n][1]);tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));prev.disabled=n===0;next.disabled=n===4;root.style.setProperty('--phase',n);schedule()}
function manual(n){stop();choose(n)}
tabs.forEach(b=>b.addEventListener('click',()=>manual(+b.dataset.scale)));range.addEventListener('input',()=>manual(+range.value));prev.addEventListener('click',()=>manual(level-1));next.addEventListener('click',()=>manual(level+1));
play.addEventListener('click',()=>{if(playing){stop();return}if(reduced.matches){manual((level+1)%5);return}paused=false;pause.textContent='Pause motion';pause.setAttribute('aria-pressed','false');playing=true;advance=performance.now();play.textContent='Stop cinematic journey';play.setAttribute('aria-pressed','true');choose(0)});
pause.addEventListener('click',()=>{paused=!paused;pause.textContent=paused?'Resume motion':'Pause motion';pause.setAttribute('aria-pressed',String(paused));if(paused){stop();morph=1;current.set(forms[level]);px=py=sx=sy=0}schedule()});
const stage=root.querySelector('.cosmos-stage');stage.addEventListener('pointermove',e=>{if(paused||reduced.matches)return;const b=stage.getBoundingClientRect();px=(e.clientX-b.left)/b.width-.5;py=(e.clientY-b.top)/b.height-.5});stage.addEventListener('pointerleave',()=>{px=py=0});
const vs=`
attribute vec3 a_position;attribute vec2 a_meta;
uniform float u_aspect,u_time,u_dpr,u_yaw,u_pitch,u_scale,u_pulse;
varying float v_hue,v_bright;
void main(){vec3 p=a_position;float c=cos(u_yaw),s=sin(u_yaw);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
c=cos(u_pitch);s=sin(u_pitch);p=vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);
float z=3.9/(4.6-p.z);vec2 xy=p.xy*z*u_scale;xy.x/=u_aspect;gl_Position=vec4(xy,p.z*.1,1.);
float wave=pow(max(0.,sin(length(p.xy)*5.8-u_time*1.6)),8.);
gl_PointSize=clamp((1.3+pow(a_meta.y,5.)*8.5)*u_dpr*z*(1.+wave*.45*u_pulse),1.,30.);
v_hue=a_meta.x;v_bright=(.76+.24*sin(u_time*.9+a_meta.x*51.))*(.68+.32*z)+wave*.32*u_pulse;}`;
const fs=`
precision mediump float;varying float v_hue,v_bright;
void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;
float core=exp(-r*r*15.),halo=exp(-r*r*3.8)*.30;
vec3 gold=mix(vec3(1.,.33,.035),vec3(1.,.83,.40),v_hue);
vec3 col=v_hue<.13?vec3(.62,.38,1.):gold;
col=mix(col,vec3(1.,.97,.82),core*.45);
gl_FragColor=vec4(col,(core+halo)*v_bright*(1.-smoothstep(.78,1.,r)));}`;
let renderer,mode='WebGL / GPU particles';
function makeGL(){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false});if(!gl)return null;
 function shader(kind,source){const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,vs));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
 const bp=gl.createBuffer(),bm=gl.createBuffer(),ap=gl.getAttribLocation(p,'a_position'),am=gl.getAttribLocation(p,'a_meta');
 gl.bindBuffer(gl.ARRAY_BUFFER,bm);gl.bufferData(gl.ARRAY_BUFFER,meta,gl.STATIC_DRAW);gl.enableVertexAttribArray(am);gl.vertexAttribPointer(am,2,gl.FLOAT,false,0,0);
 gl.bindBuffer(gl.ARRAY_BUFFER,bp);gl.bufferData(gl.ARRAY_BUFFER,current,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(ap);gl.vertexAttribPointer(ap,3,gl.FLOAT,false,0,0);
 const uniform={};for(const k of ['aspect','time','dpr','yaw','pitch','scale','pulse'])uniform[k]=gl.getUniformLocation(p,'u_'+k);
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.clearColor(0,0,0,0);
 return(w,h,dpr,time,yaw,pitch,scale,pulse)=>{gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT);gl.bindBuffer(gl.ARRAY_BUFFER,bp);gl.bufferSubData(gl.ARRAY_BUFFER,0,current);const vals={aspect:w/h,time,dpr,yaw,pitch,scale,pulse};for(const [k,v] of Object.entries(vals))gl.uniform1f(uniform[k],v);gl.drawArrays(gl.POINTS,0,N)};
}
function make2D(){let c=canvas,ctx=c.getContext('2d');if(!ctx){c=document.createElement('canvas');c.id='cosmos-fallback';c.setAttribute('aria-hidden','true');canvas.after(c);canvas.style.display='none';ctx=c.getContext('2d')}if(!ctx)return null;
 const sprites=['#f2a93b','#b9a0f5'].map(color=>{const a=document.createElement('canvas');a.width=a.height=32;const x=a.getContext('2d'),g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#fff8e8');g.addColorStop(.2,color);g.addColorStop(1,color+'00');x.fillStyle=g;x.fillRect(0,0,32,32);return a});
 return(w,h,dpr,time,yaw,pitch,scale)=>{if(c.width!==w||c.height!==h){c.width=w;c.height=h}ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='lighter';const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),f=h*.5*scale;for(let i=0;i<N;i+=2){const x=current[i*3],y=current[i*3+1],z=current[i*3+2],xx=cy*x+sy*z,zz=-sy*x+cy*z,yy=cp*y-sp*zz,depth=sp*y+cp*zz,p=3.9/(4.6-depth),size=(2+Math.pow(meta[i*2+1],4)*9)*dpr*p;ctx.globalAlpha=.55+.32*Math.sin(time+meta[i*2]*51);ctx.drawImage(sprites[meta[i*2]<.13?1:0],w/2+xx*p*f-size/2,h/2-yy*p*f-size/2,size,size)}ctx.globalAlpha=1};
}
try{renderer=makeGL()}catch(e){console.warn('Cosmos shader fallback',e)}
if(!renderer){mode='Canvas / particle fallback';renderer=make2D()}
$('cosmos-engine').textContent=renderer?mode+' · '+(mode.startsWith('WebGL')?N:N/2).toLocaleString()+' points':'Static overview / graphics unavailable';
if(!renderer){root.classList.add('no-cosmos');return}
function draw(now){frame=0;if(!visible||document.hidden)return;
 if(playing&&now-advance>5200){advance=now;if(level<4)choose(level+1);else stop()}
 const dt=last?Math.min(40,now-last):16;last=now;const motion=!paused&&!reduced.matches;if(motion)clock+=dt/1000;sample(now);
 const b=stage.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.75),w=Math.max(1,Math.round(b.width*dpr)),h=Math.max(1,Math.round(b.height*dpr));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 sx+=(px-sx)*.08;sy+=(py-sy)*.08;
 const yaw=(motion?Math.sin(clock*.24)*.14+sx*.66:0)+(level===4?.45:level===1?.08:0),pitch=(motion?Math.cos(clock*.22)*.09+sy*.5:0)+(level===4?.33:0);
 renderer(w,h,dpr,clock,yaw,pitch,Math.min(.76,w/h*.76),motion?1:0);
 if(motion||morph<1||playing)schedule();
}
function schedule(){if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(draw)}
if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible){last=0;schedule()}},{rootMargin:'100px'}).observe(root);
window.addEventListener('resize',schedule);document.addEventListener('visibilitychange',()=>{last=0;schedule()});reduced.addEventListener?.('change',()=>{if(reduced.matches){stop();morph=1;current.set(forms[level])}schedule()});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();paused=true;stop();$('cosmos-engine').textContent='Graphics context lost / reload to restart'});
choose(0);
})();
