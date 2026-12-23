import { BarcodeDetector, setZXingModuleOverrides } from 'barcode-detector/ponyfill';
import { sucheStarten } from './suche.js';
import { aufbauStarten } from './aufbau.js';
import { gemeinsamStarten } from './gemeinsam.js';
import qrcode from 'qrcode-generator';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';
// Rechenkern aus der App selbst laden (offline), nicht aus dem Netz
setZXingModuleOverrides({ locateFile: (pfad, vorne) => (pfad.endsWith('.wasm') ? wasmUrl : vorne + pfad) });

const KEY='ikea-haufen-v2';
const OLD_KEY='ikea-haufen-v1';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Bekannte Artikel: nr -> [Bezeichnung, 1 = Korpus]
const CAT={
"905.917.29":["METOD Wandschrank 80x37x60",1],
"805.917.15":["METOD Wandschrank 60x37x100",1],
"505.916.89":["METOD Hochschrank 40x37x200",1],
"905.917.05":["METOD Oberschrank mit Belüftung 60x60x40",1],
"605.916.79":["METOD Unterschrank Einbaugeräte/Spüle 80x60x80",1],
"105.917.28":["METOD Wandschrank 80x37x40",1],
"605.917.16":["METOD ME 343 Wandschrank 60x37x40",1],
"705.917.11":["METOD ME 300 Wandschrank 40x37x40",1],
"905.917.10":["METOD ME 306 Wandschrank 40x37x100",1],
"405.917.17":["METOD Wandschrank 60x37x60",1],
"305.917.27":["METOD Wandschrank 80x37x100",1],
"505.917.26":["METOD Wandschrank 60x37x80",1],
"705.683.91":["HAVSTORP Schubladenfront 80x40",0],
"905.683.90":["HAVSTORP Schubladenfront 80x20",0],
"305.683.74":["HAVSTORP Tür 60x100",0],
"105.683.70":["HAVSTORP Tür 40x200",0],
"305.683.88":["HAVSTORP Schubladenfront 60x40",0],
"905.683.71":["HAVSTORP Tür 40x40",0],
"505.683.68":["HAVSTORP Tür 40x100",0],
"205.683.79":["HAVSTORP Tür 60x40",0],
"005.683.80":["HAVSTORP Tür 60x60",0],
"905.683.66":["HAVSTORP Tür 30x60",0],
"105.683.89":["HAVSTORP Schubladenfront 80x10",0],
"505.683.73":["HAVSTORP Tür 40x80",0],
"005.683.61":["HAVSTORP Deckseite 62x220",0],
"205.683.60":["HAVSTORP Deckseite 39x86",0],
"005.725.46":["HAVSTORP Sockel 220x8",0],
"106.006.76":["KNIVSHULT Schublade mittel 80x37",0],
"306.006.61":["KNIVSHULT Schublade hoch 80x37",0],
"306.006.56":["KNIVSHULT Schublade hoch 40x37",0],
"506.006.60":["KNIVSHULT Schublade hoch 60x60",0],
"706.006.64":["KNIVSHULT Schublade hoch 80x60",0],
"506.006.98":["KNIVSHULT Schubladenfront hoch 40",0],
"706.007.01":["KNIVSHULT Schubladenfront niedrig 40",0],
"406.006.65":["KNIVSHULT Schublade niedrig 40x37",0],
"606.006.69":["KNIVSHULT Schublade niedrig 80x37",0],
"006.006.67":["KNIVSHULT Schublade niedrig 60x37",0],
"506.007.02":["KNIVSHULT Schubladenfront niedrig 60",0],
"906.007.00":["KNIVSHULT Schubladenfront hoch 80",0],
"805.248.82":["UTRUSTA Scharnier 110°",0],
"104.272.62":["UTRUSTA Scharnier 153°",0],
"405.917.84":["UTRUSTA Boden 60x37",0],
"805.917.82":["UTRUSTA Boden 40x37",0],
"704.624.79":["UTRUSTA Dämpferscharnier horizontale Tür",0],
"303.669.17":["UTRUSTA Verbindungsstück/Tür",0],
"905.917.86":["UTRUSTA Boden 80x37",0],
"705.683.72":["HAVSTORP Tür 40x60 tiefgrün",0],
"605.285.84":["MITTLED LED-Lichtleiste 60",0],
"705.285.69":["MITTLED LED-Lichtleiste 40",0],
"602.056.64":["METOD Aufhängeschiene 200",0],
"705.560.67":["METOD Bein 8 cm",0],
"406.204.80":["METOD Regalbodenschutz Spülenschrank",0],
"805.761.83":["BILLSBRO Griff 40 mm",0],
"603.351.99":["KARLBY Arbeitsplatte 246",0],
"703.351.89":["KARLBY Arbeitsplatte 186",0],
"604.612.77":["HANSBYN Wandabschlussleiste",0],
"404.449.34":["KILSVIKEN Einbauspüle 56x46",0],
"706.089.38":["SALLSJÖN Küchenmischbatterie",0],
"103.115.39":["LILLVIKEN Siphon",0],
"203.178.52":["LILLVIKEN Kappe",0],
"106.041.65":["BILRESA Fernbedienung",0],
"506.094.44":["DUBBELKISEL LED-Treiber",0],
"504.468.81":["FÖRNIMMA Anschlusskabel 3.5 m",0],
"704.636.00":["VÅGDAL Verbindungskabel 3.5 m",0],
"503.349.25":["KUNGSFORS Boden Edelstahl 60",0]
};
// Planung v2 (22.12.2026, 140 Produkte, 4.109,94 €): Artikel -> Menge
const PLAN={"005.683.61":1,"005.683.80":1,"005.725.46":2,"006.006.67":1,"103.115.39":1,"104.272.62":5,"105.683.70":1,"105.683.89":1,"105.917.28":1,"106.006.76":4,"106.041.65":2,"203.178.52":1,"205.683.60":1,"205.683.79":2,"305.683.74":1,"305.683.88":3,"305.917.27":2,"306.006.56":1,"306.006.61":2,"404.449.34":1,"405.917.17":1,"405.917.84":4,"406.006.65":1,"406.204.80":1,"503.349.25":1,"504.468.81":2,"505.683.68":3,"505.683.73":2,"505.916.89":1,"505.917.26":1,"506.006.60":1,"506.006.98":1,"506.007.02":1,"506.094.44":2,"602.056.64":5,"603.351.99":1,"604.612.77":2,"605.285.84":2,"605.916.79":1,"605.917.16":1,"606.006.69":2,"703.351.89":1,"704.624.79":2,"704.636.00":2,"705.285.69":2,"705.560.67":6,"705.683.91":3,"705.917.11":2,"706.006.64":1,"706.007.01":1,"706.089.38":1,"805.248.82":13,"805.761.83":14,"805.917.15":2,"805.917.82":6,"905.683.66":2,"905.683.71":4,"905.683.90":3,"905.917.05":1,"905.917.10":3,"906.007.00":1};
// Schränke der Planung v2: s = Nummer im Plan, k = Korpus, t = Teile mit Menge
const SCHRAENKE=[
{"s":1,"k":"305.917.27","t":{"305.917.27":1,"705.683.91":1,"905.683.90":3,"106.006.76":3,"306.006.61":1}},
{"s":2,"k":"805.917.15","t":{"805.917.15":1,"305.683.74":1,"405.917.84":1,"805.248.82":2}},
{"s":3,"k":"505.916.89","t":{"505.916.89":1,"105.683.70":1,"805.248.82":2,"805.917.82":4}},
{"s":5,"k":"905.917.05","t":{"905.917.05":1,"305.683.88":1,"506.006.60":1}},
{"s":7,"k":"605.916.79","t":{"605.916.79":1,"705.683.91":2,"106.006.76":1,"706.006.64":1,"404.449.34":1,"706.089.38":1,"103.115.39":1,"203.178.52":1,"406.204.80":1}},
{"s":8,"k":"805.917.15","t":{"805.917.15":1,"005.683.80":1,"205.683.79":1,"006.006.67":1,"506.007.02":1,"104.272.62":1,"405.917.84":1,"805.248.82":1}},
{"s":9,"k":"905.917.10","t":{"905.917.10":1,"505.683.68":1,"805.248.82":1}},
{"s":10,"k":"305.917.27","t":{"305.917.27":1,"105.683.89":1,"505.683.73":2,"306.006.61":1,"606.006.69":2,"906.007.00":1,"104.272.62":2}},
{"s":11,"k":"505.917.26","t":{"505.917.26":1,"205.683.79":1,"305.683.88":1,"605.285.84":1,"405.917.84":1,"704.624.79":1,"805.248.82":1}},
{"s":12,"k":"105.917.28","t":{"105.917.28":1,"905.683.71":2,"805.248.82":2}},
{"s":13,"k":"905.917.10","t":{"905.917.10":1,"505.683.68":1,"306.006.56":1,"506.006.98":1,"705.285.69":1,"104.272.62":1,"805.917.82":1}},
{"s":14,"k":"405.917.17","t":{"405.917.17":1,"905.683.66":2,"405.917.84":1,"805.248.82":2}},
{"s":15,"k":"905.917.10","t":{"905.917.10":1,"505.683.68":1,"406.006.65":1,"706.007.01":1,"705.285.69":1,"104.272.62":1,"805.917.82":1}},
{"s":16,"k":"605.917.16","t":{"605.917.16":1,"305.683.88":1,"605.285.84":1,"704.624.79":1}},
{"s":17,"k":"705.917.11","t":{"705.917.11":1,"905.683.71":1,"805.248.82":1}},
{"s":18,"k":"705.917.11","t":{"705.917.11":1,"905.683.71":1,"805.248.82":1}}
];

// Rückgabe-Liste aus der PPTX (fest). Dazu kommt alles, was über die Planung hinausgeht.
const RUECK={"105.917.28":1,"905.917.29":1,"705.683.72":2,"805.248.82":2,"905.917.86":1};
// Gezählt wird immer aus den Haufen, damit Löschen und +/− sofort stimmen
const menge=(p,nr)=>p.items.reduce((t,it)=>t+(it.nr===nr?(it.qty||1):0),0);
const gesamt=nr=>S.piles.reduce((t,p)=>t+menge(p,nr),0);
const rueckMenge=nr=>S.piles.filter(p=>p.kind==='rueck').reduce((t,p)=>t+menge(p,nr),0);
const pname=p=>p.kind==='rueck'?'Zurückgeben':p.sk?`Schrank ${p.sk} · ${p.title}`:p.kind==='sonder'?`Haufen ${p.title}`:`#${p.n} · ${p.title}`;
const cname=nr=>(CAT[nr]||[nr])[0];
function abgleich(){
  const zeile=(nr,q,info)=>`<div class="item"><span>${esc(cname(nr))} <small>${esc(nr)}</small></span><span class="muted">${info}</span><b>${q}×</b></div>`;
  const offen=Object.keys(RUECK).map(nr=>({nr,q:RUECK[nr]-rueckMenge(nr)})).filter(r=>r.q>0);
  const fehlt=Object.keys(PLAN).map(nr=>({nr,q:PLAN[nr]-(gesamt(nr)-rueckMenge(nr))})).filter(r=>r.q>0);
  $('back').innerHTML=`<div class="msg">Rückgabe-Liste: noch nicht gescannt</div>${offen.map(r=>zeile(r.nr,r.q,'')).join('')||'<span class="ok">Alles auf dem Haufen Zurückgeben</span>'}`;
  $('abg').innerHTML=`<details><summary class="msg">Planung v2: noch ${fehlt.reduce((t,r)=>t+r.q,0)} von 140 Teilen nicht gescannt</summary>${fehlt.map(r=>zeile(r.nr,r.q,`von ${PLAN[r.nr]}`)).join('')||'<span class="ok">Alles da</span>'}</details>`;
}

let S=load();
delete S.zaehl;
// Vorhandene Korpus-Haufen den Schränken der Planung zuordnen
S.piles.forEach(p=>{if(p.kind==='korpus'&&!p.sk&&p.nr){const c=freierSchrank(p.nr);if(c)p.sk=c.s}});
ordnen();
function fresh(){return{piles:[],rem:{},n:1,mont:[]}}
// Feste Kennungen: gleiche Haufen heißen auf jedem Handy gleich und lassen sich zusammenführen
function festeId(p){return p.sk?'s'+p.sk:p.kind==='rueck'?'rueck':p.kind==='sonder'?'g-'+encodeURIComponent(p.title.slice(0,60)):p.id}
function ordnen(){
  if(!Array.isArray(S.mont)){try{S.mont=JSON.parse(localStorage.getItem('ikea-aufbau-v1')).fertig||[]}catch(e){S.mont=[]}}
  S.rem=S.rem||{};
  const da=new Map();
  for(const p of S.piles){
    const alt=p.id,id=festeId(p);
    if(alt!==id){for(const k in S.rem)if(S.rem[k]===alt)S.rem[k]=id;p.id=id}
    const q=da.get(id);
    if(q)p.items.forEach(it=>{const g=q.items.find(x=>it.nr?x.nr===it.nr:x.name===it.name);if(g)g.qty=(g.qty||1)+(it.qty||1);else q.items.push(it)});
    else da.set(id,p);
  }
  S.piles=[...da.values()];
}
function load(){
  try{
    const d=JSON.parse(localStorage.getItem(KEY));
    if(d&&Array.isArray(d.piles))return d;
  }catch(e){}
  try{ // Migration von Version 1
    const o=JSON.parse(localStorage.getItem(OLD_KEY));
    if(o&&Array.isArray(o.piles)){
      o.piles.forEach(p=>p.items.forEach(it=>{if(!it.qty)it.qty=1}));
      return o;
    }
  }catch(e){}
  return fresh();
}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
let gemeinsam=null;
function save(){persist();renderPiles();abgleich();if(gemeinsam)gemeinsam.geaendert()}

function norm(v){const d=v.replace(/\D/g,'');return d.length===8?d.slice(0,3)+'.'+d.slice(3,6)+'.'+d.slice(6):v.trim()}
function widthOf(t){const m=/(\d+)\s*x\s*\d+/i.exec(t||'')||/(\d+)\s*cm/i.exec(t||'');return m?+m[1]:null}
function groupOf(t){
  if(/Spüle|Mischbatt|Siphon|Kappe/i.test(t))return 'Spüle';
  if(/Arbeitsplatte|Wandabschluss/i.test(t))return 'Arbeitsplatte';
  if(/LED|Treiber|Fernbedienung|Kabel/i.test(t))return 'Beleuchtung';
  if(/Griff/i.test(t))return 'Griffe';
  if(/KUNGSFORS/i.test(t))return 'Regal';
  if(/Sockel|Bein|Aufhängeschiene|Deckseite/i.test(t))return 'Sockel & Deckseiten';
  return null;
}
function newId(){return 'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function mkPile(kind,title,nr){const p={id:newId(),n:S.n++,kind,title,nr:nr||null,w:kind==='korpus'?widthOf(title):null,items:[]};p.id=festeId(p);const da=S.piles.find(x=>x.id===p.id);if(da)return da;S.piles.push(p);return p}
function addItem(p,nr,name,lief){
  if(!S.piles.includes(p))S.piles.push(p);
  const same=p.items.find(it=>(nr?it.nr===nr:it.name===name));
  if(same){same.qty=(same.qty||1)+1;return}
  p.items.push({nr:nr||null,name:name||'',lief,qty:1,ts:Date.now()});
}
function pileById(id){return S.piles.find(p=>p.id===id)}
function deletePile(p){S.piles=S.piles.filter(x=>x!==p);for(const k in S.rem)if(S.rem[k]===p.id)delete S.rem[k]}

function suggest(label){
  const g=groupOf(label);
  if(g==='Spüle'){
    const k=S.piles.find(p=>p.kind==='korpus'&&p.nr==='605.916.79');
    if(k)return{id:k.id,why:'gehört zum Spülen-Korpus'};
    const s=S.piles.find(p=>p.kind==='sonder'&&p.title==='Spüle');
    return s?{id:s.id,why:'Spüle-Haufen'}:{neu:'Spüle',why:'Spüle'};
  }
  if(g){
    const s=S.piles.find(p=>p.kind==='sonder'&&p.title===g);
    return s?{id:s.id,why:'Gruppe '+g}:{neu:g,why:'Gruppe '+g};
  }
  const w=widthOf(label);
  if(w){const k=S.piles.find(p=>p.kind==='korpus'&&p.w===w);if(k)return{id:k.id,why:`Breite ${w} cm passt`}}
  return null;
}

function setRes(html){$('res').innerHTML=html}

// Schrank dieses Korpus-Typs, für den noch kein Korpus gescannt ist
function freierSchrank(nr){return SCHRAENKE.find(c=>c.k===nr&&!S.piles.some(p=>p.sk===c.s&&menge(p,nr)>0))}
function schrankHaufen(c){
  let p=S.piles.find(x=>x.sk===c.s);
  if(!p){p=mkPile('korpus',cname(c.k).replace(/^METOD /,''),c.k);p.sk=c.s;p.id=festeId(p)}
  return p;
}
// Schrank, der dieses Teil laut Planung noch braucht. Zuerst die, deren Haufen schon liegt.
function schrankFuer(nr){
  const braucht=SCHRAENKE.filter(c=>{const p=S.piles.find(x=>x.sk===c.s);return (c.t[nr]||0)>(p?menge(p,nr):0)});
  return braucht.find(c=>S.piles.some(p=>p.sk===c.s))||braucht[0]||null;
}
// Zurück geht: PPTX-Liste, danach alles, was über die Planung hinausgeht (nur bekannte Artikel)
function gehtZurueck(nr){
  return rueckMenge(nr)<Math.max(RUECK[nr]||0,gesamt(nr)+1-(PLAN[nr]||0));
}
// Teil ablegen und groß anzeigen, wohin es gehört
function ablegen(p,nr,label,neu,zusatz){
  addItem(p,nr,label,null);
  save();
  setRes(`<div class="ziel ${p.kind}"><small>${neu?'Neuer Haufen':'Auf den Haufen'}</small><b>${esc(pname(p))}</b><span>${esc(label)}</span>${zusatz?`<span>${esc(zusatz)}</span>`:''}</div>
    <button class="sec" id="undo">Rückgängig</button>`);
  $('undo').onclick=()=>{
    const i=p.items.findIndex(it=>nr?it.nr===nr:it.name===label);
    if(i>=0)changeItem(p.id,i,-1);
    setRes('<span class="muted">Rückgängig gemacht.</span>');
  };
  clearInputs();
}

function checkInput(){
  const raw=$('nr').value.trim(), nm=$('nm').value.trim();
  if(!raw&&!nm){setRes('<span class="warn">Bitte Artikelnummer oder Bezeichnung eingeben.</span>');return}
  const nr=raw?norm(raw):'';
  const cat=nr&&CAT[nr];
  const label=nm||(cat?cat[0]:nr);
  const key=nr||nm.toLowerCase();
  if(cat){
    if(gehtZurueck(nr)){
      let p=S.piles.find(x=>x.kind==='rueck');const neu=!p;
      if(!p)p=mkPile('rueck','Zurückgeben',null);
      return ablegen(p,nr,label,neu);
    }
    const c=cat[1]===1?freierSchrank(nr):schrankFuer(nr);
    if(c){
      const neu=!S.piles.some(p=>p.sk===c.s);
      const p=schrankHaufen(c);
      const da=cat[1]===1||menge(p,c.k)>0;
      return ablegen(p,nr,label,neu,da?'':'Der Korpus dazu ist noch nicht gescannt.');
    }
    const g=groupOf(label);
    if(g){
      let p=S.piles.find(x=>x.kind==='sonder'&&x.title===g);const neu=!p;
      if(!p)p=mkPile('sonder',g,null);
      return ablegen(p,nr,label,neu);
    }
    return partFlow(nr,label,key);
  }
  setRes(`<div class="msg">Unbekannter Artikel${nr?' '+esc(nr):''}: ${esc(label)}</div>
    <div class="muted">Ist das ein Korpus (Schrank-Grundkörper)?</div>
    <div class="row" style="margin-top:6px"><button id="isK">Ja, Korpus: neuer Haufen</button><button class="sec" id="isP">Nein, Zubehör</button></div>`);
  $('isK').onclick=()=>korpusFlow(nr,label);
  $('isP').onclick=()=>partFlow(nr,label,key);
}

function korpusFlow(nr,label){
  const dupes=S.piles.filter(p=>p.kind==='korpus'&&nr&&p.nr===nr).length;
  const p=mkPile('korpus',label,nr);
  addItem(p,nr,label,null);
  save();
  setRes(`<div class="msg ok">Neuer Haufen #${p.n}: ${esc(p.title)}</div>`+
    (dupes?`<div class="warn">Diesen Korpus-Typ gibt es schon in ${dupes} anderem Haufen. Das ist bei gleichen Schränken normal. Falls du dich verscannt hast:</div><button class="sec danger" id="undo">Haufen #${p.n} rückgängig machen</button>`:'')
  );
  if($('undo'))$('undo').onclick=()=>{deletePile(p);save();setRes('<span class="muted">Rückgängig gemacht.</span>')};
  clearInputs();
}

function partFlow(nr,label,key){
  const remId=S.rem[key];
  const remPile=remId&&pileById(remId);
  if(remPile){
    setRes(`<div class="msg">Gehört zu ${esc(pname(remPile))}</div>
      <div class="row"><button id="put">Dorthin legen</button><button class="sec" id="other">Anders wählen</button></div>
      <div id="chooser"></div>`);
    $('put').onclick=()=>placeInto(remPile,nr,label,null);
    $('other').onclick=()=>showChooser(nr,label,key,null);
    return;
  }
  const sug=suggest(label);
  const sp=sug&&sug.id?pileById(sug.id):null;
  setRes(`<div class="msg">${esc(label)}</div>`+
    (sp?`<div class="ok">Vorschlag: ${esc(pname(sp))} <small>(${esc(sug.why)})</small></div>`:
      sug&&sug.neu?`<div class="warn">Vorschlag: neuer Haufen „${esc(sug.neu)}“ <small>(${esc(sug.why)})</small></div>`:
      `<div class="warn">Kein eindeutiger Vorschlag.</div>`)+
    `<div class="row"><button id="accept">${sp?'Passt, dorthin legen':sug&&sug.neu?'Passt, neuer Haufen':'Auswählen'}</button></div><div id="chooser"></div>`);
  $('accept').onclick=()=>{
    if(sp)placeInto(sp,nr,label,key);
    else if(sug&&sug.neu){const p=mkPile('sonder',sug.neu,null);placeInto(p,nr,label,key)}
    else showChooser(nr,label,key,sug);
  };
}

function showChooser(nr,label,key,sug){
  const opts=S.piles.map(p=>`<option value="${p.id}" ${sug&&sug.id===p.id?'selected':''}>${esc(pname(p))}</option>`).join('');
  $('chooser').innerHTML=`<div class="card">
    <label>Haufen</label>
    <select id="pick"><option value="__new">+ Neuer Sonder-Haufen</option>${opts}</select>
    <div id="newBox" style="margin-top:8px"><label>Name des neuen Haufens</label><input id="newT" value="${esc(sug&&sug.neu||groupOf(label)||'')}"></div>
    <label style="display:block;margin-top:8px"><input type="checkbox" id="remember" checked style="width:auto"> Zuordnung für dieses Teil merken</label>
    <div class="row" style="margin-top:8px"><button id="place">Hierhin legen</button></div></div>`;
  const pick=$('pick');
  if(sug&&sug.id)pick.value=sug.id;
  const sync=()=>{$('newBox').style.display=pick.value==='__new'?'block':'none'};
  pick.onchange=sync;sync();
  $('place').onclick=()=>{
    let p;
    if(pick.value==='__new'){const t=$('newT').value.trim();if(!t)return;p=mkPile('sonder',t,null)}
    else p=pileById(pick.value);
    placeInto(p,nr,label,$('remember').checked?key:null);
  };
}

function placeInto(p,nr,label,rememberKey){
  if(!p)return;
  addItem(p,nr,label,null);
  if(rememberKey)S.rem[rememberKey]=p.id;
  save();
  setRes(`<div class="msg ok">Gelegt in ${esc(pname(p))}</div>`);
  clearInputs();
}

function clearInputs(){$('nr').value='';$('nm').value=''}

function renderPiles(){
  const k=S.piles.filter(p=>p.kind==='korpus'&&(!p.sk||menge(p,p.nr)>0)).length;
  $('cnt').textContent=`· ${k} von ${SCHRAENKE.length} Korpussen · ${S.piles.length} Haufen`;
  const teile=S.piles.reduce((t,p)=>t+p.items.reduce((u,it)=>u+(it.qty||1),0),0);
  $('sum').textContent=`Teile in den Haufen: ${teile}`;
  const list=[...S.piles].sort((a,b)=>(b.kind==='rueck')-(a.kind==='rueck')||(a.sk||99)-(b.sk||99)||a.n-b.n);
  const offen=p=>{const c=p.sk&&SCHRAENKE.find(x=>x.s===p.sk);if(!c)return '';const f=Object.keys(c.t).map(nr=>[nr,c.t[nr]-menge(p,nr)]).filter(x=>x[1]>0);return f.length?`<p class="muted">Fehlt noch: ${f.map(x=>x[1]+'× '+esc(cname(x[0]))).join(', ')}</p>`:'<p class="ok">Vollständig</p>'};
  const zuviel=p=>{const c=p.sk&&SCHRAENKE.find(x=>x.s===p.sk);if(!c)return '';const f=p.items.map(it=>[it.name,(it.qty||1)-(it.nr&&c.t[it.nr]||0)]).filter(x=>x[1]>0);return f.length?`<p class="warn">Mehr als geplant: ${f.map(x=>x[1]+'× '+esc(x[0])).join(', ')}</p>`:''};
  $('piles').innerHTML=list.length?list.map(p=>`<div class="card pile ${p.kind}">
    <div class="row"><b>${esc(pname(p))}</b><small>${p.items.reduce((s,it)=>s+(it.qty||1),0)} Teile</small></div>
    ${p.items.map((it,i)=>`<div class="item">
      <span>${esc(it.name)}${it.nr?` <small>${esc(it.nr)}</small>`:''}</span>
      <span class="r">
        <button class="sec small" data-dec="${p.id}:${i}">−</button>
        <b>${it.qty||1}×</b>
        <button class="sec small" data-inc="${p.id}:${i}">+</button>
        <button class="sec danger small" data-del="${p.id}:${i}">×</button>
      </span></div>`).join('')}${offen(p)}${zuviel(p)}
  </div>`).join(''):'<p class="muted">Noch keine Haufen. Scanne den ersten Korpus.</p>';
}

function changeItem(pid,i,delta){
  const p=pileById(pid);if(!p||!p.items[i])return;
  const it=p.items[i];
  it.qty=(it.qty||1)+delta;
  if(it.qty<=0)p.items.splice(i,1);
  if(!p.items.length)deletePile(p);
  save();
}
$('piles').onclick=e=>{
  const t=e.target.closest('[data-dec],[data-inc],[data-del]');if(!t)return;
  if(t.dataset.dec){const[pid,i]=t.dataset.dec.split(':');return changeItem(pid,+i,-1)}
  if(t.dataset.inc){const[pid,i]=t.dataset.inc.split(':');return changeItem(pid,+i,1)}
  const[pid,i]=t.dataset.del.split(':');
  const p=pileById(pid);if(!p)return;
  p.items.splice(+i,1);
  if(!p.items.length)deletePile(p);
  save();
};

$('go').onclick=checkInput;
$('nr').addEventListener('keydown',e=>{if(e.key==='Enter')checkInput()});
$('nm').addEventListener('keydown',e=>{if(e.key==='Enter')checkInput()});
$('photoBtn').onclick=startScan;
$('stopScan').onclick=stopScan;
let scanTimer=null, scanStream=null, scanBusy=false, scanStart=false, scanSpur=null, licht=false, nah=false;
// Mögliche Artikelnummern aus einem Code. Quadratischer Code (Data Matrix): Nummer steht hinter der Kennung 240.
function nummern(f){
  const d=String(f.rawValue||'').replace(/\D/g,''), m=/^\d{0,3}?240(\d{8})/.exec(d), l=[];
  if(m)l.push(norm(m[1]));
  if(d.length>=8)l.push(norm(d.slice(0,8)));
  return l;
}
// Bekannter Artikel, der der Bildmitte am nächsten ist. Unbekannte nur, wenn sie zweimal gleich gelesen werden.
let unbekannt='';
function artikelAus(funde,b,h){
  const weit=f=>{const r=f.boundingBox;return r?Math.hypot(r.x+r.width/2-b/2,2*(r.y+r.height/2-h/2)):0};
  const l=[...funde].sort((x,y)=>weit(x)-weit(y));
  for(const f of l){const t=nummern(f).find(n=>CAT[n]);if(t){unbekannt='';return t}}
  for(const f of l){
    const quadrat=/qr|matrix|aztec|pdf|maxi/.test(f.format||''), d=nummern(f);
    if(!d.length||(quadrat&&d.length<2))continue;
    if(unbekannt===d[0]){unbekannt='';return d[0]}
    unbekannt=d[0];return '';
  }
  return '';
}
// Bildausschnitt fürs Lesen: nur was man im Kamerafenster sieht, reihum verschieden aufbereitet
const leinwand=document.createElement('canvas'), stift=leinwand.getContext('2d',{willReadFrequently:true});
function ausschnitt(v,art){
  const feld=v.parentNode, k=Math.max(feld.clientWidth/v.videoWidth,feld.clientHeight/v.videoHeight)||1;
  let b=Math.min(v.videoWidth,feld.clientWidth/k), h=Math.min(v.videoHeight,v.parentNode.querySelector('.marke').offsetHeight/k*1.1);
  if(nah){b/=2;h/=2}
  if(art===3){b*=.6;h*=.7}
  const f=art===3||nah?Math.min(2,1400/b):Math.min(1,1920/b);
  leinwand.width=Math.round(b*f);leinwand.height=Math.round(h*f);
  stift.drawImage(v,(v.videoWidth-b)/2,(v.videoHeight-h)/2,b,h,0,0,leinwand.width,leinwand.height);
  const bild=stift.getImageData(0,0,leinwand.width,leinwand.height);
  if(art)kontrast(bild,art===2?9:1);
  return bild;
}
// Blassen Druck auf Karton verstärken. mittel>1 mittelt senkrecht und glättet so die Pappstruktur in den Strichen.
function kontrast(bild,mittel){
  const {data:p,width:b,height:h}=bild,n=b*h,g=new Float32Array(n),st=new Uint32Array(256);
  for(let i=0;i<n;i++)g[i]=.3*p[4*i]+.59*p[4*i+1]+.11*p[4*i+2];
  let q=g;
  if(mittel>1){
    q=new Float32Array(n);const r=mittel>>1;
    for(let x=0;x<b;x++){
      let s=0,z=0;
      for(let y=0;y<Math.min(r,h);y++){s+=g[y*b+x];z++}
      for(let y=0;y<h;y++){
        if(y+r<h){s+=g[(y+r)*b+x];z++}
        if(y-r-1>=0){s-=g[(y-r-1)*b+x];z--}
        q[y*b+x]=s/z;
      }
    }
  }
  for(let i=0;i<n;i++)st[q[i]|0]++;
  let lo=0,hi=255,s=0;
  while(lo<255&&(s+=st[lo])<n*.02)lo++;
  s=0;while(hi>0&&(s+=st[hi])<n*.02)hi--;
  const f=255/Math.max(12,hi-lo);
  for(let i=0;i<n;i++){const w=(q[i]-lo)*f;p[4*i]=p[4*i+1]=p[4*i+2]=w}
}
// Kamera für beide Ansichten. Ruft gefunden(nr) bei jedem Lesen auf, gibt bei Fehler einen Text zurück.
async function kameraAn(v,gefunden,lesefehler){
  if(scanStream||scanStart)return 'Kamera läuft schon.';
  scanStart=true;
  let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:2560},height:{ideal:1440}},audio:false})}
  catch(err){scanStart=false;return 'Bitte den Kamerazugriff für Chrome in den iPhone-Einstellungen erlauben. ('+(err&&err.name||'unbekannt')+')'}
  scanStart=false;
  scanStream=stream;scanSpur=stream.getVideoTracks()[0];licht=nah=false;unbekannt='';
  const kann=faehig();
  try{if(kann.focusMode&&kann.focusMode.includes('continuous'))await scanSpur.applyConstraints({advanced:[{focusMode:'continuous'}]})}catch(e){}
  hilfen('');
  // iPhone behält sonst beim zweiten Start die alte Bildgröße: jedes Mal ein frisches Videofeld
  const frisch=v.cloneNode();v.replaceWith(frisch);v=frisch;
  v.setAttribute('playsinline','');
  v.muted=true;
  v.srcObject=stream;
  await v.play().catch(()=>{});
  const det=new BarcodeDetector();
  let runde=0;
  scanTimer=setInterval(async()=>{
    if(scanBusy||scanStream!==stream||v.readyState<2||!v.clientWidth)return;
    scanBusy=true;
    try{
      const bild=ausschnitt(v,runde++%4);
      const nr=artikelAus(await det.detect(bild)||[],bild.width,bild.height);
      if(nr&&scanStream===stream)gefunden(nr);
    }catch(e){if(scanStream===stream)lesefehler((e&&e.message)||String(e))}
    scanBusy=false;
  },120);
  return '';
}
// Taschenlampe und Zoom (Knöpfe unter beiden Kamerabildern)
function faehig(){try{return scanSpur&&scanSpur.getCapabilities&&scanSpur.getCapabilities()||{}}catch(e){return {}}}
function hilfen(text){
  document.querySelectorAll('[data-licht]').forEach(k=>{k.textContent=licht?'🔦 Licht aus':'🔦 Licht an';k.className=licht?'on':'sec'});
  document.querySelectorAll('[data-nah]').forEach(k=>{k.textContent=nah?'🔍 Zoom aus':'🔍 Zoom 2×';k.className=nah?'on':'sec'});
  document.querySelectorAll('.kamera').forEach(k=>k.classList.toggle('nah',nah));
  document.querySelectorAll('[data-kamtext]').forEach(k=>{k.textContent=text});
}
document.querySelectorAll('[data-licht]').forEach(k=>k.onclick=async()=>{
  if(!scanSpur)return;
  licht=!licht;let text='';
  try{await scanSpur.applyConstraints({advanced:[{torch:licht}]});if(licht&&scanSpur.getSettings().torch!==true&&!faehig().torch)throw 0}
  catch(e){licht=false;text='Das Licht lässt sich in diesem Browser nicht einschalten.'}
  hilfen(text);
});
// Zoom rechnet die App selbst: Bild und gelesener Ausschnitt werden gleich vergrößert
document.querySelectorAll('[data-nah]').forEach(k=>k.onclick=()=>{nah=!nah;hilfen('')});
function kameraAus(){
  clearInterval(scanTimer);scanTimer=null;scanBusy=false;scanSpur=null;
  if(scanStream){scanStream.getTracks().forEach(t=>t.stop());scanStream=null}
  $('vid').srcObject=null;$('vidSuche').srcObject=null;
}
async function startScan(){
  $('scanBox').style.display='block';$('scanBox').classList.add('scannt');
  setRes('<span class="muted">Kamera läuft … Strichcode mittig halten.</span>');
  const f=await kameraAn($('vid'),nr=>{stopScan();$('nr').value=nr;checkInput()},m=>hilfen('Lesefehler: '+m));
  if(f&&!scanStream){$('scanBox').style.display='none';$('scanBox').classList.remove('scannt');setRes('<span class="warn">Kamera nicht gestartet. '+esc(f)+'</span>')}
}
function stopScan(){kameraAus();$('scanBox').style.display='none';$('scanBox').classList.remove('scannt')}

$('copy').onclick=()=>{
  const txt=[...S.piles].sort((a,b)=>a.n-b.n).map(p=>pname(p)+'\n'+p.items.map(i=>`  - ${(i.qty||1)}x ${i.name}${i.nr?' ('+i.nr+')':''}`).join('\n')).join('\n\n');
  navigator.clipboard?.writeText(txt).then(()=>setRes('<span class="ok">Übersicht kopiert.</span>')).catch(()=>setRes('<span class="warn">Kopieren nicht möglich. Bitte manuell markieren.</span>'));
};
let armed=false;
$('reset').onclick=()=>{
  if(!armed){armed=true;$('reset').textContent=gemeinsam&&gemeinsam.an()?'Für ALLE Handys löschen?':'Wirklich löschen?';setTimeout(()=>{armed=false;$('reset').textContent='Alles zurücksetzen'},4000);return}
  {const m=S.mont;S=fresh();S.mont=m}save();setRes('<span class="muted">Alles zurückgesetzt.</span>');armed=false;$('reset').textContent='Alles zurücksetzen';
};

renderPiles();
abgleich();

// Umschalter Sortieren / Teil suchen / Aufbauen
const suche=sucheStarten({CAT,PLAN,RUECK,SCHRAENKE,esc,kameraAn,kameraAus});
const ANSICHTEN={sortieren:'tSort',suchen:'tSuch',aufbauen:'tBau'};
function ansicht(a){
  if(!ANSICHTEN[a])a='sortieren';
  suche.stopp();if(scanStream)stopScan();
  for(const k in ANSICHTEN){$(k).style.display=k===a?'block':'none';$(ANSICHTEN[k]).className=k===a?'on':'sec'}
  try{localStorage.setItem('ikea-ansicht',a)}catch(e){}
}
const aufbau=aufbauStarten({CAT,SCHRAENKE,esc,fertig:()=>S.mont,setzeFertig:l=>{S.mont=l;save()},suchen:(n,w)=>{suche.waehle(n,w);ansicht('suchen');window.scrollTo(0,0)}});
for(const k in ANSICHTEN)$(ANSICHTEN[k]).onclick=()=>ansicht(k);
let start='sortieren';try{start=localStorage.getItem('ikea-ansicht')||start}catch(e){}
ansicht(start);
gemeinsam=gemeinsamStarten({S:()=>S,esc,
  holen:()=>{S=load();ordnen()},
  zeichnen:()=>{renderPiles();abgleich();aufbau.zeige()},
  ablegenLokal:persist,
  qr:t=>{const q=qrcode(0,'M');q.addData(t);q.make();return q.createSvgTag({cellSize:4,margin:16,scalable:true})}});
window.appLaeuft=true;
