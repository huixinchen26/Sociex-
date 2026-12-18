import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const read = path=>readFileSync(join(process.argv[2] || 'dist',path),'utf8');
const product=read('index.html');
const manifest=JSON.parse(product.match(/<script type="application\/json" id="sociex-guide">([^<]+)<\/script>/)?.[1] || 'null');
assert(manifest?.schema===1,'Missing product guide manifest. Build from main with Vite.');
const snapshot=JSON.parse(read('docs/sync.json'));
assert.equal(snapshot.revision,manifest.revision,'Publish the complete dist/docs with the same product build');
assert.deepEqual(snapshot.nav,JSON.parse(read('docs/nav.json')));
assert(read('docs/index.html').includes('app.js?v='+snapshot.revision));
const ids=snapshot.nav.flatMap(([,items])=>items.map(([id])=>id));
for(const id of ids) {
  const expected=snapshot.templates[id].replace(/{{(\w+)}}/g,(_,key)=>{
    assert(Object.hasOwn(manifest.fields,key),key);
    return manifest.fields[key];
  });
  assert.equal(read('docs/pages/'+id+'.md'),expected,'Stale page '+id);
}
console.log('Verified '+ids.length+' pages and '+Object.keys(manifest.fields).length+' fields for '+snapshot.revision);
