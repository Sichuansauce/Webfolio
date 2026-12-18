// A cylindrical bend, sliced along its diagonal axis. Each slice contains the
// current DOM (including the body's scroll position), so typography stays sharp.
(() => {
 const paper=document.querySelector('.paper');
 const body=paper.querySelector('.paper-body');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const count=56;
 const perspective=1600;
 const seamOverlap=1;
 let drag=null,mesh=null,slices=[],corner,normal,dimensions;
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
 function polygon(lo,hi){
  let p=[[0,0],[dimensions.w,0],[dimensions.w,dimensions.h],[0,dimensions.h]];
  if(Number.isFinite(lo))p=clip(p,lo,true);
  if(Number.isFinite(hi)&&p.length)p=clip(p,hi,false);
  return p.length>2?'polygon('+p.map(v=>v[0].toFixed(3)+'px '+v[1].toFixed(3)+'px').join(',')+')':'polygon(0 0,0 0,0 0)';
 }
 function build(){
  mesh=document.createElement('div');mesh.className='paper-curl';mesh.setAttribute('aria-hidden','true');mesh.inert=true;
  const template=document.createElement('div');template.className='curl-front';
  for(const child of [...paper.children])template.append(child.cloneNode(true));
  for(const el of template.querySelectorAll('[id]')){if(el.id==='content')el.classList.add('snapshot-content');el.removeAttribute('id');}
  // Append from the flat section to the tip so nearer strips paint last.
  for(let i=0;i<=count;i++){
   const slice=document.createElement('div');slice.className='curl-slice';slice.style.width=dimensions.w+'px';slice.style.height=dimensions.h+'px';
   const front=template.cloneNode(true);slice.append(front);mesh.append(slice);slices.push(slice);
  }
  paper.append(mesh);
  for(const el of mesh.querySelectorAll('.paper-body'))el.scrollTop=body.scrollTop;
  paper.classList.add('curling');
 }
 function draw(){
  const n=normal;
  corner.x=n.x<0?0:dimensions.w;
  const cornerDot=corner.x*n.x+corner.y*n.y;
  paper.dataset.bendSide=n.x<-.1?'left':n.x>.1?'right':'center';
  const span=amount;
  // A little more than half a cylinder reveals the underside of the paper.
  const maxAngle=2.55,radius=Math.max(span/maxAngle,.001),crease=cornerDot-span;
  const step=span/count;
  const overlap=Math.min(seamOverlap,step*.25);
  const originX=dimensions.w*.5,originY=dimensions.h*.45;
  const dark=document.documentElement.dataset.paperTone==='dark';
  slices[0].style.clipPath=polygon(-Infinity,crease+overlap);
  for(let i=1;i<=count;i++){
   const lo=(i-1)*step,hi=i*step;
   const startAngle=lo/radius,endAngle=hi/radius;
   const theta=(startAngle+endAngle)/2;
   // Use the chord between adjacent cylinder points. Neighbors share an edge.
   const halfAngle=(endAngle-startAngle)/2;
   const chord=halfAngle?Math.sin(halfAngle)/halfAngle:1;
   const c=Math.cos(theta)*chord,s=Math.sin(theta)*chord;
   const ax=corner.x+n.x*(lo-span),ay=corner.y+n.y*(lo-span);
   const displacement=radius*Math.sin(startAngle)-lo,z=radius*(1-Math.cos(startAngle));
   const xx=1+(c-1)*n.x*n.x,xy=(c-1)*n.x*n.y,yy=1+(c-1)*n.y*n.y;
   const zx=s*n.x,zy=s*n.y;
   const tx=ax+n.x*displacement-(xx*ax+xy*ay);
   const ty=ay+n.y*displacement-(xy*ax+yy*ay);
   const tz=z-zx*ax-zy*ay;
   const el=slices[i];
   el.style.clipPath=polygon(crease+lo-overlap,crease+hi+overlap);
   // Project into the page plane ourselves so the compositor never depth-sorts
   // overlapping clipped strips. Keep the same perspective and vanishing point.
   const px=zx/perspective,py=zy/perspective,pz=tz/perspective;
   el.style.transform=`matrix3d(${xx-originX*px},${xy-originY*px},0,${-px},${xy-originX*py},${yy-originY*py},0,${-py},0,0,1,0,${tx-originX*pz},${ty-originY*pz},0,${1-pz})`;
   const cameraNormal=(originX-ax-n.x*displacement)*n.x+(originY-ay-n.y*displacement)*n.y;
   const underside=c*(perspective-z)-s*cameraNormal<0;
   el.classList.toggle('underside',underside);
   const base=dark?40:247;
   const shade=underside?Math.round(base-(dark?9:26)*Math.sin(theta)):Math.round((dark?30:255)-(dark?8:38)*Math.sin(theta));
   el.style.setProperty('--slice-shade',`rgb(${shade},${shade},${shade})`);
   el.style.setProperty('--slice-light',String(.13*Math.sin(theta)));
  }
  mesh.style.filter=`drop-shadow(${-normal.x*amount*.055}px ${12+amount*.035}px ${8+amount*.025}px rgba(0,0,0,${Math.min(.23,amount/1000)}))`;
 }
 function clean(){
  mesh?.remove();mesh=null;slices=[];paper.classList.remove('curling','paper-dragging');amount=target=speed=0;frame=0;delete paper.dataset.bendSide;
 }
 function tick(now){
  const dt=Math.min((now-last)/16.667||1,2);last=now;
  speed+=(target-amount)*(drag?.105:.024)*dt;speed*=Math.pow(drag?.61:.72,dt);amount=Math.max(0,amount+speed*dt);
  if(!drag&&amount<.25&&Math.abs(speed)<.25){clean();return;}
  if(drag&&requestedNormal){
   normal.x+=(requestedNormal.x-normal.x)*.25*dt;normal.y+=(requestedNormal.y-normal.y)*.25*dt;
   const length=Math.hypot(normal.x,normal.y);normal.x/=length;normal.y/=length;
  }
  if(!mesh)build();
  draw();frame=requestAnimationFrame(tick);
 }
 function start(){if(!frame){last=performance.now();frame=requestAnimationFrame(tick);}}
 paper.addEventListener('pointerdown',e=>{
  if(e.button!==0||reduced.matches||drag||e.target.closest('button,a,input,textarea,select,label,form'))return;
  const rect=paper.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
  const continuing=!!mesh;
  dimensions={w:rect.width,h:rect.height};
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
  const limit=Math.min(520,Math.hypot(dimensions.w,dimensions.h)*.56);
  target=limit*(1-Math.exp(-pull*1.55/limit));
  start();
 });
 function release(e){
  if(!drag||drag.id!==e.pointerId)return;
  const started=drag.started;drag=null;target=0;paper.classList.remove('paper-dragging');
  if(started)start();
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])paper.addEventListener(event,release);
 window.addEventListener('blur',()=>{if(drag){drag=null;target=0;if(mesh)start();}});
 window.addEventListener('resize',()=>{if(!mesh)return;const rect=paper.getBoundingClientRect();if(Math.abs(rect.width-dimensions.w)<1&&Math.abs(rect.height-dimensions.h)<1)return;if(frame)cancelAnimationFrame(frame);drag=null;clean();});
})();
