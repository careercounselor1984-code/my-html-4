'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const html=fs.readFileSync(path.join(__dirname,'../counselor-management/index.html'),'utf8');
const needle="(function(root){'use strict';\nfunction build(snapshots,period,H)";
const start=html.indexOf(needle);
const end=html.indexOf('})(globalThis);',start);
assert.ok(start>=0&&end>start,'manager calculation module must remain discoverable');
const context={};
vm.runInNewContext(html.slice(start,end+'})(globalThis);'.length),context);
const manager=context.CounselorManager;
for (const name of ['Performance', 'Rediagnosis']) {
  const exportAt = html.indexOf('root.Counselor'+name+'=');
  const moduleStart = html.lastIndexOf('(function(root)', exportAt);
  const moduleEnd = html.indexOf('})(globalThis);', exportAt);
  vm.runInNewContext(html.slice(moduleStart, moduleEnd+'})(globalThis);'.length), context);
}
const eligibleDate='2027-02-01';
const make=(iapNo,stage='취업')=>({physicalRow:6,fields:{iapNo,stage,employedAt:eligibleDate,iapEndedAt:eligibleDate}});
const helpers={
  X:{management:()=>({active:false}),alerts:()=>[]},
  PF:context.CounselorPerformance,
  RD:context.CounselorRediagnosis
};

test('manager report distinguishes Excel employment entries from eligible internal candidates',()=>{
  const records=[
    make('A12345678901'),
    make(''),
    make('A99999999999'),
    make('A99999999999')
  ];
  const r=manager.build([{owner:'가상상담사',readAt:0,records}],{today:'2027-05-01',start:'2026-11-01',end:'2027-10-31'},helpers);
  assert.equal(r.totals.records,4);
  assert.equal(r.totals.rawEmployed,4);
  assert.equal(r.totals.employed,1);
  assert.equal(r.totals.identity,3);
  assert.equal(r.totals.missingIap,1);
  assert.equal(r.totals.duplicateIap,2);
  assert.equal(r.reports[0].rawEmployed,4);
  assert.equal(r.issues.filter(x=>x.identity).length,3);
});

test('incomplete or future employment dates stay in the review list', () => {
  const records = ['employedAt', 'iapEndedAt', 'future'].map((field, index) => {
    const record = make('A1234567890'+index);
    if (field === 'future') record.fields.employedAt = '2027-06-01';
    else delete record.fields[field];
    return record;
  });
  const report = manager.build([{owner:'가상상담사', records}], {
    today:'2027-05-01', start:'2026-11-01', end:'2027-10-31'
  }, helpers);
  assert.equal(report.totals.rawEmployed, 3);
  assert.equal(report.totals.employed, 0);
  assert.equal(report.totals.performanceReview, 3);
  assert.equal(report.issues.filter(issue=>issue.performanceReview).length, 3);
});

test('passed reassessment deadlines retain both completion and missing-record results', () => {
  const fields = {iapDate:'2026-06-01'};
  const today = '2026-11-30';
  assert.equal(helpers.RD.inspect(fields, today).kind, 'overdue');
  assert.equal(helpers.RD.inspect({...fields, rediagnosisDate:'2026-09-01'}, today).kind, 'done');
  const record = make('A12345678901', '진행중');
  record.fields = {...fields, iapNo:record.fields.iapNo};
  const report = manager.build([{owner:'가상상담사', records:[record]}], {
    today, start:'2026-11-01', end:'2027-10-31'
  }, {...helpers, X:{management:()=>({active:true, kind:'active'}), alerts:()=>[]}});
  assert.equal(report.totals.rediagnosis, 1);
  assert.match(report.issues[0].reasons[0], /기한 경과/);
});
