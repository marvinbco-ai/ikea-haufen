// Gemeinsam nutzen: gleicht Haufen und Montage-Haken mit anderen Handys ab.
import { leer, flach, unterschied, anwenden, einsetzen } from './kern.js';
const KEY='ikea-gemeinsam-v1';
export function gemeinsamStarten({S,holen,zeichnen,ablegenLokal,qr,esc}){
  const $=id=>document.getElementById(id);
  const zufall=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>'abcdefghijklmnopqrstuvwxyz234567'[b&31]).join('');
  const lies=()=>{try{return JSON.parse(localStorage.getItem(KEY))||null}catch(e){return null}};
  let G=lies(), basis=flach(S()), unterwegs=false, uhr=null, aktiv=Date.now(), offen=false, frage=null, zustand='';
  const merke=()=>{try{if(G)localStorage.setItem(KEY,JSON.stringify(G));else localStorage.removeItem(KEY)}catch(e){}};
  const link=()=>location.origin+'/#raum='+G.raum;

  // Nach jeder Änderung in der App: Unterschied vormerken
  function geaendert(){
    if(!G)return;
    const neu=flach(S()),ops=unterschied(basis,neu);
    basis=neu;
    if(!ops.length)return;
    const l=G.warte[G.warte.length-1];
    if(l&&!l.raus&&l.ops.length<500)l.ops.push(...ops);else G.warte.push({seq:++G.seq,ops});
    merke();aktiv=Date.now();plane(300);
  }
  function plane(ms){clearTimeout(uhr);if(G&&!document.hidden)uhr=setTimeout(abgleich,ms)}
  async function abgleich(){
    if(!G||unterwegs||document.hidden)return;
    unterwegs=true;
    const g=G,b=g.warte[0];
    if(b&&!b.raus){b.raus=1;merke()}
    let pause=Date.now()-aktiv<120000?4000:15000;
    const abbruch=new AbortController(),t=setTimeout(()=>abbruch.abort(),10000);
    try{
      const a=await fetch('/api/sync',{method:'POST',headers:{'content-type':'application/json'},signal:abbruch.signal,
        body:JSON.stringify({raum:g.raum,client:g.client,seq:b?b.seq:0,ops:b?b.ops:[],ver:g.ver,neu:!!g.neu})});
      const d=await a.json().catch(()=>({}));
      if(G===g&&!document.hidden){
        if(a.ok){
          if(b)g.warte.shift();
          delete g.neu;
          if(d.stand){
            if(b||g.ver!==d.ver)aktiv=b?aktiv:Date.now();
            g.ver=d.ver;
            g.warte.forEach(w=>anwenden(d.stand,w.ops));
            einsetzen(S(),d.stand);basis=flach(S());
            ablegenLokal();zeichnen();
          }
          merke();zustand='ok';
          if(g.warte.length)pause=100;
        }else if(a.status===404){zustand='weg';pause=60000}
        else{zustand='fehler';pause=15000}
      }
    }catch(e){zustand='netz';pause=8000}
    clearTimeout(t);unterwegs=false;zeige();plane(pause);
  }

  function beitreten(raum,neu){
    try{const alt=localStorage.getItem('ikea-haufen-v2');if(alt&&!neu)localStorage.setItem('ikea-sicherung',alt)}catch(e){}
    G={raum,client:zufall(12),seq:0,ver:0,warte:[]};
    if(neu){G.neu=true;basis=leer();geaendert()}
    else{einsetzen(S(),leer());basis=flach(S());ablegenLokal();zeichnen()}
    merke();zustand='start';plane(50);
  }
  function linkPruefen(){
    const m=/^#raum=([a-z0-9]{26})$/.exec(location.hash);if(!m)return;
    history.replaceState(null,'',location.pathname);
    if(G&&G.raum===m[1])return;
    if(S().piles.length||S().mont.length){frage=m[1];offen=true}else{beitreten(m[1],false);offen=false}
    zeige();
  }
  const TEXT={ok:'✓ abgeglichen',netz:'Kein Netz, wird nachgeholt',fehler:'Abgleich gestört, neuer Versuch läuft',weg:'Dieser Link ist nicht mehr gültig',start:'Verbinde …','':'Verbinde …'};
  function zeige(){
    const n=G?G.warte.reduce((t,w)=>t+w.ops.length,0):0;
    $('gemBtn').textContent=G?'👥 Gemeinsam':'👥 Gemeinsam nutzen';
    $('gemStatus').textContent=G?TEXT[zustand]+(n&&zustand!=='ok'?` (${n} offen)`:''):'';
    $('gemStatus').className=zustand==='ok'?'ok':'warn';
    const k=$('gemBox');k.style.display=offen?'block':'none';
    if(!offen){k.dataset.art='';return}
    const art=frage?'frage':G?'an'+G.raum:'aus';
    if(k.dataset.art===art)return;
    k.dataset.art=art;
    if(frage){
      k.innerHTML=`<div class="msg">Gemeinsamen Haufen beitreten?</div><p>Auf diesem Handy liegen schon Haufen oder Montage-Haken. Sie werden durch den gemeinsamen Stand ersetzt.</p><div class="row"><button id="gemJa">Beitreten</button><button class="sec" id="gemNein">Abbrechen</button></div>`;
      $('gemJa').onclick=()=>{const r=frage;frage=null;offen=false;beitreten(r,false);zeige()};
      $('gemNein').onclick=()=>{frage=null;offen=false;zeige()};
    }else if(!G){
      k.innerHTML=`<div class="msg">Gemeinsam nutzen</div><p>Haufen und montierte Schränke werden dann auf allen Handys mit dem Link gleich angezeigt. Deine bisherigen Haufen bleiben erhalten.</p><p class="muted">Die Daten liegen dafür im Internet auf dem Server der App. Wer den Link hat, kann mitlesen und ändern.</p><button id="gemAn">Link erstellen</button>`;
      $('gemAn').onclick=()=>{beitreten(zufall(26),true);zeige()};
    }else{
      k.innerHTML=`<div class="msg">Link für das andere Handy</div><p>Den Code mit der Kamera-App scannen oder den Link schicken.</p><div class="qr">${qr(link())}</div>
        <button id="gemSend" style="width:100%">Link senden</button><p class="muted" id="gemInfo">Gib den Link nur weiter, wenn die Person auch ändern darf.</p>
        <button class="sec" id="gemAus" style="width:100%">Auf diesem Handy beenden</button>`;
      $('gemSend').onclick=async()=>{
        if(navigator.share){try{await navigator.share({title:'IKEA-Haufen',text:'Unsere IKEA-Haufen',url:link()})}catch(e){}return}
        try{await navigator.clipboard.writeText(link());$('gemInfo').textContent='Link kopiert.'}catch(e){$('gemInfo').textContent=link()}
      };
      let sicher=false;
      $('gemAus').onclick=()=>{
        if(!sicher){sicher=true;$('gemAus').textContent='Wirklich beenden? Die Haufen bleiben hier als Kopie';return}
        G=null;zustand='';clearTimeout(uhr);merke();offen=false;zeige();
      };
    }
  }
  $('gemBtn').onclick=()=>{offen=!offen;frage=null;zeige()};
  // Mehrere offene Tabs: beim Zurückkommen den zuletzt gespeicherten Stand nehmen
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){clearTimeout(uhr);return}
    holen();G=lies();basis=flach(S());aktiv=Date.now();zeichnen();zeige();plane(50);
  });
  window.addEventListener('online',()=>plane(50));
  window.addEventListener('hashchange',linkPruefen);
  if(G&&G.warte.length)G.warte.forEach(w=>{w.raus=1});
  linkPruefen();zeige();plane(50);
  return{geaendert,an:()=>!!G};
}
