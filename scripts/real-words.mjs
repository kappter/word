import {loadResources, createChoices, shuffled, labelPart} from "./morph-engine.mjs";
const $=id=>document.getElementById(id);
const el=(name,text,cls)=>{const e=document.createElement(name);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
async function init(){
  const {bank,rounds,lexicon}=await loadResources();
  const byId=new Map(bank.map(p=>[p.id,p]));
  let correct=0,answered=0,streak=0,roundNumber=0,queue=[],current=null,choices=[],locked=false;
  const theme=$("theme"),difficulty=$("difficulty");
  [...new Set(rounds.map(r=>r.theme))].sort().forEach(t=>{const opt=el("option",t);opt.value=t;theme.append(opt)});
  function stats(){ $("score").textContent=correct+" / "+answered; $("streak").textContent=streak; $("round-number").textContent=roundNumber; }
  function refill(){
    queue=shuffled(rounds.filter(r=>theme.value==="all"||r.theme===theme.value));
    if(queue.length>1 && current && queue[0].word===current.word) [queue[0],queue[1]]=[queue[1],queue[0]];
  }
  function newRound(){
    if(!queue.length)refill();
    current=queue.shift();
    if(!current)throw Error("No rounds for this theme");
    choices=createChoices(current,bank,lexicon,Number(difficulty.value));
    locked=false;roundNumber++;stats();
    $("feedback").hidden=true;
    $("choices").replaceChildren();
    choices.forEach((choice,i)=>{
      const btn=el("button",null,"choice"); btn.type="button";
      btn.append(el("span",String(i+1),"num"),el("span",choice.word));
      btn.addEventListener("click",()=>answer(i)); $("choices").append(btn);
    });
  }
  function answer(i){
    if(locked)return;
    locked=true;answered++;
    const selected=choices[i];
    if(selected.listed){correct++;streak++;}else streak=0;
    stats();
    [...$("choices").children].forEach((btn,j)=>{
      btn.disabled=true;
      if(choices[j].listed){btn.classList.add("correct");btn.append(el("span","Listed in reference","choice-result"));}
      else {if(i===j)btn.classList.add("incorrect");btn.append(el("span","Not listed","choice-result"));}
    });
    $("feedback-title").textContent=selected.listed?"Correct! "+current.word:"The listed word is "+current.word;
    $("feedback-title").className=selected.listed?"good":"not-listed";
    $("feedback-definition").textContent=current.gloss+".";
    $("analysis").replaceChildren(...current.parts.map(id=>{
      const p=byId.get(id),d=el("div",null,"analysis-part");
      d.append(el("b",labelPart(p)),el("span",p.kind),el("span",p.gloss));return d;
    }));
    $("dictionary-link").href="https://www.merriam-webster.com/dictionary/"+encodeURIComponent(current.word);
    $("explore").href="word-lab.html?parts="+encodeURIComponent(current.parts.join("|"));
    $("other-note").textContent="Constructed options: "+choices.filter(c=>!c.listed).map(c=>c.word).join(", ")+". They are absent from this reference list; that does not prove they have never occurred in English.";
    $("feedback").hidden=false;
    $("feedback-title").setAttribute("tabindex","-1"); $("feedback-title").focus({preventScroll:true});
  }
  function reset(){correct=answered=streak=roundNumber=0;queue=[];current=null;newRound();}
  theme.addEventListener("change",reset);difficulty.addEventListener("change",reset);
  $("reset").addEventListener("click",reset);$("next").addEventListener("click",newRound);
  document.addEventListener("keydown",e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||["INPUT","SELECT","TEXTAREA","BUTTON","A"].includes(document.activeElement?.tagName))return;
    if(!locked && /^[1-4]$/.test(e.key) && Number(e.key)<=choices.length){e.preventDefault();answer(Number(e.key)-1);}
  });
  $("source-note").textContent=rounds.length.toLocaleString()+" curated challenges · "+lexicon.size.toLocaleString()+" reference forms from SCOWL American English standard + large (2026.02.25). This is an English spelling list, not a complete dictionary; Merriam-Webster links are for independent lookup.";
  $("load-status").hidden=true;$("game").hidden=false;newRound();
}
init().catch(error=>{$("load-status").className="error";$("load-status").textContent="Unable to start: "+error.message;console.error(error)});
