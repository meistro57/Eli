/* ELI / Lab experiments 002–008. Original local computation. */
(()=>{'use strict';
const $=id=>document.getElementById(id),canvas=$('shader'),sim=$('simulation'),view=$('viewport'),tabs=[...document.querySelectorAll('[data-exp]')],reduced=matchMedia('(prefers-reduced-motion: reduce)');
const JULIA_MAX_ZOOM=80;
const defs=[
{name:'Amber crystal',desc:'A field of molten golden cells, with crystalline bevels, luminous seams and moving interference.',title:'Geometry becomes light.',mechanism:'A hexagonal signed-distance function defines cell boundaries. Distance gradients, simulated bevel lighting, and periodic waves shape the procedural surface.',prompt:'Move across the crystal to guide the light. Change scale, energy and depth.',controls:[['Scale',3,18,0.1,8],['Energy',0,2,.01,1.2],['Depth',0,2,.01,1.1],['Flow',0,2,.01,.6]]},
{name:'Infinite descent',desc:'A deep Julia fractal with glowing orbit bands and a guided descent into its boundary.',title:'A universe inside an equation.',mechanism:'Each pixel iterates z = z² + c using offsets from a repelling fixed point. This preserves fine detail at enormous magnification without adding tiny offsets to large coordinates. The descent is finite, with approximate floating-point arithmetic.',prompt:'Zoom toward a repelling fixed point, where fractal structure repeats at smaller scales. Drag to pan; Recenter restores the deep boundary. Auto zoom follows the boundary and loops at 2⁸⁰. Set speed to zero for manual exploration.',controls:[['Zoom exponent',0,JULIA_MAX_ZOOM,.01,0],['Real constant',-1.1,.5,.001,-.745],['Imaginary constant',-.8,.8,.001,.113],['Palette phase',0,1,.01,.13],['Auto zoom speed',0,1,.01,0]]},
{name:'Gravity garden',desc:'Thousands of glowing bodies trace paths through a central force field and your pointer.',title:'Motion leaves a memory.',mechanism:'A soft central force, damping and tangential drift evolve particle positions over time. Pointer interaction adds attraction or repulsion. This is a stylized numerical model, not an N-body astronomical simulation.',prompt:'Drag to bend the swarm. Try negative pointer force, then change damping and trail persistence.',controls:[['Central force',0,3,.01,1.1],['Pointer force',-3,3,.01,1.8],['Damping',.95,.999,.001,.991],['Trail persistence',0,.97,.01,.88],['Camera zoom',.7,2.5,.05,1.3]]},
{name:'Living patterns',desc:'An evolving chemical tapestry seeded by you, with spots, labyrinths and branching structures.',title:'Order emerges from local rules.',mechanism:'The Gray–Scott reaction-diffusion model evolves two concentration fields using discrete Laplacians and local reactions. No biological organism is simulated.',prompt:'Paint a seed with your pointer. Adjust feed and kill rates and watch new patterns emerge.',controls:[['Feed',.01,.085,.0005,.0367],['Kill',.035,.075,.0005,.0649],['Diffusion A',.1,1,.01,1],['Diffusion B',.05,.5,.01,.5]]},
{name:'Resonance',desc:'Luminous interference bands fold into a continuously changing wave sculpture.',title:'Waves meet waves.',mechanism:'Three radial wave functions interfere. Phase, frequency and amplitude produce nodal lines and light bands; the colors are artistic mappings, not measured sound or electromagnetic fields.',prompt:'Move the wave source. Change frequency ratios to find symmetry, then break it.',controls:[['Frequency',2,35,.1,12],['Ratio',.3,3,.01,1.62],['Intensity',.2,2,.01,1.1],['Speed',0,2,.01,.7]]},
{name:'Light bending',desc:'A beam meets a transparent slab. Explore reflection, refraction and dispersion.',title:'Light changes direction.',mechanism:'Snell’s law sets the transmitted angle at each interface. Fresnel reflectance is approximated for unpolarized light. Seven spectral rays use illustrative wavelength-dependent refractive indices; bloom and traveling light pulses are artistic visualizations.',prompt:'Drag vertically to steer the beam, or adjust incidence and refractive index. Watch the emerging rays become parallel to the incident beam.',controls:[['Incidence angle',-65,65,1,32],['Refractive index',1,2.2,.01,1.52],['Dispersion',0,.15,.005,.06],['Slab thickness',.12,.36,.01,.24]]},
{name:'Echo chamber',desc:'Watch pressure waves ripple, reflect off walls and scatter around a solid obstacle.',title:'Sound encounters matter.',mechanism:'A finite-difference 2D scalar wave equation with zero-normal-gradient reflecting boundaries models pressure waves. Obstacle boundaries reflect the field; damping represents losses. Spatial scale and time are illustrative, not calibrated acoustics.',prompt:'Tap or drag to move the source. Change frequency, damping and obstacle size. Reset clears the field. Warm and cool colors show opposite pressure phases.',controls:[['Frequency',.03,.23,.005,.095],['Damping',.001,.035,.001,.009],['Obstacle radius',0,.24,.01,.14],['Source strength',.1,1,.05,.65]]}
];
const palettes=[[1,.55,.12],[.55,.36,1],[.12,.85,.95],[.97,.25,.46],[.75,1,.38]];
let exp=0,params=[],palette=0,paused=reduced.matches,time=0,frame=0,last=0,visible=true,drag=false,px=0,py=0,panX=0,panY=0,prevX=0,prevY=0,needsReset=true,gl=null,program=null,uniforms={},ctx=sim.getContext('2d'),activeCanvas=canvas;
const vs='attribute vec2 pos;void main(){gl_Position=vec4(pos,0.,1.);}';
const fs=`
precision highp float;
uniform vec2 res,mouse,pan,juliaRoot;uniform float tm,mode;uniform vec4 p;uniform vec3 hue;
vec3 palette(float t){return .5+.5*cos(6.28318*(t+vec3(.02,.16,.31)));}
vec2 hexID(vec2 x){vec2 s=vec2(1.,1.7320508);vec2 a=mod(x,s)-s*.5;vec2 b=mod(x-s*.5,s)-s*.5;return dot(a,a)<dot(b,b)?a:b;}
float hexDist(vec2 q){q=abs(q);return max(q.x,dot(q,vec2(.5,.8660254)));}
void main(){vec2 uv=(2.*gl_FragCoord.xy-res)/min(res.x,res.y),m=mouse;vec3 col=vec3(.013,.009,.022);
if(mode<.5){
 vec2 world=uv*p.x;vec2 q=hexID(world);vec2 cell=world-q;
 float d=.5-hexDist(q),bevel=smoothstep(0.,.075,d);
 float seam=exp(-abs(d)*52.),halo=exp(-abs(d)*13.);
 float phase=length(cell*.26-m)*5.-tm*p.w*2.1;
 float pulse=.5+.5*sin(phase);
 float ridge=pow(max(0.,pulse),8.);
 float spec=pow(max(0.,1.-length(q-.18*m)*2.),4.);
 float facet=.4+.6*cos(atan(q.y,q.x)*3.+.6);
 float metal=(.12+.22*bevel+.17*facet*bevel+.22*spec)*p.z;
 col+=hue*(metal+seam*(.8+p.y*ridge)+halo*.24*p.y);
 col+=vec3(.52,.23,1.)*halo*pow(1.-pulse,5.)*.48;
 col+=vec3(1.,.86,.56)*seam*.45;
 col*=.7+.3*exp(-dot(uv,uv)*.35);
}else if(mode<1.5){
 // Perturbation about a repelling fixed point a: delta' = 2*a*delta + delta².
 // Never add the tiny pixel offset to a before iterating.
 vec2 a=juliaRoot,d=uv*2.1*exp2(-p.x)+pan,z=a+d;float n=0.,trap=9.;bool escaped=false;
 float budget=clamp(128.+p.x/max(.2,log2(max(1.001,2.*length(a)))),128.,512.);
 for(int i=0;i<512;i++){
  if(float(i)>=budget)break;
  d=vec2(d.x*(2.*a.x+d.x)-d.y*(2.*a.y+d.y),2.*(a.x*d.y+a.y*d.x+d.x*d.y));
  z=a+d;
  trap=min(trap,abs(length(z)-.72));
  if(dot(z,z)>64.){escaped=true;break;}n+=1.;
 }
 float smoothN=n;
 if(escaped)smoothN=n+1.-log2(max(.001,log2(max(1.01,length(z)))));
 float base=p.x/max(.15,log2(max(1.001,2.*length(a))));
 float bands=.5+.5*cos(6.28318*(smoothN*.145+p.w));
 float orbit=exp(-trap*12.);
 vec3 spectral=palette((smoothN-base)*.085+p.w+.015*sin(tm*.15));
 if(escaped){
  col+=mix(spectral,hue,.22)*(.16+.52*pow(bands,2.)+.32*orbit);
  col+=hue*orbit*.32;
 }else{col+=hue*(.025+.09*orbit);}

}else{
 vec2 a=vec2(-.66,.22),b=vec2(.65,-.16),c=m*.85;
 float f=p.x,tt=tm*p.w*2.;
 float wave=(sin(length(uv-a)*f-tt)+sin(length(uv-b)*f*p.y+tt*.83)+sin(length(uv-c)*f*.77-tt*.63))/3.;
 float line=pow(max(0.,1.-abs(wave)),18.);
 float edge=pow(abs(wave),3.);col+=hue*line*p.z*.66+palette(wave*.38+.2)*edge*.33;
 col+=vec3(.68,.42,1.)*exp(-abs(wave-.43)*24.)*.42;
 col*=.7+.3*exp(-dot(uv,uv)*.22);
}
col=1.-exp(-col*1.45);gl_FragColor=vec4(pow(max(col,0.),vec3(.87)),1.);}`;
function setupGL(){try{gl=canvas.getContext('webgl',{alpha:false,preserveDrawingBuffer:true,antialias:false});if(!gl)return false;const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vs));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const loc=gl.getAttribLocation(program,'pos');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);for(const k of ['res','mouse','pan','juliaRoot','tm','mode','p','hue'])uniforms[k]=gl.getUniformLocation(program,k);return true}catch(e){console.warn('Shader unavailable:',e);gl=null;return false}}
let gpu=setupGL();const shaderMode=()=>exp===0||exp===1||exp===4;
const mobile=matchMedia('(max-width:700px)').matches,N=mobile?1300:3000,particles=new Float32Array(N*4);
const GW=180,GH=120,GN=GW*GH;let A=new Float32Array(GN),B=new Float32Array(GN),NA=new Float32Array(GN),NB=new Float32Array(GN);
const gridCanvas=document.createElement('canvas');gridCanvas.width=GW;gridCanvas.height=GH;const gc=gridCanvas.getContext('2d'),img=gc.createImageData(GW,GH);
function seedChem(x,y,r){for(let yy=Math.max(1,y-r);yy<Math.min(GH-1,y+r);yy++)for(let xx=Math.max(1,x-r);xx<Math.min(GW-1,x+r);xx++)if((xx-x)**2+(yy-y)**2<r*r){A[yy*GW+xx]=.5;B[yy*GW+xx]=.25+.1*Math.random()}}
function initSim(){if(exp===6)resetEcho();if(exp===2){for(let i=0;i<N;i++){const t=Math.random()*Math.PI*2,r=.1+.85*Math.sqrt(Math.random()),j=i*4;particles[j]=r*Math.cos(t);particles[j+1]=r*Math.sin(t);particles[j+2]=-.008*Math.sin(t);particles[j+3]=.008*Math.cos(t)}}else if(exp===3){A.fill(1);B.fill(0);for(let i=0;i<12;i++)seedChem(10+Math.floor(Math.random()*(GW-20)),10+Math.floor(Math.random()*(GH-20)),4+Math.floor(Math.random()*7))}if(ctx)ctx.clearRect(0,0,sim.width,sim.height)}
function reset(){params=defs[exp].controls.map(c=>c[4]);palette=0;time=panX=panY=0;needsReset=true;buildControls();schedule()}
function buildControls(){const target=$('controls');target.replaceChildren();defs[exp].controls.forEach((c,i)=>{const [name,min,max,step]=c,wrap=document.createElement('div'),label=document.createElement('label'),o=document.createElement('output'),input=document.createElement('input');wrap.className='control';wrap.style.marginBottom='14px';input.id='parameter-'+i;label.htmlFor=input.id;label.append(document.createTextNode(name),o);o.textContent=Number(params[i].toFixed(4));input.type='range';input.min=min;input.max=max;input.step=step;input.value=params[i];input.addEventListener('input',()=>{params[i]=Number(input.value);if(exp===1&&(i===1||i===2||i===4&&params[4]>0)){panX=panY=0;}o.textContent=input.value;schedule()});wrap.append(label,input);target.append(wrap)});const wrap=document.createElement('div'),label=document.createElement('label'),sel=document.createElement('select');wrap.className='control';label.htmlFor='palette';label.textContent='Spectrum';sel.id='palette';['Amber / gold','Ultraviolet','Oceanic','Rose plasma','Bioluminescence'].forEach((s,i)=>{const o=document.createElement('option');o.value=i;o.textContent=s;sel.append(o)});sel.value=palette;sel.addEventListener('change',()=>{palette=+sel.value;schedule()});wrap.append(label,sel);target.append(wrap);if(exp===1){const focus=document.createElement('button');focus.type='button';focus.className='button';focus.style.marginTop='12px';focus.textContent='Recenter on fractal edge';focus.addEventListener('click',()=>{panX=panY=0;schedule()});target.append(focus)}}
function choose(n){exp=(n+defs.length)%defs.length;const d=defs[exp];tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===exp)));$('number').textContent='EXPERIMENT 00'+(exp+2);$('name').textContent=$('visual-title').textContent=d.name;$('description').textContent=d.desc;$('mechanism-title').textContent=d.title;$('mechanism').textContent=d.mechanism;$('prompt').textContent=d.prompt;const useGL=shaderMode()&&gpu;canvas.classList.toggle('hidden',!useGL);sim.classList.toggle('hidden',useGL);activeCanvas=useGL?canvas:sim;$('engine').textContent=useGL?'WEBGL / FRAGMENT SHADER':shaderMode()?'CANVAS / FALLBACK':exp===2?'CANVAS / '+N.toLocaleString()+' BODIES':exp===3?'GRAY–SCOTT / '+GN.toLocaleString()+' CELLS':exp===5?'OPTICS / SNELL LAW':'ACOUSTICS / WAVE SOLVER';$('readout').textContent=shaderMode()&&!gpu?'WebGL unavailable. Static 2D interpretation enabled.':'Change a parameter and observe the result.';reset()}
function resize(){const b=view.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,mobile?1.25:1.5),w=Math.max(1,Math.floor(b.width*dpr)),h=Math.max(1,Math.floor(b.height*dpr));if(activeCanvas.width!==w||activeCanvas.height!==h){activeCanvas.width=w;activeCanvas.height=h;if(exp===2)ctx.fillRect(0,0,w,h)}return[w,h]}
// Choose the fixed point with the larger multiplier magnitude (repelling except at the parabolic limit).
function juliaFixedPoint(cr,ci){const x=1-4*cr,y=-4*ci,r=Math.hypot(x,y),u=Math.sqrt(Math.max(0,(r+x)/2)),v=(y<0?-1:1)*Math.sqrt(Math.max(0,(r-x)/2));const a=[(1+u)/2,v/2],b=[(1-u)/2,-v/2];return Math.hypot(...a)>=Math.hypot(...b)?a:b;}
function renderGL(w,h){gl.viewport(0,0,w,h);gl.uniform2f(uniforms.res,w,h);gl.uniform2f(uniforms.mouse,px,py);gl.uniform2f(uniforms.pan,panX,panY);if(exp===1)gl.uniform2fv(uniforms.juliaRoot,juliaFixedPoint(params[1],params[2]));gl.uniform1f(uniforms.tm,time);gl.uniform1f(uniforms.mode,exp===4?2:exp);gl.uniform4fv(uniforms.p,params.slice(0,4));gl.uniform3fv(uniforms.hue,palettes[palette]);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
function rgb(mult=1){return 'rgb('+palettes[palette].map(x=>Math.round(Math.min(1,x*mult)*255)).join(',')+')'}
function renderFallback(w,h){ctx.fillStyle='#0b0810';ctx.fillRect(0,0,w,h);ctx.strokeStyle=rgb();ctx.lineWidth=2;const scale=Math.min(w,h);if(exp===0){const r=scale/params[0],dy=r*Math.sqrt(3);for(let col=-20;col<20;col++)for(let row=-20;row<20;row++){const x=w/2+col*r*1.5,y=h/2+(row+(col%2)/2)*dy;if(x<-r||x>w+r||y<-r||y>h+r)continue;ctx.globalAlpha=.35+.4*Math.sin(Math.hypot(x-w/2,y-h/2)/scale*12-time);ctx.beginPath();for(let k=0;k<6;k++){const a=k*Math.PI/3;k?ctx.lineTo(x+r*Math.cos(a),y+r*Math.sin(a)):ctx.moveTo(x+r*Math.cos(a),y+r*Math.sin(a))}ctx.closePath();ctx.stroke()}}else{for(let k=0;k<28;k++){ctx.globalAlpha=.2+.15*Math.sin(k+time);ctx.beginPath();ctx.arc(w/2+px*w*.2,h/2-py*h*.2,(k+1)*scale/35,0,Math.PI*2);ctx.stroke()}}ctx.globalAlpha=1}
function renderParticles(w,h,dt){const s=Math.min(w,h)*.46*params[4];ctx.globalCompositeOperation='source-over';ctx.fillStyle='rgba(8,7,14,'+(paused?1:1-params[3])+')';ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='lighter';ctx.fillStyle=rgb();const step=dt*60;for(let i=0;i<N;i++){const j=i*4,x=particles[j],y=particles[j+1];if(!paused){const r2=x*x+y*y+.05,dx=px/(.92*params[4])-x,dy=-py/(.92*params[4])-y,pr=dx*dx+dy*dy+.04,force=params[0]*.00034/r2,point=drag?params[1]*.0008/pr:0;particles[j+2]=(particles[j+2]+(-x*force+dx*point-y*.00010)*step)*Math.pow(params[2],step);particles[j+3]=(particles[j+3]+(-y*force+dy*point+x*.00010)*step)*Math.pow(params[2],step);particles[j]+=particles[j+2]*step;particles[j+1]+=particles[j+3]*step;if(Math.abs(particles[j])>2||Math.abs(particles[j+1])>2){particles[j]=x*.2;particles[j+1]=y*.2;particles[j+2]*=-.3;particles[j+3]*=-.3}}ctx.globalAlpha=.17+(i%11)*.044;const r=1+(i%17===0?1.5:0);ctx.fillRect(w/2+particles[j]*s,h/2+particles[j+1]*s,r,r)}ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
function stepChem(){const f=params[0],k=params[1],da=params[2],db=params[3];for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const i=y*GW+x,l=y*GW+(x+GW-1)%GW,r=y*GW+(x+1)%GW,u=((y+GH-1)%GH)*GW+x,d=((y+1)%GH)*GW+x,a=A[i],b=B[i],reaction=a*b*b,la=(A[l]+A[r]+A[u]+A[d])*.25-a,lb=(B[l]+B[r]+B[u]+B[d])*.25-b;NA[i]=Math.max(0,Math.min(1,a+da*la-reaction+f*(1-a)));NB[i]=Math.max(0,Math.min(1,b+db*lb+reaction-(k+f)*b))}[A,NA]=[NA,A];[B,NB]=[NB,B]}
function renderChem(w,h){if(!paused)for(let k=0;k<(mobile?4:7);k++)stepChem();const hue=palettes[palette],data=img.data;for(let i=0;i<GN;i++){const v=Math.min(1,B[i]*3.5),edge=Math.pow(v,.65),j=i*4;data[j]=Math.min(255,8+edge*hue[0]*225+v*v*35);data[j+1]=Math.min(255,7+edge*hue[1]*225+v*v*35);data[j+2]=Math.min(255,16+edge*hue[2]*225+v*v*35);data[j+3]=255}gc.putImageData(img,0,0);ctx.imageSmoothingEnabled=true;ctx.drawImage(gridCanvas,0,0,w,h)}
// Optics: air -> slab -> air, with reflected ray and dispersive transmitted rays.
function renderOptics(w,h){
 const u=Math.min(w,h),a=params[0]*Math.PI/180,n=params[1],d=params[2],x1=w*.31,x2=x1+w*params[3],y1=h*.46,t=time;
 const len=Math.min(w*.26,h*.30/Math.max(.1,Math.abs(Math.tan(a)))),sx=x1-len,sy=y1-len*Math.tan(a);
 const bg=ctx.createRadialGradient(w*.48,h*.45,0,w*.48,h*.45,Math.max(w,h)*.74);bg.addColorStop(0,'#24213d');bg.addColorStop(.45,'#100d22');bg.addColorStop(1,'#04050c');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 function line(x,y,X,Y,c,l=1){ctx.strokeStyle=c;ctx.lineWidth=l;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()}
 function aura(x,y,r,color,alpha){if(r<=0)return;const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.globalAlpha=1}
 ctx.save();
 // Deterministic floating dust, not random flicker.
 for(let i=0;i<95;i++){const x=((i*137.508+t*(3+i%4))%1000)/1000*w,y=((i*271.83+Math.sin(t*.27+i)*24+1000)%1000)/1000*h;ctx.fillStyle='rgba(194,199,255,'+(.06+.10*(.5+.5*Math.sin(i+t*.5)))+')';ctx.fillRect(x,y,1+(i%13===0),1+(i%13===0))}
 const glass=ctx.createLinearGradient(x1,0,x2,0);glass.addColorStop(0,'#a7cfff38');glass.addColorStop(.14,'#606cd019');glass.addColorStop(.55,'#251c5422');glass.addColorStop(.86,'#7cbbd41c');glass.addColorStop(1,'#c8e6ff44');ctx.fillStyle=glass;ctx.fillRect(x1,0,x2-x1,h);
 ctx.globalCompositeOperation='screen';
 for(const x of [x1,x2]){line(x,0,x,h,'#759cff22',u*.055);line(x,0,x,h,'#94cfff55',u*.012);line(x,0,x,h,'#e4efffa8',1.4)}
 ctx.save();ctx.beginPath();ctx.rect(x1,0,x2-x1,h);ctx.clip();for(let i=0;i<5;i++){const x=x1+(x2-x1)*(i/4),yy=h*(.15+.08*Math.sin(t*.35+i));line(x,yy-h*.15,x+(x2-x1)*.35,yy+h*.48,'#a9ddff0c',u*.045)}ctx.restore();
 function beam(x,y,X,Y,color,strength,phaseOffset){
 if(strength<=0)return;ctx.save();ctx.globalAlpha=Math.min(1,strength);
 for(const [width,alpha] of [[.07,.035],[.032,.09],[.012,.24],[.0035,.9]]){ctx.globalAlpha=Math.min(1,strength*alpha);line(x,y,X,Y,color,Math.max(1,u*width))}
 ctx.globalAlpha=Math.min(.95,strength);line(x,y,X,Y,'#fff',Math.max(.7,u*.0018));
 for(let k=0;k<4;k++){const p=((t*.33+k/4+phaseOffset)%1+1)%1; aura(x+(X-x)*p,y+(Y-y)*p,u*.018,color,Math.min(.9,strength*.65))}
 ctx.restore();
 }
 const b=Math.asin(Math.sin(a)/n),rs=((Math.cos(a)-n*Math.cos(b))/(Math.cos(a)+n*Math.cos(b)))**2,rp=((n*Math.cos(a)-Math.cos(b))/(n*Math.cos(a)+Math.cos(b)))**2,R=(rs+rp)/2;
 aura(sx,sy,u*.13,'#ffefb6',.25);aura(x1,y1,u*.13,'#d6e7ff',.28);
 beam(sx,sy,x1,y1,'#fff1ce',1,0);
 beam(x1,y1,sx,y1+len*Math.tan(a),'#ffdb95',Math.min(.8,R*2.5),.3);
 // Parallel-sided glass: spectral rays emerge parallel, with different offsets.
 const colors=['#ff294b','#ff8a30','#ffe64f','#51ff9a','#38e7ff','#597cff','#b86cff'];
 for(let i=0;i<colors.length;i++){const ni=Math.max(1,n+(i/6-.5)*2*d),beta=Math.asin(Math.sin(a)/ni),y2=y1+(x2-x1)*Math.tan(beta),exitY=y2+(w-x2)*Math.tan(a);beam(x1,y1,x2,y2,colors[i],.58*(1-R),i*.13);beam(x2,y2,w,exitY,colors[i],.64*(1-R),i*.13+.3);aura(x2,y2,u*.065,colors[i],.13*(1-R))}
 ctx.restore();
 // Quiet instrument readout, leaving the optical field unobstructed.
 ctx.fillStyle='#e8e8ffc9';ctx.font=Math.max(10,Math.min(14,w*.026))+'px monospace';ctx.fillText('INCIDENT '+params[0].toFixed(0)+'°  /  REFRACTED '+(b*180/Math.PI).toFixed(1)+'°',w*.055,h*.78);ctx.fillText('GLASS n '+n.toFixed(2)+'   /   REFLECTANCE '+(R*100).toFixed(1)+'%',w*.055,h*.82);
}
// Stable explicit wave stencil, Courant coefficient .24 < 0.5 in 2D.
const EW=160,EH=100,EN=EW*EH;let ep=new Float32Array(EN),ec=new Float32Array(EN),en=new Float32Array(EN),solid=new Uint8Array(EN),esx=.2,esy=.48,phase=0,oldRadius=-1;
const echoCanvas=document.createElement('canvas');echoCanvas.width=EW;echoCanvas.height=EH;const echoCtx=echoCanvas.getContext('2d'),echoImg=echoCtx.createImageData(EW,EH);
function resetEcho(){ep.fill(0);ec.fill(0);en.fill(0);phase=0;oldRadius=-1;esx=.2;esy=.48}
function echoMask(){if(oldRadius===params[2])return;oldRadius=params[2];for(let y=0;y<EH;y++)for(let x=0;x<EW;x++){const i=y*EW+x;solid[i]=params[2]>0&&Math.hypot((x/EW-.64)*EW/EH,y/EH-.5)<params[2]?1:0;if(solid[i])ep[i]=ec[i]=en[i]=0}}
function echoStep(){phase+=params[0]*2*Math.PI;const sx=Math.max(1,Math.min(EW-2,Math.floor(esx*EW))),sy=Math.max(1,Math.min(EH-2,Math.floor(esy*EH))),si=sy*EW+sx,damp=params[1];
 for(let y=0;y<EH;y++)for(let x=0;x<EW;x++){const i=y*EW+x;if(solid[i]){en[i]=0;continue}const v=ec[i],l=x>0&&!solid[i-1]?ec[i-1]:v,r=x<EW-1&&!solid[i+1]?ec[i+1]:v,u=y>0&&!solid[i-EW]?ec[i-EW]:v,d=y<EH-1&&!solid[i+EW]?ec[i+EW]:v;en[i]=(2*v-ep[i]+.24*(l+r+u+d-4*v)-damp*(v-ep[i]))/(1+damp*.1)}
 if(!solid[si])en[si]+=Math.sin(phase)*params[3]*.12;
 [ep,ec,en]=[ec,en,ep];
}
function renderEcho(w,h){echoMask();if(!paused)for(let i=0;i<4;i++)echoStep();const data=echoImg.data;for(let i=0;i<EN;i++){const j=i*4,v=Math.tanh(ec[i]*5),p=Math.max(0,v),m=Math.max(0,-v);data[j]=solid[i]?65:12+p*243+m*28;data[j+1]=solid[i]?65:10+p*140+m*100;data[j+2]=solid[i]?77:22+p*28+m*233;data[j+3]=255}echoCtx.putImageData(echoImg,0,0);ctx.imageSmoothingEnabled=true;ctx.drawImage(echoCanvas,0,0,w,h);ctx.strokeStyle='#eedca480';ctx.lineWidth=2;ctx.strokeRect(1,1,w-2,h-2);ctx.fillStyle='#fff4cd';ctx.beginPath();ctx.arc(esx*w,esy*h,5,0,Math.PI*2);ctx.fill();ctx.font='12px monospace';ctx.fillText('SOURCE',Math.min(esx*w+8,w-65),esy*h-8);if(params[2]>0){ctx.fillStyle='#f6e9d2';ctx.fillText('SOLID',w*.64-18,h*.5+4)}}
function render(now){frame=0;if(!visible||document.hidden)return;const dt=last?Math.min(.035,(now-last)/1000):.016;last=now;if(!paused){time+=dt;if(exp===1&&params[4]>0){panX=panY=0;params[0]=(params[0]+dt*params[4]*1.15)%JULIA_MAX_ZOOM;const input=$('parameter-0');if(input){input.value=params[0];input.parentElement.querySelector('output').textContent=params[0].toFixed(2)}}}const [w,h]=resize();if(needsReset){initSim();needsReset=false}if(shaderMode()&&gpu)renderGL(w,h);else if(exp===2)renderParticles(w,h,dt);else if(exp===3)renderChem(w,h);else if(exp===5)renderOptics(w,h);else if(exp===6)renderEcho(w,h);else renderFallback(w,h);if(!paused)schedule()}
function schedule(){if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(render)}
function pointer(e){const r=view.getBoundingClientRect();px=(2*(e.clientX-r.left)-r.width)/Math.min(r.width,r.height);py=(r.height-2*(e.clientY-r.top))/Math.min(r.width,r.height);if(drag&&exp===1){if(params[4]>0){params[4]=0;const speed=$('parameter-4');if(speed){speed.value=0;speed.parentElement.querySelector('output').textContent='0'}}panX-=(e.clientX-prevX)/Math.min(r.width,r.height)*4.2/2**params[0];panY+=(e.clientY-prevY)/Math.min(r.width,r.height)*4.2/2**params[0]}if(drag&&exp===5){params[0]=Math.max(-65,Math.min(65,Math.round(-py*55)));const input=$('parameter-0');if(input){input.value=params[0];input.parentElement.querySelector('output').textContent=params[0]}}if(drag&&exp===6){esx=Math.max(.02,Math.min(.98,(e.clientX-r.left)/r.width));esy=Math.max(.02,Math.min(.98,(e.clientY-r.top)/r.height))}if(drag&&exp===3){seedChem(Math.floor((e.clientX-r.left)/r.width*GW),Math.floor((e.clientY-r.top)/r.height*GH),6)}prevX=e.clientX;prevY=e.clientY;schedule()}
for(const c of [canvas,sim]){c.addEventListener('wheel',e=>{if(exp!==1)return;e.preventDefault();const old=params[0];params[0]=Math.max(0,Math.min(JULIA_MAX_ZOOM,old-e.deltaY*.006));const i=$('parameter-0');if(i){i.value=params[0];i.parentElement.querySelector('output').textContent=params[0].toFixed(2)}schedule()},{passive:false});c.addEventListener('pointerdown',e=>{drag=true;prevX=e.clientX;prevY=e.clientY;c.setPointerCapture?.(e.pointerId);pointer(e)});c.addEventListener('pointermove',pointer);for(const ev of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(ev,()=>{drag=false})}
tabs.forEach(b=>b.addEventListener('click',()=>choose(+b.dataset.exp)));$('next').addEventListener('click',()=>choose(exp+1));$('reset').addEventListener('click',reset);$('random').addEventListener('click',()=>{params=defs[exp].controls.map(c=>c[1]+(c[2]-c[1])*(.18+.64*Math.random()));if(exp===1){const seeds=[[-.745,.113],[-.8,.156],[-.4,.6],[-.12,.74],[-.7269,.1889],[.285,.01],[-.70176,-.3842]];const c=seeds[Math.floor(Math.random()*seeds.length)];params[0]=Math.random()*5;params[1]=c[0];params[2]=c[1];params[4]=.25+Math.random()*.5;panX=panY=0;}if(exp===3){params[0]=.02+Math.random()*.037;params[1]=.049+Math.random()*.019}palette=Math.floor(Math.random()*palettes.length);buildControls();if(exp===3)needsReset=true;schedule()});
function pauseUI(){$('pause').textContent=paused?'Resume':'Pause';$('pause').setAttribute('aria-pressed',String(paused));$('state').textContent=paused?'PAUSED / INTERACTIVE':'LOCAL / INTERACTIVE'}
$('pause').addEventListener('click',()=>{paused=!paused;pauseUI();last=0;schedule()});$('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(view.requestFullscreen)await view.requestFullscreen();else throw Error('unsupported')}catch(e){$('readout').textContent='Fullscreen is unavailable in this browser.'}});
$('capture').addEventListener('click',()=>{try{activeCanvas.toBlob(blob=>{if(!blob){$('readout').textContent='Image capture unavailable.';return}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='eli-'+defs[exp].name.toLowerCase().replace(/ /g,'-')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('readout').textContent='PNG export requested.'},'image/png')}catch(e){$('readout').textContent='Image capture unavailable.'}});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gpu=false;choose(exp);$('readout').textContent='WebGL context lost; using Canvas fallback.'});
window.addEventListener('resize',schedule);document.addEventListener('visibilitychange',()=>{last=0;schedule()});reduced.addEventListener?.('change',()=>{if(reduced.matches){paused=true;pauseUI();schedule()}});
if('IntersectionObserver'in window)new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible){last=0;schedule()}},{rootMargin:'100px'}).observe(view);
choose(0);pauseUI();
})();