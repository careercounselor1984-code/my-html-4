'use strict';
// Build only a reviewable distribution preview. Never alter source or deploy automatically.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{minify}=require('terser');
const root=path.resolve(__dirname,'..'),dest=path.resolve(process.argv[2]||'');
if(!process.argv[2]||dest===root||dest.startsWith(root+path.sep)||fs.existsSync(dest))throw Error('Use a new output directory outside the source checkout.');
const dirs=new Set(['counselor-management','kakao-workhub','performance-2026','releases','vendor']);
const skip=new Set(['kakao-image-copy-test.html','kakao-sdk-share-test.html']);
const extensions=new Set(['.html','.js','.css','.svg','.png','.ico','.webmanifest','.json','.woff2','.woff','.jpg','.jpeg','.webp']);
async function main(){
 fs.mkdirSync(dest,{recursive:true});let count=0,before=0,after=0;
 for(const e of fs.readdirSync(root,{withFileTypes:true})){
  const name=e.name,src=path.join(root,name),out=path.join(dest,name);
  if(e.isDirectory()&&dirs.has(name)){
   fs.cpSync(src,out,{recursive:true,filter:p=>!p.endsWith('.map')&&!p.split(path.sep).includes('.git')});
   continue;
  }
  if(!e.isFile()||skip.has(name)||(!extensions.has(path.extname(name))&&name!=='NOTICE.md'))continue;
  if(!name.endsWith('.js')){fs.copyFileSync(src,out);continue;}
  const raw=fs.readFileSync(src,'utf8');
  // Conservative: preserve global APIs, property names, named functions/classes, and source notices.
  const result=await minify(raw,{compress:false,mangle:{toplevel:false,keep_fnames:true,keep_classnames:true},keep_fnames:true,keep_classnames:true,sourceMap:false,format:{comments:'some'}});
  if(typeof result.code!=='string'||!result.code.trim())throw Error('Empty JavaScript: '+name);
  new vm.Script(result.code,{filename:name});
  fs.writeFileSync(out,result.code+'\n');
  count++;before+=Buffer.byteLength(raw);after+=Buffer.byteLength(result.code+'\n');
 }
 for(const file of ['index.html','privacy-storage.js','journal-workspace.js','vendor/supabase.min.js','journal-auth.css','secure-backup.js'])if(!fs.existsSync(path.join(dest,file)))throw Error('Missing required asset '+file);
 if(fs.readFileSync(path.join(root,'index.html'),'utf8')!==fs.readFileSync(path.join(dest,'index.html'),'utf8'))throw Error('Unexpected HTML change');
 console.log(JSON.stringify({scripts:count,before,after,preview:dest}));
}
main().catch(e=>{console.error(e);process.exitCode=1});
