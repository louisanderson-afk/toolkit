// Settings kept only on this phone (localStorage). Nothing is sent anywhere.
const Shop = {
  get(k, d=''){ try{ const v = localStorage.getItem('kit.'+k); return v===null? d : v }catch(e){ return d } },
  set(k, v){ try{ localStorage.setItem('kit.'+k, v) }catch(e){} },
  name(){ return Shop.get('name') || 'Your shop' },
  sign(){ return Shop.get('sign') || Shop.get('name') || '' },
  handle(){ return Shop.get('handle') },
  toast(msg){
    let t = document.querySelector('.toast');
    if(!t){ t = document.createElement('div'); t.className='toast'; t.setAttribute('role','status'); document.body.appendChild(t) }
    t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(()=>t.classList.remove('show'), 1600);
  },
  async copy(text){
    try{ await navigator.clipboard.writeText(text); Shop.toast('Copied') }
    catch(e){ const a=document.createElement('textarea'); a.value=text; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); Shop.toast('Copied') }
  },
  esc(s){ return String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])) }
};
