// The bar at the bottom of every page. The same file is on the Azure site (home page and editor)
// and on the toolkit pages, so change both copies together.
(() => {
  const APP='https://polite-meadow-08623f60f.8.azurestaticapps.net', KIT='https://louisanderson-afk.github.io/toolkit';
  const TABS=[
    ['home','Home',APP+'/home/','<path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z"/>'],
    ['clean','Edit',APP+'/','<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'],
    ['shop','Shop','https://studio-tidy-vault.base44.app','<path d="M3 9l1.5-5h15L21 9M4 9v11h16V9M9 20v-6h6v6"/>'],
    ['ideas','Ideas',KIT+'/ideas.html','<path d="M9 18h6M10 21h4M8 15a6 6 0 1 1 8 0l-1 3H9z"/>']
  ];
  const on=document.currentScript.dataset.tab;
  const css=document.createElement('style');
  css.textContent=`
  body{padding-bottom:calc(100px + env(safe-area-inset-bottom,0px))!important}
  .kbar{position:fixed;left:0;right:0;bottom:0;z-index:20;background:#fffaf3;border-top:1px solid #E8B8AA;padding-bottom:env(safe-area-inset-bottom,0px)}
  .kbar div{max-width:520px;margin:0 auto;display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}
  .kbar a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:66px;color:#5e4a45;text-decoration:none;font:500 13px/1.3 "DM Sans",system-ui,sans-serif}
  .kbar svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  .kbar [aria-current]{color:#B52C3B;font-weight:700}
  .kbar a:focus-visible{outline:3px solid #302320;outline-offset:-3px}
  @media print{.kbar{display:none}body{padding-bottom:0!important}}`;
  document.head.append(css);
  const nav=document.createElement('nav'); nav.className='kbar'; nav.setAttribute('aria-label','Main');
  nav.innerHTML='<div>'+TABS.map(([k,l,u,p])=>`<a href="${u}"${k===on?' aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>${l}</a>`).join('')+'</div>';
  document.body.append(nav);
})();
