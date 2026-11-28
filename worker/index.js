const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname==='/api/music'){
   if(request.method!=='GET')return json({error:'Method not allowed'},405);
   try{
    const rows=await env.DB.prepare('SELECT title, artist, url, last_played_at AS lastPlayedAt, source FROM music_latest WHERE id = 1').all();
    return json({track:rows.results[0]||null});
   }catch{return json({error:'Music is temporarily unavailable'},503);}
  }
  if(url.pathname==='/api/music/ingest'){
   if(request.method!=='POST')return json({error:'Method not allowed'},405);
   // Narrow device-write permission, independent of the Site's visitor audience.
   if(!env.MUSIC_INGEST_TOKEN||request.headers.get('Authorization')!==`Bearer ${env.MUSIC_INGEST_TOKEN}`)return json({error:'Unauthorized'},401);
   if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'JSON required'},415);
   const raw=await request.text();if(raw.length>4000)return json({error:'Payload too large'},413);
   let input;try{input=JSON.parse(raw);}catch{return json({error:'Invalid JSON'},400);}
   const {title,artist,url:link,lastPlayedAt,source}=input||{};
   let songURL;try{songURL=new URL(link);}catch{return json({error:'Invalid track URL'},400);}
   if(typeof title!=='string'||!title.trim()||title.length>300||typeof artist!=='string'||artist.length>300||songURL.protocol!=='https:'||songURL.hostname!=='music.apple.com'||songURL.username||songURL.password||!Number.isSafeInteger(lastPlayedAt)||lastPlayedAt<946684800000||lastPlayedAt>Date.now()+60000||!['mac','ipad'].includes(source))return json({error:'Invalid listening record'},400);
   try{
    await env.DB.prepare('INSERT INTO music_latest (id,title,artist,url,last_played_at,source,received_at) VALUES (1,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,artist=excluded.artist,url=excluded.url,last_played_at=excluded.last_played_at,source=excluded.source,received_at=excluded.received_at WHERE excluded.last_played_at >= music_latest.last_played_at').bind(title.trim(),artist.trim(),songURL.href,lastPlayedAt,source,Date.now()).run();
    return json({ok:true});
   }catch{return json({error:'Music is temporarily unavailable'},503);}
  }
  if(url.pathname==='/api/comments'){
   try{
    if(request.method==='GET'){
     const [rows,count]=await env.DB.batch([
      env.DB.prepare('SELECT id, name, message, created_at AS createdAt FROM comments ORDER BY created_at DESC, id DESC LIMIT 100'),
      env.DB.prepare('SELECT COUNT(*) AS total FROM comments')
     ]);
     return json({comments:rows.results,total:count.results[0].total});
    }
    if(request.method!=='POST')return json({error:'Method not allowed'},405);
    const origin=request.headers.get('Origin');
    if(origin&&origin!==url.origin)return json({error:'Invalid origin'},403);
    if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'JSON required'},415);
    const raw=await request.text();if(raw.length>8000)return json({error:'Message too long'},413);
    let input;try{input=JSON.parse(raw);}catch{return json({error:'Invalid JSON'},400);}
    const name=typeof input?.name==='string'?input.name.trim():'';
    const message=typeof input?.message==='string'?input.message.trim():'';
    if(!name||!message||name.length>20||message.length>100)return json({error:'Invalid name or message'},400);
    const comment={id:crypto.randomUUID(),name,message,createdAt:Date.now()};
    await env.DB.prepare('INSERT INTO comments (id, name, message, created_at) VALUES (?, ?, ?, ?)').bind(comment.id,name,message,comment.createdAt).run();
    return json(comment,201);
   }catch{return json({error:'Comments are temporarily unavailable'},503);}
  }
  if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
  const path=url.pathname==='/'?'/index.html':url.pathname;
  const asset=ASSETS[path];if(!asset)return new Response('Not found',{status:404});
  return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(asset.data),c=>c.charCodeAt(0)),{headers:{'Content-Type':asset.type,'Cache-Control':path.startsWith('/assets/')?'public, max-age=3600':'no-cache','X-Content-Type-Options':'nosniff'}});
 }
};
