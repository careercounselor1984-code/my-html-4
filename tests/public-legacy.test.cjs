'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const page=fs.readFileSync('index.html','utf8');
const shell=fs.readFileSync('journal-home.html','utf8');
const workspace=fs.readFileSync('journal-workspace.js','utf8');
const scripts=(html,name)=>{const rows=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(x=>!/\bsrc\s*=/.test(x[1])&&x[2].trim());for(const [i,row] of rows.entries())new vm.Script(row[2],{filename:name+'-'+i});assert.ok(rows.length>0);};
if (page.includes('id="legacyNoticeDialog"')){
 const rows=JSON.parse(page.match(/^const PAGES = (\[.*\]);$/m)[1]);
 assert.deepEqual(rows.map(r=>r.id),['p01','p02','p07']);
 assert.match(page,/2026년 12월 31일/);
 assert.match(page,/제작 및 저작권 안내/);
 assert.match(shell,/2026년 12월 31일/);
 assert.doesNotMatch(page+shell,/clgWorkAlertBridge|id="clgScheduleNextDialog"|^PAGES\.push\(/m);
 assert.doesNotMatch(workspace,/goodjob:client-link:v1|goodjob:client-consultation:v1/);
 assert.match(workspace,/clg_required_consult_records_v1:/);
 assert.match(page,/id="globalBackupBtn"/);
 assert.match(page,/id="ccAuthGate"/);
 scripts(page,'shell');
 for(const r of rows){const form=Buffer.from(r.b64,'base64').toString('utf8');assert.match(form,/복사/);scripts(form,r.id)}
 console.log('three retained forms, parsed scripts, records compatibility, end-date/copyright notice, absence of removed integration');
} else {
 // The notice-only phase must not reopen any of the journal's tools.
 assert.match(page,/공개 구버전 이용이 종료되었습니다/);
 assert.doesNotMatch(page,/<(?:form|script|iframe)\b|const PAGES|근로계약|내부용|신버전/);
 console.log('closed public journal: standalone notice without links to other versions or interactive forms');
}
