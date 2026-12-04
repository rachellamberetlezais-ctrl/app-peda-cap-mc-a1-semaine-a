(()=>{'use strict';
  // Publications récentes en tête ; à venir ensuite, dans l’ordre d’ouverture.
  function orderActivities(apps, now) {
    const date = app => {
      const value = Date.parse(app.publication);
      return Number.isFinite(value) ? value : -Infinity;
    };
    const group = app => app.formateurSeulement === true ? 2 : date(app) > now ? 1 : 0;
    return apps.slice().sort((a, b) => {
      const difference = group(a) - group(b);
      if (difference) return difference;
      const first = date(a), second = date(b);
      if (first === second) return 0;
      return group(a) === 0 ? (first > second ? -1 : 1) : (first < second ? -1 : 1);
    });
  }
const key='cma-coiffure-a1-semaine-a-v1';let role=null,timer;const $=id=>document.getElementById(id);const apps=window.APPLICATIONS.slice().sort((a,b)=>a.annee-b.annee||a.semaine-b.semaine||a.activite-b.activite||a.code.localeCompare(b.code));
const published=(app,now)=>app.publication===undefined||Date.parse(app.publication)<=now;
function render(){if(!role)return;clearTimeout(timer);const now=Date.now(),hash=location.hash||'#mathematiques';const section=hash==='#positionnements'?'positionnements':hash==='#sciences'?'sciences':'mathematiques';$('acces').hidden=true;$('portail').hidden=false;$('trainer').hidden=role!=='formateur';$('role').textContent=role==='formateur'?'Accès formateur':'Bienvenue dans ton espace';$('section-title').textContent={positionnements:'Positionnements et corrections',mathematiques:'Mathématiques',sciences:'Physique-Chimie'}[section];document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+section?'page':'false'));let selected=orderActivities(apps,now).filter(a=>(role==='formateur'||published(a,now))&&(section==='positionnements'?a.type==='positionnement':a.type!=='positionnement'&&a.discipline===(section==='sciences'?'P':'M')));$('catalogue').replaceChildren();$('description').textContent=selected.length?'Choisis une activité. Les outils d’aide sont disponibles à tout moment.':'Les prochaines activités apparaîtront ici à leur ouverture.';
for(const a of selected){let c=document.createElement('article');c.className='card';const add=(tag,cls,text)=>{let x=document.createElement(tag);x.className=cls;x.textContent=text;c.append(x);return x;};add('span','meta',a.type==='positionnement'?'Positionnement · Questions et correction':`Année ${a.annee} · Semaine ${a.semaine} · Activité ${a.activite}`);if(role==='formateur'){const open=published(a,now);add('span','badge'+(open?' open':''),open?'Visible aux apprenants':'À venir · '+new Intl.DateTimeFormat('fr-FR',{timeZone:'Indian/Reunion',dateStyle:'long',timeStyle:'short'}).format(new Date(a.publication)));}add('h3','',a.titre);add('p','',a.description);const l=add('a','launch','Ouvrir l’activité →');l.href=a.lien;l.setAttribute('aria-label','Ouvrir : '+a.titre);$('catalogue').append(c);}
const future=apps.map(a=>Date.parse(a.publication)).filter(t=>t>now);if(future.length)timer=setTimeout(render,Math.min(Math.min(...future)-now,2147483647));}
$('login').addEventListener('submit',async e=>{e.preventDefault();let code=$('code').value.trim();const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code));const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');role=hash==='71336a46bf69eb2badb588ffbe22d14b5518b958fe10eb7a324045104c80dbc7'?'formateur':hash==='744ba8f7accff2547e37e5bef565b8e1b35001643d2cb5c785ad27647f38e04b'?'apprenant':null;if(!role){$('error').textContent='Code incorrect. Vérifie le code communiqué.';$('code').setAttribute('aria-invalid','true');return;}$('code').value='';$('code').removeAttribute('aria-invalid');$('error').textContent='';try{sessionStorage.setItem(key,role);}catch{}render();});$('logout').addEventListener('click',()=>{role=null;clearTimeout(timer);try{sessionStorage.removeItem(key);}catch{}$('acces').hidden=false;$('portail').hidden=true;$('catalogue').replaceChildren();$('code').focus();});window.addEventListener('hashchange',render);window.addEventListener('focus',render);document.addEventListener('visibilitychange',()=>{if(!document.hidden)render();});try{let r=sessionStorage.getItem(key);if(['apprenant','formateur'].includes(r))role=r;}catch{}render();window.Portal={published};})();
