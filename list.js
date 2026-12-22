// Engine shared by both lists. Each page defines LIST first. Answers are stored against the exact wording.
(() => {
const S = LIST.store, $ = id => document.getElementById(id);
const API = 'https://polite-meadow-08623f60f.8.azurestaticapps.net/api/answers';
const LABEL = {yes:'Yes', maybe:'Maybe', no:'No'};
const read = k => { try{ return JSON.parse(Shop.get(k,'{}')) || {} }catch(e){ return {} } };
const [FIRST, REST=[]] = LIST.items.trim().split('\n===\n').map(part=>part.split('\n').map(l=>l.split('|')));
const ALL = FIRST.concat(REST);

// Answers from the longer version of the list. A merged line is only filled in if every line it replaces had the same answer.
let picks = read(S+'.flat'), carried = false;
if(!Shop.get(S+'.flat')){
  const old = {};
  for(const s of [LIST.also,S]) if(s) for(const [k,v] of Object.entries(read(s))) old[k.slice(k.indexOf(' / ')+3)] = v;
  for(const [item,...was] of ALL){ const v = was.map(w=>old[w]); if(LABEL[v[0]] && v.every(x=>x===v[0])) picks[item] = v[0]; }
  carried = Object.keys(read(S)).length>0;
  Shop.set(S+'.flat',JSON.stringify(picks));
  if(carried && Shop.get(S+'.sent')) Shop.set(S+'.changed','1');
}
let next = !!LIST.next && Shop.get(S+'.next')==='1';
let open = REST.length>0 && Shop.get(S+'.open')==='yes';
const items = () => (open ? ALL : FIRST).map(l=>l[0]);
const answered = () => items().filter(i=>picks[i]).length;
const total = () => items().length;
const closed = () => [...(LIST.next && !next ? [LIST.next.group] : []), ...(REST.length && !open ? [LIST.rest] : [])];
const own = id => $(id).value.trim();

function build(lines,box){
  for(const [item] of lines){
    const row = document.createElement('div');
    row.className='item'; row.dataset.k=item; row.setAttribute('role','group'); row.setAttribute('aria-label',item);
    row.innerHTML = `<p>${Shop.esc(item)}</p><div class="pick">`+Object.keys(LABEL).map(v=>`<button type="button" data-v="${v}">${LABEL[v]}</button>`).join('')+'</div>';
    row.querySelectorAll('button').forEach(b=>b.onclick=()=>{
      if(picks[item]===b.dataset.v) delete picks[item]; else picks[item]=b.dataset.v;
      Shop.set(S+'.flat',JSON.stringify(picks)); changed();
    });
    $(box).append(row);
  }
}
build(FIRST,'items'); if(REST.length) build(REST,'rest');

// ---- The check before nudity (second list only)
if(REST.length){
  const set = v => { open = v==='yes'; Shop.set(S+'.open',v); $('sure').checked=false; changed(); };
  $('sure').onchange = paint;
  $('goOn').onclick = () => { set('yes'); $('restCard').scrollIntoView(); };
  $('stop').onclick = () => { set('no'); $('send').scrollIntoView({behavior:'smooth'}); };
  $('hide').onclick = () => { set(''); $('gate').scrollIntoView(); };
}
if(LIST.next) $('next').onchange = () => { setNext($('next').checked); changed(); };
function setNext(v){ next = v; Shop.set(S+'.next',v?'1':'0'); }
for(const id of ['add','never']){
  $(id).value = Shop.get(S+'.'+id);
  $(id).oninput = () => { Shop.set(S+'.'+id,$(id).value); changed(); };
}

function summary(){
  const out = [LIST.name];
  for(const v of Object.keys(LABEL)){
    const m = items().filter(i=>picks[i]===v);
    if(m.length) out.push(`*${LABEL[v].toUpperCase()}*\n`+m.map(i=>'- '+i).join('\n'));
  }
  if(next) out.push('*'+LIST.next.item.toUpperCase()+'*: yes');
  if(own('add')) out.push('*IDEAS TO ADD*\n'+own('add'));
  if(own('never')) out.push('*NEVER*\n'+own('never'));
  if(total()>answered()) out.push(`Not answered: ${total()-answered()}`);
  closed().forEach(n=>out.push(n+': not opened'));
  return out.join('\n\n');
}
function paint(){
  document.querySelectorAll('.item').forEach(r=>r.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',picks[r.dataset.k]===b.dataset.v)));
  if(LIST.next) $('next').checked = next;
  if(REST.length){ $('gate').hidden = open; $('restCard').hidden = !open; $('goOn').disabled = !$('sure').checked; }
  $('count').textContent = `${total()} quick lines. Tap one answer for each.`;
  $('done').textContent = `${answered()} of ${total()} answered`;
  $('skip').hidden = answered()===total();
  $('out').value = summary();
}
$('skip').onclick = () => {   // first unanswered line below the top of the screen, else the first one anywhere
  const left = [...document.querySelectorAll('.item')].filter(r=>r.offsetParent && !picks[r.dataset.k]);
  (left.find(r=>r.getBoundingClientRect().top>innerHeight*.45) || left[0])?.scrollIntoView({block:'center',behavior:'smooth'});
};
$('copy').onclick = () => Shop.copy(summary());
$('share').onclick = async () => {
  if(!navigator.share) return Shop.copy(summary());
  try{ await navigator.share({text:summary()}) }catch(e){ if(e.name!=='AbortError') Shop.copy(summary()) }
};
let armed=0;
$('clear').onclick = () => {
  if(!armed){ $('clear').textContent='Tap again to clear all your answers'; armed=setTimeout(()=>{armed=0;$('clear').textContent='Clear everything'},4000); return; }
  clearTimeout(armed); armed=0; $('clear').textContent='Clear everything';
  picks={}; Shop.set(S+'.flat','{}'); Shop.set(S,'{}'); setNext(false); open=false; Shop.set(S+'.open','');
  for(const id of ['add','never']){ $(id).value=''; Shop.set(S+'.'+id,''); }
  changed(); Shop.toast('Cleared');
};

// ---- Submitting. Nothing leaves this phone until Submit is pressed. Hidden lines are never sent.
function changed(){ paint(); if(Shop.get(S+'.sent')) Shop.set(S+'.changed','1'); drawSent(); }
function drawSent(msg){
  const at = Shop.get(S+'.sent');
  $('undo').hidden = !at; $('sent').hidden = !at && !msg;
  $('submit').textContent = at ? 'Submit again' : 'Submit my answers';
  $('sent').textContent = msg || (at ? `Submitted ${new Date(at).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})}.`+(Shop.get(S+'.changed')==='1' ? ' Something has changed since, so submit again to update it.' : '') : '');
}
async function post(data,btn){
  let id = Shop.get(S+'.id');
  if(!id){ id = [...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join(''); Shop.set(S+'.id',id); }
  btn.disabled = true;
  try{   // text/plain keeps this a simple request, so the browser needs no preflight
    const r = await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({id,...data}),signal:AbortSignal.timeout(20000)});
    return r.ok;
  }catch(e){ return false; }finally{ btn.disabled = false; }
}
$('submit').onclick = async () => {
  const first = new Set(FIRST.map(l=>l[0])), t = Shop.get(S+'.changed');
  const answers = items().filter(i=>picks[i]).map(i=>[first.has(i)?LIST.name:LIST.rest,i,picks[i]]).concat(next ? [[LIST.next.group,LIST.next.item,'yes']] : []);
  if(!answers.length && !own('add') && !own('never')) return drawSent("There's nothing to submit yet. Tap a few answers first.");
  Shop.set(S+'.changed','0');
  if(await post({ total:total()+(next?1:0), closed:closed(), add:own('add'), never:own('never'), answers }, $('submit'))){ Shop.set(S+'.sent',new Date().toISOString()); drawSent(); Shop.toast('Submitted'); }
  else { Shop.set(S+'.changed',t); drawSent("That didn't go through. Your answers are still safe on this phone. Try again, or open the section below to send them by WhatsApp."); }
};
$('undo').onclick = async () => {
  if(await post({remove:true},$('undo'))){ Shop.set(S+'.sent',''); Shop.set(S+'.changed','0'); drawSent('Taken back. Your answers are only on this phone now. The hidden backup is wiped after 14 days.'); }
  else drawSent("That didn't go through, so your answers haven't been taken back yet. Try again in a moment.");
};
$('carried').hidden = !carried; drawSent(); paint();
})();
