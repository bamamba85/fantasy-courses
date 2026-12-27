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
 'Light Inclination','Path Driveway Width','Path Driveway Edge','Path Driveway Slot','Path Driveway Edge Slot','Path Other','Fairway Roll'];
const pother=t=>{const a=t?String(t).split('; '):[],rest=a.slice(5),lab=rest.length?`+${rest.length} more`:'path rules';
 const btn=`<button type="button" class="pmore" aria-expanded="false" onclick="const o=this.getAttribute('aria-expanded')!='true';this.closest('.gp').querySelectorAll('[data-more]').forEach(e=>e.hidden=!o);this.setAttribute('aria-expanded',o);this.textContent=o?'show less':'${lab}'">${lab}</button>`;
 return `<p class="pother">${a.length?`<b>Other</b> (not counted): ${esc(a.slice(0,5).join('; '))}`:''}${rest.length?`<span data-more hidden>; ${esc(rest.join('; '))}</span>`:''} ${btn}</p>`};
const PKINDS=[['Street','Street'],['Road','Road'],['Driveway','Driveway'],['Parking Lot','Parking'],['Cart Path','Cart path'],['Sidewalk','Sidewalk']],CIRC=['','①','②','③','④','⑤'];
const GTCOL={Green:'#1F5C46',Black:'#2B2B2B',Blue:'#1736A8',White:'#DDDFE0',Red:'#A3142B',Gold:'#C2A93A'};
const GOPT={...Object.fromEntries(TSETS.map(k=>[k,Object.keys(GTCOL)])),'Bunker Mask':['Off','Brush Only','Spline Only','Both'],'Bunker High-Res Stamping':['On','Off'],'Bunker Default Pot':['On','Off'],'Tee Marker Width':['Very Narrow','Narrow','Standard','Wide']};
const GLAB={'Tee Marker Width':'Marker Width','Tee Marker':'Markers','Tee Box Size':'Box Size','Tee Shape':'Shape','Tee Texture':'Texture (= Green)',...Object.fromEntries(TSETS.map(k=>[k,k])),'Light Time':'Time of Day','Light Orientation':'Orientation','Light Inclination':'Inclination',
 'Fairway Width':'Width','Fairway Texture':'Texture','Fairway Firmness':'Firmness','Fairway Roll':'Roll','Fairway Start':'Start','Fairway End':'End','Fairway Edge':'Edge',
 'Green Size':'Size','Green Slope':'Slope','Green Texture':'Texture','Green Firmness':'Firmness','Green Speed':'Speed (stimp)','Green Fringe Width':'Fringe Width','Green Flag':'Flag Texture',
 'Light Rough Width':'Light Width','Light Rough Texture':'Light Texture','Light Rough Firmness':'Light Firmness','Light Rough Roll':'Light Roll',
 'Heavy Rough Width':'Heavy Width','Heavy Rough Texture':'Heavy Texture','Heavy Rough Firmness':'Heavy Firmness','Heavy Rough Roll':'Heavy Roll',
 'Bunker Texture':'Texture','Bunker Firmness':'Firmness','Bunker Roll':'Roll','Terrain Firmness':'Firmness',
 ...Object.fromEntries([1,2,3,4,5].map(i=>['Path Slot '+i,'Slot '+CIRC[i]])),'Bunker Mask':'Mask Fairways & Greens','Bunker High-Res Stamping':'High-Res Stamping','Bunker Base Depth':'Base Depth (in)','Bunker Lip Depth':'Lip Depth (in)','Bunker Lip Start':'Lip Start','Bunker Lip Steepness':'Lip Steepness','Bunker Default Pot':'Default Pot Bunker'};
const GCOL=[2,3,4,6,8,10,11,12,13,14,16,17,18,19,20,21,23,25,26,27,28,29,30,31,32,33,34,...Array.from({length:GL.length-27},(_,i)=>37+i)],THEMES=['Desert','Boreal','Tropical','Countryside','Harvest','Winter','Delta','Rustic','Swiss','Steppe','Autumn','Highlands','Temperate','Fjordlands'];
// panels as on the guide (left Theme, Fairway, Green, Tee; right Rough, Bunker, Terrain, Lighting, Paths)
const GS=[['Theme','th',/^(Theme|Backdrop)$/],['Fairway','fw',/^Fairway /],['Green','gr',/^Green /],['Rough','ro',/ Rough /],['Tee','tm',/^Tee /],['Bunker','bu',/^Bunker /],['Terrain','te',/^Terrain /],
 ['Lighting','li',/^Light (Time|Orientation|Inclination)$/],['Paths','pa',/^Path Slot /]];
const GPO={fw:['Fairway Width','Fairway Texture','Fairway Mow Width','Fairway Mow Intensity','Fairway Firmness','Fairway Roll','Fairway Start','Fairway End','Fairway Edge'],
 gr:['Green Size','Green Slope','Green Texture','Green Mow Width','Green Mow Intensity','Green Firmness','Green Speed','Green Fringe Width','Green Bunkers','Green Flag'],
 ro:['Light Rough Width','Light Rough Texture','Light Rough Firmness','Light Rough Roll','Heavy Rough Width','Heavy Rough Texture','Heavy Rough Firmness','Heavy Rough Roll'],
 bu:['Bunker Texture','Bunker Firmness','Bunker Roll','Bunker Mask','Bunker High-Res Stamping','Bunker Base Depth','Bunker Lip Depth','Bunker Lip Start','Bunker Lip Steepness','Bunker Default Pot'],
 tm:['Tee Box Size','Tee Shape','Tee Texture','Tee Marker Width','Tee Marker',...TSETS]};
const gfields=([,k,re])=>GPO[k]||['Theme',...GL].filter(l=>re.test(l)&&l!='Terrain Firmness');
const glab=l=>GLAB[l]||l.replace(/^(Fairway|Green) Mow/,'Mow').replace('Terrain Water','Water Level').replace(/^(Terrain|Green|Tee) (?!Texture)/,'');
const gstore={get(){try{return JSON.parse(localStorage.getItem('fcw-game')||'{}')}catch{return {}}},set(v){try{localStorage.setItem('fcw-game',JSON.stringify(v))}catch{}}};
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
function game(c){const g=c.gm||{},base=gbase(c),mine=gstore.get()[c.s]||{},val=k=>String(k in mine?mine[k]:base[k]??'');
 const pub=g.pub=='you'?'Published in 2K25':'Not published yet';
 const lab=glab;
 const field=k=>{const id='g-'+k.replace(/ /g,'-').toLowerCase();return `<div${isdf(c,k,mine)?' class="df"':''}><label for="${id}">${esc(lab(k))}</label>${k=='Theme'?`<select id="${id}" data-k="Theme"><option value="">Not set</option>${(!val(k)||THEMES.includes(val(k))?THEMES:[val(k),...THEMES]).map(t=>`<option${t==val(k)?' selected':''}>${esc(t)}</option>`).join('')}</select>`
  :val(k)&&/ Texture$|^Green Flag$|^Tee Marker$/.test(k)&&isNaN(val(k))?`<input id="${id}" data-k="${esc(k)}" type="text" title="${esc(val(k))}" value="${esc(val(k))}">`  /* a hidden texture, flag or marker: its name */
  :GOPT[k]?`${TSETS.includes(k)?`<i class="tsw" style="background:${GTCOL[val(k)]||'transparent'}" aria-hidden="true"></i>`:''}<select id="${id}" data-k="${esc(k)}"><option value="">Not set</option>${(!val(k)||GOPT[k].includes(val(k))?GOPT[k]:[val(k),...GOPT[k]]).map(t=>`<option${t==val(k)?' selected':''}>${esc(t)}</option>`).join('')}</select>`
  :/Depth$/.test(k)?`<input id="${id}" data-k="${esc(k)}" type="number" inputmode="decimal" min="0" max="100" step="0.1" value="${esc(val(k))}">`
  :/^(Light Time|Path Slot |Green Speed$|Tee (Shape|Color)$)/.test(k)?`<input id="${id}" data-k="${esc(k)}" type="text"${k=='Tee Shape'?' placeholder="n/a"':''} value="${esc(val(k))}">`
  :GSIZE.some(x=>x[0]==k)?`<input id="${id}" data-k="${esc(k)}" type="number" inputmode="decimal" min="0" max="200" step="0.1" placeholder="n/a" value="${esc(val(k))}">`
  :k=='Light Orientation'?`<input id="${id}" data-k="${esc(k)}" type="number" inputmode="decimal" min="-360" max="360" step="0.1" value="${esc(val(k))}">`
  :k=='Light Inclination'?`<input id="${id}" data-k="${esc(k)}" type="number" inputmode="decimal" min="0" max="90" step="0.1" value="${esc(val(k))}">`
  :`<input id="${id}" data-k="${esc(k)}" type="number" inputmode="numeric" min="${k=='Backdrop'?1:0}" max="${k=='Backdrop'?6:100}" step="1" value="${esc(val(k))}">`}${c.gm?.df?.includes(k)?'<span class="dft" title="Never set in the course file, so the game uses its own value">(default)</span>':''}</div>`};
 const PC=!matchMedia('(hover:none)').matches,canDir=PC&&'showDirectoryPicker' in window;
 const sl=(k,edge)=>`<select data-k="${esc(k)}" aria-label="${esc(k.replace(/^Path /,''))}"><option value=""></option>${[1,2,3,4,5].map(i=>`<option value="${i}"${val(k)==i?' selected':''}>${CIRC[i]}</option>`).join('')}${edge?`<option value="None"${val(k)=='None'?' selected':''}>—</option>`:''}</select>`;
 const yd=k=>`<input data-k="${esc(k)}" aria-label="${esc(k.replace(/^Path /,''))} (yd)" type="number" inputmode="decimal" min="0" max="50" step="0.1" value="${esc(val(k))}">`;
 const ptab=k=>k=='li'?'<p class="pchk" id="lchk" role="status"></p>':k!='pa'?'':`<table class="pt"><thead><tr><th></th><th>Width</th><th>Edge</th><th>Slot</th><th>Edge</th></tr></thead><tbody>${PKINDS.map(([n,s])=>`<tr data-p="${n}"><th scope="row">${s}</th><td>${yd(`Path ${n} Width`)}</td><td>${yd(`Path ${n} Edge`)}</td><td>${sl(`Path ${n} Slot`)}</td><td>${sl(`Path ${n} Edge Slot`,1)}</td></tr>`).join('')}</tbody></table>
  ${pother(val('Path Other'))}<p class="pchk" id="pchk" role="status"></p><p class="pnote" data-more hidden>Widths in yards. Named by size, whatever the slot: lines 10 yd and wider are streets, 4 to 10 roads (under 60 m with a free end: driveways), 2.5 to 4 cart paths, narrower sidewalks; filled areas are parking, unless a road runs into them (cul-de-sacs). Standard: sidewalk 2.0 / 2.5, cart path 3.0 / 3.3, driveway 6.0 / none (7.0 for house #118, the two-car brick), road 5.0 / 5.5, parking 2.0 / 2.5. Each row shows the most used setting. ① sits on top of everything, ⑤ under everything, so an edge goes in a lower slot than its path.</p>`;
 const panel=s=>`<section class="gp ${s[1]}"><h3>${s[0]}</h3>${gfields(s).map(field).join('')}${ptab(s[1])}</section>`;
 const col=ks=>GS.filter(s=>ks.includes(s[1])).map(panel).join('');
 // a real course built from LIDAR (owner, Dec 16 2026, Moundbuilders): his build from above with the Oklahoma guide's
 // switch to the USGS aerial of the same ground (fantasy_build.py `ba`); tapping the picture opens it full size
 const bp=c.bp,fig=bp&&c.ba?`<figure class="bp"><div class="bpsw" role="group" aria-label="Picture"><button type="button" class="on" aria-pressed="true" data-i="img/builds/${c.s}.jpg">Your 2K25 build</button><button type="button" aria-pressed="false" data-i="img/builds/${c.s}-a.jpg">Real course (USGS aerial)</button></div>
 <a id="gbpa" href="img/builds/${c.s}.jpg"><img id="gbpi" src="img/builds/${c.s}.jpg" width="${bp.w[0]}" height="${bp.w[1]}" alt="Top-down picture of the PGA Tour 2K25 build of ${esc(c.n)}" loading="lazy"></a>
 <figcaption>Built in PGA Tour 2K25 by Bamamba85 · <b>${esc(bp.n)}</b>. Tap the picture to open it full size.</figcaption></figure>`:'';
 return `<div class="gh"><h2>PGA Tour 2K25</h2><span>${pub}</span></div>${fig}
 <div class="gt"><button type="button" class="btn" id="gdl">Download Game Setting (CSV)</button>${PC&&'DecompressionStream' in window?`<button type="button" class="btn" id="grc" title="Fill the boxes from this course's 2K25 file (.course)">Read course</button>${canDir?'<button type="button" class="btn" id="gcf"></button>':''}`:''}<button type="button" class="btn" id="grs" hidden>Undo my edits</button><span id="gst" role="status"></span></div>
 <div class="grq" id="grq" role="status" hidden></div>
 <div class="gc"><div>${col(['th','fw','gr','tm'])}</div><div>${col(['ro','bu','te','li','pa'])}</div></div>${meterBox(c)}
 <p class="gn">${g.set&&g.set.length?`Settings from the 2K25 course designer${g.src?`, read from ${esc(g.src[0])} (saved ${fday(g.src[1])}) and your own settings`:''}. Textures are the slot numbers in each picker.`:'No 2K25 settings recorded yet. Type yours in.'} Changes save in this browser only; to keep them, change them in your Access database or tell Claude. The CSV row has every value on one line.</p>`}
const GPRINT=[...GS.filter(s=>s[1]!='pa').map(s=>[s[0],gfields(s).map(k=>[k=='Theme'?'':glab(k),k])]),
 ['Slots',[1,2,3,4,5].map(i=>[CIRC[i],'Path Slot '+i])],['Paths',PKINDS.map(([k,s])=>[s,'='+k])]];
// ---- Read course (copied from the guide): open a .course and turn its designer settings into Game tab values ----
const ALAB={gc:'golf course',cc:'country club',gcc:'golf country club',gac:'golf athletic club',st:'state',natl:'national',intl:'international',fgc:'family golf course',rgc:'golf course'},
 ALSTOP=new Set(['the','of','golf','course','club','country','and','ok','at','nine']);
const alnorm=s=>(String(s||'').toLowerCase().replace(/&/g,' and ').replace(/'/g,'').match(/[a-z0-9]+/g)||[]).flatMap(w=>(ALAB[w]||w).split(' ')).filter(w=>!ALSTOP.has(w)).join(' ');
// the linked Courses folder's handle, kept in this site's own IndexedDB ('fcw-files', not the guide's)
const alidb=(mode,f)=>new Promise((ok,no)=>{const r=indexedDB.open('fcw-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('h');r.onerror=()=>no(r.error);
 r.onsuccess=()=>{const t=r.result.transaction('h',mode),q=f(t.objectStore('h'));t.oncomplete=()=>{ok(q&&q.result);r.result.close()};t.onerror=()=>no(t.error)}});
async function courseOpen(file){const gunzip=async buf=>new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 const utxt=b=>new TextDecoder(b[1]===0||(b[0]===0xFF&&b[1]===0xFE)?'utf-16le':'utf-8').decode(b);
 const top=JSON.parse(utxt(await gunzip(await file.arrayBuffer())));
 if(!top.binaryData?.CourseDescription)throw 'not a 2K25 course file';
 const part=async k=>JSON.parse(utxt(await gunzip(Uint8Array.from(atob(top.binaryData[k]),ch=>ch.charCodeAt(0)))));
 const cd=await part('CourseDescription');try{if(top.binaryData.CourseMetadata)cd._meta=await part('CourseMetadata')}catch{}return cd}
const CTHEME={5:'Boreal',7:'Countryside',11:'Rustic'},CMOW={Rustic:[19,11],Boreal:[13,6],Countryside:[13,6]},CMASK={'true,false':'Brush Only','false,true':'Spline Only','true,true':'Both','false,false':'Off'};
const CSURF={0:'Bunker Texture',6:'Green Texture',8:'Fairway Texture',9:'Light Rough Texture',10:'Heavy Rough Texture'};
const CTEX={Sand02:0,Sand03:0,Sand04:3,Sand08:7,Sand49_RoyalPortrushGC:37,Green10:9,Green19_TPC_Boston:19,Green28_TPC_Sawgrass:27,Green31_Copperhead:30,
 Fairway05:5,Fairway06:0,Fairway10:9,Fairway19_TPC_Boston:19,Fairway28_TPC_Sawgrass:27,Fairway31_Copperhead:30,Fairway32_QuailHollow:31,Fairway35_BayHill:33,Fairway39_TopOfTheRock:37,Fairway47_TPC_ScottsdaleVS:45,
 LightRough06:0,LightRough12:11,LightRough19_TPC_Boston:19,LightRough28_TPC_Sawgrass:27,LightRough31_Copperhead:30,LightRough35_BayHill:33,LightRough39_TopOfTheRock:37,LightRough43_RenaissanceClub:41,LightRough47_TPC_ScottsdaleVS:45,
 HeavyRough03:3,HeavyRough06:0,HeavyRough19_TPC_Boston:19,HeavyRough28_TPC_Sawgrass:27,HeavyRough31_Copperhead:30,HeavyRough39_TopOfTheRock:37,HeavyRough41_PebbleBeach:39,HeavyRough43_RenaissanceClub:41,HeavyRough47_TPC_ScottsdaleVS:45};
// N = data/game_names.json: the game's own lists with the hidden items (owner, Dec 27 2026); without it only the names below are known.
const gnames=()=>fetch('data/game_names.json').then(r=>r.ok?r.json():null).catch(()=>null);
function courseSettings(j,N){const v={},unk={},n=x=>typeof x=='number'?x:null,r1=x=>String(Math.round(x*10)/10);
 const th=N?.themes[j.theme]||CTHEME[j.theme];if(th)v.Theme=th;else if(j.theme!=null)unk.Theme=`theme number ${j.theme}`;
 (j.surfaces2||[]).forEach((s,i)=>{const lab=CSURF[i];if(!lab)return;if(!s.name)v[lab]='0';else if(s.name in CTEX)v[lab]=String(CTEX[s.name]);else if(N&&s.name in N.tex)v[lab]=String(N.tex[s.name]);else unk[lab]=s.name});
 if(n(j.FairwayMowTiling)!=null)v['Fairway Mow Width']=String(Math.round(j.FairwayMowTiling*100));
 if(n(j.GreenMowTiling)!=null)v['Green Mow Width']=String(Math.round(j.GreenMowTiling/0.0109375));
 [['Fairway Mow Intensity','FairwayMowIntensity',0],['Green Mow Intensity','GreenMowIntensity',1]].forEach(([lab,k,i])=>{const x=n(j[k]);if(x==null)return;
  if(x>=0)v[lab]=String(Math.round(x/0.003));else if(CMOW[th])v[lab]=String(CMOW[th][i])});
 if(j.waterLevel===0)v['Terrain Water']='0';if(!j.hillsHeight)v['Terrain Hills']='0';
 const t=n(j.treeOptions?.density);if(t!=null)v['Terrain Trees']=String(Math.round(t/200));
 [['Terrain Plants','plantDensity'],['Terrain Grass','detailDensity'],['Terrain Rocks','rockDensity']].forEach(([lab,k])=>{if(n(j[k])!=null)v[lab]=String(Math.round(j[k]*100))});
 // Dec 15 2026: the file stores the place in the game's FULL flag / tee-marker list (hidden ones included); picker number =
 // shown items up to it (Build Kit data/2k25_flags_tees.json). Hidden ones (not in his picker) stay blank.
 const FLAGF=[0,1,2,3,4,5,6,7,8,9,12,13,14,15,16],TEEF=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,26,28,29,30,33,34,35];
 if(FLAGF.includes(j.flagSet))v['Green Flag']=String(FLAGF.indexOf(j.flagSet)+1);
 if(TEEF.includes(j.teeType))v['Tee Marker']=String(TEEF.indexOf(j.teeType)+1);
 const hf=N?.flags[j.flagSet],ht=N?.tees[j.teeType];if(hf)v['Green Flag']=hf;if(ht)v['Tee Marker']=ht;
 if(Number.isInteger(j.backdrop)&&j.backdrop>=0)v.Backdrop=String(j.backdrop+1);
 const m=CMASK[`${j.bunkerBrushMaskFairwayGreen},${j.bunkerSplineMaskFairwayGreen}`];if(m)v['Bunker Mask']=m;
 const b=j.bunkerSettings2||{},rb=b.regularBunkerDepressionSettings||{};
 if(typeof b.highResStamping=='boolean')v['Bunker High-Res Stamping']=b.highResStamping?'On':'Off';
 // Default Pot Bunker is saved as bunkerSettings2.flatFloor (Dec 15 2026, his Oak Tree National / East)
 if(typeof b.flatFloor=='boolean')v['Bunker Default Pot']=b.flatFloor?'On':'Off';
 if(n(rb.baseDepth)!=null)v['Bunker Base Depth']=r1(rb.baseDepth*39.3700787);if(n(rb.lipDepth)!=null)v['Bunker Lip Depth']=r1(rb.lipDepth*39.3700787);
 if(n(rb.lipStart)!=null)v['Bunker Lip Start']=String(Math.round(rb.lipStart*100));if(n(rb.lipSteepness)!=null)v['Bunker Lip Steepness']=String(Math.round(rb.lipSteepness*100));
 const tw=n(j.teeMarkerWidth);if(tw!=null){const w=[[3.048,'Very Narrow'],[3.9624,'Narrow'],[4.572,'Standard'],[6.096,'Wide']].sort((a,b)=>Math.abs(a[0]-tw)-Math.abs(b[0]-tw))[0];if(Math.abs(w[0]-tw)<0.05)v['Tee Marker Width']=w[1]}
 const td=n(j.timeOfDay);if(td!=null&&td>=0&&td<=1){const mins=Math.round(td*1440)%1440,h=Math.floor(mins/60);v['Light Time']=`${h%12||12}:${String(mins%60).padStart(2,'0')} ${h<12?'AM':'PM'}`}
 if(n(j.sunOrientation)!=null)v['Light Orientation']=j.sunOrientation.toFixed(1);
 if(n(j.sunInclination)!=null)v['Light Inclination']=j.sunInclination.toFixed(1);
 GCOND.forEach(([lab,k])=>{const x=n(j[k]);if(x!=null)v[lab]=x<0?'50':String(Math.round(x*100))});{const x=n(j.fairwaySpeed);if(x!=null)v['Fairway Roll']=x<0?'50':String(Math.round(x*100))}  // Fairway Roll (owner, Dec 8 2026): back, like the other Roll boxes
 if(n(j.fairwayFirmness)!=null&&j.fairwayFirmness<0&&n(j._meta?.terrainFirmness)!=null)v['Fairway Firmness']=String(Math.round(j._meta.terrainFirmness*100));
 if(n(j.fairwayStart)!=null)v['Fairway Start']=String(Math.round(j.fairwayStart/2.5));
 if(n(j.fairwayNoiseScale)!=null)v['Fairway Edge']=String(Math.round(j.fairwayNoiseScale*100));
 if(n(j.greenNoise?.scale)!=null)v['Green Slope']=String(Math.round(j.greenNoise.scale/0.004518));
 if(n(j.greenFringeRadius)!=null&&j.greenFringeRadius>=0)v['Green Fringe Width']=String(Math.round(250*j.greenFringeRadius-125));
 if(n(j.greenSpeed)!=null&&j.greenSpeed>=0)v['Green Speed']=(3+7.47*j.greenSpeed).toFixed(1);
 GSIZE.forEach(([lab,k])=>{const x=n(j[k]);if(x>0){const y=x/0.9144*(lab=='Fairway Width'?2:1);v[lab]=lab=='Tee Box Size'?y.toFixed(1):String(Math.round(y))}});  // as the game's menus show them (owner's Tropical Juney screenshots, Dec 8 2026): fairway = twice the file's radius; whole yards except the tee box
 if(n(j.fairwayEnd)!=null)v['Fairway End']=String(Math.round(j.fairwayEnd));if(n(j.hazardGreenCount)!=null)v['Green Bunkers']=String(Math.round(j.hazardGreenCount*10));
 {const t=n(j.teeTexture);if(t!=null&&(t==0||(t>=8&&t<=77))){const p=Math.max(0,t-8);v['Tee Shape']=`Page ${Math.floor(p/15)+1}, #${p%15+1}`}}  /* Tee Shape = file teeTexture (brush 8-77, 15 a page; owner's test Dec 8 2026); not the tee texture */{const names=Object.keys(GTCOL),n=Math.max(0,...(j.holes3||[]).map(h=>(h.tees||[]).length));(j.teeColours||[]).slice(0,n).forEach((x,i)=>{if(names[x])v[TSETS[i]]=names[x]})}
 const s2=j.surfaces2||[];for(let i=1;i<=5;i++)if(i<s2.length)v['Path Slot '+i]=s2[i].name||'Theme';
 const SL={7:1,8:2,10:3,12:4,13:5},yd=m=>(m/0.9144).toFixed(1);
 const pts=s=>(s.waypoints||[]).map(q=>q.waypoint||q).filter(q=>q&&q.x!=null);
 const area=s=>{const p=pts(s);let t=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];t+=a.x*b.z-b.x*a.z}return Math.abs(t)/2};
 const len=s=>{const p=pts(s);let t=0;for(let i=1;i<p.length;i++)t+=Math.hypot(p[i].x-p[i-1].x,p[i].z-p[i-1].z);return t};
 const segd=(p,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,L=dx*dx+dz*dz,t=L?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/L)):0;return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz)};
 const dist=(p,P,cl)=>{const Q=cl?[...P,P[0]]:P;let m=1e9;for(let i=1;i<Q.length;i++)m=Math.min(m,segd(p,Q[i-1],Q[i]));return m};
 const sh=[];for(const s of j.surfaceSplines2||[]){const w=s.width||0;if(w<=0.05||s.surface==10||!SL[s.surface]||(s.state!=0&&s.state!=3))continue;const P=pts(s);if(P.length<2)continue;
  const line=s.state==0;sh.push({s,P,yd:Math.round(w/0.9144*10)/10,line,L:line?len(s):0,A:line?0:area(s)})}
 const wide=sh.filter(x=>x.line&&x.L>=20&&x.yd>=4),lots=sh.filter(x=>!x.line&&x.A>=100),ends=x=>[x.P[0],x.P[x.P.length-1]];
 const joined=(e,me)=>{const r=me.s.width/2+3;return wide.some(o=>o!==me&&dist(e,o.P)<=o.s.width/2+r)||lots.some(o=>dist(e,o.P,1)<=r)};
 const kind=x=>{if(!x.line){if(x.A<100)return null;return wide.some(o=>Math.min(...ends(o).map(e=>dist(e,x.P,1)))<=o.s.width/2+3)?null:'Parking Lot'}
  if(x.L<20)return null;const w=x.yd;if(w>=4&&w<10&&x.L<60&&!(joined(x.P[0],x)&&joined(x.P[x.P.length-1],x)))return 'Driveway';
  return w>=10?'Street':w>=4?'Road':w>=2.5?'Cart Path':'Sidewalk'};
 const q=m=>Math.round((m||0)/0.9144*10)/10*0.9144,grp={};
 for(const x of sh){const nm=kind(x);if(!nm)continue;const s=x.s,key=[q(s.width),q(s.secondaryWidth),s.secondarySurface,s.surface].join('|');(grp[nm]=grp[nm]||new Map()).set(key,((grp[nm].get(key))||0)+1)}
 const other=[];
 PKINDS.forEach(([nm,lab])=>{const cnt=grp[nm];
  if(!cnt||!cnt.size)return;const [w,sw,ss,sf]=[...cnt].sort((a,b)=>b[1]-a[1])[0][0].split('|').map(Number);
  v[`Path ${nm} Width`]=yd(w);v[`Path ${nm} Slot`]=String(SL[sf]);
  if(SL[ss]&&sw>0){v[`Path ${nm} Edge`]=yd(sw);v[`Path ${nm} Edge Slot`]=String(SL[ss])}else v[`Path ${nm} Edge Slot`]='None';
  if(nm=='Parking Lot')return;const ow=new Map();
  for(const [k,c] of cnt){const [w2,,,sf2]=k.split('|').map(Number);if(Math.abs(w2-w)/0.9144>=0.45){const kk=yd(w2)+'|'+SL[sf2];ow.set(kk,(ow.get(kk)||0)+c)}}
  for(const [k,c] of ow){const [a,b]=k.split('|');other.push([c,`${lab} ${a} yd slot ${b}`+(c>1?` (${c})`:'')])}});
 if(other.length){other.sort((a,b)=>b[0]-a[0]);v['Path Other']=other.map(o=>o[1]).join('; ')}
 return {v,unk}}
// Is this .course file this course's? Its site name, in-game name or published file name (c.alk, fantasy_build.py), or a
// name that starts with one of them word by word ("<course> test")
function courseMatch(c,fname){const k=c.alk||{n:[alnorm(c.n)]},base=fname.replace(/\.course$/i,''),tail=/(\s+(\d+|redo|-?23|\d*hd))+$/i,plain=base.replace(/^\d+\s+/,'').replace(tail,'').replace(/\s*\([^)]*\)\s*$/,'').replace(tail,'');
 if([base,plain].some(x=>k.n.includes(alnorm(x))))return true;const w=alnorm(base.replace(/^\d+\s+/,''));
 return k.n.some(n=>n&&w.startsWith(n+' '))}
// his three folders, read only: Courses (working copies), Published (not its "23" folder), _00New Converted
async function coursefiles(dir){const out=[],conv=n=>n.toLowerCase()=='_00new converted';
 const walk=async(d,where,deep)=>{for await(const [n,h] of d.entries()){if(h.kind=='file'){if(/\.course$/i.test(n))out.push({h,where})}
  else if(deep&&!/backup/i.test(n))await walk(h,`${where} / ${n}`,true)}};
 if(conv(dir.name)){await walk(dir,dir.name,true);return out}
 for await(const [n,h] of dir.entries()){if(h.kind=='file'){if(/\.course$/i.test(n))out.push({h,where:dir.name})}
  else if(n.toLowerCase()=='published')await walk(h,n,false);else if(conv(n))await walk(h,n,true)}
 return out}
// "50 (default)" (owner, Dec 17 2026): the file holds -1 = never set, so the game uses its own value. c.gm.df lists those boxes
// (import_game_settings.defaults()); the tag shows until the box is changed here, and the number alone goes in the CSV.
const isdf=(c,k,mine)=>!!c.gm?.df?.includes(k)&&!(k in mine);
function gprint(c){const g=c.gm||{},base=gbase(c),mine=gstore.get()[c.s]||{};let ed=false;
 const raw=k=>String((k in mine?mine[k]:base[k])??'').trim(),cs=x=>CIRC[+x]||(x=='None'?'—':x);
 const v=k=>{if(k[0]=='='){const p=s=>`Path ${k.slice(1)} ${s}`,ks=['Width','Edge','Slot','Edge Slot'].map(p);if(!ks.some(raw))return '<span class="blank"></span>';
   const own=ks.some(q=>q in mine);if(own)ed=true;return esc(`${raw(ks[0])||'?'}/${raw(ks[1])||'–'} ${cs(raw(ks[2]))||'?'}/${cs(raw(ks[3]))||'–'}`)+(own?'<sup>✱</sup>':'')}
  const x=raw(k),df=isdf(c,k,mine)?'<i class="pdf">(default)</i>':'';if(!x)return df||'<span class="blank"></span>';const own=k in mine;if(own)ed=true;return esc(x)+(own?'<sup>✱</sup>':'')+(df&&' '+df)};
 const rows=GPRINT.map(([t,fs])=>`<dt>${t}</dt><dd>${fs.map(([l,k])=>`<span>${l?esc(l)+' ':''}<b>${v(k)}</b></span>`).join('')}</dd>`).join('');
 return `<h2>PGA Tour 2K25 settings</h2><p class="pgpub">${g.pub=='you'?'Published in 2K25':'Not published yet'}</p><dl class="pg">${rows}</dl>${ed?'<p class="pgnote">✱ changed in this browser, not yet in the guide</p>':''}`}
function gwire(c){const base=gbase(c),box=$('vg');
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
 function mark(){const m=gstore.get()[c.s]||{},n=Object.keys(m).length;box.querySelectorAll('[data-k]').forEach(i=>{i.classList.toggle('ed',i.dataset.k in m);i.parentNode.classList.toggle('df',isdf(c,i.dataset.k,m))});$('grs').hidden=!n;$('gst').textContent=n?`${n} ${n==1?'change':'changes'} saved in this browser`:'';pcheck();
  box.querySelectorAll('.tsw').forEach(s=>{const x=s.nextElementSibling;if(x)s.style.background=GTCOL[x.value]||'transparent'});$('pgame').innerHTML=gprint(c)}
 box.oninput=e=>{const k0=e.target.dataset.k;if(!k0)return;const all=gstore.get(),m=all[c.s]||{},v=e.target.value.trim();
  const p={'Green Texture':'Tee Texture','Tee Texture':'Green Texture'}[k0];if(p){const o=box.querySelector(`[data-k="${p}"]`);if(o)o.value=e.target.value}  // green and tee texture are one game setting
  (p?[k0,p]:[k0]).forEach(k=>{if(v===String(base[k]??''))delete m[k];else m[k]=v});if(Object.keys(m).length)all[c.s]=m;else delete all[c.s];gstore.set(all);mark()};
 $('grs').onclick=()=>{if(!confirm('Put this course back to the saved 2K25 settings? Your changes here will be removed.'))return;const all=gstore.get();delete all[c.s];gstore.set(all);box.querySelectorAll('[data-k]').forEach(i=>i.value=String(base[i.dataset.k]??''));mark()};
 // Read course: the newest file named for this course in the linked Courses folder (a choice list, newest first), else a
 // file window. Boxes that already differ: Replace all / Only fill empty boxes / Cancel.
 const rc=$('grc');if(rc){const q=$('grq'),cf=$('gcf');let cdir=null;
  const say=(h,html)=>{q.hidden=!h;if(html)q.innerHTML=h;else q.textContent=h||''};
  const nice=k=>({Theme:'Theme','Terrain Water':'Water level'})[k]||GLAB[k]||k.replace(/^(Terrain|Path) /,'');
  const cur=k=>{const m=gstore.get()[c.s]||{};return String(k in m?m[k]:base[k]??'')};
  const apply=(v,unk,fname,mode)=>{const all=gstore.get(),m=all[c.s]||{};let filled=0,changed=0;
   for(const [k,x] of Object.entries(v)){const now=String(k in m?m[k]:base[k]??'');if(now===x||(mode=='fill'&&now!==''&&now!=='n/a'))continue;
    if(x===String(base[k]??''))delete m[k];else m[k]=x;now===''||now==='n/a'?filled++:changed++}
   if(Object.keys(m).length)all[c.s]=m;else delete all[c.s];gstore.set(all);
   box.querySelectorAll('[data-k]').forEach(i=>{const k=i.dataset.k,x=String(k in m?m[k]:base[k]??'');
    if(i.tagName=='SELECT'&&x&&![...i.options].some(o=>o.value==x||o.text==x))i.add(new Option(x,x),1);if(i.type=='number'&&x&&isNaN(x))i.type='text';i.value=x;
    i.title=unk[k]?`In ${fname}: ${unk[k]}. Its picker number isn't known yet, so type it in.`:''});
   mark();const u=Object.entries(unk);
   say(`Read ${fname}: `+(filled||changed?`${filled} box${filled==1?'':'es'} filled${changed?`, ${changed} changed`:''}.`:'everything matches what\'s here already.')+(u.length?` Not filled (type these in): ${u.map(([k,x])=>`${nice(k)} = ${x}`).join(', ')}.`:'')+' Undo my edits puts it all back.')};
  const ask=(v,unk,fname)=>{const diff=Object.entries(v).filter(([k,x])=>cur(k)!==''&&cur(k)!=='n/a'&&cur(k)!==x);
   if(!diff.length){apply(v,unk,fname,'all');return}
   say(`<b>${esc(fname)}</b> differs from what's here in ${diff.length} box${diff.length==1?'':'es'}: ${diff.slice(0,8).map(([k,x])=>`${esc(nice(k))} ${esc(cur(k))} → ${esc(x)}`).join(', ')}${diff.length>8?', …':''}.
    <span class="grqb"><button type="button" class="btn sm go" id="grqa">Replace all</button><button type="button" class="btn sm" id="grqf">Only fill empty boxes</button><button type="button" class="btn sm" id="grqc">Cancel</button></span>`,true);
   $('grqa').onclick=()=>apply(v,unk,fname,'all');$('grqf').onclick=()=>apply(v,unk,fname,'fill');$('grqc').onclick=()=>say('')};
  const pick=async()=>{if(window.showOpenFilePicker){try{const [fh]=await showOpenFilePicker({id:'fcw-course-read',types:[{description:'2K25 course',accept:{'application/octet-stream':['.course']}}]});return await fh.getFile()}catch(e){if(e.name=='AbortError')return null}}
   return new Promise(res=>{const p=document.createElement('input');p.type='file';p.accept='.course';p.onchange=()=>res(p.files[0]||null);p.click()})};
  const find=async()=>{if(!cdir)return [];let p=await cdir.queryPermission({mode:'read'});if(p=='prompt')p=await cdir.requestPermission({mode:'read'});if(p!='granted')return [];
   const got=[];for(const {h,where} of await coursefiles(cdir)){if(!courseMatch(c,h.name))continue;got.push({f:await h.getFile(),where})}return got.sort((a,b)=>b.f.lastModified-a.f.lastModified)};
  const when=t=>new Date(t).toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'});
  const read=async f=>{say(`Reading ${f.name}… (big files take a few seconds)`);const {v,unk}=courseSettings(await courseOpen(f),await gnames());ask(v,unk,f.name)};
  const other=async()=>{const f=await pick();if(f)await read(f);else say('')};
  const choose=list=>{say(`<b>Files for ${esc(c.n)}</b> (newest first)<span class="grql">${list.map((x,i)=>`<label><input type="radio" name="grqp" value="${i}"${i?'':' checked'}> <b>${esc(x.f.name.replace(/\.course$/i,''))}</b> · <i>${esc(x.where)}</i> · saved ${esc(when(x.f.lastModified))}${i?'':' <span class="grqn">newest</span>'}</label>`).join('')}</span>
    <span class="grqb"><button type="button" class="btn sm go" id="grqr">Read this one</button><button type="button" class="btn sm" id="grqo">Other file…</button><button type="button" class="btn sm" id="grqc">Cancel</button></span>`,true);
   $('grqr').onclick=()=>{const i=+(q.querySelector('input[name=grqp]:checked')?.value||0);read(list[i].f).catch(bad)};
   $('grqo').onclick=()=>other().catch(bad);$('grqc').onclick=()=>say('')};
  const bad=e=>say(`Couldn't read that file: ${typeof e=='string'?e:'it may not be a 2K25 course file'}.`);
  rc.onclick=async()=>{rc.disabled=true;try{let list=[];if(cdir){say('Looking in your 2K25 folders for this course…');list=await find().catch(()=>[])}
    if(list.length){choose(list);return}
    say(cdir?'No file named for this course in your 2K25 folders: pick it.':'');await other()}
   catch(e){bad(e)}finally{rc.disabled=false}};
  if(cf){const lab=()=>{cf.textContent=cdir?`${cdir.name} folder ✓`:'Link Courses folder';cf.title=cdir?'Read course lists this course\'s files from here. Click to pick a different folder.':'Pick your 2K25 Courses folder once (Documents\\My Games\\PGA TOUR 2K25\\Courses); Read course then lists each course\'s files from it, _00New Converted and Published. Read only: nothing is ever changed there.'};lab();
   cf.onclick=async()=>{try{cdir=await showDirectoryPicker({id:'fcw-converted',mode:'read'});await alidb('readwrite',s=>s.put(cdir,'conv'));lab();say(`Linked ${cdir.name} (read only). Read course now lists this course's files from it.`)}catch(e){if(e.name!='AbortError')say('Couldn\'t open that folder.')}};
   alidb('readonly',s=>s.get('conv')).then(h=>{if(h){cdir=h;lab()}}).catch(()=>{})}}
 $('gdl').onclick=()=>fileout(`${c.s}-2k25-settings.csv`,gcsv([[c.n,k=>{const i=box.querySelector(`[data-k="${k}"]`);return i?i.value.trim():''}]]),'text/csv');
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
