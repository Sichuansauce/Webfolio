(() => {
 const palettes={
  green:{label:'Deep green',desk:'#020f06',paper:'#ffffff',ink:'#000000',clock:'#ffffff'},
  yellow:{label:'Golden yellow',desk:'#e2ca63',paper:'#1e1e1e',ink:'#ffffff',clock:'#000000'},
  navy:{label:'Navy blue',desk:'#05132b',paper:'#ffffff',ink:'#000000',clock:'#ffffff'},
  cyan:{label:'Cyan',desk:'#63cde2',paper:'#1e1e1e',ink:'#ffffff',clock:'#000000'},
  purple:{label:'Purple',desk:'#170c4a',paper:'#1e1e1e',ink:'#ffffff',clock:'#ffffff'},
  gray:{label:'Light gray',desk:'#d9d9d9',paper:'#ffffff',ink:'#000000',clock:'#2463e1'}
 };
 const root=document.documentElement;
 const picker=document.createElement('div');picker.className='color-picker';
 picker.setAttribute('role','group');picker.setAttribute('aria-label','Color themes');
 const trigger=document.createElement('button');trigger.className='color-trigger';trigger.type='button';
 trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls','color-options');
 trigger.setAttribute('aria-label','Choose color theme');trigger.innerHTML='<img class="icon-solid" alt=""><img class="icon-selected" alt=""><img class="icon-closed" alt="">';
 const options=document.createElement('div');options.id='color-options';options.className='color-options';options.inert=true;
 for(const [i,[key,p]] of Object.entries(palettes).entries()){
  if(!i)continue;
  const b=document.createElement('button');b.className='color-option';b.type='button';b.dataset.palette=key;
  b.style.setProperty('--slot',i);b.setAttribute('aria-label',p.label+' theme');b.setAttribute('aria-pressed','false');b.title=p.label;
  b.innerHTML=`<img class="icon-solid" src="assets/themes/${key}-solid.svg" alt=""><img class="icon-selected" src="assets/themes/${key}-selected.svg" alt=""><img class="icon-closed" src="assets/themes/${key}-closed.svg" alt="">`;options.append(b);
 }
 picker.append(options,trigger);document.querySelector('.theme').replaceWith(picker);
 let active=localStorage.getItem('webfolio-theme')||'green',open=false,closing=false,closeTimer;
 if(!palettes[active])active='green';
 const asset=(key,kind)=>`assets/themes/${key}-${kind}.svg`;
 // Decode every icon before it is needed so opening does not flash empty slots.
 for(const key of Object.keys(palettes))for(const kind of ['closed','solid','selected']){const image=new Image();image.src=asset(key,kind);}
 function refresh(){
  trigger.querySelector('.icon-solid').src=asset('green','solid');
  trigger.querySelector('.icon-selected').src=asset('green','selected');
  trigger.querySelector('.icon-closed').src=asset(active,'closed');
  trigger.classList.toggle('is-selected',active==='green');
  picker.classList.toggle('green-selected',active==='green');
  trigger.style.zIndex=active==='green'?30:10;
  trigger.title=open?'Deep green':palettes[active].label;
  trigger.setAttribute('aria-expanded',String(open));
  trigger.setAttribute('aria-label',open?'Deep green theme / Close color palette':'Choose color theme');
  for(const b of options.children){const selected=b.dataset.palette===active;b.setAttribute('aria-pressed',String(selected));b.style.zIndex=selected?30:1;}
 }
 function setOpen(value){
  clearTimeout(closeTimer);
  if(value){open=true;closing=false;picker.classList.remove('is-closing');picker.classList.add('is-open');options.inert=false;refresh();return;}
  if(!open&&!closing)return;
  open=false;closing=true;picker.classList.remove('is-open');picker.classList.add('is-closing');options.inert=true;refresh();
  const finish=()=>{closing=false;picker.classList.remove('is-closing');refresh();};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)finish();else closeTimer=setTimeout(finish,440);
 }
 let faviconVersion=0;
 function updateFavicon(key){
  const version=++faviconVersion,link=document.querySelector('#site-favicon'),touch=document.querySelector('#site-touch-icon');
  // Use the original shape geometry; a PNG also supports Safari tab icons.
  const source=`assets/favicons/${key}.svg`,image=new Image();
  link.type='image/svg+xml';link.href=source;touch.href=source;
  image.onload=()=>{
   if(version!==faviconVersion)return;
   const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
   const context=canvas.getContext('2d');if(!context)return;
   context.drawImage(image,0,0,64,64);link.type='image/png';link.sizes='64x64';link.href=canvas.toDataURL('image/png');
   canvas.width=canvas.height=192;canvas.getContext('2d').drawImage(image,0,0,192,192);touch.href=canvas.toDataURL('image/png');
  };
  image.src=source;
 }
 function select(key){
  active=key;const p=palettes[key],dark=p.ink==='#ffffff';
  root.dataset.theme=key;root.dataset.paperTone=dark?'dark':'light';
  for(const [name,value] of Object.entries({desk:p.desk,paper:p.paper,ink:p.ink,clock:p.clock,muted:dark?'rgba(255,255,255,.38)':'rgba(0,0,0,.38)',sub:dark?'rgba(255,255,255,.75)':'rgba(0,0,0,.75)'}))root.style.setProperty('--'+name,value);
  localStorage.setItem('webfolio-theme',key);updateFavicon(key);refresh();
 }
 trigger.addEventListener('click',()=>{if(!open)setOpen(true);else if(active!=='green')select('green');else setOpen(false);});
 options.addEventListener('click',e=>{const b=e.target.closest('[data-palette]');if(b)select(b.dataset.palette);});
 document.addEventListener('pointerdown',e=>{if(open&&!picker.contains(e.target))setOpen(false);});
 document.addEventListener('focusin',e=>{if(open&&!picker.contains(e.target))setOpen(false);});
 picker.addEventListener('keydown',e=>{
  if(e.key==='Escape'){setOpen(false);trigger.focus();return;}
  if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
  e.preventDefault();if(!open)setOpen(true);
  const buttons=[trigger,...options.children],index=buttons.indexOf(document.activeElement);
  const next=e.key==='Home'?0:e.key==='End'?5:(index+(e.key==='ArrowRight'?1:5))%6;buttons[next].focus();
 });
 select(active);
})();
