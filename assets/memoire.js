/* Sauvegarde pédagogique locale : aucun appel réseau, aucun mot de passe. */
(() => {
'use strict';
if(window.CmaMemory)return;
const script=document.currentScript,version=script?.dataset.version||'1';
const page=location.pathname.endsWith('/')?location.pathname+'index.html':location.pathname;
const key='cma.progress.v1:'+page,adapters=new Map();
let ready=false,restoring=false,stopped=false,timer,baseline=new Map(),lastRaw='',pending=null,bar,status,observer;
const cleanKey=k=>!['__proto__','prototype','constructor'].includes(k);
function clone(value){return JSON.parse(JSON.stringify(value,(_,v)=>{if(v instanceof Set)return {__cmaSet:[...v]};if(v instanceof Map)return {__cmaMap:[...v]};if(v&&typeof v==='object'&&(v.nodeType||v===window))return undefined;return v;}));}
function unpack(v){if(!v||typeof v!=='object')return v;if(Array.isArray(v))return v.map(unpack);if(Array.isArray(v.__cmaSet))return new Set(v.__cmaSet.map(unpack));if(Array.isArray(v.__cmaMap))return new Map(v.__cmaMap.map(([k,x])=>[k,unpack(x)]));const out={};for(const k of Object.keys(v))if(cleanKey(k))out[k]=unpack(v[k]);return out;}
function merge(target,source){if(target instanceof Set&&source instanceof Set){target.clear();for(const v of source)target.add(v);return target;}if(target instanceof Map&&source instanceof Map){target.clear();for(const [k,v]of source)target.set(k,v);return target;}if(Array.isArray(target)&&Array.isArray(source)){target.splice(0,target.length,...source);return target;}if(target&&source&&typeof target==='object'&&typeof source==='object'){for(const k of Object.keys(source)){if(!cleanKey(k))continue;const t=target[k],s=source[k];if(t&&s&&typeof t==='object'&&typeof s==='object')merge(t,s);else if(typeof t!=='function'&&!(t&&t.nodeType))target[k]=s;}return target;}return source;}
function register(name,adapter){adapters.set(name,adapter);}
function note(text,error=false){if(status){status.textContent=text;bar.dataset.error=String(error);}}
function usable(el){return !el.closest('#cma-memory,dialog,[data-memory-ignore]')&&!['password','file','hidden','submit','button','reset'].includes(el.type)&&!/(?:password|mot.?de.?passe|access-code|jeton|token)/i.test(el.id+' '+el.name);}
function selector(el){if(el.id)return '#'+CSS.escape(el.id);const parts=[];while(el&&el!==document.body){const parent=el.parentElement;if(!parent)return '';parts.unshift(el.tagName.toLowerCase()+':nth-child('+([...parent.children].indexOf(el)+1)+')');el=parent;if(el.id){parts.unshift('#'+CSS.escape(el.id));return parts.join(' > ');}}return 'body > '+parts.join(' > ');}
function find(k){try{return document.querySelector(k)}catch{return null}}
function signature(el){const label=el.labels?.[0]?.textContent||el.closest('.q-item,.question,.form-group')?.querySelector('label,.q-title')?.textContent||'';return (el.tagName+'|'+el.type+'|'+label.trim().replace(/\s+/g,' ')).slice(0,600);}
const attrs=['class','hidden','disabled','open','aria-selected','aria-pressed','aria-expanded','aria-current','aria-valuenow','tabindex'];
function uiEntry(el){const a={};for(const k of attrs){const v=el.getAttribute(k);if(v!==null)a[k]=v;}const style={};for(const k of ['display','visibility','opacity'])if(el.style[k])style[k]=el.style[k];if(/progress|score|bar|fill/i.test(el.id)&&el.style.width)style.width=el.style.width;
 if(Object.keys(style).length)a.style=style;
 if(!el.children.length&&!['INPUT','TEXTAREA','SELECT','SCRIPT','STYLE','CANVAS','IMG','OPTION'].includes(el.tagName)&&el.textContent.length<3500)a.text=el.textContent;
 // Feedbacks are restored as text, never as executable HTML.
 if(/^(?:fb[-_]|feedback|feed[-_])/.test(el.id)&&!el.querySelector('input,select,textarea,button,svg,canvas'))a.feedback=el.textContent.slice(0,12000);
 return a;}
function uiNodes(){return [...document.querySelectorAll('[id],button,details,[role="tab"],.accordion-body,.accordion-content,.accordion-item,.step-section,.step-content,.level-panel,.level-content,.level-card,.exercise-box,.badge,.q-item,.manual-review')].filter(e=>!e.closest('#cma-memory,dialog,[data-memory-ignore],svg,math,mjx-container')&&!['SCRIPT','STYLE','LINK','META','CANVAS','OPTION'].includes(e.tagName));}
function snapshot(){const forms={};document.querySelectorAll('input,select,textarea').forEach(el=>{if(!usable(el))return;const id=selector(el);forms[id]={s:signature(el),v:el.type==='checkbox'||el.type==='radio'?el.checked:el.value};});
 const state={};for(const [name,a]of adapters){try{state[name]=clone(a.get())}catch(e){throw new Error('Un état ne peut pas être enregistré : '+name)}}
 const ui={};for(const el of uiNodes()){const k=selector(el),v=uiEntry(el);if(JSON.stringify(v)!==baseline.get(k))ui[k]=v;}
 return {schema:1,version,page,forms,state,ui,scroll:Math.max(0,Math.round(window.scrollY)),savedAt:Date.now()};}
function read(){try{const raw=localStorage.getItem(key);if(!raw)return null;if(raw.length>2000000)throw Error('size');const r=JSON.parse(raw);if(r.schema!==1||r.page!==page||!r.forms||!r.state||!r.ui)throw Error('format');return r;}catch(e){stopped=true;pending='La sauvegarde locale est indisponible ou illisible. Tu peux continuer ; elle n’a pas été effacée.';return null;}}
function flush(){clearTimeout(timer);if(!ready||restoring||stopped)return;try{const record=snapshot(),raw=JSON.stringify(record);if(raw.length>1500000)throw Error('size');localStorage.setItem(key,raw);lastRaw=raw;note('✓ Travail enregistré dans ce navigateur.');}catch(e){note('⚠ Sauvegarde impossible : stockage plein ou bloqué. Garde cette page ouverte.',true);}}
function schedule(){if(!ready||restoring||stopped)return;note('Enregistrement…');clearTimeout(timer);timer=setTimeout(flush,220);}
function restoreForms(forms,updated){for(const [k,data]of Object.entries(forms)){const el=find(k);if(!el||!usable(el)||data.s!==signature(el))continue;if(el.type==='checkbox'||el.type==='radio'){if(typeof data.v==='boolean')el.checked=data.v;}else if(typeof data.v==='string'){if(el.tagName==='SELECT'&&![...el.options].some(o=>o.value===data.v))continue;el.value=data.v;}}}
function restoreState(record){for(const [name,a]of adapters){if(!Object.hasOwn(record.state,name))continue;try{a.set(unpack(record.state[name]));}catch(e){throw new Error('restoration '+name)}}}
function restoreUI(ui){for(const [k,data]of Object.entries(ui)){const el=find(k);if(!el||el.closest('#cma-memory,dialog,[data-memory-ignore],svg,mjx-container'))continue;for(const name of attrs){if(name in data)el.setAttribute(name,String(data[name]));else el.removeAttribute(name);}if(data.style){for(const name of ['display','visibility','opacity','width']){if(name in data.style){const v=String(data.style[name]);if(/^[\w.%\s-]*$/.test(v))el.style[name]=v;}}}if(typeof data.feedback==='string'&&!el.querySelector('input,select,textarea,button,svg,canvas'))el.textContent=data.feedback;else if(typeof data.text==='string'&&!el.children.length)el.textContent=data.text;}}
function apply(record){restoring=true;try{const updated=record.version!==version;if(!updated)restoreState(record);restoreForms(record.forms,updated);
 // Redraw simulator controls only; never replay validation, reset, print or download buttons.
 document.querySelectorAll('input[type="range"],select').forEach(el=>{if(!usable(el)||!el.closest('[id*="sim" i],.simulator-card,.simulator-container,.simulation'))return;el.dispatchEvent(new Event(el.type==='range'?'input':'change',{bubbles:true}));});
 if(!updated){restoreState(record);restoreForms(record.forms,false);restoreUI(record.ui);}
 note(updated?'Activité mise à jour : saisies compatibles récupérées, réponses à revérifier.':'↩ Travail restauré dans ce navigateur.');requestAnimationFrame(()=>window.scrollTo({top:Math.max(0,Math.min(record.scroll||0,document.documentElement.scrollHeight)),behavior:'instant'}));
 }finally{restoring=false;}}
function reset(){const dlg=document.createElement('dialog');dlg.id='cma-memory-reset';dlg.setAttribute('aria-labelledby','cma-memory-reset-title');dlg.innerHTML='<h2 id="cma-memory-reset-title">Recommencer cette activité ?</h2><p>Les réponses et la progression de cette activité seront effacées dans ce navigateur. Les autres activités seront conservées.</p><div><button type="button" data-cancel>Garder mon travail</button><button type="button" data-confirm>Effacer et recommencer</button></div>';document.body.append(dlg);dlg.querySelector('[data-cancel]').addEventListener('click',()=>{dlg.close();dlg.remove()});dlg.querySelector('[data-confirm]').addEventListener('click',()=>{try{stopped=true;clearTimeout(timer);observer?.disconnect();localStorage.removeItem(key);dlg.close();location.reload();}catch(e){stopped=false;note('Impossible d’effacer la sauvegarde dans ce navigateur.',true);dlg.close();dlg.remove()}});dlg.addEventListener('cancel',()=>dlg.remove());dlg.showModal();dlg.querySelector('[data-cancel]').focus();}
function init(){if(ready)return;
 for(const el of uiNodes())baseline.set(selector(el),JSON.stringify(uiEntry(el)));
 const record=read();bar=document.createElement('aside');bar.id='cma-memory';bar.className='no-print';bar.setAttribute('aria-label','Sauvegarde de cette activité');bar.innerHTML='<div><strong>💾 Ma progression</strong><span id="cma-memory-status" role="status" aria-live="polite"></span><small>Même appareil et même navigateur. Sur un appareil partagé, recommence avant de changer d’apprenant. Le mode privé et l’effacement des données peuvent supprimer ce travail.</small></div><button type="button" id="cma-memory-start-over">Recommencer cette activité</button>';const header=document.querySelector('header');if(header)header.after(bar);else document.body.prepend(bar);status=bar.querySelector('#cma-memory-status');bar.querySelector('button').addEventListener('click',reset);
 // Build keys after insertion so form selectors stay stable, even without IDs.
 baseline=new Map(uiNodes().map(el=>[selector(el),JSON.stringify(uiEntry(el))]));
 if(record){try{apply(record)}catch(e){pending='Certaines données n’ont pas pu être restaurées. La sauvegarde précédente est conservée.';stopped=true;}}
 ready=true;if(pending)note(pending,true);else if(!record)note('Sauvegarde automatique prête. Aucun compte nécessaire.');
 document.addEventListener('input',e=>{if(!e.target.closest('#cma-memory,dialog,[data-memory-ignore]'))schedule()});document.addEventListener('change',e=>{if(!e.target.closest('#cma-memory,dialog,[data-memory-ignore]'))schedule()});document.addEventListener('click',e=>{if(!e.target.closest('#cma-memory,dialog,[data-memory-ignore]'))queueMicrotask(schedule)});document.addEventListener('toggle',e=>{if(e.target.tagName==='DETAILS')schedule()},true);window.addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
 observer=new MutationObserver(records=>{if(records.some(r=>!r.target.closest?.('#cma-memory,dialog,[data-memory-ignore],svg,mjx-container')&&!(r.type==='childList'&&[...r.addedNodes,...r.removedNodes].every(n=>n.nodeType===1&&['MJX-CONTAINER','MJX-ASSISTIVE-MML'].includes(n.nodeName)))))schedule()});observer.observe(document.body,{subtree:true,attributes:true,childList:true,characterData:true,attributeFilter:['class','hidden','disabled','open','aria-selected','aria-pressed','aria-expanded','style']});
 window.addEventListener('storage',e=>{if(e.key!==key)return;stopped=true;note('Cette activité a changé dans un autre onglet. Recharge cette page avant de continuer pour éviter d’écraser le travail.',true);});
}
window.CmaMemory={register,merge,saveNow:flush,get key(){return key},get ready(){return ready},clone,unpack};
// Legacy engines expose lexical state in classic scripts; hooks below are generated explicitly.

register('legacy',{get(){const out={};
try{if(typeof appState!=='undefined'&&typeof appState!=='function'&&!(appState&&appState.nodeType))out.appState=appState;}catch{}
try{if(typeof state!=='undefined'&&typeof state!=='function'&&!(state&&state.nodeType))out.state=state;}catch{}
try{if(typeof validatedExos!=='undefined'&&typeof validatedExos!=='function'&&!(validatedExos&&validatedExos.nodeType))out.validatedExos=validatedExos;}catch{}
try{if(typeof simData!=='undefined'&&typeof simData!=='function'&&!(simData&&simData.nodeType))out.simData=simData;}catch{}
try{if(typeof currentStep!=='undefined'&&typeof currentStep!=='function'&&!(currentStep&&currentStep.nodeType))out.currentStep=currentStep;}catch{}
try{if(typeof capScore!=='undefined'&&typeof capScore!=='function'&&!(capScore&&capScore.nodeType))out.capScore=capScore;}catch{}
try{if(typeof level1Completed!=='undefined'&&typeof level1Completed!=='function'&&!(level1Completed&&level1Completed.nodeType))out.level1Completed=level1Completed;}catch{}
try{if(typeof level2Completed!=='undefined'&&typeof level2Completed!=='function'&&!(level2Completed&&level2Completed.nodeType))out.level2Completed=level2Completed;}catch{}
try{if(typeof level3Completed!=='undefined'&&typeof level3Completed!=='function'&&!(level3Completed&&level3Completed.nodeType))out.level3Completed=level3Completed;}catch{}
try{if(typeof evaluationCompleted!=='undefined'&&typeof evaluationCompleted!=='function'&&!(evaluationCompleted&&evaluationCompleted.nodeType))out.evaluationCompleted=evaluationCompleted;}catch{}
try{if(typeof lvl1Done!=='undefined'&&typeof lvl1Done!=='function'&&!(lvl1Done&&lvl1Done.nodeType))out.lvl1Done=lvl1Done;}catch{}
try{if(typeof lvl2Done!=='undefined'&&typeof lvl2Done!=='function'&&!(lvl2Done&&lvl2Done.nodeType))out.lvl2Done=lvl2Done;}catch{}
try{if(typeof lvl3Done!=='undefined'&&typeof lvl3Done!=='function'&&!(lvl3Done&&lvl3Done.nodeType))out.lvl3Done=lvl3Done;}catch{}
try{if(typeof ex1_1_sub!=='undefined'&&typeof ex1_1_sub!=='function'&&!(ex1_1_sub&&ex1_1_sub.nodeType))out.ex1_1_sub=ex1_1_sub;}catch{}
try{if(typeof ex2_1_ok!=='undefined'&&typeof ex2_1_ok!=='function'&&!(ex2_1_ok&&ex2_1_ok.nodeType))out.ex2_1_ok=ex2_1_ok;}catch{}
try{if(typeof ex2_2_q1!=='undefined'&&typeof ex2_2_q1!=='function'&&!(ex2_2_q1&&ex2_2_q1.nodeType))out.ex2_2_q1=ex2_2_q1;}catch{}
try{if(typeof ex2_2_q2!=='undefined'&&typeof ex2_2_q2!=='function'&&!(ex2_2_q2&&ex2_2_q2.nodeType))out.ex2_2_q2=ex2_2_q2;}catch{}
try{if(typeof ex2_2_ok!=='undefined'&&typeof ex2_2_ok!=='function'&&!(ex2_2_ok&&ex2_2_ok.nodeType))out.ex2_2_ok=ex2_2_ok;}catch{}
try{if(typeof ex2_3_ok!=='undefined'&&typeof ex2_3_ok!=='function'&&!(ex2_3_ok&&ex2_3_ok.nodeType))out.ex2_3_ok=ex2_3_ok;}catch{}
try{if(typeof ex2_4_ok!=='undefined'&&typeof ex2_4_ok!=='function'&&!(ex2_4_ok&&ex2_4_ok.nodeType))out.ex2_4_ok=ex2_4_ok;}catch{}
try{if(typeof ex3_1_ok!=='undefined'&&typeof ex3_1_ok!=='function'&&!(ex3_1_ok&&ex3_1_ok.nodeType))out.ex3_1_ok=ex3_1_ok;}catch{}
try{if(typeof ex3_2_ok!=='undefined'&&typeof ex3_2_ok!=='function'&&!(ex3_2_ok&&ex3_2_ok.nodeType))out.ex3_2_ok=ex3_2_ok;}catch{}
try{if(typeof angleI1!=='undefined'&&typeof angleI1!=='function'&&!(angleI1&&angleI1.nodeType))out.angleI1=angleI1;}catch{}
try{if(typeof n1!=='undefined'&&typeof n1!=='function'&&!(n1&&n1.nodeType))out.n1=n1;}catch{}
try{if(typeof n2!=='undefined'&&typeof n2!=='function'&&!(n2&&n2.nodeType))out.n2=n2;}catch{}
try{if(typeof discHoverX!=='undefined'&&typeof discHoverX!=='function'&&!(discHoverX&&discHoverX.nodeType))out.discHoverX=discHoverX;}catch{}
return out;},set(s){
try{if(Object.hasOwn(s,'appState')&&typeof appState==='object'&&appState)merge(appState,s.appState);}catch{}
try{if(Object.hasOwn(s,'state')&&typeof state==='object'&&state)merge(state,s.state);}catch{}
try{if(Object.hasOwn(s,'validatedExos')&&typeof validatedExos==='object'&&validatedExos)merge(validatedExos,s.validatedExos);}catch{}
try{if(Object.hasOwn(s,'simData')&&typeof simData==='object'&&simData)merge(simData,s.simData);}catch{}
try{if(Object.hasOwn(s,'currentStep')&&typeof currentStep!=='undefined'){if(currentStep&&typeof currentStep==='object')merge(currentStep,s.currentStep);else if(typeof currentStep===typeof s.currentStep)currentStep=s.currentStep;}}catch{}
try{if(Object.hasOwn(s,'capScore')&&typeof capScore!=='undefined'){if(capScore&&typeof capScore==='object')merge(capScore,s.capScore);else if(typeof capScore===typeof s.capScore)capScore=s.capScore;}}catch{}
try{if(Object.hasOwn(s,'level1Completed')&&typeof level1Completed!=='undefined'){if(level1Completed&&typeof level1Completed==='object')merge(level1Completed,s.level1Completed);else if(typeof level1Completed===typeof s.level1Completed)level1Completed=s.level1Completed;}}catch{}
try{if(Object.hasOwn(s,'level2Completed')&&typeof level2Completed!=='undefined'){if(level2Completed&&typeof level2Completed==='object')merge(level2Completed,s.level2Completed);else if(typeof level2Completed===typeof s.level2Completed)level2Completed=s.level2Completed;}}catch{}
try{if(Object.hasOwn(s,'level3Completed')&&typeof level3Completed!=='undefined'){if(level3Completed&&typeof level3Completed==='object')merge(level3Completed,s.level3Completed);else if(typeof level3Completed===typeof s.level3Completed)level3Completed=s.level3Completed;}}catch{}
try{if(Object.hasOwn(s,'evaluationCompleted')&&typeof evaluationCompleted!=='undefined'){if(evaluationCompleted&&typeof evaluationCompleted==='object')merge(evaluationCompleted,s.evaluationCompleted);else if(typeof evaluationCompleted===typeof s.evaluationCompleted)evaluationCompleted=s.evaluationCompleted;}}catch{}
try{if(Object.hasOwn(s,'lvl1Done')&&typeof lvl1Done!=='undefined'){if(lvl1Done&&typeof lvl1Done==='object')merge(lvl1Done,s.lvl1Done);else if(typeof lvl1Done===typeof s.lvl1Done)lvl1Done=s.lvl1Done;}}catch{}
try{if(Object.hasOwn(s,'lvl2Done')&&typeof lvl2Done!=='undefined'){if(lvl2Done&&typeof lvl2Done==='object')merge(lvl2Done,s.lvl2Done);else if(typeof lvl2Done===typeof s.lvl2Done)lvl2Done=s.lvl2Done;}}catch{}
try{if(Object.hasOwn(s,'lvl3Done')&&typeof lvl3Done!=='undefined'){if(lvl3Done&&typeof lvl3Done==='object')merge(lvl3Done,s.lvl3Done);else if(typeof lvl3Done===typeof s.lvl3Done)lvl3Done=s.lvl3Done;}}catch{}
try{if(Object.hasOwn(s,'ex1_1_sub')&&typeof ex1_1_sub!=='undefined'){if(ex1_1_sub&&typeof ex1_1_sub==='object')merge(ex1_1_sub,s.ex1_1_sub);else if(typeof ex1_1_sub===typeof s.ex1_1_sub)ex1_1_sub=s.ex1_1_sub;}}catch{}
try{if(Object.hasOwn(s,'ex2_1_ok')&&typeof ex2_1_ok!=='undefined'){if(ex2_1_ok&&typeof ex2_1_ok==='object')merge(ex2_1_ok,s.ex2_1_ok);else if(typeof ex2_1_ok===typeof s.ex2_1_ok)ex2_1_ok=s.ex2_1_ok;}}catch{}
try{if(Object.hasOwn(s,'ex2_2_q1')&&typeof ex2_2_q1!=='undefined'){if(ex2_2_q1&&typeof ex2_2_q1==='object')merge(ex2_2_q1,s.ex2_2_q1);else if(typeof ex2_2_q1===typeof s.ex2_2_q1)ex2_2_q1=s.ex2_2_q1;}}catch{}
try{if(Object.hasOwn(s,'ex2_2_q2')&&typeof ex2_2_q2!=='undefined'){if(ex2_2_q2&&typeof ex2_2_q2==='object')merge(ex2_2_q2,s.ex2_2_q2);else if(typeof ex2_2_q2===typeof s.ex2_2_q2)ex2_2_q2=s.ex2_2_q2;}}catch{}
try{if(Object.hasOwn(s,'ex2_2_ok')&&typeof ex2_2_ok!=='undefined'){if(ex2_2_ok&&typeof ex2_2_ok==='object')merge(ex2_2_ok,s.ex2_2_ok);else if(typeof ex2_2_ok===typeof s.ex2_2_ok)ex2_2_ok=s.ex2_2_ok;}}catch{}
try{if(Object.hasOwn(s,'ex2_3_ok')&&typeof ex2_3_ok!=='undefined'){if(ex2_3_ok&&typeof ex2_3_ok==='object')merge(ex2_3_ok,s.ex2_3_ok);else if(typeof ex2_3_ok===typeof s.ex2_3_ok)ex2_3_ok=s.ex2_3_ok;}}catch{}
try{if(Object.hasOwn(s,'ex2_4_ok')&&typeof ex2_4_ok!=='undefined'){if(ex2_4_ok&&typeof ex2_4_ok==='object')merge(ex2_4_ok,s.ex2_4_ok);else if(typeof ex2_4_ok===typeof s.ex2_4_ok)ex2_4_ok=s.ex2_4_ok;}}catch{}
try{if(Object.hasOwn(s,'ex3_1_ok')&&typeof ex3_1_ok!=='undefined'){if(ex3_1_ok&&typeof ex3_1_ok==='object')merge(ex3_1_ok,s.ex3_1_ok);else if(typeof ex3_1_ok===typeof s.ex3_1_ok)ex3_1_ok=s.ex3_1_ok;}}catch{}
try{if(Object.hasOwn(s,'ex3_2_ok')&&typeof ex3_2_ok!=='undefined'){if(ex3_2_ok&&typeof ex3_2_ok==='object')merge(ex3_2_ok,s.ex3_2_ok);else if(typeof ex3_2_ok===typeof s.ex3_2_ok)ex3_2_ok=s.ex3_2_ok;}}catch{}
try{if(Object.hasOwn(s,'angleI1')&&typeof angleI1!=='undefined'){if(angleI1&&typeof angleI1==='object')merge(angleI1,s.angleI1);else if(typeof angleI1===typeof s.angleI1)angleI1=s.angleI1;}}catch{}
try{if(Object.hasOwn(s,'n1')&&typeof n1!=='undefined'){if(n1&&typeof n1==='object')merge(n1,s.n1);else if(typeof n1===typeof s.n1)n1=s.n1;}}catch{}
try{if(Object.hasOwn(s,'n2')&&typeof n2!=='undefined'){if(n2&&typeof n2==='object')merge(n2,s.n2);else if(typeof n2===typeof s.n2)n2=s.n2;}}catch{}
try{if(Object.hasOwn(s,'discHoverX')&&typeof discHoverX!=='undefined'){if(discHoverX&&typeof discHoverX==='object')merge(discHoverX,s.discHoverX);else if(typeof discHoverX===typeof s.discHoverX)discHoverX=s.discHoverX;}}catch{}
}});
if(document.readyState==='complete')setTimeout(init,60);else window.addEventListener('load',()=>setTimeout(init,60),{once:true});
})();
