(() => {
 const clock=document.querySelector('.desk-clock'),bar=document.createElement('div');bar.className='desk-toolbar';clock.before(bar);bar.append(clock);
 const info=document.createElement('div');info.className='music-info';info.id='music-info';info.inert=true;
 info.innerHTML='<span class="music-label">Listened to</span><a class="music-track" target="_blank" rel="noopener noreferrer"><span></span><img src="assets/music/external.svg" width="32" height="32" alt="" hidden></a><span class="music-age"></span>';
 const orb=document.createElement('button');orb.type='button';orb.className='music-orb';orb.setAttribute('aria-controls','music-info');orb.setAttribute('aria-expanded','false');orb.setAttribute('aria-label','Show recent Apple Music listening');orb.innerHTML='<img src="assets/music/orb.svg" alt="" width="32" height="32">';bar.append(info,orb);
 let open=false,track=null,failed=false,busy=false;
 function setOpen(value){open=value;bar.classList.toggle('music-open',open);orb.setAttribute('aria-expanded',String(open));orb.setAttribute('aria-label',open?'Hide recent Apple Music listening':'Show recent Apple Music listening');clock.inert=open;info.inert=!open;if(open)refresh();}
 function render(){
  const link=info.querySelector('a'),title=link.querySelector('span'),age=info.querySelector('.music-age'),arrow=link.querySelector('img');
  if(!track){info.querySelector('.music-label').textContent='Listened to';title.textContent='Ottolenghi';title.title='Ottolenghi — Loyle Carner & Jordan Rakei';link.href='https://music.apple.com/us/song/1589123275';arrow.hidden=false;age.textContent='60min ago';return;}
  info.querySelector('.music-label').textContent='Listened to';
  title.textContent=track.title;title.title=track.artist?`${track.title} — ${track.artist}`:track.title;link.href=track.url;arrow.hidden=false;
  const minutes=Math.max(0,Math.floor((Date.now()-track.lastPlayedAt)/60000));age.textContent=`${Math.min(60,minutes)}min ago`;
 }
 async function refresh(){if(busy||document.hidden)return;busy=true;try{const r=await fetch('/api/music',{cache:'no-store'});if(!r.ok)throw Error();const data=await r.json();track=data.track;failed=false;}catch{failed=true;}finally{busy=false;render();}}
 function assets(){const blue=document.documentElement.dataset.theme==='gray';orb.querySelector('img').src=`assets/music/orb${blue?'-blue':''}.svg`;info.querySelector('img').src=`assets/music/external${blue?'-blue':''}.svg`;}
 orb.addEventListener('click',()=>setOpen(!open));bar.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){setOpen(false);orb.focus();}});
 new MutationObserver(assets).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});assets();render();refresh();
 setInterval(()=>{if(!document.hidden)refresh();},60000);setInterval(render,15000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
})();
