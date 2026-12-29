import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// Lightweight DOM/event harness. Verifies the controller wiring with the
// actual bank and lexicon without pretending to be a layout/browser test.
class Element {
  constructor(tag="div") {
    this.tagName=tag.toUpperCase();this.children=[];this.events={};this.hidden=false;
    this.disabled=false;this.value="";this.style={};this.className="";this._text="";
    this.classList={add:c=>this.className+=(this.className?" ":"")+c};
  }
  set textContent(s){this._text=String(s);this.children=[]}
  get textContent(){return this._text+this.children.map(c=>c.textContent).join("")}
  append(...items){this.children.push(...items)}
  replaceChildren(...items){this.children=[...items];this._text=""}
  addEventListener(event,fn){(this.events[event]??=[]).push(fn)}
  trigger(event){for(const fn of this.events[event]||[])fn({preventDefault(){}})}
  click(){if(!this.disabled)this.trigger("click")}
  setAttribute(k,v){this[k]=v}
  focus(){}
}
const storage = new Map;
globalThis.localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
globalThis.location={search:""};
globalThis.window={scrollTo(){}};
globalThis.fetch=async url=>({ok:true,text:async()=>readFileSync(url,"utf8"),json:async()=>JSON.parse(readFileSync(url,"utf8"))});
function dom(filename, initial={}){
  const html=readFileSync(new URL("../"+filename,import.meta.url),"utf8");
  const ids=new Map([...html.matchAll(/<([a-z]+)[^>]*?\bid="([^"]+)"/gi)].map(m=>[m[2],new Element(m[1])]));
  for(const [k,v] of Object.entries(initial))ids.get(k).value=v;
  globalThis.document={getElementById:id=>ids.get(id),createElement:tag=>new Element(tag),addEventListener(){},activeElement:null};
  return Object.fromEntries(ids);
}
async function ready(node){for(let i=0;i<20&&!node.hidden;i++)await new Promise(r=>setImmediate(r));assert.ok(node.hidden,"controller failed to initialize")}
test("Real Words controls render, lock a result, update score, and resume",async()=>{
  const d=dom("real-words.html",{theme:"all",difficulty:"2"});
  await import("../scripts/real-words.mjs");await ready(d["load-status"]);
  assert.equal(d.choices.children.length,2);d.choices.children[0].click();
  assert.equal(d.feedback.hidden,false);assert.match(d.score.textContent,/^[01] \/ 1$/);
  assert.ok(d.choices.children.every(c=>c.disabled));
  assert.equal(d.choices.children.filter(c=>c.className.includes("correct")&&!c.className.includes("incorrect")).length,1);
  d.next.click();assert.equal(d["round-number"].textContent,"2");
  d.difficulty.value="4";d.difficulty.trigger("change");assert.equal(d.choices.children.length,4);
  assert.equal(d.score.textContent,"0 / 0");
});
test("Word Lab controls assemble, reveal, accrete, save lineage, and undo",async()=>{
  const d=dom("word-lab.html",{kind:"all","custom-kind":"root / base",hypothesis:"listed"});
  await import("../scripts/word-lab.mjs");await ready(d["load-status"]);
  assert.equal(d.assembly.textContent,"astrology");
  d.check.click();assert.match(d.result.textContent,/Listed in our reference/);
  d.meaning.value="Testing a discovery";d.save.click();
  assert.equal(d.history.children.length,1);
  const saved=JSON.parse(storage.get("word-lab-v1"));assert.equal(saved.discoveries[0].parts.length,2);
  d.clear.click();assert.equal(d.assembly.textContent,"—");d.undo.click();assert.equal(d.assembly.textContent,"astrology");
  d["custom-term"].value="zazz";d["custom-gloss"].value="playful sparkle";d["custom-form"].trigger("submit");
  assert.match(d["custom-message"].textContent,/Added/);
  assert.equal(d["bank-list"].children.length,1);
  d["bank-list"].children[0].click();assert.equal(d.assembly.textContent,"astrologyzazz");
  d.spelling.value="xqxzzyx";d.spelling.trigger("input");assert.equal(d.result.hidden,true);
  d.check.click();assert.match(d.result.textContent,/Not listed in our reference/);
});
