'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('journal-workspace.js','utf8');
const i=source.indexOf(' // A saved journal is not a confirmed server change.'),j=source.indexOf(' function installRequiredFlow(s)',i);
assert(i>=0&&j>i);
assert(source.includes('id="clgActualCounselConfirmed"'),'user must explicitly acknowledge actual consultation');
assert(source.includes('id="clgFlowStatusVerified"'),'status is explicitly verified');
assert(source.includes('syncSavedConsultationToCalendar(s,reg,snapshot,show)'),'non-IAP confirmed save may send actual consultation');
const context={window:{addEventListener:()=>{}},document:{},URL,crypto:{randomUUID:()=> 'test-id'}};
const get=vm.runInNewContext('(function(){'+source.slice(i,j)+';return collectScheduleTracking})()',context);
const reg='A12345678901',fields={clgActualCounselConfirmed:{checked:false},clgActualCounselDate:{value:'2026-11-01'},clgFlowStatusUpdate:{value:''},clgFlowStatusDate:{value:'2026-11-01'},clgFlowStatusReason:{value:''},clgFlowStatusVerified:{checked:false}};
const s={tab:{pageId:'p05',draftId:'tab:0001'},doc:{getElementById:id=>fields[id]||null}};
let tracked=get(s,reg);assert.equal(tracked.consultation,null);assert.equal(tracked.status,null);
fields.clgActualCounselConfirmed.checked=true;
tracked=get(s,reg);assert.equal(tracked.consultation.date,'2026-11-01');assert.equal(tracked.consultation.pageId,'p05');assert(tracked.consultation.sourceKey.includes(reg));
fields.clgActualCounselDate.value='2099-01-01';assert.throws(()=>get(s,reg),/실제 상담일/);
fields.clgActualCounselDate.value='2026-11-01';
fields.clgFlowStatusUpdate.value='employed';fields.clgFlowStatusReason.value='실제 취업 확인';
assert.throws(()=>get(s,reg),/참여상태 변경/);
fields.clgFlowStatusVerified.checked=true;tracked=get(s,reg);
assert.equal(tracked.status.value,'employed');assert.equal(tracked.status.confirmed,true);
const workbookStore=new Map();
const workbookWindow={addEventListener:()=>{},__CLG_JOURNAL_EMPLOYEE:{email:'staff@example.test'},localStorage:{
 getItem:key=>workbookStore.get(key)||null,setItem:(key,value)=>workbookStore.set(key,value)
}};
const enqueue=vm.runInNewContext("(function(){const owner='staff@example.test';"+source.slice(i,j)+";return queueCounselorWorkbookDates})()",{window:workbookWindow});
fields.clgFlowStatusUpdate.value='';
fields.clgActualCounselConfirmed.checked=false;
s.tab.pageId='p01';
enqueue(s,reg);
assert.equal(workbookStore.size,0);
fields.clgActualCounselConfirmed.checked=true;
enqueue(s,reg);
s.tab.pageId='p05';
fields.clgActualCounselDate.value='2026-10-01';
enqueue(s,reg,{state:{fields:{'#iapDate':'2026-10-01'}}});
const [saved]=[...workbookStore.values()].map(value=>JSON.parse(value)[reg]);
assert.equal(saved.consultation,'2026-11-01','earlier counseling cannot replace the latest confirmed day');
assert.equal(saved.iapDate,'2026-10-01');
assert.deepEqual(Object.keys(saved).sort(),['consultation','iapDate','savedAt']);

const management=fs.readFileSync('counselor-management/index.html','utf8');
const begin=management.indexOf('function planJournalWorkbookDates(');
const end=management.indexOf('const journalWorkbookStatus=',begin);
const plan=vm.runInNewContext(management.slice(begin,end)+';planJournalWorkbookDates',{
 OD:{id:value=>value},X:{validDate:value=>/^\d{4}-\d{2}-\d{2}$/.test(value||''),management:()=>({active:true})},
 W:{FIELDS:{BT:{key:'lastActualConsultAt',label:'마지막 상담일'},D:{key:'iapDate',label:'IAP 수립일'}}},
 canQuickEdit:r=>!r.locked,changeSet:new Map()
});
const row={physicalRow:8,fields:{iapNo:reg,lastActualConsultAt:'2026-10-01',iapDate:'2026-09-01'}};
const valid=plan({[reg]:saved},[row],'2026-11-30');
assert.equal(valid.ready.length,1);
assert.equal(valid.ready[0].address,'BT8');
assert.equal(valid.blocked.length,1,'existing IAP date is preserved');
assert.equal(plan({[reg]:saved},[row,row],'2026-11-30').ready.length,0);
assert.equal(plan({[reg]:saved},[{...row,locked:true}],'2026-11-30').ready.length,0);
console.log('PASS confirmed journal dates are queued, matched and guarded against duplicate or protected workbook rows');
