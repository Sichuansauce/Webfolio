// Project the diagonal cylindrical bend into two continuous SVG faces.
(() => {
 const paper=document.querySelector('.paper');
 const body=paper.querySelector('.paper-body');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const perspective=1600;
 let drag=null,curl=null,lighting=null,ink=null,corner,normal,dimensions;
 let amount=0,target=0,speed=0,frame=0,last=0;
 let requestedNormal=null;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function clip(poly,limit,greater){
  const result=[];
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length];
   const da=a[0]*normal.x+a[1]*normal.y-limit,db=b[0]*normal.x+b[1]*normal.y-limit;
   const ai=greater?da>=0:da<=0,bi=greater?db>=0:db<=0;
   if(ai)result.push(a);
   if(ai!==bi){const t=da/(da-db);result.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
  }
  return result;
 }
 function region(lo,hi){
  const {w,h}=dimensions;
  let points=[[0,0],[w,0],[w,h],[0,h]];
  if(Number.isFinite(lo))points=clip(points,lo,true);
  if(Number.isFinite(hi)&&points.length)points=clip(points,hi,false);
  return points;
 }
 function mask(points,offset=0){
  if(points.length<3)return 'polygon(0 0, 0 0, 0 0)';
  return 'polygon('+points.map(([x,y])=>x+'px '+(y-offset)+'px').join(',')+')';
 }
 function build(){
  const svgNS='http://www.w3.org/2000/svg';
  curl=document.createElementNS(svgNS,'svg');
  curl.classList.add('paper-curl');
  curl.setAttribute('aria-hidden','true');
  curl.innerHTML=`<defs>
   <linearGradient id="curl-cast-shade" gradientUnits="userSpaceOnUse">
    <stop class="curl-cast-near"/><stop class="curl-cast-middle" offset=".42"/><stop stop-opacity="0" offset="1"/>
   </linearGradient>
  </defs><path fill="url(#curl-cast-shade)"/><path class="curl-paper-fill"/>`;
  lighting=document.createElementNS(svgNS,'svg');
  lighting.classList.add('paper-curl','paper-curl-lighting');
  lighting.setAttribute('aria-hidden','true');
  lighting.innerHTML=`<defs>
   <linearGradient id="curl-face-shade" gradientUnits="userSpaceOnUse">
    <stop class="curl-cast-near"/><stop class="curl-face-middle" offset=".55"/><stop class="curl-face-rim" offset="1"/>
   </linearGradient>
   <linearGradient id="curl-back-shade" gradientUnits="userSpaceOnUse">
    <stop class="curl-back-rim"/><stop class="curl-back-middle" offset=".54"/><stop class="curl-back-tip" offset="1"/>
   </linearGradient>
  </defs><path fill="url(#curl-face-shade)"/><path fill="url(#curl-back-shade)"/>`;
  const texture=window.capturePaperInk?.(paper,dimensions.w,dimensions.h);
  if(texture){
   const canvas=document.createElement('canvas');
   const margin=64;
   const width=dimensions.w+margin*2,height=dimensions.h+margin*2;
   const density=texture.width/dimensions.w;
   canvas.className='paper-curl-ink';
   canvas.setAttribute('aria-hidden','true');
   canvas.style.cssText=`left:-${margin}px;top:-${margin}px;width:${width}px;height:${height}px`;
   canvas.width=Math.ceil(width*density);
   canvas.height=Math.ceil(height*density);
   const ctx=canvas.getContext('2d');
   if(ctx){ink={canvas,texture,ctx,margin,density};paper.append(canvas);}
  }
  paper.append(curl,lighting);
  paper.classList.add('curling');
 }
 function drawInk(project,crease,flip,frontPath){
  if(!ink)return;
  const {canvas,texture,ctx,margin,density}=ink;
  const {w,h}=dimensions;
  const n=normal;
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,canvas.width,canvas.height);
  if(!frontPath)return;
  ctx.setTransform(density,0,0,density,margin*density,margin*density);
  ctx.save();
  ctx.clip(new Path2D(frontPath));
  const points=[0,-n.y*w,n.x*h,-n.y*w+n.x*h];
  const t0=Math.min(...points),t1=Math.max(...points);
  const source=(d,t)=>[n.x*d-n.y*t,n.y*d+n.x*t];

  // Draw into one canvas. Each triangle maps a portion of the captured print.
  function triangle(a,b,c){
   const [x,y]=a,[bx,by]=b,[cx,cy]=c;
   const [u,v]=project(x,y),[bu,bv]=project(bx,by),[cu,cv]=project(cx,cy);
   const dx=bx-x,dy=by-y,ex=cx-x,ey=cy-y;
   const det=dx*ey-dy*ex;
   if(Math.abs(det)<.0001)return;
   const m11=((bu-u)*ey-(cu-u)*dy)/det;
   const m12=((bv-v)*ey-(cv-v)*dy)/det;
   const m21=((cu-u)*dx-(bu-u)*ex)/det;
   const m22=((cv-v)*dx-(bv-v)*ex)/det;
   ctx.save();
   ctx.beginPath();
   ctx.moveTo(u,v);ctx.lineTo(bu,bv);ctx.lineTo(cu,cv);ctx.closePath();
   ctx.clip();
   ctx.transform(m11,m12,m21,m22,u-m11*x-m21*y,v-m12*x-m22*y);
   ctx.drawImage(texture,0,0,w,h);
   ctx.restore();
  }
  const segments=16;
  for(let i=0;i<segments;i++){
   const start=crease+(flip-crease)*i/segments;
   const end=crease+(flip-crease)*(i+1)/segments;
   const a=source(start,t0),b=source(end,t0),c=source(end,t1),d=source(start,t1);
   triangle(a,b,c);
   triangle(a,c,d);
  }
  ctx.restore();
 }
 function curvedPath(points,project,span){
  if(points.length<3)return '';
  const perimeter=[];
  points.forEach(([x,y],i)=>{
   const [endX,endY]=points[(i+1)%points.length];
   const acrossFold=Math.abs((endX-x)*normal.x+(endY-y)*normal.y);
   const samples=Math.max(1,Math.ceil(acrossFold/span*32));
   for(let j=0;j<samples;j++){
    const t=j/samples;
    perimeter.push(project(x+(endX-x)*t,y+(endY-y)*t).map(value=>value.toFixed(2)).join(' '));
   }
  });
  return 'M'+perimeter.join('L')+'Z';
 }
 function draw(){
  const n=normal;
  corner.x=n.x<0?0:dimensions.w;
  const cornerDot=corner.x*n.x+corner.y*n.y;
  const span=Math.max(.01,amount);
  const maxAngle=2.55,radius=span/maxAngle,crease=cornerDot-span;
  const originX=dimensions.w*.5,originY=dimensions.h*.45;
  const creaseX=corner.x-n.x*span,creaseY=corner.y-n.y*span;
  const cameraNormal=(originX-creaseX)*n.x+(originY-creaseY)*n.y;
  function project(x,y){
   const distance=clamp(x*n.x+y*n.y-crease,0,span);
   const theta=distance/radius;
   const z=radius*(1-Math.cos(theta));
   const shift=radius*Math.sin(theta)-distance;
   const scale=perspective/(perspective-z);
   return [originX+(x+n.x*shift-originX)*scale,originY+(y+n.y*shift-originY)*scale];
  }
  // Find the point where the paper turns away from the camera.
  let low=0,high=maxAngle;
  for(let i=0;i<16;i++){
   const theta=(low+high)/2;
   const facing=(perspective-radius)*Math.cos(theta)+radius-cameraNormal*Math.sin(theta);
   if(facing>0)low=theta;
   else high=theta;
  }
  const flip=crease+radius*(low+high)/2;
  const flat=region(-Infinity,crease+Math.min(1,span*.25));
  paper.style.setProperty('--paper-flat',mask(flat));
  body.style.clipPath=mask(flat,dimensions.bodyOffset);

  const [cast,front]=curl.querySelectorAll('path');
  const [faceShadePath,back]=lighting.querySelectorAll('path');
  const frontPath=curvedPath(region(crease,flip),project,span);
  const shadowWidth=Math.min(56,14+span*.14);
  cast.setAttribute('d',curvedPath(region(crease-shadowWidth,crease), (x,y)=>[x,y],span));
  front.setAttribute('d',frontPath);
  faceShadePath.setAttribute('d',frontPath);
  back.setAttribute('d',curvedPath(region(flip,cornerDot),project,span));
  drawInk(project,crease,flip,frontPath);

  // Use the fold normal for every ramp. Its value is constant along the crease.
  const [frontShade,backShade]=lighting.querySelectorAll('linearGradient');
  const castShade=curl.querySelector('linearGradient');
  const projectedDistance=distance=>{
   const [x,y]=project(creaseX+n.x*distance,creaseY+n.y*distance);
   return x*n.x+y*n.y;
  };
  function shade(gradient,start,end){
   gradient.setAttribute('x1',n.x*start);
   gradient.setAttribute('y1',n.y*start);
   gradient.setAttribute('x2',n.x*end);
   gradient.setAttribute('y2',n.y*end);
  }
  const rim=projectedDistance(flip-crease);
  shade(castShade,crease,crease-shadowWidth);
  shade(frontShade,crease,rim);
  shade(backShade,rim,projectedDistance(span));
  paper.style.setProperty('--curl-light',String(Math.min(1,span/130)));
 }
 function clean(){
  curl?.remove();
  lighting?.remove();
  ink?.canvas.remove();
  curl=null;
  lighting=null;
  ink=null;
  paper.classList.remove('curling','paper-dragging');
  paper.style.removeProperty('--paper-flat');
  paper.style.removeProperty('--curl-light');
  body.style.removeProperty('clip-path');
  amount=target=speed=0;
  frame=0;
 }
 function tick(now){
  const dt=Math.min((now-last)/16.667||1,2);last=now;
  speed+=(target-amount)*(drag?.105:.024)*dt;speed*=Math.pow(drag?.61:.72,dt);amount=Math.max(0,amount+speed*dt);
  if(!drag&&amount<.25&&Math.abs(speed)<.25){clean();return;}
  if(drag&&requestedNormal){
   normal.x+=(requestedNormal.x-normal.x)*.25*dt;normal.y+=(requestedNormal.y-normal.y)*.25*dt;
   const length=Math.hypot(normal.x,normal.y);normal.x/=length;normal.y/=length;
  }
  if(!curl)build();
  draw();frame=requestAnimationFrame(tick);
 }
 function start(){if(!frame){last=performance.now();frame=requestAnimationFrame(tick);}}
 paper.addEventListener('pointerdown',e=>{
  if(e.button!==0||reduced.matches||drag||e.target.closest('button,a,input,textarea,select,label,form'))return;
  const rect=paper.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
  const continuing=!!curl;
  dimensions={w:rect.width,h:rect.height,bodyOffset:body.offsetTop};
  // Pull from anywhere on the sheet; the nearest corner defines the curl.
  if(!continuing)corner={x:x<rect.width/2?0:rect.width,y:y<rect.height/2?0:rect.height};
  if(!continuing)normal={x:corner.x===0?-.76:.76,y:corner.y===0?-.65:.65};
  const norm=Math.hypot(normal.x,normal.y);normal.x/=norm;normal.y/=norm;
  requestedNormal={...normal};
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,started:continuing,left:rect.left};
  paper.setPointerCapture(e.pointerId);
 });
 paper.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(e.pointerType==='mouse'&&(e.buttons&1)===0){release(e);return;}
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y,distance=Math.hypot(dx,dy);
  if(!drag.started&&distance<5)return;
  if(!drag.started){drag.started=true;paper.classList.add('paper-dragging');window.getSelection()?.removeAllRanges();}
  // The fold axis follows the held pointer across the sheet. At the center
  // it becomes vertical, then passes smoothly to the other side.
  const x=clamp((e.clientX-drag.left)/dimensions.w,0,1);
  const horizontal=(x*2-1)*1.5;
  requestedNormal={x:horizontal,y:corner.y===0?-.65:.65};
  const length=Math.hypot(requestedNormal.x,requestedNormal.y);
  requestedNormal.x/=length;requestedNormal.y/=length;
  // Even an outward pull lifts the sheet, with a bounded, rubbery resistance.
  const inward=-(dx*requestedNormal.x+dy*requestedNormal.y);
  const pull=Math.max(inward,distance*.6);
  const limit=Math.min(360,dimensions.w*.42,dimensions.h*.60);
  target=limit*(1-Math.exp(-pull*1.55/limit));
  start();
 });
 function release(e){
  if(!drag||drag.id!==e.pointerId)return;
  const started=drag.started;drag=null;target=0;paper.classList.remove('paper-dragging');
  if(started)start();
 }
 for(const event of ['pointerup','pointercancel'])window.addEventListener(event,release,true);
 paper.addEventListener('lostpointercapture',release);
 function cancelDrag(){if(drag)release({pointerId:drag.id});}
 window.addEventListener('blur',cancelDrag);
 window.addEventListener('keydown',e=>{if(e.key==='Escape')cancelDrag();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelDrag();});
 window.addEventListener('resize',()=>{if(!curl)return;const rect=paper.getBoundingClientRect();if(Math.abs(rect.width-dimensions.w)<1&&Math.abs(rect.height-dimensions.h)<1)return;if(frame)cancelAnimationFrame(frame);drag=null;clean();});
})();
