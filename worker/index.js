// Server: App ausliefern und unter /api/sync den gemeinsamen Stand abgleichen.
import { DurableObject } from 'cloudflare:workers';
import { leer, anwenden, gueltig } from '../src/kern.js';
const TAG=86400000, HALTBAR=180*TAG;
const antwort=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{'content-type':'application/json','cache-control':'no-store'}});

export class Raum extends DurableObject{
  async fetch(anfrage){
    const {client,seq,ops,ver,neu}=await anfrage.json();
    let r=await this.ctx.storage.get('stand');
    if(!r){
      if(!neu)return antwort({fehler:'unbekannt'},404);
      r={ver:0,z:leer(),c:{},t:0};
    }
    if(ops.length&&seq>(r.c[client]||0)){
      anwenden(r.z,ops);
      if(Object.keys(r.z.p).length>300||JSON.stringify(r.z).length>500000)return antwort({fehler:'zu gross'},413);
      if(!r.c[client]&&Object.keys(r.c).length>=50)return antwort({fehler:'zu viele Geraete'},403);
      r.c[client]=seq;r.ver++;
      const jetzt=Date.now();
      if(jetzt-r.t>TAG){r.t=jetzt;await this.ctx.storage.setAlarm(jetzt+HALTBAR)}
      await this.ctx.storage.put('stand',r);
    }else if(neu&&!r.ver){r.ver=1;r.t=Date.now();await this.ctx.storage.setAlarm(r.t+HALTBAR);await this.ctx.storage.put('stand',r)}
    return antwort(r.ver===ver?{ver:r.ver}:{ver:r.ver,stand:r.z});
  }
  // Nach 180 Tagen ohne Änderung löschen
  async alarm(){await this.ctx.storage.deleteAll()}
}
export default {
  async fetch(anfrage,env){
    const url=new URL(anfrage.url);
    if(!url.pathname.startsWith('/api/'))return env.ASSETS.fetch(anfrage);
    if(url.pathname!=='/api/sync'||anfrage.method!=='POST')return antwort({fehler:'nicht gefunden'},404);
    const her=anfrage.headers.get('origin');
    if(her&&her!==url.origin)return antwort({fehler:'nicht erlaubt'},403);
    const roh=await anfrage.text();
    if(roh.length>300000)return antwort({fehler:'zu gross'},413);
    let d;try{d=JSON.parse(roh)}catch(e){return antwort({fehler:'ungueltig'},400)}
    if(!d||!/^[a-z0-9]{26}$/.test(d.raum)||!/^[a-z0-9]{12}$/.test(d.client)||!Number.isInteger(d.seq)||!Number.isInteger(d.ver)||!gueltig(d.ops))return antwort({fehler:'ungueltig'},400);
    return env.RAUM.get(env.RAUM.idFromName(d.raum)).fetch('https://raum/',{method:'POST',body:JSON.stringify({client:d.client,seq:d.seq,ops:d.ops,ver:d.ver,neu:d.neu===true})});
  }
};
