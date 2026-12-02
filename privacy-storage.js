/* Temporary working data only. Formal saved records stay in their existing store.
 * Legacy unversioned data is never removed by this module: migrate after a verified backup.
 */
(()=>{'use strict';
const temporary=new Set(['career_consult_log_draft_v7','kakao_memo_inputs_v5','kakao_memo_last_v5','counsel_ai_prompt_builder_v1']);
const prefix='gj_temp_v1:',ttl=24*60*60*1000;
let owner='';
const native=window.localStorage;
function key(name){return prefix+encodeURIComponent(owner)+':'+name}
function purge(allOwners=false){for(let i=sessionStorage.length-1;i>=0;i--){const k=sessionStorage.key(i);if(!k?.startsWith(prefix))continue;try{const row=JSON.parse(sessionStorage.getItem(k));if((allOwners&&k.startsWith(prefix+encodeURIComponent(owner)+':'))||!Number.isFinite(row.at)||row.at>Date.now()+60000||Date.now()-row.at>=ttl)sessionStorage.removeItem(k)}catch{sessionStorage.removeItem(k)}}}
const storage={getItem(name){if(!temporary.has(name))return native.getItem(name);if(!owner)return null;purge();try{const row=JSON.parse(sessionStorage.getItem(key(name))||'null');return typeof row?.value==='string'?row.value:null}catch{return null}},
setItem(name,value){if(!temporary.has(name)){native.setItem(name,value);return}if(!owner)throw Error('직원 로그인 후 임시저장이 가능합니다.');sessionStorage.setItem(key(name),JSON.stringify({at:Date.now(),value:String(value)}))},
removeItem(name){if(temporary.has(name)){if(owner)sessionStorage.removeItem(key(name));return}native.removeItem(name)},
key(i){return native.key(i)},get length(){return native.length}};
window.GoodJobPrivacy={storage,temporaryKeys:[...temporary],purge};
window.addEventListener('clg-auth-ready',()=>{const next=window.__CLG_JOURNAL_EMPLOYEE?.email||'';if(owner&&owner!==next)purge(true);owner=next;purge()});
window.addEventListener('clg-auth-logout',()=>{if(owner)purge(true);owner=''});
window.addEventListener('pageshow',()=>purge());
})();


/* Journal distribution notice and casual mirror deterrence (not an authorization boundary).
 * Employee copy/paste, printing, download and extension workflows are unchanged.
 */
(()=>{'use strict';
 if(window.top!==window)return;
 function mountDistributionNotice(){
  if(document.title.trim()!=='상담일지 통합본')return;
  const brand=document.querySelector('.brand');
  if(!brand||document.getElementById('clg-distribution-notice'))return;
  const notice=document.createElement('div');
  notice.id='clg-distribution-notice';
  notice.textContent='업무용 프로그램 · 무단 복제 및 재배포 금지';
  notice.title='정상적인 상담일지 작성·복사·인쇄는 제한하지 않습니다. 프로그램 자체의 무단 복제 및 재배포를 금지합니다.';
  notice.style.cssText='margin-top:8px;font-size:10px;line-height:1.4;color:#64748b;overflow-wrap:anywhere';
  brand.appendChild(notice);
  const loc=window.location;
  const official=(loc.origin==='https://careercounselor1984-code.github.io'&&/^\/my-html-4\/(?:index\.html)?$/.test(loc.pathname))||
   (loc.origin==='https://goodjob-north-journal.careercounselor1984.workers.dev'&&/^\/(?:index\.html)?$/.test(loc.pathname));
  // Local development and existing offline authentication tests remain untouched.
  const local=['localhost','127.0.0.1','0.0.0.0','[::1]'].includes(loc.hostname)||loc.hostname.endsWith('.localhost');
  if(official||local||!['http:','https:'].includes(loc.protocol))return;
  const warning=document.createElement('div');
  warning.id='clg-unofficial-distribution';
  warning.setAttribute('role','alert');
  warning.style.cssText='position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:#f8fafc;color:#172033;padding:24px;text-align:center';
  const panel=document.createElement('div');
  panel.style.cssText='max-width:480px;padding:28px;background:white;border:1px solid #dbe3ee;border-radius:16px';
  const heading=document.createElement('h2');heading.textContent='공식 운영 주소에서 이용해 주세요.';
  const description=document.createElement('p');description.textContent='현재 주소는 상담일지 통합본의 공식 운영 주소가 아닙니다. 개인정보 보호 및 프로그램 무단 배포 방지를 위해 관리자에게 공식 접속 주소를 확인해 주세요.';
  panel.append(heading,description);warning.appendChild(panel);document.body.appendChild(warning);
  // Disable interaction with the mirrored app; no clipboard interception or data deletion.
  for(const child of document.body.children){if(child!==warning)child.inert=true;}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountDistributionNotice,{once:true});
 else mountDistributionNotice();
})();
