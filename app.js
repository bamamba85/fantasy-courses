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
 const T=[['Everything',c=>true],['18 holes',c=>c.h>=18],['9 holes',c=>c.h==9]];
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

// ---- the Game tab, its CSV and the printed settings block ----
// Copied again from the guide's app.js on Dec 8 2026 (owner: "all the changes we did to the game tab on the ok guide"):
// every game menu setting in each menu's order (GPO), Lighting with the 12:00 PM check, Paths (slots + Street ... Sidewalk
// + Other), n/a for the game-generator sizes, Mask "Both", and Read course / Link Courses folder. Left out: Alignment (LIDAR
// builds only; owner: "do not need lidar alignment"). Align E/W and N/S stay in GL only so the CSV columns match the guide's.
// Tee Shape is a normal box here (the guide shows n/a: fantasy courses may use it).
const GCOND=[['Fairway Firmness','fairwayFirmness'],['Green Firmness','greenFirmness'],
 ['Light Rough Firmness','roughFirmness'],['Light Rough Roll','roughSpeed'],['Heavy Rough Firmness','heavyRoughFirmness'],['Heavy Rough Roll','heavyRoughSpeed'],
 ['Bunker Firmness','bunkerFirmness'],['Bunker Roll','bunkerSpeed'],['Terrain Firmness','terrainFirmness']];
const GSIZE=[['Tee Box Size','teeRadius'],['Fairway Width','fairwayRadius'],['Light Rough Width','roughRadius'],['Heavy Rough Width','heavyRoughRadius'],['Green Size','greenRadius']];
const TSETS=[1,2,3,4,5].map(i=>'Tee Set '+i);
const GTYPE=['Fairway Start','Fairway Edge','Green Slope','Green Speed','Green Fringe Width','Tee Shape'];
const GL=['Fairway Texture','Fairway Mow Width','Fairway Mow Intensity','Light Rough Texture','Heavy Rough Texture','Green Texture','Green Mow Width','Green Mow Intensity','Green Flag','Bunker Texture','Terrain Water','Terrain Hills','Terrain Trees','Terrain Plants','Terrain Grass','Terrain Rocks','Tee Marker',
 'Bunker Mask','Bunker High-Res Stamping','Bunker Base Depth','Bunker Lip Depth','Bunker Lip Start','Bunker Lip Steepness','Bunker Default Pot','Backdrop','Align E/W','Align N/S',
 'Tee Marker Width','Light Time','Light Orientation',...GCOND.map(x=>x[0]),...GSIZE.map(x=>x[0]),'Fairway End','Green Bunkers','Tee Texture',...GTYPE,...TSETS,
 ...[1,2,3,4,5].map(i=>'Path Slot '+i),...['Street','Road','Parking Lot','Cart Path','Sidewalk'].flatMap(k=>['Width','Edge','Slot','Edge Slot'].map(p=>`Path ${k} ${p}`)),
 'Light Inclination','Path Driveway Width','Path Driveway Edge','Path Driveway Slot','Path Driveway Edge Slot','Path Other','Fairway Roll','Green Fringe Texture',...[1,2,3,4].map(i=>`Terrain Ground ${i} Texture`),...[1,2,3,4,5].map(i=>'Path Blend '+i)];
const pother=t=>{const a=t?String(t).split('; '):[],rest=a.slice(5),lab=rest.length?`+${rest.length} more`:'path rules';
 const btn=`<button type="button" class="pmore" aria-expanded="false" onclick="const o=this.getAttribute('aria-expanded')!='true';this.closest('.gpx').querySelectorAll('[data-more]').forEach(e=>e.hidden=!o);this.setAttribute('aria-expanded',o);this.textContent=o?'show less':'${lab}'">${lab}</button>`;
 return `<p class="pother">${a.length?`<b>Other</b> (not counted): ${esc(a.slice(0,5).join('; '))}`:''}${rest.length?`<span data-more hidden>; ${esc(rest.join('; '))}</span>`:''} ${btn}</p>`};
const PKINDS=[['Street','Street'],['Road','Road'],['Driveway','Driveway'],['Parking Lot','Parking'],['Cart Path','Cart path'],['Sidewalk','Sidewalk']],CIRC=['','①','②','③','④','⑤'];
const GTCOL={Green:'#1F5C46',Black:'#2B2B2B',Blue:'#1736A8',White:'#DDDFE0',Red:'#A3142B',Gold:'#C2A93A'};
const GOPT={...Object.fromEntries(TSETS.map(k=>[k,Object.keys(GTCOL)])),'Bunker Mask':['Off','Brush Only','Spline Only','Both'],'Bunker High-Res Stamping':['On','Off'],'Bunker Default Pot':['On','Off'],'Tee Marker Width':['Very Narrow','Narrow','Standard','Wide']};
const GLAB={'Tee Marker Width':'Marker Width','Tee Marker':'Markers','Tee Box Size':'Box Size','Tee Shape':'Shape','Tee Texture':'Texture (= Green)',...Object.fromEntries(TSETS.map(k=>[k,k])),'Light Time':'Time of Day','Light Orientation':'Orientation','Light Inclination':'Inclination',
 'Fairway Width':'Width','Fairway Texture':'Texture','Fairway Firmness':'Firmness','Fairway Roll':'Roll','Fairway Start':'Start','Fairway End':'End','Fairway Edge':'Edge',
 'Green Size':'Size','Green Slope':'Slope','Green Texture':'Texture','Green Firmness':'Firmness','Green Speed':'Speed (stimp)','Green Fringe Width':'Fringe Width','Green Fringe Texture':'Fringe Texture','Green Flag':'Flag Texture',
 'Light Rough Width':'Light Width','Light Rough Texture':'Light Texture','Light Rough Firmness':'Light Firmness','Light Rough Roll':'Light Roll',
 'Heavy Rough Width':'Heavy Width','Heavy Rough Texture':'Heavy Texture','Heavy Rough Firmness':'Heavy Firmness','Heavy Rough Roll':'Heavy Roll',
 'Bunker Texture':'Texture','Bunker Firmness':'Firmness','Bunker Roll':'Roll','Terrain Firmness':'Firmness',
 ...Object.fromEntries([1,2,3,4,5].map(i=>['Path Slot '+i,'Slot '+CIRC[i]])),'Bunker Mask':'Mask Fairways & Greens','Bunker High-Res Stamping':'High-Res Stamping','Bunker Base Depth':'Base Depth (in)','Bunker Lip Depth':'Lip Depth (in)','Bunker Lip Start':'Lip Start','Bunker Lip Steepness':'Lip Steepness','Bunker Default Pot':'Default Pot Bunker'};
const GCOL=[2,3,4,6,8,10,11,12,13,14,16,17,18,19,20,21,23,25,26,27,28,29,30,31,32,33,34,...Array.from({length:GL.length-27},(_,i)=>37+i)],THEMES=['Desert','Boreal','Tropical','Countryside','Harvest','Winter','Delta','Rustic','Swiss','Steppe','Autumn','Highlands','Temperate','Fjordlands'];
// panels as on the guide (left Theme, Fairway, Green, Tee; right Rough, Bunker, Terrain, Lighting, Paths)
const GS=[['Theme','th',/^(Theme|Backdrop)$/],['Fairway','fw',/^Fairway /],['Green','gr',/^Green /],['Rough','ro',/ Rough /],['Tee','tm',/^Tee /],['Bunker','bu',/^Bunker /],['Terrain','te',/^Terrain /],
 ['Lighting','li',/^Light (Time|Orientation|Inclination)$/],['Paths','pa',/^Path Slot /]];
const GPO={fw:['Fairway Width','Fairway Texture','Fairway Mow Width','Fairway Mow Intensity','Fairway Firmness','Fairway Roll','Fairway Start','Fairway End','Fairway Edge'],
 gr:['Green Size','Green Slope','Green Texture','Green Fringe Texture','Green Mow Width','Green Mow Intensity','Green Firmness','Green Speed','Green Fringe Width','Green Bunkers','Green Flag'],
 ro:['Light Rough Width','Light Rough Texture','Light Rough Firmness','Light Rough Roll','Heavy Rough Width','Heavy Rough Texture','Heavy Rough Firmness','Heavy Rough Roll'],
 bu:['Bunker Texture','Bunker Firmness','Bunker Roll','Bunker Mask','Bunker High-Res Stamping','Bunker Base Depth','Bunker Lip Depth','Bunker Lip Start','Bunker Lip Steepness','Bunker Default Pot'],
 tm:['Tee Box Size','Tee Shape','Tee Texture','Tee Marker Width','Tee Marker',...TSETS]};
const gfields=([,k,re])=>GPO[k]||['Theme',...GL].filter(l=>re.test(l)&&l!='Terrain Firmness');
const glab=l=>GLAB[l]||l.replace(/^(Fairway|Green) Mow/,'Mow').replace('Terrain Water','Water Level').replace(/^(Terrain|Green|Tee) (?!Texture)/,'');
// the game-generator sizes: n/a unless the file or his sheet has a value
const GNA=GSIZE.map(x=>x[0]);
const GDEF={'Green Fringe Width':'50','Bunker Default Pot':'Off'};
const gbase=c=>{const g=c.gm||{},s=Object.fromEntries(g.set||[]);for(const k in GDEF)if(s[k]==null||s[k]==='')s[k]=GDEF[k];if(s['Green Texture']!=null&&s['Green Texture']!=='')s['Tee Texture']=s['Green Texture'];/* one setting in the game (owner's test Dec 8 2026) */return Object.assign(s,{Theme:g.theme??''},Object.fromEntries(GNA.filter(k=>k in s&&!(+s[k]>0)).map(k=>[k,''])))};
const fday=s=>{if(!s)return'';const d=new Date(String(s).replace(' ','T'));return isNaN(d)?String(s):d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})};
// one CSV laid out like Details 25 and the guide's (columns AH-AK alignment: blank here)
function gcsv(list){const q=x=>/[",\r\n]/.test(x)?`"${x.replace(/"/g,'""')}"`:x,row=(n,v,h)=>{const r=Array(Math.max(...GCOL)+1).fill('');r[0]=n;GL.forEach((k,i)=>r[GCOL[i]]=v(k));r[22]=v('Theme');r[35]=h?'Align Checked':'';r[36]=h?'Align Bunkers':'';return r};
 return [row('Course Name',k=>k.replace('Terrain Water','Terrain Water Level'),1),...list.map(([n,v])=>row(n,v))].map(r=>r.map(x=>q(String(x??''))).join(',')).join('\r\n')+'\r\n'}
// What uses the meter (owner, Dec 27 2026: costs in every app): c.mt = Build Kit\meter.py short(): what he placed, priced by the game's own numbers; drawn walls by their posts
const mpct=x=>x>=10?x.toFixed(1)+'%':x>=.1?x.toFixed(2)+'%':x>0?'under 0.1%':'0%',mwhole=m=>`about ${Math.min(100,Math.round(m.t))}%`;
function meterBox(c){const m=c.mt;if(!m||!m.k.length)return '';const mx=Math.max(...m.k.map(r=>r[2]),.01);
 return `<section class="gp mt"><h3>What uses the meter</h3><p class="mtp"><b>${mpct(m.p)}</b> of the Objects meter is things you placed. With the ground and the course shapes, ${mwhole(m)}.</p>
 <table class="mtt"><tbody>${m.k.map(([k,n,p])=>`<tr><th scope="row">${esc(k)}</th><td>${n?n.toLocaleString():''}${k=='Walls and fences'&&m.l.length?(n?' + lines':'lines'):''}</td><td class="mb"><i style="width:${p/mx*100}%"></i></td><td>${mpct(p)}</td></tr>`).join('')}</tbody></table>
 ${m.l.length?`<h4>Walls and fences drawn as lines</h4><table class="mtt"><tbody>${m.l.map(([n,y,q,p])=>`<tr><th scope="row">${esc(n)}</th><td>${y.toLocaleString()} yd</td><td class="mq">${q.toLocaleString()} posts</td><td>${mpct(p)}</td></tr>`).join('')}</tbody></table>`:''}
 <p class="pnote">Counted from ${esc(m.f[0])} (saved ${fday(m.f[1])}). Prices are the game's own; a drawn wall costs only its posts, and pickets count one by one. The ground is a rough estimate (up to 7 points off your meter so far), so the meter in the game has the last word.${m.a?` ${m.a} fill area${m.a==1?' is':'s are'} not priced: the file doesn't say how many plants stand in ${m.a==1?'it':'them'}.`:''}${m.n?` ${m.n.toLocaleString()} copies have no price in the game.`:''}</p></section>`}
// Read only since Dec 27 2026: the course file is the truth. Except (owner, Dec 29 2026) builds on a console: no course file here, so those (gm.typed)
// are typed in again. Typed values live in this browser under 'fcw-game'; courses with a file ignore what's there but never delete it.
const gstore={get(){try{return JSON.parse(localStorage.getItem('fcw-game')||'{}')||{}}catch{return {}}},set(v){try{localStorage.setItem('fcw-game',JSON.stringify(v));return true}catch{return false}}};
const gopen=c=>!!c.gm?.typed,gmine=c=>gopen(c)?gstore.get()[c.s]||{}:{};
// pictures of textures, flags, tee markers, themes and backdrops (data/game_pics.json, build_site.py gamepics(); owner, Dec 27 2026): every one the
// game has, hidden ones too, so whatever the Course Editor puts in a course shows. 0 / Theme = the theme's own texture.
const GPB=location.hostname=='127.0.0.1'&&location.pathname.startsWith('/fantasy-courses/')?'/':/github\.io$/.test(location.hostname)?'../oklahoma-course-workshop/':'https://bamamba85.github.io/oklahoma-course-workshop/',GPX={};
const gpicload=()=>GPX.p??=fetch(GPB+'data/game_pics.json').then(r=>r.ok?r.json():null).catch(()=>null).then(j=>GPX.j=j);
const gpic=(k,v,th)=>{const j=GPX.j;v=String(v??'').trim();if(!j||!v)return null;const t=j.t[th]||{};if(k=='Tee Texture')k='Green Texture';if(k=='Backdrop')return t.Backdrop?.[v]||null;
 if(v=='Theme'||(v=='0'&&/ Texture$/.test(k)))return t[k]?[...t[k],1]:null;return j.k[k.replace(/^Path Slot \d$/,'Path Slot')]?.[v]||j.a[v]||(GPX.m??=Object.fromEntries(Object.values(j.a).map(p=>[p[1],p])))[v]||null};
function game(c){gprune(c);const g=c.gm||{},base=gbase(c),mine=gmine(c),open=gopen(c),val=k=>String(k in mine?mine[k]:base[k]??'');
 const pub=g.pub=='you'?'Published in 2K25':'Not published yet';
 const lab=glab;
 const field=k=>{const id='g-'+k.replace(/ /g,'-').toLowerCase();return `<div${isdf(c,k,mine)?' class="df"':''}><label for="${id}">${esc(lab(k))}</label>${k=='Theme'?`<select id="${id}" data-k="Theme"><option value="">Not set</option>${(!val(k)||THEMES.includes(val(k))?THEMES:[val(k),...THEMES]).map(t=>`<option${t==val(k)?' selected':''}>${esc(t)}</option>`).join('')}</select>`
  :(val(k)&&/ Texture$|^Green Flag$|^Tee Marker$/.test(k)&&isNaN(val(k)))||/Fringe Texture$|^Terrain Ground/.test(k)?`<input id="${id}" data-k="${esc(k)}" type="text" title="${esc(val(k))}" value="${esc(val(k))}">`  /* a hidden texture, flag or marker: its name */
  :GOPT[k]?`${TSETS.includes(k)?`<i class="tsw" style="background:${GTCOL[val(k)]||'transparent'}" aria-hidden="true"></i>`:''}<select id="${id}" data-k="${esc(k)}"><option value="">Not set</option>${(!val(k)||GOPT[k].includes(val(k))?GOPT[k]:[val(k),...GOPT[k]]).map(t=>`<option${t==val(k)?' selected':''}>${esc(t)}</option>`).join('')}</select>`
  :/Depth$/.test(k)?`<input id="${id}" data-k="${esc(k)}" type="number" inputmode="decimal" min="0" max="100" step="0.1" value="${esc(val(k))}">`
  :/^(Light Time|Path Slot |Green Speed$|Tee (Shape|Color)$)/.test(k)?`<input id="${id}" data-k="${esc(k)}" type="text"${k=='Tee Shape'?' placeholder="n/a"':''}${/^Path Slot/.test(k)?` data-b="${esc(val(k.replace('Slot','Blend')))}"`:''} value="${esc(val(k))}">`
  :GSIZE.some(x=>x[0]==k)?`<input id="${id}" data-k="${esc(k)}" type="number" inputmode="decimal" min="0" max="200" step="0.1" placeholder="n/a" value="${esc(val(k))}">`
  :k=='Light Orientation'?`<input id="${id}" data-k="${esc(k)}" type="number" inputmode="decimal" min="-360" max="360" step="0.1" value="${esc(val(k))}">`
  :k=='Light Inclination'?`<input id="${id}" data-k="${esc(k)}" type="number" inputmode="decimal" min="0" max="90" step="0.1" value="${esc(val(k))}">`
  :`<input id="${id}" data-k="${esc(k)}" type="number" inputmode="numeric" min="${k=='Backdrop'?1:0}" max="${k=='Backdrop'?6:100}" step="1" value="${esc(val(k))}">`}${c.gm?.df?.includes(k)?'<span class="dft" title="Never set in the course file, so the game uses its own value">(default)</span>':''}</div>`};
 const PC=!matchMedia('(hover:none)').matches,canDir=PC&&'showDirectoryPicker' in window;
 const sl=(k,edge)=>`<select data-k="${esc(k)}" aria-label="${esc(k.replace(/^Path /,''))}"><option value=""></option>${[1,2,3,4,5].map(i=>`<option value="${i}"${val(k)==i?' selected':''}>${CIRC[i]}</option>`).join('')}${edge?`<option value="None"${val(k)=='None'?' selected':''}>—</option>`:''}</select>`;
 const yd=k=>`<input data-k="${esc(k)}" aria-label="${esc(k.replace(/^Path /,''))} (yd)" type="number" inputmode="decimal" min="0" max="50" step="0.1" value="${esc(val(k))}">`;
 const ptab=k=>k=='li'?'<p class="pchk" id="lchk" role="status"></p>':k!='pa'?'':`<table class="pt"><thead><tr><th></th><th>Width</th><th>Edge</th><th>Slot</th><th>Edge</th></tr></thead><tbody>${PKINDS.map(([n,s])=>`<tr data-p="${n}"><th scope="row">${s}</th><td>${yd(`Path ${n} Width`)}</td><td>${yd(`Path ${n} Edge`)}</td><td>${sl(`Path ${n} Slot`)}</td><td>${sl(`Path ${n} Edge Slot`,1)}</td></tr>`).join('')}</tbody></table>`;
 const panel=s=>{const h=`${gfields(s).map(field).join('')}${ptab(s[1])}`;return `<section class="gp ${s[1]}${open?'':' ro1'}"><h3>${s[0]}</h3>${open?h:h.replace(/<(input|select) /g,'<$1 disabled ')}</section>`};
 const boxes=`<div class="gc" id="gbox" hidden>${GS.map(panel).join('')}</div>`;
 const col=ks=>GS.filter(s=>ks.includes(s[1])).map(panel).join('');
 // a real course built from LIDAR (owner, Dec 16 2026, Moundbuilders): his build from above with the Oklahoma guide's
 // switch to the USGS aerial of the same ground (fantasy_build.py `ba`); tapping the picture opens it full size
 const bp=c.bp,fig=bp&&c.ba?`<figure class="bp"><div class="bpsw" role="group" aria-label="Picture"><button type="button" class="on" aria-pressed="true" data-i="img/builds/${c.s}.jpg">Your 2K25 build</button><button type="button" aria-pressed="false" data-i="img/builds/${c.s}-a.jpg">Real course (USGS aerial)</button></div>
 <a id="gbpa" href="img/builds/${c.s}.jpg"><img id="gbpi" src="img/builds/${c.s}.jpg" width="${bp.w[0]}" height="${bp.w[1]}" alt="Top-down picture of the PGA Tour 2K25 build of ${esc(c.n)}" loading="lazy"></a>
 <figcaption>Built in PGA Tour 2K25 by Bamamba85 · <b>${esc(bp.n)}</b>. Tap the picture to open it full size.</figcaption></figure>`:'';
 return `<div class="gh"><h2>PGA Tour 2K25</h2><span>${pub}</span></div>${fig}
 <div class="gt">${open?'<button type="button" class="btn" id="ged" aria-expanded="false" aria-controls="gbox">Type in settings</button>':''}<button type="button" class="btn" id="gdl">Download Game Setting (CSV)</button>${open?'<button type="button" class="btn" id="gall" hidden>Save all my typed settings</button><span id="gst" role="status"></span>':''}</div>
 <div class="grq" id="grq" role="status" hidden></div>
 <p class="gdisp">${open?'<b>PS5 course.</b> There is no course file on the PC to read, so its settings are typed in here. They are kept in this browser until they are added to the guide.':'<b>Display only.</b> Nothing here changes your course. To change it, use the Course Editor or the game.'}</p>${open?boxes:''}
  <div id="gtl"></div><div class="gpx">${pother(val('Path Other'))}<p class="pchk" id="pchk" role="status"></p><p class="pnote" data-more hidden>Widths in yards. Named by size, whatever the slot: lines 10 yd and wider are streets, 4 to 10 roads (under 60 m with a free end: driveways), 2.5 to 4 cart paths, narrower sidewalks; filled areas are parking, unless a road runs into them (cul-de-sacs). Standard: sidewalk 2.0 / 2.5, cart path 3.0 / 3.3, driveway 6.0 / none (7.0 for house #118, the two-car brick), road 5.0 / 5.5, parking 2.0 / 2.5. Each row shows the most used setting. ① sits on top of everything, ⑤ under everything, so an edge goes in a lower slot than its path.</p></div><div id="gtm"></div>
  ${open?'':boxes}
 <p class="gn">${g.typed?'Typed in by hand: this build is on a console, so there is no course file to read.':g.set&&g.set.length?`Read from the course file <b>${esc(g.src?.[0]||'')}</b>${g.src?` (saved ${fday(g.src[1])})`:''}. Textures are the numbers in each picker (0 = the theme's own); hidden ones show their name.`:'No 2K25 settings recorded yet.'} The CSV row has every value on one line.</p>`}
const GPRINT=[...GS.filter(s=>s[1]!='pa').map(s=>[s[0],gfields(s).map(k=>[k=='Theme'?'':glab(k),k])]),
 ['Slots',[1,2,3,4,5].map(i=>[CIRC[i],'Path Slot '+i])],['Paths',PKINDS.map(([k,s])=>[s,'='+k])]];
const isdf=(c,k,mine)=>!!c.gm?.df?.includes(k)&&!(k in mine);
function gprint(c){const g=c.gm||{},base=gbase(c),mine=gmine(c);let ed=false;
 const raw=k=>String((k in mine?mine[k]:base[k])??'').trim(),cs=x=>CIRC[+x]||(x=='None'?'—':x);
 const v=k=>{if(k[0]=='='){const p=s=>`Path ${k.slice(1)} ${s}`,ks=['Width','Edge','Slot','Edge Slot'].map(p);if(!ks.some(raw))return '<span class="blank"></span>';
   const own=ks.some(q=>q in mine);if(own)ed=true;return esc(`${raw(ks[0])||'?'}/${raw(ks[1])||'–'} ${cs(raw(ks[2]))||'?'}/${cs(raw(ks[3]))||'–'}`)+(own?'<sup>✱</sup>':'')}
  let x=raw(k);const own1=x=='Theme'||(x=='0'&&/ Texture$/.test(k));if(isNaN(x)&&/^Path Slot| Texture$/.test(k))x=gpic(k,x,raw('Theme'))?.[1]||x;const df=own1&&x!='Theme'?'<i class="pdf">(theme)</i>':isdf(c,k,mine)?'<i class="pdf">(default)</i>':'';if(!x)return df||'<span class="blank"></span>';const own=k in mine;if(own)ed=true;return esc(x)+(own?'<sup>✱</sup>':'')+(df&&' '+df)};
 const rows=GPRINT.map(([t,fs])=>`<dt>${t}</dt><dd>${fs.filter(([,k])=>!/^Terrain Ground/.test(k)||(raw(k)&&raw(k)!='Theme')).map(([l,k])=>`<span>${l?esc(l)+' ':''}<b>${v(k)}</b></span>`).join('')}</dd>`).join('');
 return `<h2>PGA Tour 2K25 settings</h2><p class="pgpub">${g.pub=='you'?'Published in 2K25':'Not published yet'}</p><dl class="pg">${rows}</dl>${ed?'<p class="pgnote">✱ changed in this browser, not yet in the guide</p>':''}`}
// a typed value the guide now has too is dropped from this browser, so a later change in the guide shows
function gprune(c){if(!gopen(c))return;const all=gstore.get(),m=all[c.s];if(!m)return;const base=gbase(c);let n=0;
 for(const k in m){const v=String(m[k]).trim(),b=String(base[k]??'');if(v==b||(v!==''&&b!==''&&+v==+b)||(v=='0'&&b==''&&GNA.includes(k))||(k=='Light Time'&&b.startsWith(v+' '))||(k=='Light Time'&&c.s=='solsbury-hills'&&v=='11:00')/* owner, Dec 29 2026: make it 12:00 */||(k=='Tee Shape'&&b=='Page 1, #'+v)){delete m[k];n++}}
 if(n){if(!Object.keys(m).length)delete all[c.s];gstore.set(all)}}
function gwire(c){const base=gbase(c),box=$('vg');
 // the tiles (tiles.js, copied from the guide) are what shows; the old boxes stay hidden and hold the values for the CSV and the checks
 const cur=k=>{const m=gmine(c);return String((k in m?m[k]:base[k])??'').trim()},tiles=()=>{const [a,b]=gametiles(c,cur);$('gtl').innerHTML=a;$('gtm').innerHTML=b};gpicload().then(tiles);
 box.querySelectorAll('.bpsw button').forEach(b=>b.onclick=()=>{box.querySelectorAll('.bpsw button').forEach(x=>{x.classList.toggle('on',x==b);x.setAttribute('aria-pressed',x==b)});$('gbpi').src=$('gbpa').href=b.dataset.i;
  $('gbpi').alt=b.dataset.i.endsWith('-a.jpg')?`USGS aerial photo of ${c.n}, same ground as the build picture`:`Top-down picture of the PGA Tour 2K25 build of ${c.n}`});
 if($('gbpa'))$('gbpa').onclick=e=>{e.preventDefault();bigpic($('gbpi').getAttribute('src'),$('gbpi').alt,$('gbpa'))};
 // Time of Day must be 12:00 PM to publish; an edge (secondary) surface must be in a lower slot than its path
 function pcheck(){const l=$('lchk'),t=box.querySelector('[data-k="Light Time"]');
  if(l)l.textContent=t&&t.value.trim()&&t.value.trim().toUpperCase()!='12:00 PM'?`✗ Not 12:00 PM: set Time of Day to 12:00 before publishing (Publish Check)`:'';
  const o=$('pchk');if(!o)return;const bad=[];
  box.querySelectorAll('tr[data-p]').forEach(tr=>{const n=tr.dataset.p,s=+box.querySelector(`[data-k="Path ${n} Slot"]`).value,e=+box.querySelector(`[data-k="Path ${n} Edge Slot"]`).value,x=s&&e&&e<s;
   tr.classList.toggle('bad',!!x);if(x)bad.push(`${PKINDS.find(p=>p[0]==n)[1]}: edge ${CIRC[e]} is above its path ${CIRC[s]}`)});
  o.textContent=bad.length?'✗ '+bad.join(' · '):''}
 function mark(ok=true){const m=gmine(c),n=Object.keys(m).length;box.querySelectorAll('[data-k]').forEach(i=>{i.classList.toggle('ed',i.dataset.k in m);i.parentNode.classList.toggle('df',isdf(c,i.dataset.k,m))});pcheck();
  if(gopen(c)){$('gall').hidden=!Object.keys(gstore.get()).length;$('gst').textContent=!ok?'NOT SAVED: this browser is out of room':n?`${n} typed ${n==1?'setting':'settings'} kept in this browser, not in the guide yet`:'No unsaved typing in this browser'}
  box.querySelectorAll('.tsw').forEach(s=>{const x=s.nextElementSibling;if(x)s.style.background=GTCOL[x.value]||'transparent'});$('pgame').innerHTML=gprint(c)}
 $('gdl').onclick=()=>fileout(`${c.s}-2k25-settings.csv`,gcsv([[c.n,k=>{const i=box.querySelector(`[data-k="${k}"]`);return i?i.value.trim():cur(k)}]]),'text/csv');
 if(gopen(c)){
  $('ged').onclick=()=>{const o=$('gbox').hidden;$('gbox').hidden=!o;$('ged').setAttribute('aria-expanded',o);$('ged').textContent=o?'Done typing':'Type in settings'};
  $('gall').onclick=()=>fileout('my typed PS5 settings.json',JSON.stringify(gstore.get(),null,1),'application/json');
  $('gbox').oninput=e=>{const k0=e.target.dataset.k;if(!k0)return;const all=gstore.get(),m=all[c.s]||{},v=e.target.value.trim();
   const p={'Green Texture':'Tee Texture','Tee Texture':'Green Texture'}[k0];if(p){const o=box.querySelector(`[data-k="${p}"]`);if(o)o.value=e.target.value}  // green and tee texture are one game setting
   (p?[k0,p]:[k0]).forEach(k=>{if(v===String(base[k]??''))delete m[k];else m[k]=v});if(Object.keys(m).length)all[c.s]=m;else delete all[c.s];mark(gstore.set(all));tiles()}}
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

// ---- pictures with Add / Delete (owner, Dec 22 2026: "only mine with way to add/delete", "on fantasy" too; the same code in both
// sites' app.js). The buttons show only on his PC's local server (Build Kit\\fresh_server.py + pictures.py); visitors only see pictures.
async function picsrv(){if(!/^(127\.0\.0\.1|localhost)$/.test(location.hostname))return false;
 try{return (await fetch('pictures/ok',{headers:{'X-OKW':'1'}})).ok}catch{return false}}
function picwire(box,o){let can=false,arm=-1,tm,busy=false,msg='',v='';
 const L=()=>o.list().map(([s,a,p])=>[s+v,a,p]);
 const draw=()=>{const l=L();box.innerHTML=(can?`<div class="pbar"><button type="button" class="btn" data-add${busy?' disabled':''}>Add pictures</button><input type="file" accept="image/*,.heic,.heif" multiple hidden><span role="status">${esc(msg)}</span></div>`:'')
   +(l.length?`<div class="phg">${l.map(([s,a,p],i)=>`<div class="pitem"><a class="pic" href="${s}" data-i="${i}"><img src="${s}" width="${p.w[0]}" height="${p.w[1]}" alt="${esc(a)}" loading="lazy"></a>${o.cap&&p.n?`<p class="pcap">${esc(p.n)}</p>`:''}${can?`<button type="button" class="btn pdel${arm==i?' sure':''}" data-del="${i}" aria-label="Delete picture ${i+1}"${busy?' disabled':''}>${arm==i?'Click again to delete':'Delete'}</button>`:''}</div>`).join('')}</div>`:can?'<p class="muted">No pictures yet. Add some from your computer.</p>':'')};
 const send=async(what,n,body)=>{let r,j={};try{r=await fetch(`pictures/${o.slug}/${what}?n=${encodeURIComponent(n)}`,{method:'POST',headers:{'X-OKW':'1'},body});j=await r.json()}catch{throw Error('The local server didn\'t answer. Is its window still open?')}
  if(!r.ok)throw Error(j.error||'That didn\'t work.');o.set(j.pics);v='?t='+Date.now()};
 box.onclick=async e=>{const a=e.target.closest('a[data-i]'),d=e.target.closest('[data-del]');
  if(a){e.preventDefault();const l=L(),i=+a.dataset.i;return bigpic(l[i][0],l[i][1],a,l,i)}
  if(e.target.closest('[data-add]'))return box.querySelector('input').click();
  if(!d||busy)return;const i=+d.dataset.del;clearTimeout(tm);
  if(arm!=i){arm=i;draw();tm=setTimeout(()=>{arm=-1;draw()},4000);return}
  arm=-1;busy=true;const p=o.list()[i][2];try{await send('delete',o.stem(p),'x');msg='Deleted. The picture itself is kept in the course\'s "Deleted" folder.'}catch(x){msg=x.message}busy=false;draw();o.done&&o.done()};
 box.onchange=async e=>{const fs=[...e.target.files];if(!fs.length)return;busy=true;let ok=0;const bad=[];
  for(const [i,f] of fs.entries()){msg=`Adding ${i+1} of ${fs.length}…`;draw();try{await send('add',f.name,f);ok++}catch(x){bad.push(x.message)}}
  busy=false;msg=[ok?`${ok} added.`:'',...bad].filter(Boolean).join(' ');draw();o.done&&o.done()};
 draw();picsrv().then(x=>{if(x){can=true;o.can&&o.can();draw()}})}

// ---- course page ----
async function kit(){
 const slug=new URLSearchParams(location.search).get('c'),K=$('kit');
 if(!slug||!/^[a-z0-9-]+$/.test(slug)){K.innerHTML='<p>Choose a course from the <a href="index.html">course list</a>.</p>';return}
 let c;try{c=await fetch(`data/c/${slug}.json`).then(r=>{if(!r.ok)throw 0;return r.json()})}catch{K.innerHTML='<p>That course was not found. Go back to the <a href="index.html">course list</a>.</p>';return}
 document.title=c.n+' · Fantasy Course Workshop';
 // a real course (owner, Dec 8 2026: tag "Real course") isn't a "not real place": the footer says so instead.
 // Dec 9 2026 (owner): the footer follows the tag: "Real course · LIDAR" -> "Real Course · LIDAR."; plain "Real course" -> non-LIDAR.
 {const rt=(c.tags||[]).find(t=>/^real course/i.test(t));
  if(rt&&$('fkind'))$('fkind').textContent=/lidar/i.test(rt)&&!/non-lidar/i.test(rt)?'Real Course · LIDAR.':'Real Course · non-LIDAR.';}
 const PC=!matchMedia('(hover:none)').matches;
 const pic=c.bp?`<a class="pic" id="pba" href="img/builds/${c.s}.jpg"><img id="pbi" src="img/builds/${c.s}.jpg" width="${c.bp.w[0]}" height="${c.bp.w[1]}" alt="Top-down picture of the PGA Tour 2K25 build of ${esc(c.n)}"></a>`:'<div class="none">No picture of this build yet.</div>';
 const card=c.sc?`<a class="pic" id="psa" href="img/scorecards/${c.s}.jpg"><img id="psi" src="img/scorecards/${c.s}.jpg" alt="Printable scorecard of ${esc(c.n)}" loading="lazy"></a>`:'<div class="none">No printable scorecard yet.</div>';
 // his in-game snapshots (Course Pictures\<name>\, fantasy_build.py), cover first; tap one for the full-screen viewer
 const PHL=()=>(c.ph||[]).map((p,i)=>[`img/photos/${c.s}/${p.f}`,`${c.n}: in-game picture ${i+1} of ${c.ph.length}`,p]),PH=PHL();
 // a course built on his PS5 (pf): no course file a PC can read, so no build picture or printable card; it opens on
 // Photos. Since Dec 15 2026 (owner) its holes, pars and yards come from his screenshot of the game's scorecard.
 const nofile=!c.bp&&!c.sc,first=nofile&&PH.length?'p':'b';
 const about=[['Status',esc(c.st)],['Built on',c.pf?esc(c.pf):''],['Published',day(c.d)],['Holes',c.h&&`${c.h}, par ${c.p}`],['Length',c.y&&`${fmt(c.y)} yards from the ${esc(c.tees[0]||'back')} tees`],['Tees',c.tees.map((t,i)=>tlab(c.tc[i],t)+' '+esc(t)).reverse().join(' ')],['Designer in 2K25',esc(c.au)],['Name in 2K25',c.gn!=c.n?esc(c.gn):''],['Tags',(c.tags||[]).map(t=>`<span class="tagc">${esc(t)}</span>`).join('')]].filter(x=>x[1]);
 K.innerHTML=`<a class="back" href="index.html">← Back to courses</a><p class="crumb"><a href="index.html">All courses</a> / ${kind(c)}</p><h1>${esc(c.n)}</h1>
 <p class="sum">${c.pf&&!c.h?`Built in PGA Tour 2K25 on ${esc(c.pf)}. Its course file stays on the console, so there's no course picture, hole list or scorecard here yet: just pictures from the game and its designer settings.`:`${[kind(c),c.p?'par '+c.p:'',c.y?fmt(c.y)+' yards':''].filter(Boolean).join(', ')}${c.au?`. Designed in PGA Tour 2K25 by ${esc(c.au)}`:''}${c.pf?`. Built in PGA Tour 2K25 on ${esc(c.pf)}; its course file stays on the console, so there's no course picture or printable scorecard`:''}.`}</p>
 <div class="acts"><button class="btn go" onclick="print()">Print build sheet</button><a class="btn" href="https://bamamba85.github.io/oklahoma-course-workshop/compare.html?add=${c.guide||'f:'+c.s}">Compare</a>${PC?sclink(c,'btn','Download scorecard'):''}</div>
 <div class="lead"><figure class="view"><div class="vt">${nofile&&PH.length?'':`<button aria-pressed="${first=='b'}" data-v="b">Your 2K25 build</button>`}<button aria-pressed="${first=='p'}" data-v="p"${PH.length?'':' hidden'}>Photos</button>${c.vid?'<button aria-pressed="false" data-v="v">Video</button>':''}${nofile?'':'<button aria-pressed="false" data-v="s">Scorecard</button>'}<button aria-pressed="false" data-v="g">Game</button></div>
 <div id="vb"${first=='b'?'':' hidden'}>${pic}</div><div id="vp"${first=='p'?'':' hidden'}></div><div id="vv" hidden></div><div id="vs" hidden>${card}</div><div id="vg" hidden role="region" aria-label="PGA Tour 2K25 settings for ${esc(c.n)}">${game(c)}</div>
 <figcaption id="vc">${c.bp?`Built in PGA Tour 2K25 · <b>${esc(c.bp.n)}</b>${c.d?' · '+day(c.d):''}. Tap the picture to open it full size.`:''}</figcaption></figure>
 <aside class="rail"><h2>About this course</h2><ul class="about">${about.map(([k,v])=>`<li><b>${k}</b>${v}</li>`).join('')}</ul>
 ${c.guide?`<h2>The real course</h2><p class="desc"><a href="https://bamamba85.github.io/oklahoma-course-workshop/course.html?c=${c.guide}">Real scorecard, hole map and LIDAR files</a> in the Oklahoma Course Workshop.</p>`:''}${c.notes?`<h2>Notes</h2><p class="desc">${esc(c.notes)}</p>`:''}</aside></div>
 <section class="printonly pgame" id="pgame">${gprint(c)}</section><section class="printonly pnotes"><h2>Notes:</h2><div class="pnl"></div></section>
 ${c.desc?`<section class="sec"><h2>The course</h2><p class="desc">${esc(c.desc)}</p></section>`:''}
 ${c.holes.length?`<section class="sec" id="card"><h2>Scorecard</h2><p class="muted">${c.pf?"Pars and yardages from the game's own scorecard.":"Yardages from the game's own card."} ${sclink(c,'','Download the printable scorecard (PDF)')}</p>${scorecard(c)}</section>`:''}`;
 const caps={b:c.bp?$('vc').innerHTML:'',get p(){const n=(c.ph||[]).length;return n?`${n} ${n==1?'picture':'pictures'} from the game. Tap one to open it full size${n>1?', then use the arrows to step through them':''}.`:''},s:c.sc?'Printable scorecard, 11 by 5.5 inches. Tap it to open it full size.':'',g:'',
  v:`${esc(c.n)} showcase · plays from YouTube.`};
 $('vc').innerHTML=caps[first];$('vc').hidden=!caps[first];
 // Video tab (owner, Dec 15 2026): his showcase from YouTube in a framed 16:9 window, YouTube's privacy mode
 // (youtube-nocookie.com). The player is put in only when the tab is opened and taken out on any other tab, so it never
 // loads or keeps playing behind the photos.
 // Our own Full screen button (Dec 15 2026, owner: YouTube's button did nothing in the Claude app's browser pane, which
 // ignores every full-screen request): asks for real full screen; if that's refused or gets no answer in 0.4 s, the
 // frame fills the window instead (× , Esc or Back close it). The player is never moved, so it keeps playing.
 const vbig=on=>{const f=document.querySelector('#vv .vframe');if(!f)return;f.classList.toggle('vbig',on);document.body.classList.toggle('vbigon',on);
  if(on)history.pushState({vbig:1},'');else if(history.state&&history.state.vbig)history.back()};
 const vfull=()=>{const f=document.querySelector('#vv .vframe');if(!f)return;let done=false;
  const ok=()=>{done=true};document.addEventListener('fullscreenchange',ok,{once:true});
  try{const p=f.requestFullscreen&&f.requestFullscreen();if(p&&p.catch)p.catch(()=>{if(!done){done=true;vbig(true)}})}catch(e){}
  setTimeout(()=>{if(!done&&!document.fullscreenElement){done=true;vbig(true)}},400)};
 const vid=on=>{const v=$('vv');if(!v)return;if(!on&&document.querySelector('#vv .vbig'))vbig(false);v.innerHTML=on&&c.vid?`<div class="vframe"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(c.vid)}?rel=0&amp;modestbranding=1" title="${esc(c.n)} showcase video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><button class="vx" type="button" aria-label="Close full screen">×</button></div><button class="btn vfs" type="button">⛶ Full screen</button>`:'';
  if(on){v.querySelector('.vfs').onclick=vfull;v.querySelector('.vx').onclick=()=>vbig(false)}};
 if(!window._vbigWired){window._vbigWired=1;addEventListener('keydown',e=>{if(e.key=='Escape'&&document.querySelector('.vbig'))vbig(false)});
  addEventListener('popstate',()=>{const f=document.querySelector('.vbig');if(f){f.classList.remove('vbig');document.body.classList.remove('vbigon')}})}
 K.querySelector('.vt').onclick=e=>{const b=e.target.closest('button');if(!b)return;K.querySelectorAll('.vt button').forEach(x=>x.setAttribute('aria-pressed',x==b));
  $('vb').hidden=b.dataset.v!='b';$('vp').hidden=b.dataset.v!='p';$('vv').hidden=b.dataset.v!='v';vid(b.dataset.v=='v');$('vs').hidden=b.dataset.v!='s';$('vg').hidden=b.dataset.v!='g';$('vc').innerHTML=caps[b.dataset.v];$('vc').hidden=!caps[b.dataset.v]};
 {const tab=K.querySelector('[data-v=p]');picwire($('vp'),{slug:c.s,list:PHL,set:x=>c.ph=x,stem:p=>p.n,can:()=>tab.hidden=false,done:()=>{if(!$('vp').hidden){$('vc').innerHTML=caps.p;$('vc').hidden=!caps.p}}})}
 for(const [a,i] of [['pba','pbi'],['psa','psi']])if($(a))$(a).onclick=e=>{e.preventDefault();bigpic($(i).getAttribute('src'),$(i).alt,$(a))};
 gwire(c)}
