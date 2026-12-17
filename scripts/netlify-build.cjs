const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const files = [
  'index.html','admin.html','compass.html','radar.html','services.html','policies.html','favicon.ico',
  'assets/logo.png','assets/symbol.png','assets/admin-ui.js','assets/compass.js','assets/radar.js','assets/services.js','assets/tool-nav.css'
];
fs.rmSync(dist,{recursive:true,force:true});
for (const name of files) {
  const target=path.join(dist,name);
  fs.mkdirSync(path.dirname(target), {recursive:true});
  fs.copyFileSync(path.join(root,name),target);
}
console.log('NAEV static site ready:',files.length,'public files. Backend files excluded.');
