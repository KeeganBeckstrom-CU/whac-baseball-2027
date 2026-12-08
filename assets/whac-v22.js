/* WHAC landing v22: 2027 newcomers, transfers first and freshmen in their own list.
   Loaded after v21 with fetch + direct eval, so it shares the page script's scope. */
(function(){
const W=document.getElementById('whac');if(!W||document.getElementById('w-new'))return;
const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e;};
const head=(cols)=>{const th=mk('thead');const tr=mk('tr');cols.forEach((c)=>tr.append(mk('th',null,c)));th.append(tr);return th;};
const tbl=(cols,draw)=>{const w=mk('div','md-scroll');const t=mk('table','md-table');const tb=mk('tbody');tb.dataset.draw=draw;tb.dataset.src='w_newcomers';t.append(head(cols),tb);w.append(t);return w;};
const card=mk('div','md-card');card.id='w-new';
card.append(mk('h2','md-h','2027 newcomers: transfers and freshmen'));
card.append(mk('p','md-cap','New names on the 2027 rosters posted so far, compared with each team\'s 2026 roster. Transfers are listed first. Freshmen are in their own list below. Players who were on a 2026 roster but didn\'t play are left out. Checked Dec 4, 2026.'));
const tiles=mk('div','md-tiles');tiles.dataset.draw='w_new_tiles';tiles.dataset.src='w_newcomers';card.append(tiles);
const row=mk('div','md-wrow');const lab=mk('label','md-flabel','Team');lab.htmlFor='wNewTeam';const sel=mk('select','md-input');sel.id='wNewTeam';sel.setAttribute('aria-label','Filter newcomers by team');sel.dataset.draw='w_new_sel';sel.dataset.src='w_newcomers';row.append(lab,sel);card.append(row);
const h1=mk('h3','md-h3');h1.append('Transfers ');const n1=mk('span');n1.dataset.draw='w_new_n';n1.dataset.g='Transfer';n1.dataset.src='w_newcomers';n1.textContent='—';h1.append(n1);card.append(h1);
card.append(mk('p','md-cap','Junior college and four-year transfers, plus sophomores and older whose roster entry names no previous college.'));
card.append(tbl(['Player','Team','Pos','Class','Came from','Type','High school','Hometown'],'w_new_tr'));
const det=mk('details');det.id='w-new-fr';const sum=mk('summary','md-h3');sum.style.cursor='pointer';sum.append('Freshmen ');const n2=mk('span');n2.dataset.draw='w_new_n';n2.dataset.g='Freshman';n2.dataset.src='w_newcomers';n2.textContent='—';sum.append(n2);det.append(sum);
det.append(tbl(['Player','Team','Pos','Class','High school','Hometown'],'w_new_fr'));card.append(det);
const wait=mk('p','md-cap');wait.dataset.draw='w_new_wait';wait.dataset.src='w_watch';wait.textContent='—';card.append(wait);
const anchor=document.getElementById('w-watch')||document.getElementById('w-ret');
if(anchor){if(anchor.id==='w-ret')anchor.before(card);else anchor.after(card);}else W.append(card);
const nav=W.querySelector('.md-wnav');
if(nav&&!nav.querySelector('[data-wgo="w-new"]')){const b=mk('button',null,'Newcomers');b.type='button';b.dataset.wgo='w-new';b.addEventListener('click',()=>{const x=document.getElementById('w-new');if(x&&x.scrollIntoView)x.scrollIntoView({behavior:'smooth',block:'start'});});const r=nav.querySelector('[data-wgo="w-ret"]');if(r)r.parentNode.insertBefore(b,r);else nav.append(b);}
let pick='all';
const rowsN=()=>rowsOf('w_newcomers');
const keep=(r)=>pick==='all'||r.team===pick;
const redrawN=()=>['w_new_n','w_new_tr','w_new_fr'].forEach((d)=>draw(d));
draw('w_new_tiles',(box)=>{const R=rowsN();if(!R){box.textContent='—';return;}const teams=[...new Set(R.map((r)=>r.team))].sort();box.replaceChildren(...teams.map((t)=>{const l=R.filter((r)=>r.team===t);const d=mk('div','md-tile');d.append(mk('span','md-cap',t),mk('span','md-num',String(l.filter((r)=>r.group==='Transfer').length)),mk('span','md-cap','transfers · '+l.filter((r)=>r.group==='Freshman').length+' freshmen'));return d;}));});
draw('w_new_sel',(s)=>{const R=rowsN();if(!R){s.replaceChildren();return;}const teams=[...new Set(R.map((r)=>r.team))].sort();s.replaceChildren(new Option('All teams','all'),...teams.map((t)=>new Option(t,t)));if(pick!=='all'&&!teams.includes(pick))pick='all';s.value=pick;s.onchange=()=>{pick=s.value;redrawN();};});
draw('w_new_n',(e)=>{const R=rowsN();if(!R){e.textContent='—';return;}e.textContent='('+R.filter((r)=>r.group===e.dataset.g&&keep(r)).length+')';});
draw('w_new_tr',(tb)=>wRows(tb,(rowsN()||[]).filter((r)=>r.group==='Transfer'&&keep(r)),(tr,r)=>{wTd(tr,r.player);wTeam(tr,r.team);wTd(tr,r.pos);wTd(tr,r.cls);wTd(tr,r.came_from);wTd(tr,r.route,r.route==='Previous college not listed'?'st-warn':'');wTd(tr,r.hs);wTd(tr,r.hometown);}));
draw('w_new_fr',(tb)=>wRows(tb,(rowsN()||[]).filter((r)=>r.group==='Freshman'&&keep(r)),(tr,r)=>{wTd(tr,r.player);wTeam(tr,r.team);wTd(tr,r.pos);wTd(tr,r.cls);wTd(tr,r.hs);wTd(tr,r.hometown);}));
draw('w_new_wait',(e)=>{const R=rowsOf('w_watch');if(!R){e.textContent='—';return;}const l=R.filter((r)=>r.roster==='Not posted').map((r)=>r.team).sort();e.textContent=l.length?'No 2027 roster with players yet: '+l.join(', ')+'.':'';});
})();
