'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const src=fs.readFileSync('privacy-storage.js','utf8');
const start=src.indexOf('/* Public journal distribution guard');
assert(start>=0);
const run=new Function('window','document',src.slice(start));
function scenario(origin,pathname,frame){
 const nodes=[],listeners={};
 const make=()=>({style:{},children:[],appendChild(x){this.children.push(x);nodes.push(x)},append(...xs){this.children.push(...xs)},setAttribute(){}});
 const brand=make(),app=make(),body=make();body.children.push(app);let selection='';
 const d={title:'상담일지 통합본',readyState:'complete',body,documentElement:{dataset:{}},querySelector:()=>brand,getElementById:id=>nodes.find(x=>x.id===id),createElement:make,addEventListener:(n,f)=>listeners[n]=f};
 const w={location:{origin,pathname,hostname:origin.split('//')[1]||'',protocol:origin==='null'?'file:':origin.split('//')[0]},getSelection:()=>selection};
 w.top=frame==='self'?w:frame==='same'?{location:{origin}}:{get location(){throw Error('cross-origin')}};
 run(w,d);
 return {blocked:!!app.inert,marker:d.documentElement.dataset.journalDistribution,listeners,select:s=>selection=s};
}
const official='https://careercounselor1984-code.github.io',path='/my-html-4/';
for(const [origin,p,frame,expected] of [[official,path,'self',false],[official,path+'index.html','self',false],[official,path,'cross',true],[official,path,'same',false],['https://example.test',path,'self',true],[official,'/other/','self',true],['http://localhost','/','self',false],['null','/tmp/index.html','self',false]]){
 const a=scenario(origin,p,frame);assert.equal(a.blocked,expected,origin+p+frame);assert(a.marker);
}
const a=scenario(official,path,'self');
for(const [key,ctrlKey,shiftKey,expected] of [['F12',false,false,true],['u',true,false,true],['I',true,true,true],['j',true,true,true],['c',true,true,true],['c',true,false,false],['v',true,false,false],['p',true,false,false],['s',true,false,false],['F5',false,false,false],['x',true,false,false]]){
 let prevented=false;a.listeners.keydown({key,ctrlKey,shiftKey,preventDefault(){prevented=true}});assert.equal(prevented,expected,key);
}
for(const [shell,editable,selection,expected] of [[true,false,'',true],[true,true,'',false],[false,false,'',false],[true,false,'selected',false]]){
 a.select(selection);let prevented=false;
 a.listeners.contextmenu({target:{closest(s){return s.startsWith('.brand')?shell:editable}},preventDefault(){prevented=true}});assert.equal(prevented,expected);
}
console.log('PASS public distribution guard: 8 origin/frame scenarios, 11 shortcuts, 4 context-menu cases');
