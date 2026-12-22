// Aufbauen: Lage und Teile je Schrank zeigen, montierte Schränke abhaken.
import { WAENDE, zeichne } from './suche.js';
const KEY='ikea-aufbau-v1', BREITE=3590, HOEHE=2520;
// Vorschlag: obere Schränke zuerst, dann die unteren, zuletzt der Hochschrank
const FOLGE=[8,9,17,18,10,11,12,13,14,16,15,1,2,5,7,3];
const NOTIZ={
  1:'Auf 8 cm Füße mit Sockel stellen.',2:'Auf 8 cm Füße mit Sockel stellen.',
  3:'Die Zeichnung zeigt 8 cm Sockel. In der Produktmitteilung steht aber: ohne Füße und Sockel, auf den niedrigen Unterschrank stellen, Arbeitsplatte eventuell anpassen. Vorher klären.',
  4:'',11:'Tür so einstellen, dass sie nicht gegen die Decke stößt.',16:'Tür so einstellen, dass sie nicht gegen die Tür darüber stößt.'
};
export function aufbauStarten({CAT,SCHRAENKE,esc,suchen,fertig,setzeFertig}){
  const $=id=>document.getElementById(id);
  let Z={wand:'gegen',akt:null};
  try{Z={...Z,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch(e){}
  const merke=()=>{try{localStorage.setItem(KEY,JSON.stringify(Z))}catch(e){}};
  const cm=mm=>String(mm/10).replace('.',',')+' cm';
  const wandVon=s=>WAENDE.gegen.s[s]?'gegen':'spuele';
  const naechster=()=>FOLGE.find(s=>!fertig().includes(s));
  function detail(){
    const s=Z.akt;if(!s)return '<p class="muted">Tippe auf einen Schrank, dann siehst Du Maße und Teile.</p>';
    const c=SCHRAENKE.find(x=>x.s===s),[x,y,b,h]=WAENDE[wandVon(s)].s[s],da=fertig().includes(s);
    const masse=[['Unterkante über dem Boden',cm(y)],['Oberkante über dem Boden',cm(y+h)],['Abstand zur Decke',cm(HOEHE-y-h)]];
    if(s===3)masse.push(['Platz','rechte Seitenwand, in der Ecke neben der Tür']);
    else masse.push(['Linke Kante bis linke Wand',cm(x)],['Rechte Kante bis rechte Wand',cm(BREITE-x-b)]);
    return `<div class="msg" style="font-size:19px">Schrank ${s} · ${esc(CAT[c.k][0].replace(/^METOD /,''))}</div>
      ${masse.map(m=>`<div class="item"><span>${m[0]}</span><b style="text-align:right">${m[1]}</b></div>`).join('')}
      ${NOTIZ[s]?`<p class="warn">${NOTIZ[s]}</p>`:''}
      <button id="abHaken" class="${da?'sec':'gruen'}" style="width:100%;font-size:18px;padding:13px">${da?'Doch nicht montiert':'✓ Montiert'}</button>
      <div class="msg" style="margin-top:10px">Teile</div>
      ${Object.keys(c.t).map(nr=>`<div class="item"><span>${esc(CAT[nr][0])} <small>${nr}</small></span><b>${c.t[nr]}×</b></div>`).join('')}
      <button class="sec" id="abSuch" style="width:100%;margin-top:8px">Diese Teile suchen</button>`;
  }
  function zeige(){
    ['gegen','spuele'].forEach(w=>{$('a_'+w).className=Z.wand===w?'on':'sec'});
    $('abPlan').innerHTML=zeichne(Z.wand,CAT,SCHRAENKE,n=>(fertig().includes(n)?' fertig':'')+(Z.akt===n?' akt':''));
    $('abHinweis').textContent=WAENDE[Z.wand].hinweis;
    const n=naechster();
    $('abStand').innerHTML=`<b>${fertig().length} von ${SCHRAENKE.length} montiert</b>`+(n?` <button class="sec" id="abNext">Als Nächstes: Schrank ${n}</button>`:' <span class="ok">Alles steht und hängt!</span>');
    $('abDetail').innerHTML=detail();
    if(n)$('abNext').onclick=()=>{Z.akt=n;Z.wand=wandVon(n);merke();zeige()};
    if(Z.akt){
      $('abHaken').onclick=()=>{const s=Z.akt;setzeFertig(fertig().includes(s)?fertig().filter(q=>q!==s):[...fertig(),s]);zeige()};
      $('abSuch').onclick=()=>suchen(Z.akt,wandVon(Z.akt));
    }
  }
  $('a_gegen').onclick=()=>{Z.wand='gegen';Z.akt=null;merke();zeige()};
  $('a_spuele').onclick=()=>{Z.wand='spuele';Z.akt=null;merke();zeige()};
  const tipp=e=>{const g=e.target.closest('[data-s]');if(!g)return;Z.akt=+g.dataset.s;merke();zeige()};
  $('abPlan').onclick=tipp;
  $('abPlan').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tipp(e)}};
  zeige();
  return{zeige};
}
