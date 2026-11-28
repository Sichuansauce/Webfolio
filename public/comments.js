(() => {
 let draft={name:'',message:''},requestId=0;
 const zh=()=>document.documentElement.lang==='zh';
 const words=(en,cn)=>zh()?cn:en;
 function showComments(data){
  const list=document.querySelector('#comment-list');if(!list)return;
  document.querySelector('#comments-title').textContent=`${words('Comments','评论')} (${data.total})`;
  list.replaceChildren();
  for(const comment of data.comments){
   const row=document.createElement('article');row.className='comment-row';
   const author=document.createElement('strong');author.className='comment-author';author.textContent=comment.name;
   const text=document.createElement('p');text.className='comment-text';text.textContent=comment.message;
   row.append(author,text);list.append(row);
  }
  const empty=document.querySelector('#comments-empty');empty.hidden=data.comments.length>0;empty.textContent=words("nothing's here :(",'咩都哞');
 }
 async function readComments(id){
  const response=await fetch('/api/comments',{headers:{Accept:'application/json'},cache:'no-store'});
  if(!response.ok)throw new Error('load');
  const data=await response.json();if(id===requestId)showComments(data);
 }
 function mount(){
  const form=document.querySelector('#comment-form');if(!form)return;
  const id=++requestId,message=form.elements.message,name=form.elements.name,status=document.querySelector('#comment-status');
  message.value=draft.message;name.value=draft.name;
  form.addEventListener('input',()=>{draft={name:name.value,message:message.value};});
  readComments(id).catch(()=>{if(id===requestId&&document.querySelector('#comments-empty'))document.querySelector('#comments-empty').textContent=words('Couldn’t load comments. Please try again.','评论暂时加载失败，请稍后重试。');});
  form.addEventListener('submit',async e=>{
   e.preventDefault();if(!form.reportValidity())return;
   const button=form.querySelector('button');button.disabled=true;status.textContent=words('Posting…','正在发送…');
   try{
    const response=await fetch('/api/comments',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:name.value.trim(),message:message.value.trim()})});
    if(!response.ok)throw new Error('save');
    if(!form.isConnected)return;
    message.value='';draft.message='';status.textContent='';
    await readComments(id);
   }catch{if(form.isConnected)status.textContent=words('Couldn’t post your message. Please try again.','发送失败，请稍后重试。');}
   finally{button.disabled=false;}
  });
 }
 document.addEventListener('webfolio:render',mount);mount();
})();
