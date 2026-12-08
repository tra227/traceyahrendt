import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const source = readFileSync(new URL('../static/js/print-selections.js', import.meta.url),'utf8');
test('print sizes and quantities save, edit, cancel, remove and serialize correctly', () => {
  class Element {
    constructor(data = {}) { Object.assign(this,{listeners:{},hidden:false,checked:false,value:'',dataset:{}},data); }
    addEventListener(type,fn) { (this.listeners[type] ||= []).push(fn); }
    dispatchEvent(event) { for (const fn of this.listeners[event.type] || []) fn(event); }
    focus() { this.focused=true; }
  }
  const fire=(el,type) => el.dispatchEvent({type,preventDefault(){this.prevented=true;}});
  const boxes=['001.jpg','002.jpg'].map(name=>new Element({dataset:{printPhoto:name}}));
  const summaries=boxes.map(()=>new Element()), edits=boxes.map(()=>new Element());
  const selections=new Element(), status=new Element(), button=new Element();
  const totalField=new Element(),totalBar=new Element(),totalReview=new Element(),photoSubtotal=new Element(),draftTotal=new Element();
  const review={items:[],replaceChildren(){this.items=[];},append(item){this.items.push(item);}};
  const form=new Element();
  form.querySelectorAll=()=>boxes;
  form.querySelector=selector => ({'[name="selected-photos"]':selections,'[data-selection-status]':status,'button[type="submit"]':button,'#print-review':review,'[name="print-total"]':totalField,'#print-total-bar':totalBar,'#print-total-review':totalReview}[selector] || (selector.startsWith('[data-print-summary') ? summaries[Number(selector.match(/"(\d+)"/)[1])] : edits[Number(selector.match(/"(\d+)"/)[1])]));
  const inputs=['4x6','5x7','8x10','11x14','16x20'].map((size,i)=>new Element({dataset:{printSize:size,priceCents:[1000,1500,2500,4500,8500][i]}}));
  const lineTotals=Object.fromEntries(inputs.map(input=>[input.dataset.printSize,new Element()]));
  const options=new Element(), error=new Element(), remove=new Element(), cancel=new Element(), filename=new Element();
  const dialog=new Element();
  dialog.querySelector=selector=>({'form':options,'#print-options-error':error,'.print-options-remove':remove,'#print-options-photo':filename,'#print-photo-subtotal':photoSubtotal,'#print-draft-total':draftTotal})[selector] || lineTotals[selector.match(/data-line-total="([^"]+)"/)?.[1]];
  dialog.querySelectorAll=selector=>selector==='[data-print-size]' ? inputs : [cancel];
  dialog.showModal=()=>{dialog.open=true;};
  dialog.close=()=>{dialog.open=false;fire(dialog,'close');};
  const document={querySelector:selector=>selector==='#print-selections'?form:dialog,createElement:()=>new Element(),body:{classList:{add(){},remove(){}}}};
  runInNewContext(source,{document,window:{addEventListener(){}},Event:class {constructor(type){this.type=type;}}});
  assert.equal(button.disabled,true);
  boxes[0].checked=true;fire(boxes[0],'change');
  assert.equal(dialog.open,true);
  fire(options,'submit');
  assert.equal(error.hidden,false);
  assert.equal(button.disabled,true);
  inputs[0].value='2';inputs[2].value='1';fire(inputs[0],'input');
  assert.equal(photoSubtotal.textContent,'This photo: $45.00');
  assert.equal(draftTotal.textContent,'Print total: $45.00 USD');
  assert.equal(lineTotals['4x6'].textContent,'$20.00');
  fire(options,'submit');
  assert.equal(dialog.open,false);
  assert.equal(boxes[0].checked,true);
  assert.equal(selections.value,'001.jpg — 4 × 6 inches: 2 × $10.00 = $20.00; 8 × 10 inches: 1 × $25.00 = $25.00 — subtotal $45.00');
  assert.equal(totalField.value,'$45.00 USD');
  assert.equal(review.items[0].textContent,selections.value);
  assert.equal(button.disabled,false);
  fire(edits[0],'click');
  assert.equal(inputs[0].value,'2');
  inputs[0].value='9';fire(inputs[0],'input');
  assert.equal(draftTotal.textContent,'Print total: $115.00 USD');
  fire(cancel,'click');
  assert.equal(totalField.value,'$45.00 USD');
  assert.match(selections.value,/inches: 2/);
  fire(edits[0],'click');inputs[0].value='1.5';fire(options,'submit');
  assert.equal(error.hidden,false);
  assert.match(selections.value,/inches: 2/);
  inputs[0].value='3';fire(options,'submit');
  assert.match(selections.value,/inches: 3/);
  assert.equal(totalField.value,'$55.00 USD');
  fire(boxes[1],'editprints');inputs[4].value='4';fire(options,'submit');
  assert.match(selections.value,/002.jpg — 16 × 20 inches: 4/);
  assert.equal(status.textContent,'2 photos selected');
  assert.equal(totalField.value,'$395.00 USD');
  assert.equal(totalBar.textContent,'$395.00 total');
  assert.equal(totalReview.textContent,'Print total: $395.00 USD');
  fire(edits[0],'click');fire(remove,'click');
  assert.equal(boxes[0].checked,false);
  assert.doesNotMatch(selections.value,/001.jpg/);
  assert.equal(totalField.value,'$340.00 USD');
  boxes[1].checked=false;fire(boxes[1],'change');
  assert.equal(selections.value,'');
  assert.equal(totalField.value,'$0.00 USD');
  assert.equal(button.disabled,true);
  let prevented=false;
  form.dispatchEvent({type:'submit',preventDefault(){prevented=true;}});
  assert.equal(prevented,true);
});
test('public Netlify declaration matches gallery submission schema without private data', () => {
  const declaration = readFileSync(new URL('../static/print-requests/index.html',import.meta.url),'utf8');
  assert.match(declaration,/name="print-selections"/);
  assert.match(declaration,/data-netlify="true"/);
  assert.match(declaration,/netlify-honeypot="bot-field"/);
  for (const field of ['form-name','bot-field','gallery','gallery-title','name','email','selected-photos','print-total','notes']) assert.ok(declaration.includes(`name="${field}"`));
  assert.doesNotMatch(declaration,/\.jpg|\.png/);
});
