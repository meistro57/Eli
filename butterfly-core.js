// A small deterministic, educational collision model. No physical-machine outputs.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.Butterfly=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const W=600,H=740,R=10,DT=1/240,MAX=20;
  const layouts={
    hive:[{x:180,y:180,r:48},{x:420,y:180,r:48},{x:300,y:320,r:56},{x:155,y:460,r:43},{x:445,y:460,r:43},{x:300,y:560,r:33}],
    orbit:[{x:300,y:165,r:57},{x:140,y:305,r:39},{x:460,y:305,r:39},{x:300,y:420,r:75},{x:190,y:570,r:30},{x:410,y:570,r:30}],
    sparse:[{x:240,y:220,r:63},{x:390,y:400,r:70},{x:150,y:520,r:35}]
  };
  function clamp(v,min,max,fallback){return Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback}
  function params(p={}){return {layout:Object.hasOwn(layouts,p.layout)?p.layout:'hive',angle:clamp(p.angle,-55,55,20),delta:clamp(p.delta,0,5,.15),speed:clamp(p.speed,250,850,660),gravity:clamp(p.gravity,0,360,90),bounce:clamp(p.bounce,.55,1,.95)}}
  function makeBall(x,y,angle,speed){const a=angle*Math.PI/180;return {x,y,vx:Math.sin(a)*speed,vy:-Math.cos(a)*speed,hits:0}}
  function create(p={}){p=params(p);return {p,tick:0,a:makeBall(300,690,p.angle,p.speed),b:makeBall(300,690,p.angle+p.delta,p.speed),maxSep:0}}
  function bounce(ball,nx,ny,e){const dot=ball.vx*nx+ball.vy*ny;if(dot<0){ball.vx-=(1+e)*dot*nx;ball.vy-=(1+e)*dot*ny;ball.hits++}}
  function move(b,p){b.vy+=p.gravity*DT;b.x+=b.vx*DT;b.y+=b.vy*DT;
    if(b.x<R){b.x=R;bounce(b,1,0,p.bounce)}else if(b.x>W-R){b.x=W-R;bounce(b,-1,0,p.bounce)}
    if(b.y<R){b.y=R;bounce(b,0,1,p.bounce)}else if(b.y>H-R){b.y=H-R;bounce(b,0,-1,p.bounce)}
    for(const o of layouts[p.layout]){let dx=b.x-o.x,dy=b.y-o.y,d=Math.hypot(dx,dy),rr=o.r+R;if(d<rr){if(d<1e-8){dx=1;dy=0;d=1}const nx=dx/d,ny=dy/d;b.x=o.x+nx*(rr+1e-5);b.y=o.y+ny*(rr+1e-5);bounce(b,nx,ny,p.bounce)}}
  }
  function separation(s){return Math.hypot(s.a.x-s.b.x,s.a.y-s.b.y)}
  function step(s){if(s.tick>=MAX/DT)return s;move(s.a,s.p);move(s.b,s.p);s.tick++;s.maxSep=Math.max(s.maxSep,separation(s));return s}
  return {W,H,R,DT,MAX,layouts,params,create,step,separation};
});
