/* Consultation des attentes du correcteur : accès pédagogique formateur uniquement. */
(() => {
'use strict';
const script=document.currentScript,roleKey=script?.dataset.roleKey,path=script?.dataset.activity;let button,panel,inline=[],enabled=false;
const fmt=v=>typeof v==='number'?new Intl.NumberFormat('fr-FR',Math.abs(v)>0&&Math.abs(v)<.0001||Math.abs(v)>=1e9?{notation:'scientific',maximumSignificantDigits:10}:{maximumFractionDigits:10}).format(v):String(v);
function role(){try{return sessionStorage.getItem(roleKey)==='formateur'}catch{return false}}
function makeRows(){const D=window.LESSON,rows=[];if(D&&Array.isArray(D.discovery)&&Array.isArray(D.levels)){
 const groups=[...D.discovery.map((ex,i)=>({ex,id:'discovery-'+i,section:'Découverte'})),...D.levels.flatMap((lev,l)=>lev.map((ex,i)=>({ex,id:`level-${l}-ex-${i}`,section:'Niveau '+(l+1)})))];if(D.evaluation)groups.push({ex:D.evaluation,id:'evaluation',section:'Évaluation'});
 for(const {ex,id,section}of groups)for(const [i,q]of ex.questions.entries()){
 let text;if(q.type==='manual')text=q.answer?String(q.answer):'Réponse rédigée à apprécier par la formatrice ; aucune valeur automatique.';else if(q.type==='choice')text=q.options?.[q.answer]??'Choix de référence non renseigné.';else{text=fmt(q.answer)+(q.unit?' '+q.unit:'');if(q.alternatives?.length)text+=' · Autre(s) valeur(s) acceptée(s) : '+q.alternatives.map(v=>fmt(v)+(q.unit?' '+q.unit:'')).join(' ; ');if(q.round!==undefined)text+=' · Arrondi : '+q.round+' décimale(s).';}
 if(q.trainerExplanation)text+='\n'+q.trainerExplanation;rows.push({id:id+'-q'+i,label:q.label,section:section+' · '+ex.title,text});}
 return rows;
 }
 const data=window.CMA_TRAINER_ANSWERS?.[path];if(!data)return rows;
 for(const f of data.fields){let text;if(f.note)text=f.note;else if(f.keywords)text='Fragments de texte recherchés par le correcteur : '+f.values.map(v=>'« '+fmt(v)+' »').join(' ; ')+'. Plusieurs critères peuvent être requis ensemble.';else{text=f.values.map(v=>{const option=f.options?.find(o=>String(o.value)===String(v));return option?option.text:fmt(v)}).join(' · ou : ');if(f.unit)text+=' '+f.unit;}
 rows.push({id:f.id||null,name:f.name||null,label:f.label===f.id?(f.context||f.id):f.label,section:f.section||'Réponses de l’activité',text});}return rows;
}
function elt(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function clear(){button?.remove();panel?.remove();for(const e of inline)e.remove();inline=[];document.body.removeAttribute('data-cma-answers');document.getElementById('cma-memory')?.classList.remove('cma-trainer-memory');button=panel=null;enabled=false;}
function toggle(){enabled=!enabled;document.body.dataset.cmaAnswers=enabled?'on':'off';button.textContent=enabled?'Masquer les réponses attendues':'Afficher les réponses attendues';button.setAttribute('aria-expanded',String(enabled));panel.hidden=!enabled;}
function mount(){if(button)return;const root=document.getElementById('cma-memory');if(!root)return;const rows=makeRows();if(!rows.length)return;
 root.classList.add('cma-trainer-memory');button=elt('button','cma-answer-toggle','Afficher les réponses attendues');button.type='button';button.dataset.memoryIgnore='';button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','cma-answer-panel');button.addEventListener('click',toggle);
 panel=elt('section','cma-answer-panel');panel.id='cma-answer-panel';panel.hidden=true;panel.dataset.memoryIgnore='';panel.append(elt('h2','', 'Réponses attendues · Formateur'),elt('p','cma-answer-intro','Valeurs actuellement reconnues par le correcteur. Cette consultation laisse les réponses et la progression de l’apprenant intactes.'));
 let last='';for(const row of rows){if(row.section!==last){panel.append(elt('h3','',row.section));last=row.section;}const line=elt('div','cma-answer-row');line.append(elt('strong','',row.label),elt('p','',row.text));panel.append(line);
 const input=row.id?document.getElementById(row.id):row.name?document.getElementsByName(row.name)[0]:null;if(input){const hint=elt('aside','cma-expected');hint.dataset.memoryIgnore='';hint.append(elt('strong','', 'Réponse attendue · Formateur'),elt('p','',row.text));const wrap=input.closest('.q-item,.form-group,.question-item');if(wrap)wrap.append(hint);else if(row.name){const label=input.closest('label');(label?.parentElement||input.parentElement).append(hint);}else{const label=input.closest('label');(label?.parentElement||input.parentElement).append(hint);}inline.push(hint);}}
 root.append(button,panel);document.body.dataset.cmaAnswers='off';}
function sync(){if(role())mount();else if(button)clear();}
window.CmaTrainerAnswers={makeRows,sync};
if(document.readyState==='complete')setTimeout(sync,160);else window.addEventListener('load',()=>setTimeout(sync,160),{once:true});window.addEventListener('focus',sync);window.addEventListener('pageshow',sync);window.addEventListener('storage',sync);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
})();
