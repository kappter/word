import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {parseLexicon,assemble,createChoices,checkWord,labelPart} from "../scripts/morph-engine.mjs";
const data=JSON.parse(readFileSync(new URL("../data/word-lab-bank.json",import.meta.url),"utf8"));
const lexicon=parseLexicon(readFileSync(new URL("../data/scowl-us.txt",import.meta.url),"utf8")+"\n"+readFileSync(new URL("../data/scowl-us-large-extra.txt",import.meta.url),"utf8"));
const byId=new Map(data.parts.map(p=>[p.id,p]));
test("reference and curated bank contain unique valid records",()=>{
  assert.equal(lexicon.size,126738);
  assert.equal(data.parts.length,byId.size);
  assert.equal(data.rounds.length,new Set(data.rounds.map(r=>r.word)).size);
  assert.ok(data.rounds.length>=100);
  data.rounds.forEach(r=>{ assert.equal(assemble(r.parts.map(id=>byId.get(id))),r.word);assert.ok(lexicon.has(r.word),r.word);});
});
test("all curated records generate exactly one listed choice at both difficulties",()=>{
  let seed=789;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
  for(const round of data.rounds)for(const n of [2,4])for(let i=0;i<8;i++){
    const choices=createChoices(round,data.parts,lexicon,n,random);
    assert.equal(choices.length,n);
    assert.equal(new Set(choices.map(c=>c.word)).size,n);
    assert.equal(choices.filter(c=>c.listed).length,1);
    choices.forEach(c=>{
      assert.equal(lexicon.has(c.word),c.listed);
      assert.equal(assemble(c.parts.map(id=>byId.get(id))),c.word);
      if(!c.listed){
        assert.equal(c.parts.filter((id,i)=>id!==round.parts[i]).length,1);
        c.parts.forEach((id,i)=>assert.equal(byId.get(id).kind,byId.get(round.parts[i]).kind));
      }
    });
  }
});
test("unknown spellings are unlisted, not assumed real and unsupported punctuation stays distinct",()=>{
  assert.equal(checkWord(" Astronomy ",lexicon),"listed");
  assert.equal(checkWord("cosmography",lexicon),"listed");
  assert.equal(checkWord("astro- nomy",lexicon),"unsupported");
  assert.equal(checkWord("xqxzzyx",lexicon),"unlisted");
  assert.equal(checkWord("a",lexicon),"unsupported");
});
test("parts use different hyphen conventions",()=>{
  assert.equal(labelPart(byId.get("p:pre")),"pre–");
  assert.equal(labelPart(byId.get("s:ville")),"–ville");
  assert.equal(labelPart(byId.get("r:word")),"word");
});
