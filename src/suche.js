// Teil suchen: Schrank in der Zeichnung antippen, Teile-Art anhaken, Kartons scannen.
// Ändert nichts an den Haufen.
const KEY='ikea-suche-v1';
// Lage laut Planung v2 (Seiten 27 bis 29), in mm: x von links, y über dem Boden. w/h = Linien der Fronten
const BREITE=3590, HOEHE=2520;
export const WAENDE={
  gegen:{titel:'Gegenüber der Spüle',tuer:[2505,945,2100],platten:[[1850,630,1080]],
    hinweis:'Schrank 3 steht rechts an der Seitenwand.',
    s:{8:[50,1480,600,1000,[600]],9:[650,1480,400,1000],17:[1050,2080,400,400],18:[1450,2080,400,400],
       10:[1050,1080,800,1000,[100,200],200],11:[1850,1680,600,800,[400]],1:[1050,80,800,1000,[400,600,800]],
       2:[1850,80,600,1000],3:[3215,80,375,2000]}},
  spuele:{titel:'Wand mit Spüle',tuer:[720,780,2100],platten:[[0,720,480],[1500,2090,880]],hinweis:'',
    s:{12:[710,2080,800,400,[],0],13:[1510,1480,400,1000],14:[1910,1880,600,600,[],0],16:[1910,1480,600,400],
       15:[2510,1480,400,1000],5:[110,80,600,400],7:[2172,80,800,800,[400]]}}
};
const ARTEN=['Korpus','Türen und Fronten','Schubladen','Böden','Scharniere','Licht','Spüle und Zubehör'];
export function artVon(nr,CAT){
  const c=CAT[nr];
  if(c[1]===1)return 'Korpus';
  if(/charnier/.test(c[0]))return 'Scharniere';
  if(/KNIVSHULT/.test(c[0]))return 'Schubladen';
  if(/HAVSTORP/.test(c[0]))return 'Türen und Fronten';
  if(/UTRUSTA Boden/.test(c[0]))return 'Böden';
  if(/MITTLED/.test(c[0]))return 'Licht';
  return 'Spüle und Zubehör';
}

// Wand als Zeichnung, klasse(n) färbt den Schrank
export function zeichne(wand,CAT,SCHRAENKE,klasse){
    const w=WAENDE[wand],Y=(y,h)=>HOEHE-y-h;
    const [tx,tw,th]=w.tuer;
    let o=`<rect class="raum" x="0" y="0" width="${BREITE}" height="${HOEHE}"/><rect class="tuer" x="${tx}" y="${HOEHE-th}" width="${tw}" height="${th}"/><text class="klein" x="${tx+tw/2}" y="${HOEHE-900}">Tür</text>`;
    o+=w.platten.map(([x,b,y])=>`<rect class="platte" x="${x}" y="${Y(y,38)}" width="${b}" height="38"/>`).join('');
    for(const s of Object.keys(w.s)){
      const [x,y,b,h,quer=[],mitte]=w.s[s],n=+s,kl=klasse(n);
      const m=/(\d+)x(\d+)x(\d+)/.exec(CAT[SCHRAENKE.find(c=>c.s===n).k][0]);
      o+=`<g class="schrank${kl}" data-s="${n}" role="button" tabindex="0" aria-pressed="${!!kl}" aria-label="Schrank ${n}, ${m[1]} mal ${m[3]}">
        <rect x="${x}" y="${Y(y,h)}" width="${b}" height="${h}"/>
        ${quer.map(q=>`<line x1="${x}" x2="${x+b}" y1="${HOEHE-y-q}" y2="${HOEHE-y-q}"/>`).join('')}
        ${mitte!==undefined?`<line x1="${x+b/2}" x2="${x+b/2}" y1="${Y(y,h)}" y2="${HOEHE-y-mitte}"/>`:''}
        <text x="${x+b/2}" y="${Y(y,h)+h/2+30}">${n}</text><text class="klein" x="${x+b/2}" y="${Y(y,h)+h/2+140}">${m[1]}x${m[3]}</text></g>`;
    }
    return `<svg viewBox="-15 -15 ${BREITE+30} ${HOEHE+30}">${o}</svg>`;
}

export function sucheStarten({CAT,PLAN,RUECK,SCHRAENKE,esc,kameraAn,kameraAus}){
  const $=id=>document.getElementById(id);
  let Z={wand:'gegen',sel:[],arten:['Korpus'],lose:[],da:{},mehrere:false};
  try{Z={...Z,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch(e){}
  if(!Z.mehrere)Z.sel=Z.sel.slice(-1);
  const merke=()=>{try{localStorage.setItem(KEY,JSON.stringify(Z))}catch(e){}};
  const schrank=s=>SCHRAENKE.find(c=>c.s===s);
  const inSchrank=new Set(SCHRAENKE.flatMap(c=>Object.keys(c.t)));
  const LOSE=Object.keys(PLAN).filter(nr=>!inSchrank.has(nr)).sort((a,b)=>CAT[a][0].localeCompare(CAT[b][0],'de'));
  let laeuft=false, fertig=false, loseOffen=Z.lose.length>0;

  function arten(){const a=new Set(Z.sel.flatMap(s=>Object.keys(schrank(s).t).map(nr=>artVon(nr,CAT))));return ARTEN.filter(x=>a.has(x))}
  // Gesuchte Teile: Artikel -> {n, wo}
  function ziel(){
    const z={};
    Z.sel.forEach(s=>{const t=schrank(s).t;Object.keys(t).forEach(nr=>{
      if(!Z.arten.includes(artVon(nr,CAT)))return;
      z[nr]=z[nr]||{n:0,wo:[]};z[nr].n+=t[nr];z[nr].wo.push(s);
    })});
    Z.lose.forEach(nr=>{z[nr]={n:PLAN[nr],wo:[]}});
    return z;
  }
  const da=(nr,n)=>Math.min(Z.da[nr]||0,n);
  const woText=wo=>wo.length?`Schrank ${wo.join(' + ')}`:'';

  function zeichnung(){
    $('plan').innerHTML=zeichne(Z.wand,CAT,SCHRAENKE,n=>Z.sel.includes(n)?' an':'');
    $('planHinweis').textContent=WAENDE[Z.wand].hinweis;
  }
  function liste(){
    const z=ziel();
    return Object.keys(z).map(nr=>{
      const {n,wo}=z[nr],d=da(nr,n),f=d>=n;
      return `<button class="teil${f?' fertig':''}" data-ab="${nr}"><span class="haken">${f?'✓':''}</span><span><b>${esc(CAT[nr][0])}</b><small>${nr}${wo.length?' · '+woText(wo):''}</small></span><span>${n>1||d?`${d} von ${n}`:'1×'}</span></button>`;
    }).join('');
  }
  function stand(){const z=ziel(),k=Object.keys(z);return{alle:k.reduce((t,nr)=>t+z[nr].n,0),da:k.reduce((t,nr)=>t+da(nr,z[nr].n),0)}}
  function zeige(){
    ['gegen','spuele'].forEach(w=>{$('w_'+w).className=Z.wand===w?'on':'sec'});
    zeichnung();
    $('arten').innerHTML=Z.sel.length?`<b>Schrank ${[...Z.sel].sort((a,b)=>a-b).join(', ')}: Was suchst Du?</b><div class="chips">${arten().map(a=>`<label class="chip"><input type="checkbox" data-art="${a}" ${Z.arten.includes(a)?'checked':''}>${a}</label>`).join('')}</div>`:`<p class="muted">Tippe in der Zeichnung auf ${Z.mehrere?'einen oder mehrere Schränke':'einen Schrank'}.</p>`;
    $('loseBtn').textContent=(loseOffen?'▾':'▸')+' Sonstige Teile (Griffe, Sockel, Arbeitsplatten …)';
    $('lose').innerHTML=loseOffen?`<div class="chips">${LOSE.map(nr=>`<label class="chip"><input type="checkbox" data-lose="${nr}" ${Z.lose.includes(nr)?'checked':''}>${esc(CAT[nr][0])}</label>`).join('')}</div>`:'';
    listeZeigen();
  }
  function listeZeigen(){
    const st=stand();
    $('suchListe').innerHTML=st.alle?`<div class="msg">${st.da} von ${st.alle} gefunden</div>${liste()}<p class="muted">Zum Abhaken ohne Scan auf ein Teil tippen.</p>`:'';
    $('suchStart').style.display=st.alle&&!laeuft?'block':'none';
    $('suchStart').textContent=st.da&&st.da<st.alle?'Suche fortsetzen':'Suche starten';
    $('suchNeu').style.display=st.da&&!laeuft?'inline-block':'none';
    $('auswahl').style.display=laeuft||fertig?'none':'block';
    $('suchKamera').style.display=laeuft||fertig?'block':'none';
    $('suchKamera').classList.toggle('scannt',laeuft);
    $('vidSuche').parentNode.style.display=fertig?'none':'block';
    $('suchStopp').textContent=fertig?'Neue Suche':'Kamera aus / Auswahl ändern';
    if(fertig)$('suchStart').style.display=$('suchNeu').style.display='none';
  }

  // Ton: Stummschalter umgehen, wo der Browser es erlaubt
  let ton=null;
  function tonBereit(){
    try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
    try{ton=ton||new (window.AudioContext||window.webkitAudioContext)();ton.resume()}catch(e){}
  }
  function piep(folge){
    if(!ton)return;
    try{folge.forEach((f,i)=>{const o=ton.createOscillator(),l=ton.createGain(),t=ton.currentTime+i*.16;o.frequency.value=f;l.gain.setValueAtTime(.4,t);l.gain.exponentialRampToValueAtTime(.001,t+.15);o.connect(l).connect(ton.destination);o.start(t);o.stop(t+.16)})}catch(e){}
  }
  let zurueckTimer=null;
  function signal(art,gross,klein){
    clearTimeout(zurueckTimer);
    $('signal').className='signal '+art;
    $('signal').innerHTML=`<b>${esc(gross)}</b><span>${esc(klein)}</span>`;
    if(art!=='bereit'&&art!=='ende')zurueckTimer=setTimeout(bereit,art==='ja'?3500:2000);
  }
  const bereit=()=>{const s=stand();signal('bereit','Strichcode ins Bild halten',`${s.da} von ${s.alle} gefunden`)};

  let letzter=null,letzteZeit=0;
  function gelesen(nr){
    const jetzt=Date.now(),gleich=nr===letzter&&jetzt-letzteZeit<2000;
    letzter=nr;letzteZeit=jetzt; // derselbe Karton zählt erst wieder, wenn der Code 2 Sekunden weg war
    if(gleich)return;
    const z=ziel(),t=z[nr];
    if(t){
      if(da(nr,t.n)>=t.n){signal('nein',t.n>1?'Schon alle gefunden':'Schon gefunden',CAT[nr][0]);return}
      Z.da[nr]=(Z.da[nr]||0)+1;merke();
      const s=stand(),ende=s.da>=s.alle;
      const offen=t.wo.length?woText(t.wo):'Sonstige Teile';
      signal(ende?'ende':'ja','✓ '+CAT[nr][0],ende?`${offen} · Alles gefunden!`:`${offen} · ${s.da} von ${s.alle}`);
      piep(ende?[880,1175,1568,2093]:[1400,1900]);
      if(ende){fertig=true;stopp();window.scrollTo(0,0)}else listeZeigen();
      return;
    }
    if(!CAT[nr]){signal('nein','Nicht im Plan',nr);return}
    const wo=SCHRAENKE.filter(c=>c.t[nr]).map(c=>c.s);
    signal('nein','Nicht gesucht',CAT[nr][0]+(wo.length?` · gehört zu Schrank ${wo.join(', ')}`:PLAN[nr]?' · Sonstige Teile':RUECK[nr]?' · Zurückgeben':' · nicht im Plan'));
  }
  let sperre=null;
  async function start(){
    tonBereit();letzter=null;
    const s=stand();if(s.da>=s.alle)Z.da={};
    laeuft=true;fertig=false;listeZeigen();bereit();
    const fehler=await kameraAn($('vidSuche'),gelesen,m=>signal('nein','Lesefehler',m));
    if(fehler){laeuft=false;listeZeigen();$('suchKamera').style.display='block';signal('nein','Kamera nicht gestartet',fehler);clearTimeout(zurueckTimer);return}
    try{sperre=await navigator.wakeLock.request('screen')}catch(e){}
  }
  function stopp(){
    kameraAus();laeuft=false;listeZeigen();
    try{sperre&&sperre.release()}catch(e){}
    sperre=null;
  }
  const neu=()=>{Z.da={};merke();$('suchKamera').style.display='none';zeige()};

  $('w_gegen').onclick=()=>{Z.wand='gegen';merke();zeige()};
  $('w_spuele').onclick=()=>{Z.wand='spuele';merke();zeige()};
  const tipp=e=>{
    const g=e.target.closest('[data-s]');if(!g)return;
    const n=+g.dataset.s;
    Z.sel=Z.sel.includes(n)?Z.sel.filter(x=>x!==n):Z.mehrere?[...Z.sel,n]:[n];
    // Gibt es die angehakten Teile hier nicht, wieder mit dem Korpus beginnen
    if(Z.sel.length&&!arten().some(a=>Z.arten.includes(a)))Z.arten=['Korpus'];
    neu();
  };
  $('mehrere').checked=Z.mehrere;
  $('mehrere').onchange=e=>{
    Z.mehrere=e.target.checked;
    if(!Z.mehrere&&Z.sel.length>1){Z.sel=Z.sel.slice(-1);neu()}else{merke();zeige()}
  };
  $('plan').onclick=tipp;
  $('plan').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tipp(e)}};
  $('arten').onchange=e=>{const a=e.target.dataset.art;Z.arten=e.target.checked?[...Z.arten,a]:Z.arten.filter(x=>x!==a);neu()};
  $('lose').onchange=e=>{const a=e.target.dataset.lose;Z.lose=e.target.checked?[...Z.lose,a]:Z.lose.filter(x=>x!==a);neu()};
  $('loseBtn').onclick=()=>{loseOffen=!loseOffen;zeige()};
  $('suchListe').onclick=e=>{
    const b=e.target.closest('[data-ab]');if(!b)return;
    const nr=b.dataset.ab,n=ziel()[nr].n;Z.da[nr]=da(nr,n)>=n?0:n;merke();listeZeigen();if(laeuft)bereit();
  };
  $('suchStart').onclick=start;
  $('suchStopp').onclick=()=>{if(fertig){fertig=false;Z.sel=[];Z.lose=[];Z.arten=['Korpus'];loseOffen=false;neu()}else stopp()};
  $('suchNeu').onclick=neu;
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&laeuft)stopp()});
  zeige();
  return{stopp:()=>{if(laeuft)stopp()},waehle:(n,w)=>{if(laeuft)stopp();fertig=false;Z.wand=w;Z.sel=[n];Z.lose=[];Z.arten=arten();neu()}};
}
