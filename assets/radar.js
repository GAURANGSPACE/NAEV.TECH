'use strict';
const sources=[
 ['startup-india','Startup India','Business support','Government startup resources and programme discovery.','https://www.startupindia.gov.in/'],
 ['seed','Startup India Seed Fund Scheme','Funding','Explore seed funding scheme information and eligibility.','https://seedfund.startupindia.gov.in/'],
 ['aim','Atal Innovation Mission','Incubation','Explore incubation and innovation ecosystem resources.','https://aim.gov.in/'],
 ['idex','Innovations for Defence Excellence','Funding','Explore defence innovation challenges and programme information.','https://idex.gov.in/'],
 ['birac','BIRAC','Funding','Explore biotechnology innovation and funding programmes.','https://birac.nic.in/'],
 ['msme','Ministry of MSME','Business support','Explore government schemes and enterprise support.','https://msme.gov.in/'],
 ['meity','MeitY Startup Hub','Incubation','Explore technology startup ecosystem programmes.','https://msh.meity.gov.in/'],
 ['sidbi','SIDBI','Funding','Explore financing and enterprise development resources.','https://www.sidbi.in/']
];
const $=id=>document.getElementById(id), key='naev-radar-v1', statuses=['Researching','Preparing','Applied','Closed'];
let saved={}, storageSaved=true; const trackerBadges=new Map();try{const x=JSON.parse(localStorage.getItem(key)||'{}');for(const [id] of sources){if(x?.[id]&&typeof x[id]==='object')saved[id]={date:typeof x[id].date==='string'?x[id].date:'',status:statuses.includes(x[id].status)?x[id].status:statuses[0]};}}catch{}
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function persist(message='Saved on this device.', target='feedback'){
 const feedback=$(target);
 try {
  localStorage.setItem(key,JSON.stringify(saved));
  feedback.textContent=message;
  feedback.classList.remove('error');
  storageSaved=true; refreshTrackerBadges();
  return true;
 } catch {
  feedback.textContent='Browser storage unavailable; changes last only until refresh.';
  feedback.classList.add('error');
  storageSaved=false; refreshTrackerBadges();
  return false;
 }
}
function render(){const q=$('search').value.toLowerCase().trim(),cat=$('category').value,view=$('view').value;const list=sources.filter(s=>(!cat||s[2]===cat)&&(!q||s.slice(1,4).join(' ').toLowerCase().includes(q))&&(view!=='saved'||saved[s[0]]));$('sources').replaceChildren();$('count').textContent=`${list.length} sources`; $('empty').hidden=!!list.length;
for(const [id,name,type,desc,url] of list){const card=el('article',undefined,'card');const a=el('a','Visit official source','btn ghost');a.href=url;a.target='_blank';a.rel='noopener noreferrer';const isSaved=!!saved[id];const b=el('button',isSaved?'✓ Saved':'Save opportunity',isSaved?'btn source-save is-saved':'btn ghost source-save');b.type='button';b.dataset.sourceId=id;b.setAttribute('aria-pressed',String(isSaved));b.setAttribute('aria-label',isSaved?name+' — Saved. Select to remove.':'Save opportunity: '+name);b.title=isSaved?'Remove from saved opportunities':'Save to your application tracker';b.onclick=()=>{const removing=!!saved[id];if(removing)delete saved[id];else saved[id]={date:'',status:statuses[0]};persist(removing?name+' removed from your saved opportunities.':name+' saved to your application tracker.','save-feedback');render();const next=document.querySelector('[data-source-id="'+id+'"]');if(next)next.focus({preventScroll:true});else $('view').focus({preventScroll:true});};const actions=el('div',undefined,'source-actions');actions.append(a,b);card.append(el('span',type,'pill'),el('h3',name),el('p',desc),el('small','Current call status: not verified'),actions);$('sources').append(card);}
$('tracker').replaceChildren();trackerBadges.clear();
for(const [id,name] of sources){
 if(!saved[id])continue;
 const row=el('div',undefined,'card');
 const heading=el('div',undefined,'tracker-heading');
 const badges=el('div',undefined,'tracker-badges');
 const savedBadge=el('span',undefined,'tracker-badge');
 const appliedBadge=el('span','✓ Applied','tracker-badge');
 appliedBadge.title='Application status marked Applied by you';
 badges.append(savedBadge,appliedBadge);heading.append(el('h3',name),badges);
 trackerBadges.set(id,{savedBadge,appliedBadge});
 const date=el('input');date.type='date';date.value=saved[id].date;
 const dl=el('label','Your target deadline');dl.append(date);
 const status=el('select');
 for(const s of statuses){const o=el('option',s);o.value=s;status.append(o);}
 status.value=saved[id].status;
 const sl=el('label','Application status');sl.append(status);
 const note=el('p',undefined,'tracker-note');note.setAttribute('role','status');
 const update=(message)=>{
  const ok=persist(message);
  note.textContent=ok?'✓ '+message:'Changes not saved. Browser storage unavailable.';
  note.className=ok?'tracker-note':'tracker-note error';
 };
 date.onchange=()=>{saved[id].date=date.value;update(date.value?'Deadline saved.':'Deadline cleared.');};
 status.onchange=()=>{saved[id].status=status.value;update(status.value==='Applied'?'Applied status saved.':'Application status saved.');};
 row.append(heading,dl,sl,note);$('tracker').append(row);
}
refreshTrackerBadges();
if(!Object.keys(saved).length)$('tracker').append(el('p','No saved sources yet.'));
}
function refreshTrackerBadges(){
 for(const [id,{savedBadge,appliedBadge}] of trackerBadges){
  if(!saved[id])continue;
  savedBadge.textContent=storageSaved?'✓ Saved':'Not saved';
  savedBadge.className=storageSaved?'tracker-badge':'tracker-badge unsaved';
  appliedBadge.hidden=saved[id].status!=='Applied';
 }
}
for(const id of ['search','category','view'])$(id).addEventListener(id==='search'?'input':'change',render);$('clear').onclick=()=>{if(!confirm('Clear all saved sources and application dates on this device?'))return;saved={};persist('Tracker cleared.');$('save-feedback').textContent='';render();};render();
