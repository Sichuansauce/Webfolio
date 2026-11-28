import {readdir,readFile,mkdir,rm,writeFile,copyFile} from 'node:fs/promises';
import path from 'node:path';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.otf':'font/otf','.woff2':'font/woff2'};
const assets={};
async function scan(dir){for(const e of await readdir(dir,{withFileTypes:true})){const file=path.join(dir,e.name);if(e.isDirectory())await scan(file);else{const key='/'+path.relative('public',file).split(path.sep).join('/');assets[key]={type:types[path.extname(file)]||'application/octet-stream',data:(await readFile(file)).toString('base64')};}}}
await scan('public');
const worker=await readFile('worker/index.js','utf8');
await rm('dist',{recursive:true,force:true});await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});
await writeFile('dist/server/index.js','const ASSETS='+JSON.stringify(assets)+';\n'+worker);
// Sites supplies this manifest; standalone Cloudflare checkouts do not need it.
try{
 await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
}catch(error){
 if(error.code!=='ENOENT')throw error;
 console.log('No Sites hosting manifest; continuing with standalone Cloudflare build.');
}
console.log(`Built Worker with ${Object.keys(assets).length} local assets and the shared guestbook API.`);
