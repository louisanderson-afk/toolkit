// Engine shared by the tick lists. Each page defines LIST first. Answers are stored against the exact wording.
(() => {
const S = LIST.store;
const API = 'https://polite-meadow-08623f60f.8.azurestaticapps.net/api/answers';
const LABEL = {yes:'Yes', maybe:'Maybe', no:'No'};
let picks = {};
try{ picks = JSON.parse(Shop.get(S,'{}')) || {} }catch(e){}
const MAIN = LIST.groups, EXTRA = LIST.more || [], LEVELS = LIST.steps || [];
let more = Shop.get(S+'.more')==='1';
let next = Shop.get(S+'.next')==='1';
const state = {}; LEVELS.forEach(l=>state[l.id]=Shop.get(S+'.'+l.id));   // '', 'no' or 'yes'
const offered = i => LEVELS.slice(0,i).every(l=>state[l.id]==='yes');
const isOpen = i => offered(i) && state[LEVELS[i].id]==='yes';
const list = () => MAIN.concat(more ? EXTRA : [], ...LEVELS.map((l,i)=>isOpen(i) ? l.groups : []));
const closed = () => [...(EXTRA.length && !more ? ['More extreme ideas'] : []), ...(LIST.next && !next ? [LIST.next.group] : []), ...LEVELS.filter((l,i)=>!isOpen(i)).map(l=>l.name)];
const allAnswers = () => list().flatMap(([g,items])=>items.filter(i=>picks[key(g,i)]).map(i=>[g,i,picks[key(g,i)]])).concat(next ? [[LIST.next.group,LIST.next.item,'yes']] : []);
const total = () => list().reduce((n,[,items])=>n+items.length,0);
const $ = id => document.getElementById(id);
const key = (group,item) => group+' / '+item;
const build = (groups,box) => groups.forEach(([group,items],i)=>{
  const d = document.createElement('details'); d.className='card'; d.open = i===0; d.dataset.g = group;
  d.innerHTML = `<summary><span>${Shop.esc(group)}</span><span class="n"></span></summary>`;
  items.forEach(item=>{
    const k = key(group,item), row = document.createElement('div');
    row.className='item'; row.setAttribute('role','group'); row.setAttribute('aria-label',item);
    row.innerHTML = `<p>${Shop.esc(item)}</p><div class="pick">`+Object.keys(LABEL).map(v=>`<button type="button" data-v="${v}">${LABEL[v]}</button>`).join('')+'</div>';
    row.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{
      if(picks[k]===b.dataset.v) delete picks[k]; else picks[k]=b.dataset.v;
      Shop.set(S,JSON.stringify(picks)); changed();
    }));
    row.dataset.k=k; d.appendChild(row);
  });
  $(box).appendChild(d);
});
build(MAIN,'groups'); if(EXTRA.length) build(EXTRA,'extra');
LEVELS.forEach(l=>{
  const gate = document.createElement('section'); gate.className='card'; gate.id='gate-'+l.id;
  const box = document.createElement('div'); box.id='groups-'+l.id; box.style.cssText='display:flex;flex-direction:column;gap:12px';
  $('levels').append(gate,box); build(l.groups,box.id);
});
if(EXTRA.length) $('more').addEventListener('change',()=>{ more=$('more').checked; Shop.set(S+'.more',more?'1':'0'); if(!more) setNext(false); changed(); });
if(LIST.next) $('next').addEventListener('change',()=>{ setNext($('next').checked); changed(); });
function setNext(v){ next = v; Shop.set(S+'.next',v?'1':'0'); }
for(const id of ['add','never']){
  $(id).value = Shop.get(S+'.'+id);
  $(id).addEventListener('input',()=>{ Shop.set(S+'.'+id,$(id).value); changed(); });
}

function summary(){
  const out = [LIST.title];
  for(const v of Object.keys(LABEL)){
    const lines = list().map(([g,items])=>[g,items.filter(i=>picks[key(g,i)]===v)]).filter(([,m])=>m.length)
      .map(([g,m])=>`${g}:\n`+m.map(i=>'- '+i).join('\n'));
    if(lines.length) out.push(`*${LABEL[v].toUpperCase()}*\n`+lines.join('\n\n'));
  }
  const add=$('add').value.trim(), never=$('never').value.trim();
  if(next) out.push('*'+LIST.next.item.toUpperCase()+'*: yes');
  if(add) out.push('*IDEAS TO ADD*\n'+add);
  if(never) out.push('*NEVER*\n'+never);
  const left = total()-answered();
  if(left) out.push(`Not answered: ${left}`);
  closed().forEach(n=>out.push(n+': not opened'));
  return out.join('\n\n');
}
function answered(){ return list().reduce((n,[g,items])=>n+items.filter(i=>picks[key(g,i)]).length,0); }
function paint(){
  document.querySelectorAll('.item').forEach(r=>r.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',picks[r.dataset.k]===b.dataset.v)));
  if(EXTRA.length){ $('more').checked = more; $('extra').hidden = !more; }
  if(LIST.next){ $('next').checked = next; $('nextCard').hidden = !more; }
  LEVELS.forEach((l,i)=>{ $('gate-'+l.id).hidden = !offered(i); $('groups-'+l.id).hidden = !isOpen(i); });
  $('count').textContent = `${total()} ${LEVELS.length?'ideas so far':'general ideas'}. Tap one answer for each.`;
  MAIN.concat(EXTRA,...LEVELS.map(l=>l.groups)).forEach(([g,items])=>{ const d=[...document.querySelectorAll('details')].find(x=>x.dataset.g===g);
    d.querySelector('.n').textContent=`${items.filter(x=>picks[key(g,x)]).length} of ${items.length}`; });
  $('done').textContent=`${answered()} of ${total()} answered`;
  $('out').value=summary();
}
$('copy').onclick=()=>Shop.copy(summary());
$('share').onclick=async()=>{
  if(!navigator.share) return Shop.copy(summary());
  try{ await navigator.share({text:summary()}) }catch(e){ if(e.name!=='AbortError') Shop.copy(summary()) }
};
let armed=0;
$('clear').onclick=()=>{
  if(!armed){ $('clear').textContent='Tap again to clear all your answers'; armed=setTimeout(()=>{armed=0;$('clear').textContent='Clear everything'},4000); return; }
  clearTimeout(armed); armed=0; $('clear').textContent='Clear everything';
  picks={}; Shop.set(S,'{}'); more=false; Shop.set(S+'.more','0'); setNext(false); setLevel(0,''); for(const id of ['add','never']){ $(id).value=''; Shop.set(S+'.'+id,''); }
  changed(); Shop.toast('Cleared');
};

// ---- Levels
function setLevel(i,v){   // changing a level closes every level after it
  LEVELS.slice(i).forEach((l,n)=>{ state[l.id] = n ? '' : v; Shop.set(S+'.'+l.id,state[l.id]); drawGate(i+n); });
}
function button(label,fn){ const b=document.createElement('button'); b.type='button'; b.textContent=label; b.onclick=fn; return b; }
function drawGate(i,step){
  const l = LEVELS[i], box = $('gate-'+l.id), choose = v=>{ setLevel(i,v); changed(); };
  const draw = (html,...buttons)=>{ box.innerHTML=html; const row=document.createElement('div'); row.className='two'; row.style.gridTemplateColumns=buttons.length>1?'':'1fr'; row.append(...buttons); box.append(row); };
  const title = `<h2>${Shop.esc(l.name)}</h2>`;
  if(state[l.id]==='yes') return draw(title+`<p class="small muted">Open. That doesn't mean you've agreed to anything, and you can still say no to every idea.</p>`, button('Close and hide these',()=>choose('')));
  if(state[l.id]==='no') return draw(title+`<p class="small muted">You've said no, and that's that.</p>`, button('Change my answer',()=>choose('')));
  if(step!=='risks') return draw(title+`<p>${Shop.esc(l.ask)}</p><p class="small muted">You can skip this. Saying no is just as good an answer.</p>`,
    button(l.risks?'Yes, show the risks':'Yes, show me',()=>{ if(!l.risks) return choose('yes'); drawGate(i,'risks'); box.scrollIntoView(); }), button('No, not for me',()=>choose('no')));
  const yes = button("Yes, I'm sure",()=>choose('yes')); yes.disabled = true;
  draw(title+`<p><b>Please read this first.</b></p><ul class="risks">${l.risks.map(([b,t])=>`<li><b>${Shop.esc(b)}</b> ${Shop.esc(t)}</li>`).join('')}</ul>
    <p class="small muted">Saying yes only shows you some ideas. It isn't agreeing to take or sell anything, and nobody should be pushing you to say yes.</p>
    <label class="check"><input type="checkbox"> I'm 18 or over, I've read this, and it's my own choice</label><h2>Are you sure?</h2>`, yes, button('No, not for me',()=>choose('no')));
  box.querySelector('input').onchange = e=>{ yes.disabled = !e.target.checked; };
}

// ---- Submitting. Nothing leaves this phone until Submit is pressed. Only open levels are sent.
function changed(){ paint(); if(Shop.get(S+'.sent')) Shop.set(S+'.changed','1'); drawSent(); }
function drawSent(msg){
  const at = Shop.get(S+'.sent');
  $('undo').hidden = !at; $('sent').hidden = !at && !msg;
  $('submit').textContent = at ? 'Submit again' : 'Submit my answers';
  $('sent').textContent = msg || (at ? `Submitted ${new Date(at).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})}.`+(Shop.get(S+'.changed')==='1' ? " You've changed something since, so submit again to update it." : '') : '');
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
$('submit').onclick = async()=>{
  const n = allAnswers().length, t = Shop.get(S+'.changed');
  if(!n && !$('add').value.trim() && !$('never').value.trim()) return drawSent('There\'s nothing to submit yet. Tap a few answers first.');
  Shop.set(S+'.changed','0');
  const ok = await post({ total:total()+(next?1:0), closed:closed(), add:$('add').value.trim(), never:$('never').value.trim(),
    answers:allAnswers() }, $('submit'));
  if(ok){ Shop.set(S+'.sent',new Date().toISOString()); drawSent(); Shop.toast('Submitted'); }
  else { Shop.set(S+'.changed',t); drawSent("That didn't go through. Your answers are still safe on this phone. Try again, or open the section below to send them by WhatsApp."); }
};
$('undo').onclick = async()=>{
  if(await post({remove:true},$('undo'))){ Shop.set(S+'.sent',''); Shop.set(S+'.changed','0'); drawSent('Taken back. Your answers are only on this phone now. The hidden backup is wiped after 14 days.'); }
  else drawSent("That didn't go through, so your answers haven't been taken back yet. Try again in a moment.");
};
LEVELS.forEach((l,i)=>drawGate(i)); drawSent(); paint();
})();
