// Nach dem Bauen: Programm direkt in die Seite schreiben. So passen Seite und Programm immer zusammen,
// auch während Cloudflare gerade von einer Version auf die nächste umschaltet.
import fs from 'node:fs';
const ordner=process.argv[2]||'dist';
let html=fs.readFileSync(ordner+'/index.html','utf8');
const re=/<script\b[^>]*\btype="module"[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g;
const treffer=[...html.matchAll(re)];
if(treffer.length!==1)throw new Error('Erwartet genau ein Programm in index.html, gefunden: '+treffer.length);
const js=fs.readFileSync(ordner+'/'+treffer[0][1].replace(/^\.?\//,''),'utf8');
if(/\bfrom\s*["']\.|\bimport\s*\(?\s*["']\.|import\.meta\.url/.test(js))throw new Error('Programm verweist auf weitere Dateien');
html=html.replace(treffer[0][0],()=>'<script type="module">'+js.replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--')+'</script>');
fs.writeFileSync(ordner+'/index.html',html);
console.log('Programm eingebettet:',js.length,'Zeichen');
