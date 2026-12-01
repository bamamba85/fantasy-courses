// Fantasy Course Workshop (owner, Nov 30 2026): his own PGA Tour 2K25 fantasy courses. A separate site with the
// Oklahoma guide's look; the scorecard, tee marks, Game tab, CSV, print build sheet and full-screen picture viewer are
// copied from the guide's app.js (one-time copy, Nov 30 2026). Data comes from Build Kit\fantasy_build.py:
// data/index.json (the list) and data/c/<slug>.json (one course). Browser storage uses its own 'fcw-' keys: the guide
// lives on the same github.io address, so it must never read or overwrite the guide's 'okw' keys.
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const fmt=n=>n==null?'':Number(n).toLocaleString('en-US');
const day=d=>d?new Date(d+'T12:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'';
const kind=c=>!c.h?(c.pf?c.pf+' course':'Course'):c.h>=18?'18 holes':c.h==9?'9 holes':c.h+' holes';
function fileout(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}

// ---- home page: picture gallery on the left, the course list on the right (the guide's list panel) ----
async function home(){
 const D=await fetch('data/index.json').then(r=>r.json());
 const T=[['Everything',c=>true],['18 holes',c=>c.h>=18],['9 holes',c=>c.h==9],['Short',c=>c.h&&c.h<9||(c.tags||[]).some(t=>/par 3/i.test(t))]];
 let tab=0;
 $('tabs').innerHTML=T.map((t,i)=>`<button role="tab" data-i="${i}" aria-selected="${i==0}">${t[0]}<small></small></button>`).join('');
 [...new Set(D.map(c=>c.st).filter(Boolean))].sort().forEach(s=>$('mst').insertAdjacentHTML('beforeend',`<option>${esc(s)}</option>`));
 $('gal').innerHTML=D.map(c=>`<a href="course.html?c=${c.s}"><img src="img/${c.cv?'covers':c.th?'thumbs':'builds'}/${c.s}.jpg" alt="" loading="lazy"><span>${esc(c.n)}<small>${[kind(c),c.p?'par '+c.p:'',c.y?fmt(c.y)+' yds':''].filter(Boolean).join(' · ')}</small></span></a>`).join('');
 function draw(){const q=$('q').value.toLowerCase().trim();
  [...$('tabs').children].forEach((b,i)=>b.querySelector('small').textContent=`${D.filter(T[i][1]).length} ${D.filter(T[i][1]).length==1?'course':'courses'}`);
  const R=D.filter(q?()=>true:T[tab][1]).filter(c=>(!q||(c.n+' '+(c.tags||[]).join(' ')).toLowerCase().includes(q))&&(!$('mst').value||c.st==$('mst').value));
  const o=$('sort').value,nm=(a,b)=>a.n.localeCompare(b.n),len=d=>(a,b)=>(!a.y)-(!b.y)||d*((a.y||0)-(b.y||0))||nm(a,b);
  R.sort(o=='nz'?(a,b)=>nm(b,a):o=='d'?(a,b)=>(b.d||'').localeCompare(a.d||'')||nm(a,b):o=='y'?len(-1):o=='ys'?len(1):nm);
  $('ct').textContent=R.length+(R.length==1?' course':' courses')+(q?', searching all tabs':'');
  $('rows').innerHTML=R.length?R.map(c=>`<li><a data-s="${c.s}" href="course.html?c=${c.s}"><b>${esc(c.n)}</b><span class="num">${[c.p?'Par '+c.p:'',c.y?fmt(c.y)+' yds':''].filter(Boolean).join(', ')}</span><span class="m">${[kind(c),c.d?'published '+day(c.d):''].filter(Boolean).join(', ')}${(c.tags||[]).length?` · <span class="tagl">${esc(c.tags.join(', '))}</span>`:''}</span><span class="num mine">${esc(c.st||'')}</span></a></li>`).join(''):'<li class="empty">No courses match. Clear the search or choose another tab.</li>';
  save()}
 const SK='fcw-list';let saved=null;
 function save(){try{sessionStorage.setItem(SK,JSON.stringify({tabn:T[tab][0],q:$('q').value,sort:$('sort').value,mst:$('mst').value,y:scrollY}))}catch{}}
 try{saved=JSON.parse(sessionStorage.getItem(SK)||'null')}catch{}
 if(saved){tab=Math.max(0,T.findIndex(t=>t[0]===saved.tabn));$('q').value=saved.q||'';$('sort').value=saved.sort||'n';if($('sort').selectedIndex<0)$('sort').value='n';$('mst').value=saved.mst||'';if($('mst').selectedIndex<0)$('mst').value='';
  [...$('tabs').children].forEach((x,i)=>x.setAttribute('aria-selected',i==tab))}
 addEventListener('pagehide',save);
 {const tt=$('totop'),upd=()=>{tt.hidden=scrollY<innerHeight};addEventListener('scroll',upd,{passive:true});upd();
  tt.onclick=()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
 $('tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;tab=+b.dataset.i;[...$('tabs').children].forEach(x=>x.setAttribute('aria-selected',x==b));draw()};
 ['q','sort','mst'].forEach(i=>$(i).oninput=draw);
 draw();if(saved?.y)requestAnimationFrame(()=>scrollTo(0,saved.y))}

// ---- tee marks and scorecard table (copied from the guide) ----
let TGID=0;
const TCOL={black:'#1b1b1b',blue:'#1f5fbf',white:'#ffffff',red:'#d42a20',gold:'#e0a91f',yellow:'#f2d33a',green:'#2f8a3c',silver:'#b8bec4',maroon:'#7a1f2b',orange:'#ef7d1a',gray:'#8a8f94',copper:'#b8733a',bronze:'#9c6b30',purple:'#6d3fa0',cream:'#f3edcf'};
function tlab(cs,name){cs=(cs||[]).filter(x=>TCOL[x]);name=String(name??'');if(!cs.length)return esc(name);const w=cs.join('/'),said=cs.every(x=>new RegExp(`\\b${x}\\b`,'i').test(name)),t=said?name:`${name} (${w})`;
 const g=`tg${++TGID}`,a=TCOL[cs[0]],b=TCOL[cs[1]||cs[0]];
 return `<svg class="tdot" viewBox="0 0 14 22" aria-hidden="true"><title>${esc(t)}</title><defs><linearGradient id="${g}"><stop offset=".5" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/></linearGradient></defs><path d="M1 1.5H13Q13 5.2 8.7 6.4L8.4 17.6L7 21L5.6 17.6L5.3 6.4Q1 5.2 1 1.5Z" fill="url(#${g})"/></svg><span class="vh">${esc(t)}</span>`}
function sclink(c,cls,txt){return c.sc?`<a${cls?` class="${cls}"`:''} href="files/scorecards/${c.s}.pdf" download="${esc(c.n.replace(/[\\/:*?"<>|]/g,''))} Scorecard.pdf">${txt}</a>`:''}
function scorecard(c){if(!c.holes.length)return '<p>No holes in this course file yet.</p>';
 const H=c.holes,nine=H.length<=9,part=(a,b,f)=>H.slice(a,b).reduce((s,h)=>s+(f(h)||0),0);
 const cols=[...H.slice(0,9).map(h=>({h})),...(nine?[]:[{t:'Out',a:0,b:9}]),...H.slice(9).map(h=>({h})),...(nine?[{t:'Total',a:0,b:H.length}]:[{t:'In',a:9,b:18},{t:'Total',a:0,b:18}])];
 const row=(l,f,sum,lab)=>`<tr><td>${lab??esc(l)}</td>${cols.map(x=>x.h?`<td>${f(x.h)??''}</td>`:`<td class="tot">${sum?part(x.a,x.b,f)||'':''}</td>`).join('')}</tr>`;
 return `<div class="sw"><table><thead><tr><th scope="col">Hole</th>${cols.map(x=>`<th scope="col">${x.h?x.h[0]:x.t}</th>`).join('')}</tr></thead><tbody>${c.tees.map((t,i)=>[t,i]).reverse().map(([t,i])=>row(t,h=>h[3][i],1,tlab(c.tc&&c.tc[i],t))).join('')}${row('Par',h=>h[1],1)}</tbody></table></div>`}

// ---- the Game tab, its CSV and the printed settings block (copied from the guide, Nov 30 2026 layout) ----
const GL=['Fairway Texture','Fairway Mow Width','Fairway Mow Intensity','Light Rough Texture','Heavy Rough Texture','Green Texture','Green Mow Width','Green Mow Intensity','Green Flag','Bunker Texture','Terrain Water','Terrain Hills','Terrain Trees','Terrain Plants','Terrain Grass','Terrain Rocks','Tee Marker',
 'Bunker Mask','Bunker High-Res Stamping','Bunker Base Depth','Bunker Lip Depth','Bunker Lip Start','Bunker Lip Steepness','Bunker Default Pot','Backdrop'];
const GOPT={'Bunker Mask':['Off','Brush Only','Spline Only','Brush & Spline'],'Bunker High-Res Stamping':['On','Off'],'Bunker Default Pot':['On','Off']};
const GLAB={'Bunker Mask':'Mask Fairways & Greens','Bunker High-Res Stamping':'High-Res Stamping','Bunker Base Depth':'Base Depth (in)','Bunker Lip Depth':'Lip Depth (in)','Bunker Lip Start':'Lip Start','Bunker Lip Steepness':'Lip Steepness','Bunker Default Pot':'Default Pot Bunker'};
const GCOL=[2,3,4,6,8,10,11,12,13,14,16,17,18,19,20,21,23,25,26,27,28,29,30,31,32],THEMES=['Desert','Boreal','Tropical','Countryside','Harvest','Winter','Delta','Rustic','Swiss','Steppe','Autumn','Highlands','Temperate','Fjordlands'];
const GS=[['Theme','th',/^(Theme|Backdrop)$/],['Fairway','fw',/^Fairway /],['Green','gr',/^Green /],['Rough','ro',/ Rough /],['Tee','tm',/^Tee /],['Bunker','bu',/^Bunker /],['Terrain','te',/^Terrain /]];
const gstore={get(){try{return JSON.parse(localStorage.getItem('fcw-game')||'{}')}catch{return {}}},set(v){try{localStorage.setItem('fcw-game',JSON.stringify(v))}catch{}}};
const gbase=c=>{const g=c.gm||{};return Object.assign(Object.fromEntries(g.set||[]),{Theme:g.theme??''})};
function gcsv(list){const q=x=>/[",\r\n]/.test(x)?`"${x.replace(/"/g,'""')}"`:x,row=(n,v)=>{const r=Array(33).fill('');r[0]=n;GL.forEach((k,i)=>r[GCOL[i]]=v(k));r[22]=v('Theme');return r};
 return [row('Course Name',k=>k.replace('Terrain Water','Terrain Water Level')),...list.map(([n,v])=>row(n,v))].map(r=>r.map(x=>q(String(x??''))).join(',')).join('\r\n')+'\r\n'}
function game(c){const g=c.gm||{},base=gbase(c),mine=gstore.get()[c.s]||{},val=k=>String(k in mine?mine[k]:base[k]??'');
 const pub=g.pub=='you'?'Published in 2K25':'Not published yet';
 const lab=l=>GLAB[l]||l.replace(/^(Fairway|Green) Mow/,'Mow').replace('Terrain Water','Water Level').replace(/^(Terrain|Green|Tee) (?!Texture)/,'');
 const field=k=>{const id='g-'+k.replace(/ /g,'-').toLowerCase();return `<div><label for="${id}">${esc(lab(k))}</label>${k=='Theme'?`<select id="${id}" data-k="Theme"><option value="">Not set</option>${(!val(k)||THEMES.includes(val(k))?THEMES:[val(k),...THEMES]).map(t=>`<option${t==val(k)?' selected':''}>${esc(t)}</option>`).join('')}</select>`
  :GOPT[k]?`<select id="${id}" data-k="${esc(k)}"><option value="">Not set</option>${(!val(k)||GOPT[k].includes(val(k))?GOPT[k]:[val(k),...GOPT[k]]).map(t=>`<option${t==val(k)?' selected':''}>${esc(t)}</option>`).join('')}</select>`
  :/Depth$/.test(k)?`<input id="${id}" data-k="${esc(k)}" type="number" inputmode="decimal" min="0" max="100" step="0.1" value="${esc(val(k))}">`
  :`<input id="${id}" data-k="${esc(k)}" type="number" inputmode="numeric" min="${k=='Backdrop'?1:0}" max="${k=='Backdrop'?6:100}" step="1" value="${esc(val(k))}">`}</div>`};
 const panel=([t,k,re])=>`<section class="gp ${k}"><h3>${t}</h3>${['Theme',...GL].filter(l=>re.test(l)).map(field).join('')}</section>`;
 const col=ks=>GS.filter(s=>ks.includes(s[1])).map(panel).join('');
 return `<div class="gh"><h2>PGA Tour 2K25</h2><span>${pub}</span></div>
 <div class="gt"><button type="button" class="btn" id="gdl">Download Game Setting (CSV)</button><button type="button" class="btn" id="grs" hidden>Undo my edits</button><span id="gst" role="status"></span></div>
 <div class="gc"><div>${col(['th','fw','gr','ro','tm'])}</div><div>${col(['bu','te'])}</div></div>
 <p class="gn">${g.set&&g.set.length?'Settings from the 2K25 course designer. Textures are the slot numbers in each picker.':'No 2K25 settings recorded yet. Type yours in.'} Changes save in this browser only. The CSV row lines up with your Details 25 sheet, so it pastes straight in.</p>`}
const GPRINT=[['Theme',[['','Theme'],['Backdrop','Backdrop']]],['Fairway',[['Texture','Fairway Texture'],['Mow width','Fairway Mow Width'],['Mow intensity','Fairway Mow Intensity']]],
 ['Green',[['Texture','Green Texture'],['Mow width','Green Mow Width'],['Mow intensity','Green Mow Intensity'],['Flag','Green Flag']]],['Rough',[['Light texture','Light Rough Texture'],['Heavy texture','Heavy Rough Texture']]],
 ['Bunker',[['Texture','Bunker Texture'],['Mask fairways & greens','Bunker Mask'],['High-res stamping','Bunker High-Res Stamping'],['Base depth (in)','Bunker Base Depth'],['Lip depth (in)','Bunker Lip Depth'],['Lip start','Bunker Lip Start'],['Lip steepness','Bunker Lip Steepness'],['Default pot bunker','Bunker Default Pot']]],['Tee',[['Marker','Tee Marker']]],['Terrain',[['Water level','Terrain Water'],['Hills','Terrain Hills'],['Trees','Terrain Trees'],['Plants','Terrain Plants'],['Grass','Terrain Grass'],['Rocks','Terrain Rocks']]]];
function gprint(c){const base=gbase(c),mine=gstore.get()[c.s]||{};let ed=false;
 const v=k=>{const x=String((k in mine?mine[k]:base[k])??'').trim();if(!x)return '<span class="blank"></span>';if(k in mine)ed=true;return esc(x)+(k in mine?'<sup>✱</sup>':'')};
 const rows=GPRINT.map(([t,fs])=>`<dt>${t}</dt><dd>${fs.map(([l,k])=>`<span>${l?esc(l)+' ':''}<b>${v(k)}</b></span>`).join('')}</dd>`).join('');
 return `<h2>PGA Tour 2K25 settings</h2><p class="pgpub">${c.gm?.pub=='you'?'Published in 2K25':'Not published yet'}</p><dl class="pg">${rows}</dl>${ed?'<p class="pgnote">✱ changed in this browser, not yet in your workbook</p>':''}`}
function gwire(c){const base=gbase(c),box=$('vg');
 function mark(){const m=gstore.get()[c.s]||{},n=Object.keys(m).length;box.querySelectorAll('[data-k]').forEach(i=>i.classList.toggle('ed',i.dataset.k in m));$('grs').hidden=!n;$('gst').textContent=n?`${n} ${n==1?'change':'changes'} saved in this browser`:''}
 box.oninput=e=>{const k=e.target.dataset.k;if(!k)return;const all=gstore.get(),m=all[c.s]||{},v=e.target.value.trim();
  if(v===String(base[k]??''))delete m[k];else m[k]=v;if(Object.keys(m).length)all[c.s]=m;else delete all[c.s];gstore.set(all);mark();$('pgame').innerHTML=gprint(c)};
 $('grs').onclick=()=>{if(!confirm('Put this course back to the saved 2K25 settings? Your changes here will be removed.'))return;const all=gstore.get();delete all[c.s];gstore.set(all);box.querySelectorAll('[data-k]').forEach(i=>i.value=String(base[i.dataset.k]??''));mark();$('pgame').innerHTML=gprint(c)};
 $('gdl').onclick=()=>fileout(`${c.s}-2k25-settings.csv`,gcsv([[c.n,k=>box.querySelector(`[data-k="${k}"]`).value.trim()]]),'text/csv');
 mark()}

// ---- full-screen picture viewer (copied from the guide's bigpic; Nov 30 2026: arrows step through a course's photos,
// as do the keyboard's left and right arrows) ----
function bigpic(src,alt,back,list,at){let v=$('bpz');
 if(!v){v=document.createElement('div');v.id='bpz';v.className='bpz';v.setAttribute('role','dialog');v.setAttribute('aria-modal','true');
  v.innerHTML='<button type="button" class="bpzx" aria-label="Close the picture">×</button><button type="button" class="bpzn prev" aria-label="Previous picture">‹</button><button type="button" class="bpzn next" aria-label="Next picture">›</button><div class="bpzs"><img alt=""></div><p class="bpzh">Click or tap to zoom · × or Back to close</p>';
  const step=d=>{const L=v._list;if(!L||L.length<2)return;v._i=(v._i+d+L.length)%L.length;const im=v.querySelector('img');v.classList.remove('big');im.src=L[v._i][0];im.alt=L[v._i][1]};
  v.querySelector('.prev').onclick=()=>step(-1);v.querySelector('.next').onclick=()=>step(1);
  addEventListener('keydown',e=>{if(v.hidden)return;if(e.key=='ArrowLeft')step(-1);if(e.key=='ArrowRight')step(1)});
  document.body.appendChild(v);
  const im=v.querySelector('img'),sc=v.querySelector('.bpzs'),hint=v.querySelector('.bpzh');
  const say=()=>hint.textContent=v.classList.contains('big')?'Drag to move · click to zoom out · × or Back to close':'Click or tap to zoom · × or Back to close';
  let drag=null,moved=false;im.draggable=false;
  im.onpointerdown=e=>{if(e.pointerType!='mouse'||e.button!==0||!v.classList.contains('big'))return;
   drag={x:e.clientX,y:e.clientY,l:sc.scrollLeft,t:sc.scrollTop};moved=false;im.setPointerCapture(e.pointerId);v.classList.add('grab');e.preventDefault()};
  im.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>5)moved=true;sc.scrollLeft=drag.l-dx;sc.scrollTop=drag.t-dy};
  im.onpointerup=im.onpointercancel=()=>{drag=null;v.classList.remove('grab')};
  im.onclick=e=>{if(moved){moved=false;return}const r=im.getBoundingClientRect(),fx=(e.clientX-r.left)/r.width,fy=(e.clientY-r.top)/r.height;
   v.classList.toggle('big');say();if(v.classList.contains('big'))requestAnimationFrame(()=>{sc.scrollLeft=fx*im.offsetWidth-sc.clientWidth/2;sc.scrollTop=fy*im.offsetHeight-sc.clientHeight/2})};
  v.querySelector('.bpzx').onclick=()=>history.state&&history.state.bpz?history.back():shut();
  addEventListener('popstate',()=>{if(!v.hidden)shut()});
  addEventListener('keydown',e=>{if(e.key=='Escape'&&!v.hidden)v.querySelector('.bpzx').click()});
  function shut(){v.hidden=true;v.classList.remove('big');say();document.body.classList.remove('bpzon');v._back&&v._back.focus()}}
 const im=v.querySelector('img');im.src=src;im.alt=alt||'';v.setAttribute('aria-label',alt||'Picture');v._back=back;
 v._list=list||null;v._i=at||0;v.querySelectorAll('.bpzn').forEach(b=>b.hidden=!list||list.length<2);
 v.hidden=false;document.body.classList.add('bpzon');history.pushState({bpz:1},'');v.querySelector('.bpzx').focus()}

// ---- course page ----
async function kit(){
 const slug=new URLSearchParams(location.search).get('c'),K=$('kit');
 if(!slug||!/^[a-z0-9-]+$/.test(slug)){K.innerHTML='<p>Choose a course from the <a href="index.html">course list</a>.</p>';return}
 let c;try{c=await fetch(`data/c/${slug}.json`).then(r=>{if(!r.ok)throw 0;return r.json()})}catch{K.innerHTML='<p>That course was not found. Go back to the <a href="index.html">course list</a>.</p>';return}
 document.title=c.n+' · Fantasy Course Workshop';
 const PC=!matchMedia('(hover:none)').matches;
 const pic=c.bp?`<a class="pic" id="pba" href="img/builds/${c.s}.jpg"><img id="pbi" src="img/builds/${c.s}.jpg" width="${c.bp.w[0]}" height="${c.bp.w[1]}" alt="Top-down picture of the PGA Tour 2K25 build of ${esc(c.n)}"></a>`:'<div class="none">No picture of this build yet.</div>';
 const card=c.sc?`<a class="pic" id="psa" href="img/scorecards/${c.s}.jpg"><img id="psi" src="img/scorecards/${c.s}.jpg" alt="Printable scorecard of ${esc(c.n)}" loading="lazy"></a>`:'<div class="none">No printable scorecard yet.</div>';
 // his in-game snapshots (Course Pictures\<name>\, fantasy_build.py), cover first; tap one for the full-screen viewer
 const PH=(c.ph||[]).map((p,i)=>[`img/photos/${c.s}/${p.f}`,`${c.n}: in-game picture ${i+1} of ${c.ph.length}`,p]);
 const photos=PH.length?`<div class="phg">${PH.map(([src,alt,p],i)=>`<a class="pic" href="${src}" data-i="${i}"><img src="${src}" width="${p.w[0]}" height="${p.w[1]}" alt="${esc(alt)}" loading="lazy"></a>`).join('')}</div>`:'';
 // a course built on his PS5 (pf): no course file a PC can read, so photos and game settings only; it opens on Photos
 const nofile=!c.bp&&!c.sc&&!c.holes.length,first=nofile&&PH.length?'p':'b';
 const about=[['Status',esc(c.st)],['Built on',c.pf?esc(c.pf):''],['Published',day(c.d)],['Holes',c.h&&`${c.h}, par ${c.p}`],['Length',c.y&&`${fmt(c.y)} yards from the ${esc(c.tees[0]||'back')} tees`],['Tees',c.tees.map((t,i)=>tlab(c.tc[i],t)+' '+esc(t)).reverse().join(' ')],['Designer in 2K25',esc(c.au)],['Name in 2K25',c.gn!=c.n?esc(c.gn):''],['Tags',(c.tags||[]).map(t=>`<span class="tagc">${esc(t)}</span>`).join('')]].filter(x=>x[1]);
 K.innerHTML=`<a class="back" href="index.html">← Back to courses</a><p class="crumb"><a href="index.html">All courses</a> / ${kind(c)}</p><h1>${esc(c.n)}</h1>
 <p class="sum">${c.pf&&!c.h?`Built in PGA Tour 2K25 on ${esc(c.pf)}. Its course file stays on the console, so there's no course picture, hole list or scorecard here yet: just pictures from the game and its designer settings.`:`${[kind(c),c.p?'par '+c.p:'',c.y?fmt(c.y)+' yards':''].filter(Boolean).join(', ')}${c.au?`. Designed in PGA Tour 2K25 by ${esc(c.au)}`:''}.`}</p>
 <div class="acts"><button class="btn go" onclick="print()">Print build sheet</button>${PC?sclink(c,'btn','Download scorecard'):''}</div>
 <div class="lead"><figure class="view"><div class="vt">${nofile&&PH.length?'':`<button aria-pressed="${first=='b'}" data-v="b">Your 2K25 build</button>`}${PH.length?`<button aria-pressed="${first=='p'}" data-v="p">Photos</button>`:''}${nofile?'':'<button aria-pressed="false" data-v="s">Scorecard</button>'}<button aria-pressed="false" data-v="g">Game</button></div>
 <div id="vb"${first=='b'?'':' hidden'}>${pic}</div><div id="vp"${first=='p'?'':' hidden'}>${photos}</div><div id="vs" hidden>${card}</div><div id="vg" hidden role="region" aria-label="PGA Tour 2K25 settings for ${esc(c.n)}">${game(c)}</div>
 <figcaption id="vc">${c.bp?`Built in PGA Tour 2K25 · <b>${esc(c.bp.n)}</b>${c.d?' · '+day(c.d):''}. Tap the picture to open it full size.`:''}</figcaption></figure>
 <aside class="rail"><h2>About this course</h2><ul class="about">${about.map(([k,v])=>`<li><b>${k}</b>${v}</li>`).join('')}</ul>
 ${c.notes?`<h2>Notes</h2><p class="desc">${esc(c.notes)}</p>`:''}</aside></div>
 <section class="printonly pgame" id="pgame">${gprint(c)}</section><section class="printonly pnotes"><h2>Notes:</h2><div class="pnl"></div></section>
 ${c.desc?`<section class="sec"><h2>The course</h2><p class="desc">${esc(c.desc)}</p></section>`:''}
 ${nofile?'':`<section class="sec" id="card"><h2>Scorecard</h2><p class="muted">Yardages from the game's own card. ${sclink(c,'','Download the printable scorecard (PDF)')}</p>${scorecard(c)}</section>`}`;
 const caps={b:c.bp?$('vc').innerHTML:'',p:PH.length?`${PH.length} pictures from the game. Tap one to open it full size, then use the arrows to step through them.`:'',s:c.sc?'Printable scorecard, 11 by 5.5 inches. Tap it to open it full size.':'',g:''};
 $('vc').innerHTML=caps[first];$('vc').hidden=!caps[first];
 K.querySelector('.vt').onclick=e=>{const b=e.target.closest('button');if(!b)return;K.querySelectorAll('.vt button').forEach(x=>x.setAttribute('aria-pressed',x==b));
  $('vb').hidden=b.dataset.v!='b';$('vp').hidden=b.dataset.v!='p';$('vs').hidden=b.dataset.v!='s';$('vg').hidden=b.dataset.v!='g';$('vc').innerHTML=caps[b.dataset.v];$('vc').hidden=!caps[b.dataset.v]};
 $('vp').onclick=e=>{const a=e.target.closest('a[data-i]');if(!a)return;e.preventDefault();const i=+a.dataset.i;bigpic(PH[i][0],PH[i][1],a,PH,i)};
 for(const [a,i] of [['pba','pbi'],['psa','psi']])if($(a))$(a).onclick=e=>{e.preventDefault();bigpic($(i).getAttribute('src'),$(i).alt,$(a))};
 gwire(c)}
