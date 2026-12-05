import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const source = readFileSync(new URL('../static/js/print-selections.js', import.meta.url),'utf8');
test('print selections serialize filenames, update count and prevent empty requests', () => {
  const listeners = {};
  const boxes = ['001.jpg','002.jpg'].map(name => ({checked:false, dataset:{printPhoto:name}, addEventListener(event, fn){this.change=fn;}, focus(){this.focused=true;}}));
  const selections = {value:''}, status = {}, button = {};
  const form = {
    querySelectorAll: () => boxes,
    querySelector: selector => ({'[name="selected-photos"]':selections,'[data-selection-status]':status,'button[type="submit"]':button})[selector],
    addEventListener: (event, fn) => { listeners[event] = fn; }
  };
  runInNewContext(source,{document:{querySelector:()=>form},window:{addEventListener:(event,fn)=>{listeners[event]=fn;}}});
  assert.equal(button.disabled,true);
  boxes[0].checked=true; boxes[0].change();
  assert.equal(selections.value,'001.jpg');
  assert.equal(status.textContent,'1 photo selected');
  assert.equal(button.disabled,false);
  boxes[1].checked=true;
  listeners.submit({preventDefault(){assert.fail('Valid selections blocked');}});
  assert.equal(selections.value,'001.jpg\n002.jpg');
  boxes[0].checked=false; boxes[1].checked=false;
  let blocked=false;
  listeners.submit({preventDefault(){blocked=true;}});
  assert.equal(blocked,true);
  assert.equal(boxes[0].focused,true);
  assert.equal(selections.value,'');
});
test('public Netlify declaration matches gallery submission schema without private data', () => {
  const declaration = readFileSync(new URL('../static/print-requests/index.html',import.meta.url),'utf8');
  assert.match(declaration,/name="print-selections"/);
  assert.match(declaration,/data-netlify="true"/);
  assert.match(declaration,/netlify-honeypot="bot-field"/);
  for (const field of ['form-name','bot-field','gallery','gallery-title','name','email','selected-photos','notes']) assert.ok(declaration.includes(`name="${field}"`));
  assert.doesNotMatch(declaration,/\.jpg|\.png/);
});
