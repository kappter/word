import {loadResources,kinds,labelPart,assemble,checkWord,shuffled,normalize} from "./morph-engine.mjs";
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const x=document.createElement(tag);if(text!=null)x.textContent=text;if(cls)x.className=cls;return x};
const storageKey="word-lab-v1";
const validPart=p=>p&&typeof p.id==="string"&&/^[a-z]{1,24}$/.test(p.term)&&kinds.includes(p.kind)&&typeof p.gloss==="string";
const snapshotPart=p=>({id:p.id,term:p.term,kind:p.kind,gloss:p.gloss});
const validDiscovery=x=>x&&Array.isArray(x.parts)&&x.parts.length>0&&x.parts.length<=8&&x.parts.every(validPart)&&typeof x.word==="string"&&/^[a-z]{2,60}$/.test(x.word)&&typeof x.id==="string";
function loadState(){try { const d=JSON.parse(localStorage.getItem(storageKey)||"{}");return {custom:Array.isArray(d.custom)?d.custom.filter(validPart):[],discoveries:Array.isArray(d.discoveries)?d.discoveries.filter(validDiscovery):[]}; } catch{return {custom:[],discoveries:[]}}}
async function init(){
  const resources=await loadResources(), {lexicon,rounds}=resources, originals=resources.bank;
  const baseMap=new Map(originals.map(p=>[p.id,p]));
  let {custom,discoveries}=loadState(), parts=[], undoStack=[], result=null, savingAvailable=true;
  const all=()=>[...originals,...custom];
  const map=()=>new Map(all().map(p=>[p.id,p]));
  const curated=new Map(rounds.map(r=>[r.word,r]));
  const params=new URLSearchParams(location.search);
  const requested=(params.get("parts")||"").split("|").map(id=>baseMap.get(id)).filter(Boolean).slice(0,8);
  parts=requested.length?requested:[baseMap.get("i:astro"),baseMap.get("f:logy")].filter(Boolean);
  function persist(){try{localStorage.setItem(storageKey,JSON.stringify({custom,discoveries}));return true;}catch{savingAvailable=false;$("save-status").textContent="Browser storage is unavailable. Export JSON before closing this page.";return false}}
  for(const k of kinds){
    for(const id of ["kind","custom-kind"]){const opt=el("option",k);opt.value=k;$(id).append(opt)}
  }
  function clearResult(){
    result=null;$("result").hidden=true;$("result").replaceChildren();
    $("save-status").textContent="";
  }
  function remember(){undoStack.push({parts:parts.map(snapshotPart),word:$("spelling").value});if(undoStack.length>35)undoStack.shift()}
  function change(newParts){remember();parts=newParts;clearResult();$("spelling").value=assemble(parts);renderParts()}
  function renderParts(){
    $("constituents").replaceChildren();
    if(!parts.length){const msg=el("p","Choose elements from the Bank, or start a random encounter.","muted");msg.style.alignSelf="center";$("constituents").append(msg)}
    parts.forEach((p,i)=>{
      const card=el("article",null,"constituent");
      card.append(el("span",p.kind,"kind"),el("span",labelPart(p),"term"),el("span",p.gloss,"gloss"));
      const actions=el("div",null,"part-actions");
      function b(txt,aria,disabled,fn){
        const button=el("button",txt);button.type="button";button.setAttribute("aria-label",aria);button.title=aria;button.disabled=disabled;button.addEventListener("click",fn);return button;
      }
      const swap=(a,b)=>{const next=[...parts];[next[a],next[b]]=[next[b],next[a]];change(next)};
      actions.append(b("←","Move "+p.term+" left",i===0,()=>swap(i,i-1)),b("→","Move "+p.term+" right",i===parts.length-1,()=>swap(i,i+1)),b("×","Remove "+p.term,false,()=>change(parts.filter((_,j)=>i!==j))));
      card.append(actions);$("constituents").append(card);
    });
    $("assembly").textContent=assemble(parts)||"—";
    $("shuffle").disabled=parts.length<2;$("clear").disabled=parts.length===0;
    $("undo").disabled=undoStack.length===0;
    $("check").disabled=parts.length<1;$("save").disabled=parts.length<1;
    renderBank();
  }
  function renderBank(){
    const q=normalize($("search").value).replace(/^[–-]|[–-]$/g,"");
    const kind=$("kind").value;
    const visible=all().filter(p=>(kind==="all"||p.kind===kind)&&(!q||normalize(p.term+" "+p.gloss+" "+p.kind).includes(q))).sort((a,b)=>a.term.localeCompare(b.term)||a.kind.localeCompare(b.kind));
    $("bank-count").textContent=visible.length+" of "+all().length+" elements"+(parts.length>=8?" · encounter full":"");
    $("bank-list").replaceChildren();
    for(const p of visible){
      const btn=el("button",null,"bank-item");btn.type="button";btn.disabled=parts.length>=8;
      const txt=el("div");txt.append(el("strong",labelPart(p)),el("small",p.kind+" · "+p.gloss));
      btn.append(txt,el("span","+","plus"));btn.setAttribute("aria-label","Add "+labelPart(p)+", "+p.kind+", "+p.gloss);
      btn.addEventListener("click",()=>{if(parts.length<8)change([...parts,p])});
      $("bank-list").append(btn);
    }
    if(!visible.length)$("bank-list").append(el("p","No matching elements.","caption"));
  }
  function randomEncounter(){
    const source=all(),pick=kind=>shuffled(source.filter(p=>p.kind===kind))[0];
    const styles=[["prefix","root / base"],["root / base","suffix"],["initial combining form","final combining form"]];
    let scheme=shuffled(styles)[0];const next=scheme.map(pick).filter(Boolean);change(next);
    $("meaning").value="";$("context").value="";$("hypothesis").value="";
  }
  function reveal(){
    const word=normalize($("spelling").value);
    result=checkWord(word,lexicon);
    const out=$("result");out.hidden=false;out.className="result "+result;out.replaceChildren();
    const title=result==="listed"?"Listed in our reference":result==="unlisted"?"Not listed in our reference":"Unsupported spelling";
    out.append(el("strong",title));
    out.append(el("p",result==="listed"?(curated.get(word)?.gloss||"This spelling occurs in the SCOWL American English word list.") : result==="unlisted"?"An interesting construction. It may be a coinage or a word outside this reference.": "Enter at least two lowercase or uppercase English letters, without spaces or punctuation."));
    if(result!=="unsupported"){
      const link=el("a","Investigate in Merriam-Webster ↗");link.href="https://www.merriam-webster.com/dictionary/"+encodeURIComponent(word);link.target="_blank";link.rel="noopener noreferrer";out.append(link);
      const h=$("hypothesis").value;if(h==="listed"||h==="unlisted")out.append(el("p",h===result?"Your hypothesis matched this reference.":"Your hypothesis differs from the reference result.","caption"));
    }
  }
  function renderHistory(){
    const area=$("history");area.replaceChildren();
    if(!discoveries.length){area.append(el("p","No saved discoveries yet.","muted"));return}
    for(const record of discoveries){
      const card=el("article",null,"history-item"), detail=el("div",null,"history-detail"), actions=el("div",null,"history-actions");
      detail.append(el("strong",record.word),el("span",record.parts.map(labelPart).join(" + "),"caption"),el("span",record.status==="listed"?"Listed":record.status==="unlisted"?"Not listed":"Not checked","caption"));
      if(record.meaning)detail.append(el("span",record.meaning,"muted"));
      const open=el("button","Open","btn small ghost");open.type="button";open.addEventListener("click",()=>{
        change(record.parts.map(snapshotPart));$("spelling").value=record.word;$("meaning").value=record.meaning||"";$("context").value=record.context||"";$("hypothesis").value=record.hypothesis||"";clearResult();
        if(record.status==="listed"||record.status==="unlisted")reveal();
        $("spelling").focus();window.scrollTo({top:0,behavior:"instant"});
      });
      const remove=el("button","Remove","btn small subtle");remove.type="button";remove.setAttribute("aria-label","Remove saved discovery "+record.word);
      remove.addEventListener("click",()=>{if(!confirm("Remove "+record.word+" from this browser's saved discoveries?"))return;discoveries=discoveries.filter(d=>d.id!==record.id);persist();renderHistory()});
      actions.append(open,remove);card.append(detail,actions);area.append(card);
    }
  }
  $("custom-form").addEventListener("submit",e=>{
    e.preventDefault();const term=normalize($("custom-term").value).replace(/^[–-]|[–-]$/g,"");
    const kind=$("custom-kind").value,gloss=$("custom-gloss").value.trim();
    if(!/^[a-z]{1,24}$/.test(term)||!gloss||!kinds.includes(kind)){$("custom-message").textContent="Use 1–24 letters and enter a meaning.";return}
    if(all().some(p=>p.term===term&&p.kind===kind)){$("custom-message").textContent="That word part already exists in the bank.";return}
    const p={id:"custom:"+Date.now()+":"+Math.random().toString(36).slice(2,8),term,kind,gloss};
    custom.push(p);const saved=persist();$("custom-message").textContent=saved?"Added to your local bank.":"Added for this session only.";
    $("custom-term").value=$("custom-gloss").value="";$("search").value=term;$("kind").value="all";renderBank();
  });
  $("search").addEventListener("input",renderBank);$("kind").addEventListener("change",renderBank);
  $("random").addEventListener("click",randomEncounter);
  $("shuffle").addEventListener("click",()=>change(shuffled(parts)));
  $("clear").addEventListener("click",()=>change([]));
  $("undo").addEventListener("click",()=>{const prev=undoStack.pop();if(!prev)return;parts=prev.parts;$("spelling").value=prev.word;clearResult();renderParts()});
  $("spelling").addEventListener("input",clearResult);
  $("hypothesis").addEventListener("change",()=>{if(result!==null)reveal()});
  $("check").addEventListener("click",reveal);
  $("save").addEventListener("click",()=>{
    const word=normalize($("spelling").value);
    if(!parts.length||!/^[a-z]{2,}$/.test(word)){$("save-status").textContent="Add at least one element and a spelling of two or more letters.";return}
    const record={id:Date.now()+":"+Math.random().toString(36).slice(2),createdAt:new Date().toISOString(),word,literal:assemble(parts),parts:parts.map(snapshotPart),meaning:$("meaning").value.trim(),context:$("context").value.trim(),hypothesis:$("hypothesis").value,status:result||"unchecked"};
    discoveries.unshift(record);const saved=persist();renderHistory();$("save-status").textContent=saved?"Discovery saved with its ordered lineage.":"Discovery saved for this session. Export before closing.";
  });
  $("export").addEventListener("click",()=>{
    const blob=new Blob([JSON.stringify({format:"word-lab-v1",exportedAt:new Date().toISOString(),custom,discoveries},null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob),link=el("a");link.href=url;link.download="word-lab-discoveries.json";document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),500);
  });
  $("import").addEventListener("click",()=>$("import-file").click());
  $("import-file").addEventListener("change",async ()=>{
    const file=$("import-file").files?.[0];if(!file)return;
    try{
      if(file.size>5_000_000)throw Error("File is too large (5 MB limit).");
      const data=JSON.parse(await file.text());
      if(data.format!=="word-lab-v1"||!Array.isArray(data.custom)||!Array.isArray(data.discoveries)||!data.custom.every(validPart)||!data.discoveries.every(validDiscovery))throw Error("Choose a valid Word Lab export.");
      if(data.custom.some(p=>!p.id.startsWith("custom:")))throw Error("The file contains invalid custom identifiers.");
      const known=new Set(all().map(p=>p.id)),seen=new Set(discoveries.map(d=>d.id));
      let addedParts=0,addedRecords=0;
      for(const p of data.custom){if(!known.has(p.id)&&!all().some(a=>a.term===p.term&&a.kind===p.kind)){custom.push(snapshotPart(p));known.add(p.id);addedParts++}}
      for(const d of data.discoveries){if(!seen.has(d.id)){discoveries.push({id:d.id,createdAt:String(d.createdAt||""),word:d.word,literal:assemble(d.parts),parts:d.parts.map(snapshotPart),meaning:String(d.meaning||"").slice(0,500),context:String(d.context||"").slice(0,180),hypothesis:["listed","unlisted","unsure"].includes(d.hypothesis)?d.hypothesis:"",status:["listed","unlisted"].includes(d.status)?checkWord(d.word,lexicon):"unchecked"});seen.add(d.id);addedRecords++}}
      discoveries.sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
      const persisted=persist();renderBank();renderHistory();$("import-status").textContent="Imported "+addedParts+" custom parts and "+addedRecords+" discoveries."+(persisted?"":" Session only; export before leaving.");
    }catch(err){$("import-status").textContent="Import did not complete: "+err.message;}
    $("import-file").value="";
  });
  $("spelling").value=assemble(parts);renderParts();renderHistory();
  $("load-status").hidden=true;$("lab").hidden=false;
}
init().catch(error=>{$("load-status").className="error";$("load-status").textContent="Unable to start: "+error.message;console.error(error)});
