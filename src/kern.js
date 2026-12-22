// Gemeinsamer Stand: reine Rechenregeln, genutzt von App und Server.
// Mengen werden als Änderung (+1/−1) übertragen, damit gleichzeitige Scans beide zählen.
export const leer=()=>({p:{},i:{},r:{},m:{}});
const KOPF=['n','kind','title','nr','w','sk'];
const teilKey=it=>it.nr||'n:'+it.name;
const hat=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);

// App-Zustand -> flacher Stand
export function flach(S){
  const z=leer();
  for(const p of S.piles){
    z.p[p.id]=Object.fromEntries(KOPF.filter(k=>p[k]!=null).map(k=>[k,p[k]]));
    const t=z.i[p.id]={};
    for(const it of p.items){const k=teilKey(it);if(t[k])t[k].q+=it.qty||1;else t[k]={nr:it.nr||null,name:it.name||'',q:it.qty||1}}
  }
  Object.assign(z.r,S.rem);
  for(const s of S.mont||[])z.m[s]=1;
  return z;
}
// Was hat sich von a nach b geändert?
export function unterschied(a,b){
  const o=[],weg=[];
  for(const id in b.p){
    const x=a.i[id]||{},y=b.i[id]||{},t=[];
    let mehr=!hat(a.p,id);
    for(const k in y){const d=y[k].q-(hat(x,k)?x[k].q:0);if(d){t.push({a:'i',id,k,d,nr:y[k].nr,name:y[k].name});if(d>0)mehr=true}}
    for(const k in x)if(!hat(y,k))t.push({a:'i',id,k,d:-x[k].q});
    if(mehr)o.push({a:'p',id,v:b.p[id]});
    o.push(...t);
  }
  for(const id in a.p)if(!hat(b.p,id)){
    for(const k in a.i[id]||{})o.push({a:'i',id,k,d:-a.i[id][k].q});
    weg.push({a:'p',id,v:null});
  }
  o.push(...weg);
  for(const k in b.r)if(a.r[k]!==b.r[k])o.push({a:'r',k,v:b.r[k]});
  for(const k in a.r)if(!hat(b.r,k))o.push({a:'r',k,v:null});
  for(const k in b.m)if(!a.m[k])o.push({a:'m',k,v:1});
  for(const k in a.m)if(!b.m[k])o.push({a:'m',k,v:0});
  return o;
}
export function anwenden(z,ops){
  for(const o of ops){
    if(o.a==='p'){
      if(o.v){if(!hat(z.p,o.id)){z.p[o.id]=o.v;z.i[o.id]=z.i[o.id]||{}}}
      // Ein Haufen verschwindet nur, wenn niemand inzwischen etwas dazugelegt hat
      else if(!Object.keys(z.i[o.id]||{}).length){delete z.p[o.id];delete z.i[o.id]}
    }else if(o.a==='i'){
      if(!hat(z.p,o.id))continue;
      const t=z.i[o.id];
      if(hat(t,o.k)){t[o.k].q+=o.d;if(t[o.k].q<=0)delete t[o.k]}
      else if(o.d>0)t[o.k]={nr:o.nr||null,name:o.name||'',q:o.d};
    }else if(o.a==='r'){if(o.v)z.r[o.k]=o.v;else delete z.r[o.k]}
    else if(o.a==='m'){if(o.v)z.m[o.k]=1;else delete z.m[o.k]}
  }
  return z;
}
// Flachen Stand in den App-Zustand schreiben. Vorhandene Haufen-Objekte bleiben erhalten.
export function einsetzen(S,z){
  const alt=new Map(S.piles.map(p=>[p.id,p]));
  S.piles=Object.keys(z.p).map(id=>{
    const p=alt.get(id)||{id,items:[]};
    KOPF.forEach(k=>{if(z.p[id][k]!=null)p[k]=z.p[id][k];else if(k!=='sk')p[k]=null});
    p.items.splice(0,p.items.length,...Object.values(z.i[id]||{}).map(t=>({nr:t.nr,name:t.name,qty:t.q})));
    return p;
  }).filter(p=>p.items.length);
  S.rem={...z.r};
  S.mont=Object.keys(z.m).map(Number);
  S.n=Math.max(S.n||1,1+Math.max(0,...S.piles.map(p=>p.n||0)));
}
// Eingaben von außen prüfen
const boes=k=>k==='__proto__'||k==='constructor'||k==='prototype';
const text=(x,n)=>typeof x==='string'&&x.length<=n&&!boes(x);
const zahl=x=>Number.isInteger(x)&&Math.abs(x)<100000;
const kennung=x=>text(x,400)&&/^[\w%.!~*()'-]+$/.test(x);
export function gueltig(ops){
  return Array.isArray(ops)&&ops.length<=2000&&ops.every(o=>{
    if(!o||typeof o!=='object')return false;
    if(o.a==='p')return kennung(o.id)&&(o.v===null||(typeof o.v==='object'&&['korpus','sonder','rueck'].includes(o.v.kind)&&text(o.v.title,200)&&zahl(o.v.n)&&(o.v.nr==null||text(o.v.nr,60))&&(o.v.w==null||zahl(o.v.w))&&(o.v.sk==null||zahl(o.v.sk))&&Object.keys(o.v).every(k=>KOPF.includes(k))));
    if(o.a==='i')return kennung(o.id)&&text(o.k,220)&&zahl(o.d)&&(o.nr==null||text(o.nr,60))&&(o.name==null||text(o.name,200));
    if(o.a==='r')return text(o.k,220)&&(o.v===null||kennung(o.v));
    if(o.a==='m')return /^\d{1,2}$/.test(o.k)&&(o.v===0||o.v===1);
    return false;
  });
}
