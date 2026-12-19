// Capture the visible print once per drag. The real controls stay in the page.
window.capturePaperInk = function capturePaperInk(paper, width, height){
 const canvas=document.createElement('canvas');
 const density=Math.min(window.devicePixelRatio||1,2);
 canvas.width=Math.ceil(width*density);
 canvas.height=Math.ceil(height*density);
 const ctx=canvas.getContext('2d');
 if(!ctx)return null;
 ctx.scale(canvas.width/width,canvas.height/height);
 const origin=paper.getBoundingClientRect();
 const range=document.createRange();
 const setFont=style=>{
  ctx.font=`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  ctx.fillStyle=style.color;
  if('letterSpacing' in ctx)ctx.letterSpacing=style.letterSpacing==='normal'?'0px':style.letterSpacing;
 };
 function print(text,left,top,lineHeight){
  const metrics=ctx.measureText(text);
  const ascent=metrics.fontBoundingBoxAscent??metrics.actualBoundingBoxAscent;
  const descent=metrics.fontBoundingBoxDescent??metrics.actualBoundingBoxDescent;
  ctx.fillText(text,left-origin.left,top-origin.top+(lineHeight+ascent-descent)/2);
 }
 for(const section of [paper.querySelector('.paper-top'),paper.querySelector('.paper-body')]){
  const bounds=section.getBoundingClientRect();
  const visible=rect=>rect.width>0&&rect.height>0&&rect.top<bounds.bottom&&rect.bottom>bounds.top;
  ctx.save();
  ctx.beginPath();
  ctx.rect(bounds.left-origin.left,bounds.top-origin.top,bounds.width,bounds.height);
  ctx.clip();
  for(const element of section.querySelectorAll('img,input,[aria-current="page"],[aria-pressed="true"]')){
   const rect=element.getBoundingClientRect();
   const style=getComputedStyle(element);
   if(!visible(rect)||style.visibility!=='visible')continue;
   const x=rect.left-origin.left,y=rect.top-origin.top;
   if(element instanceof HTMLImageElement){
    if(!element.complete||!element.naturalWidth)continue;
    ctx.save();
    ctx.globalAlpha=Number(style.opacity);
    if('filter' in ctx)ctx.filter=style.filter;
    ctx.drawImage(element,x,y,rect.width,rect.height);
    ctx.restore();
   }else if(element instanceof HTMLInputElement){
    ctx.fillStyle=style.backgroundColor;
    ctx.beginPath();
    ctx.roundRect(x,y,rect.width,rect.height,parseFloat(style.borderRadius)||0);
    ctx.fill();
    const text=element.value||element.placeholder;
    setFont(element.value?style:getComputedStyle(element,'::placeholder'));
    ctx.save();
    ctx.clip();
    print(text,rect.left+parseFloat(style.paddingLeft),rect.top,rect.height);
    ctx.restore();
   }else{
    ctx.fillStyle=style.color;
    ctx.fillRect(x,y+rect.height-2,rect.width,2);
   }
  }
  const walker=document.createTreeWalker(section,NodeFilter.SHOW_TEXT);
  for(let node=walker.nextNode();node;node=walker.nextNode()){
   if(!node.data.trim())continue;
   range.selectNodeContents(node);
   const rects=[...range.getClientRects()];
   if(!rects.some(visible))continue;
   const style=getComputedStyle(node.parentElement);
   if(style.visibility!=='visible')continue;
   setFont(style);
   if(rects.length===1){
    const rect=rects[0];
    print(node.data.trim(),rect.left,rect.top,rect.height);
    continue;
   }
   // Use layout rectangles to preserve the browser's line breaks.
   let line='',lineRect=null;
   const flush=()=>{if(lineRect&&visible(lineRect))print(line.trimStart(),lineRect.left,lineRect.top,lineRect.height);};
   for(let offset=0;offset<node.length;){
    const char=String.fromCodePoint(node.data.codePointAt(offset));
    range.setStart(node,offset);
    range.setEnd(node,offset+char.length);
    offset+=char.length;
    const rect=range.getBoundingClientRect();
    if(!rect.width)continue;
    if(lineRect&&Math.abs(rect.top-lineRect.top)>.5){flush();line='';lineRect=null;}
    lineRect??=rect;
    line+=char;
   }
   flush();
  }
  ctx.restore();
 }
 return canvas;
};
