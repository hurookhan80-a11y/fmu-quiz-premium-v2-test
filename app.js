"use strict";
/* FMU Quiz premium v2 TEST. Bank: MCQ_BANK (past papers) + PRACTICE_BANK from questions.js, unaltered. */
const $=s=>document.querySelector(s), app=$("#app");
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function hash(str){let h=5381;for(let i=0;i<str.length;i++)h=((h<<5)+h+str.charCodeAt(i))>>>0;return h.toString(36);}
const ALL=[];
[["m",typeof MCQ_BANK!=="undefined"?MCQ_BANK:[]],["p",typeof PRACTICE_BANK!=="undefined"?PRACTICE_BANK:[]]].forEach(([b,arr])=>{
  arr.forEach((q,i)=>ALL.push({id:b+i+"-"+hash(q.q+"|"+(q.options||[]).join("|")),bank:b,index:i,q}));
});
const byId={};ALL.forEach(r=>byId[r.id]=r);
const PAST=ALL.filter(r=>r.bank==="m"), PRACTICE=ALL.filter(r=>r.bank==="p");
const paperNames=q=>q.paper?q.paper.split(" · "):["Other / Unlabeled"];
const PAPER_NAMES=[];PAST.forEach(r=>paperNames(r.q).forEach(n=>{if(!PAPER_NAMES.includes(n))PAPER_NAMES.push(n);}));
const BATCH_ORDER=["Batch 30","Batch 29","Batch 28","Batch 27","Other Papers"];
const batchOf=p=>{const m=String(p).match(/Batch\s*(30|29|28|27)\b/);return m?"Batch "+m[1]:"Other Papers";};
const normQ=q=>String(q.q||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const dupPapers={};ALL.forEach(r=>{const k=normQ(r.q);dupPapers[k]=dupPapers[k]||new Set();paperNames(r.q).forEach(n=>dupPapers[k].add(n));});
const repeatedCount=r=>Math.max(paperNames(r.q).length,(dupPapers[normQ(r.q)]||new Set()).size);
const isRepeated=r=>repeatedCount(r)>=2;
const blockOf=r=>{const m=String(r.q.paper||"").match(/Block ([ABC])\b/);return m?m[1]:null;};
const batchTag=r=>{const b=[...new Set(paperNames(r.q).map(batchOf))];return b.join(" · ");};
function optionNotes(q){
  const exp=String(q.explanation||"");const sentences=exp.split(/(?<=[.!?])\s+/);
  return q.options.map((opt,i)=>{
    if(i===q.answer)return exp||"Explanation not confirmed.";
    const o=String(opt).trim().toLowerCase();
    if(o.length<4)return "";
    const hit=sentences.find(x=>x.toLowerCase().includes(o));
    return hit&&hit.trim()!==exp.trim()?hit.trim():"";
  });
}
const CHAPTER_SUBJECTS=["General Anatomy","Gross Anatomy","Physiology","Biochemistry","Histology","Embryology","Community Medicine","Pathology","Pharmacology","Forensic Medicine","Microbiology"];
const BOOK_SHORT={"Guyton and Hall, 14th ed.":"Guyton","Moore — Clinically Oriented Anatomy (KLM)":"KLM","Lippincott Illustrated Reviews: Biochemistry (8th ed.)":"Lippincott","Harper's Illustrated Biochemistry (32nd ed.)":"Harper's","Laiq Hussain — Medical Histology (9th ed.)":"Laiq Hussain","Moore — The Developing Human":"Developing Human","Satyanarayana — Textbook of Biochemistry (6th ed.)":"Satyanarayana","Park — Textbook of Preventive and Social Medicine (26th ed.)":"Park","Langman's Medical Embryology (15th ed.)":"Langman","Robbins Basic Pathology (10th ed.)":"Robbins","Katzung — Basic & Clinical Pharmacology (15th ed.)":"Katzung","Reddy — Essentials of Forensic Medicine and Toxicology (35th ed.)":"Reddy","Ananthanarayan & Paniker — Textbook of Microbiology (10th ed.)":"Ananthanarayan"};
function chapterLabel(q){
  if(q.chapter==null)return "Chapter not confirmed yet";
  if(q.subject==="Gross Anatomy"&&q.chapter_bd)return q.chapter_bd+(q.chapter_klm?" · "+q.chapter_klm:"");
  if(q.subject==="Gross Anatomy"&&q.chapter_klm)return q.chapter_klm;
  const book=BOOK_SHORT[q.chapter_book]||q.chapter_book||"";
  return (book?book+" ":"")+"Ch. "+q.chapter+(q.chapter_title?": "+q.chapter_title:"");
}
function parseBd(bd){const m=String(bd||"").match(/^BD Chaurasia Vol\. (\d+), Ch\. (\d+):\s*(.*)$/);return m?{vol:+m[1],chapter:+m[2],title:m[3]}:null;}
function chapterGroups(subject){
  const groups={},order=[];
  ALL.filter(r=>r.q.subject===subject).forEach(r=>{
    const q=r.q,bd=subject==="Gross Anatomy"&&q.chapter!=null?parseBd(q.chapter_bd):null;
    const key=q.chapter==null?"unverified":bd?"BD|"+bd.vol+"|"+bd.chapter+"|"+bd.title:(q.chapter_book||"")+"|"+q.chapter;
    if(!groups[key]){groups[key]={key,book:bd?"BD Chaurasia":q.chapter_book,chapter:bd?bd.chapter:q.chapter,title:bd?bd.title:q.chapter_title,anatomyBd:!!bd,bdVol:bd?bd.vol:null,bdChapter:bd?bd.chapter:null,bdLabel:bd?q.chapter_bd:null,refs:[],paperRefs:[],unverified:q.chapter==null};order.push(groups[key]);}
    groups[key].refs.push(r);
    if(r.bank==="m"&&q.paper&&q.paper!=="Send-up / Prof")groups[key].paperRefs.push(r);
  });
  order.sort((a,b)=>a.unverified!==b.unverified?(a.unverified?1:-1):a.anatomyBd&&b.anatomyBd?(a.bdVol-b.bdVol||a.bdChapter-b.bdChapter):a.book!==b.book?(a.book<b.book?-1:1):a.chapter-b.chapter);
  return order;
}
function groupLabel(g){
  if(g.unverified)return "Chapter not confirmed yet";
  if(g.anatomyBd){const klm=[...new Set(g.refs.map(r=>r.q.chapter_klm).filter(Boolean))];return g.bdLabel+(klm.length?" · "+klm.join("; "):"");}
  const book=BOOK_SHORT[g.book]||g.book||"";return (book?book+" ":"")+"Ch. "+g.chapter+(g.title?": "+g.title:"");
}
/* ---------- state ---------- */
const KEY="fmuQuizV2Test";
let S={theme:"dark",welcomeSeen:false,mistakes:{},bookmarks:[],flags:[],srs:{},attempts:{},days:{},sessions:[],stats:{attempted:0,correct:0,bySubject:{},byChapter:{},byPaper:{}},daily:{},streak:{last:"",count:0,best:0},session:null};
try{const raw=localStorage.getItem(KEY);if(raw)S=Object.assign(S,JSON.parse(raw));}catch(e){}
/* dashboard records: fill defaults for older saves, keep everything already stored */
S.attempts=S.attempts||{};S.days=S.days||{};S.sessions=Array.isArray(S.sessions)?S.sessions:[];
S.stats=S.stats||{attempted:0,correct:0,bySubject:{},byChapter:{},byPaper:{}};
S.stats.bySubject=S.stats.bySubject||{};S.stats.byChapter=S.stats.byChapter||{};S.stats.byPaper=S.stats.byPaper||{};
S.streak=S.streak||{last:"",count:0,best:0};
S.opens=S.opens||{total:0,byDay:{},last:""};S.flash=S.flash||{};S.reasons=S.reasons||{};S.notes=S.notes||{};S.fontBig=!!S.fontBig;S.opens.byDay=S.opens.byDay||{};S.streak.best=Math.max(S.streak.best||0,S.streak.count||0);
Object.entries(S.daily||{}).forEach(([d,n])=>{if(!S.days[d])S.days[d]={attempted:n,correct:null,seconds:0};});
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
const today=()=>new Date().toISOString().slice(0,10);
/* opens record: one visit = one open (session guard), stored on this device only */
try{if(!sessionStorage.getItem("fmuQuizOpened")){sessionStorage.setItem("fmuQuizOpened","1");S.opens.total=(S.opens.total||0)+1;S.opens.byDay[today()]=(S.opens.byDay[today()]||0)+1;S.opens.last=today();save();}}catch(e){}
function applyTheme(){document.documentElement.dataset.theme=S.theme==="light"?"light":"dark";}
applyTheme();document.documentElement.style.fontSize=S.fontBig?"19px":"";
$("#themeToggle").onclick=()=>{S.theme=S.theme==="light"?"dark":"light";save();applyTheme();};
if(!S.welcomeSeen)$("#welcome").hidden=false;
const closeWelcome=()=>{S.welcomeSeen=true;save();$("#welcome").hidden=true;};
$("#welcomeStart").onclick=closeWelcome;$("#welcomeSkip").onclick=closeWelcome;
function offlineUI(){$("#offlineBar").classList.toggle("show",!navigator.onLine);}
addEventListener("online",offlineUI);addEventListener("offline",offlineUI);offlineUI();

let view="home",quiz=null,mode="learn";
function setNav(){document.querySelectorAll(".bottomnav button").forEach(b=>b.classList.toggle("active",b.dataset.view===view));}
document.querySelectorAll(".bottomnav button").forEach(b=>b.onclick=()=>{view=b.dataset.view;render();});
function credit(){return '<p class="credit">Developed by <strong>Dr. Habib Ullah Batch 30 FMU</strong><br>Free forever · No login · 1st Year MBBS only</p>';}
function dueRefs(){const now=Date.now();return ALL.filter(r=>S.srs[r.id]&&S.srs[r.id].due<=now);}
function weakChapters(){
  return Object.entries(S.stats.byChapter).map(([k,v])=>({k,...v,acc:v.attempted?Math.round(100*v.correct/v.attempted):0}))
    .filter(v=>v.attempted>=5).sort((a,b)=>a.acc-b.acc);
}
function recordAnswer(r,chosen){
  const ok=chosen===r.q.answer;
  S.stats.attempted++;if(ok)S.stats.correct++;
  const bs=S.stats.bySubject[r.q.subject]||(S.stats.bySubject[r.q.subject]={attempted:0,correct:0});
  bs.attempted++;if(ok)bs.correct++;
  const ck=r.q.subject+" · "+chapterLabel(r.q);
  const bc=S.stats.byChapter[ck]||(S.stats.byChapter[ck]={attempted:0,correct:0});
  bc.attempted++;if(ok)bc.correct++;
  paperNames(r.q).forEach(pn=>{const bp=S.stats.byPaper[pn]||(S.stats.byPaper[pn]={attempted:0,correct:0});bp.attempted++;if(ok)bp.correct++;});
  const at=S.attempts[r.id]||(S.attempts[r.id]={seen:0,right:0,wrong:0,last:""});
  at.seen++;if(ok)at.right++;else at.wrong++;at.last=today();
  const dy=S.days[today()]||(S.days[today()]={attempted:0,correct:0,seconds:0});
  dy.attempted++;if(dy.correct==null)dy.correct=0;if(ok)dy.correct++;
  if(ok)delete S.mistakes[r.id];else S.mistakes[r.id]=chosen;
  /* SM-2 lite */
  const s=S.srs[r.id]||{ease:2.5,interval:0,reps:0,due:0};
  if(ok){s.reps++;s.interval=s.reps===1?1:s.reps===2?3:Math.round(s.interval*s.ease);s.ease=Math.min(2.8,s.ease+0.05);}
  else{s.reps=0;s.interval=0;s.ease=Math.max(1.3,s.ease-0.2);}
  s.due=Date.now()+(ok?s.interval*864e5:10*60e3);
  S.srs[r.id]=s;
  const t=today();S.daily[t]=(S.daily[t]||0)+1;
  if(S.streak.last!==t){
    const y=new Date(Date.now()-864e5).toISOString().slice(0,10);
    S.streak.count=S.streak.last===y?S.streak.count+1:1;S.streak.last=t;
    S.streak.best=Math.max(S.streak.best||0,S.streak.count);
  }
  save();return ok;
}

/* ---------- views ---------- */
function modeRow(){return '<div class="mode-row" role="group" aria-label="Quiz mode">'
  +'<button class="btn btn-sm '+(mode==="learn"?"btn-accent":"btn-ghost")+'" data-mode="learn">Learn mode</button>'
  +'<button class="btn btn-sm '+(mode==="exam"?"btn-accent":"btn-ghost")+'" data-mode="exam">Exam mode</button>'
  +'<span class="text-muted">Exam mode: timer on, answers at the end, no hints.</span></div>';}
function bindMode(){document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{mode=b.dataset.mode;render();});}
function startQuiz(title,refs,startAt){
  if(!refs.length){alert("No questions here yet.");return;}
  quiz={title,ids:refs.map(r=>r.id),index:startAt||0,answers:{},flags:new Set(S.flags),mode,started:Date.now(),finished:false,deadline:mode==="exam"?Date.now()+refs.length*60000:null,struck:{},hint:false};
  persistSession();
  view="quiz";render();
}
function render(){
  setNav();window.scrollTo(0,0);
  if(view==="home")return renderHome();
  if(view==="papers")return renderPapers();
  if(view==="chapters")return renderChapters();
  if(view==="review")return renderReview();
  if(view==="progress")return renderProgress();
  if(view==="quiz")return renderQuiz();
  if(view==="result")return renderResult();
  if(view==="flash")return renderFlash();
}
function renderHome(){
  const due=dueRefs().length,weak=weakChapters()[0],done=S.daily[today()]||0;
  app.innerHTML='<section class="card hero fade-up"><span class="chip">Test version</span>'
  +'<h1>Practice smarter</h1><p class="text-muted">Real past-paper MCQs for 1st Year MBBS · FMU</p>'
  +'<div class="stats-grid mt-3"><div class="stat-card"><div class="stat-value">'+ALL.length.toLocaleString()+'</div><div class="stat-label">Total MCQs</div></div>'
  +'<div class="stat-card"><div class="stat-value">'+PAPER_NAMES.length+'</div><div class="stat-label">Papers</div></div>'
  +'<div class="stat-card"><div class="stat-value">'+PRACTICE.length+'</div><div class="stat-label">Practice MCQs</div></div></div></section>'
  +modeRow()
  +(validSession()?'<div class="card list-card" style="cursor:default"><strong>Continue where you left off</strong><span>'+esc(S.session.title)+' · Question '+((S.session.index||0)+1)+' of '+S.session.ids.length+' · '+Object.keys(S.session.answers||{}).length+' answered</span><div class="flex gap-2 mt-3"><button class="btn btn-accent" id="continueBtn" style="flex:1">Resume quiz</button><button class="btn btn-ghost" id="discardBtn">Discard</button></div></div>':"")
  +'<div class="grid2"><button class="card list-card" id="dueBtn"><strong>Due for Review</strong><span>'+due+' questions waiting</span></button>'
  +'<button class="card list-card" id="weakBtn"><strong>Weak Areas</strong><span>'+(weak?esc(weak.k)+' · '+weak.acc+"%":"Answer MCQs to find weak chapters")+'</span></button></div>'
  +'<button class="btn btn-primary btn-block" id="dailyBtn">Daily 20 MCQs — start ('+done+' done today)</button>'
  +'<h2 class="section-title">Smart revision</h2>'
  +'<div class="grid2"><button class="card list-card" id="nightBtn"><strong>Night Before Exam</strong><span>Repeated + weak + mistake questions, one timed set</span></button>'
  +'<button class="card list-card" id="flashBtn"><strong>Flashcards</strong><span>Again · Good · Easy spaced repetition</span></button></div>'
  +'<div class="grid2"><button class="card list-card" id="repeatedBtn"><strong>Repeated Questions</strong><span>'+ALL.filter(isRepeated).length+' questions asked in 2 or more papers</span></button>'
  +'<button class="card list-card" id="weakDrillBtn"><strong>Weak Topic Drill</strong><span>Questions from your weakest chapters</span></button></div>'
  +'<section class="card" style="padding:18px"><h3>Make Your Own Paper</h3><p class="text-muted">Pick a subject and number of questions, then share the link. Friends open the same paper. No account needed.</p>'
  +'<div class="flex gap-2"><select id="ownSubject" aria-label="Subject">'+CHAPTER_SUBJECTS.map(x=>'<option>'+esc(x)+'</option>').join("")+'</select>'
  +'<select id="ownCount" aria-label="Number of questions"><option>10</option><option selected>20</option><option>30</option><option>50</option></select></div>'
  +'<button class="btn btn-accent btn-block mt-2" id="ownBtn">Create share link</button><div id="ownOut" class="mt-2"></div></section>'
  +'<button class="card list-card" data-go="progress"><strong>My Dashboard</strong><span>Where you stand · revision queue · last 14 days</span></button>'
  +'<h2 class="section-title">Browse</h2>'
  +'<button class="card list-card" data-go="papers"><strong>Past Papers</strong><span>Batch 30 · 29 · 28 · 27 · Other Papers</span></button>'
  +'<button class="card list-card" data-go="chapters"><strong>Chapters</strong><span>General Anatomy first, then Gross Anatomy with BD Chaurasia + KLM</span></button>'
  +'<button class="card list-card" id="practiceBtn"><strong>Practice MCQs</strong><span>'+PRACTICE.length+' questions</span></button>'
  +quizMateHTML()+credit();
  bindMode();bindQuizMate();
  document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{view=b.dataset.go;render();});
  $("#practiceBtn").onclick=()=>startQuiz("Practice MCQs",PRACTICE);
  $("#dueBtn").onclick=()=>startQuiz("Due for Review",dueRefs());
  $("#weakBtn").onclick=()=>{
    const w=weakChapters().slice(0,5).map(x=>x.k);
    const refs=ALL.filter(r=>w.includes(r.q.subject+" · "+chapterLabel(r.q)));
    startQuiz("Weak Areas",refs.length?refs:ALL.slice(0,20));
  };
  $("#dailyBtn").onclick=()=>{
    const seed=hash(today());let n=parseInt(seed,36);
    const pool=ALL.slice();const picked=[];
    while(picked.length<20&&pool.length){n=(n*1103515245+12345)%2147483648;picked.push(pool.splice(n%pool.length,1)[0]);}
    startQuiz("Daily 20",picked);
  };
  $("#nightBtn").onclick=()=>{
    const weakKeys=weakChapters().slice(0,5).map(x=>x.k);
    const pool=[...new Map(ALL.filter(r=>isRepeated(r)||S.mistakes[r.id]!==undefined||weakKeys.includes(r.q.subject+" · "+chapterLabel(r.q))).map(r=>[r.id,r])).values()];
    const refs=shuffle(pool.length?pool:ALL.filter(isRepeated)).slice(0,60);
    mode="exam";startQuiz("Night Before Exam",refs);
  };
  $("#flashBtn").onclick=()=>{view="flash";flashState=null;render();};
  $("#repeatedBtn").onclick=()=>startQuiz("Repeated Questions",shuffle(ALL.filter(isRepeated)));
  $("#weakDrillBtn").onclick=()=>{
    const w=weakChapters().slice(0,5).map(x=>x.k);
    const refs=ALL.filter(r=>w.includes(r.q.subject+" · "+chapterLabel(r.q))||S.mistakes[r.id]!==undefined);
    startQuiz("Weak Topic Drill",drillRefs(refs.length?refs:ALL,30));
  };
  $("#ownBtn").onclick=()=>{
    const sub=$("#ownSubject").value,n=+$("#ownCount").value;
    const refs=shuffle(ALL.filter(r=>r.q.subject===sub)).slice(0,n);
    const code=refs.map(r=>r.bank+r.index.toString(36)).join(".");
    const link=location.origin+location.pathname+"?paper="+encodeURIComponent(code);
    $("#ownOut").innerHTML='<p class="text-muted">Your paper link ('+refs.length+' '+esc(sub)+' MCQs):</p><p style="word-break:break-all">'+esc(link)+'</p>'
    +'<div class="flex gap-2"><button class="btn btn-primary" id="ownCopy">Copy link</button><button class="btn btn-ghost" id="ownStart">Start this paper</button></div>';
    $("#ownCopy").onclick=async()=>{try{await navigator.clipboard.writeText(link);alert("Link copied.");}catch(e){alert(link);}};
    $("#ownStart").onclick=()=>startQuiz("My Paper · "+sub,refs);
  };
  const c=$("#continueBtn");if(c)c.onclick=resumeQuiz;
  const d=$("#discardBtn");if(d)d.onclick=()=>{S.session=null;save();render();};
}
function renderPapers(filter){
  let html='<h2 class="section-title">Past Papers</h2><p class="text-muted">'+PAPER_NAMES.length+' papers · grouped by batch · paper order preserved</p>'
  +'<input type="search" id="paperSearch" placeholder="Search papers..." aria-label="Search papers" value="'+esc(filter||"")+'">'+modeRow();
  BATCH_ORDER.forEach(batch=>{
    const papers=PAPER_NAMES.filter(p=>batchOf(p)===batch&&(!filter||p.toLowerCase().includes(filter.toLowerCase())));
    if(!papers.length)return;
    html+='<div class="batch-title">'+batch+' Papers · '+papers.length+'</div>';
    papers.forEach(p=>{
      const n=PAST.filter(r=>paperNames(r.q).includes(p)).length;
      html+='<button class="card list-card" data-paper="'+esc(p)+'"><strong>'+esc(p)+'</strong><span>'+n+' MCQs</span></button>';
    });
  });
  app.innerHTML=html+credit();bindMode();
  $("#paperSearch").oninput=e=>{renderPapers(e.target.value);const i=$("#paperSearch");i.focus();i.setSelectionRange(i.value.length,i.value.length);};
  document.querySelectorAll("[data-paper]").forEach(b=>b.onclick=()=>{
    const p=b.dataset.paper;
    startQuiz(p,PAST.filter(r=>paperNames(r.q).includes(p)));
  });
}
let chapterSubject=null;
function renderChapters(){
  if(!chapterSubject){
    app.innerHTML='<h2 class="section-title">Chapters</h2><p class="text-muted">General Anatomy is separate and comes before Gross Anatomy. Gross Anatomy shows BD Chaurasia + KLM side by side.</p>'+modeRow()
    +CHAPTER_SUBJECTS.map(s=>{
      const n=ALL.filter(r=>r.q.subject===s).length;
      return n?'<button class="card list-card" data-subject="'+esc(s)+'"><strong>'+esc(s)+'</strong><span>'+n+' MCQs · '+chapterGroups(s).length+' chapters</span></button>':"";
    }).join("")+credit();
    bindMode();
    document.querySelectorAll("[data-subject]").forEach(b=>b.onclick=()=>{chapterSubject=b.dataset.subject;render();});
    return;
  }
  const groups=chapterGroups(chapterSubject);
  app.innerHTML='<button class="btn btn-ghost btn-sm" id="backSubjects">← All subjects</button>'
  +'<h2 class="section-title">'+esc(chapterSubject)+'</h2>'
  +(chapterSubject==="Gross Anatomy"?'<p class="text-muted">Arranged by BD Chaurasia; KLM reference shown with each chapter.</p>':"")
  +modeRow()
  +groups.map((g,i)=>'<button class="card list-card" data-group="'+i+'"><strong>'+esc(groupLabel(g))+'</strong><span>'+g.refs.length+' MCQs'
    +(g.paperRefs.length?' · '+g.paperRefs.length+' past-paper':"")+'</span></button>').join("")
  +credit();
  bindMode();
  $("#backSubjects").onclick=()=>{chapterSubject=null;render();};
  document.querySelectorAll("[data-group]").forEach(b=>b.onclick=()=>{
    const g=groups[+b.dataset.group];
    startQuiz(chapterSubject+" · "+groupLabel(g),g.refs);
  });
}

function renderQuiz(){
  if(!quiz){view="home";return render();}
  const r=byId[quiz.ids[quiz.index]],q=r.q,chosen=quiz.answers[r.id];
  const revealed=quiz.mode==="learn"&&chosen!==undefined;
  const bookmarked=S.bookmarks.includes(r.id),flagged=quiz.flags.has(r.id);
  let html='<div class="flex-between mt-3"><span class="text-muted">'+esc(quiz.title)+'</span></div>'
  +'<p class="text-muted mt-2">Question '+(quiz.index+1)+' of '+quiz.ids.length+' · '+esc(q.subject)
  +(quiz.deadline?' · <span id="quizTimer">Time left '+Math.max(0,Math.ceil((quiz.deadline-Date.now())/60000))+' min</span>':"")+'</p>'
  +'<div class="flex gap-2" style="flex-wrap:wrap;margin:6px 0">'
  +(isRepeated(r)?'<span class="chip chip-repeated">Repeated in '+repeatedCount(r)+' papers</span>':"")
  +'<span class="chip">'+esc(batchTag(r))+'</span>'
  +(blockOf(r)?'<span class="chip">Block '+blockOf(r)+'</span>':"")
  +'</div>'
  +'<div class="progressbar"><i style="width:'+Math.round(100*(quiz.index+1)/quiz.ids.length)+'%"></i></div>'
  +'<section class="card" style="padding:22px"><p style="font-size:1.12rem;line-height:1.55">'+esc(q.q)+'</p>'
  +'<p class="text-muted" style="font-size:.85rem;margin-top:8px">Book: '+esc(q.source||q.chapter_book||"Source not confirmed")+'<br>Chapter: '+esc(chapterLabel(q))+(q.paper?' · Paper: '+esc(q.paper):r.bank==="p"?' · Practice MCQ':"")+'</p>'
  +(quiz.hint&&quiz.mode==="learn"?'<p class="chip">Hint: think about '+esc(chapterLabel(q))+'</p>':"")
  +'<div class="mt-3">';
  q.options.forEach((opt,i)=>{
    let cls="option";
    if(revealed&&i===q.answer)cls+=" correct";
    else if(revealed&&i===chosen)cls+=" wrong";
    else if(chosen===i)cls+=" selected";
    const struck=quiz.struck&&quiz.struck[r.id+":"+i];
    html+='<div class="flex gap-2"><button class="'+cls+(struck?" struck":"")+'" data-opt="'+i+'" '+(revealed?"disabled":"")+' style="flex:1"><span class="letter">'+"ABCDE"[i]+'</span><span>'+esc(opt)+'</span></button>'
    +(revealed?"":'<button class="btn btn-ghost btn-sm" data-strike="'+i+'" aria-label="Strike out option '+"ABCDE"[i]+'">Strike</button>')+'</div>';
  });
  html+='</div>';
  if(revealed){
    html+='<div class="explanation"><div class="explanation-title">'+(chosen===q.answer?"Correct":"Correct answer: "+"ABCDE"[q.answer])+'</div>'
    +'<p>'+esc(q.explanation||"Explanation not confirmed.")+'</p>'
    +(q.source?'<p class="text-muted mt-2">Source: '+esc(q.source)+'</p>':"")
    +'<div class="mt-3"><strong>Why each option?</strong>'
    +optionNotes(q).map((note,i)=>'<p class="mt-2"><strong>'+"ABCDE"[i]+". "+esc(q.options[i])+'</strong> — '
      +(i===q.answer?"Correct. ":note?"Not correct. ":"Not correct. ")
      +(note?esc(note):'<span class="text-muted">Detailed note for this option is not confirmed yet.</span>')+'</p>').join("")
    +'</div>'
    +(chosen!==q.answer?'<div class="mt-3"><strong>Why did you miss this?</strong><div class="flex gap-2" style="flex-wrap:wrap;margin-top:6px">'
      +["Did not know","Misread question","Confused between options"].map(x=>'<button class="btn btn-sm '+(S.reasons[r.id]===x?"btn-accent":"btn-ghost")+'" data-reason="'+esc(x)+'">'+esc(x)+'</button>').join("")
      +'</div></div>':"")
    +'<div class="mt-3"><label class="text-muted">My note<textarea id="qNote" rows="2" style="width:100%">'+esc(S.notes[r.id]||"")+'</textarea></label></div>'
    +'</div>';
  }
  html+='</section>'
  +'<div class="flex gap-2 mt-3"><button class="btn btn-ghost" id="flagBtn">'+(flagged?"Flagged":"Flag")+'</button>'
  +'<button class="btn btn-ghost" id="bookmarkBtn">'+(bookmarked?"Bookmarked":"Bookmark")+'</button>'
  +(quiz.mode==="learn"?'<button class="btn btn-ghost" id="hintBtn">Hint</button>':"")
  +'<button class="btn btn-ghost" id="fontBtn">'+(S.fontBig?"Normal font":"Larger font")+'</button></div>'
  +'<div class="flex gap-2 mt-3"><button class="btn btn-ghost" id="prevBtn" '+(quiz.index===0?"disabled":"")+'>← Previous</button>'
  +(quiz.index<quiz.ids.length-1
    ?'<button class="btn btn-primary" id="nextBtn" style="flex:1">Next →</button>'
    :'<button class="btn btn-accent" id="finishBtn" style="flex:1">Finish</button>')
  +'</div>';
  if(quiz.mode==="exam"){
    html+='<div class="navgrid" aria-label="Question navigator">'+quiz.ids.map((id,i)=>
      '<button data-jump="'+i+'" class="'+(quiz.answers[id]!==undefined?"done":"")+(quiz.flags.has(id)?" flagged":"")+(i===quiz.index?" current":"")+'">'+(i+1)+'</button>').join("")+'</div>'
    +'<button class="btn btn-accent btn-block" id="finishBtn2">Finish exam</button>';
  }
  app.innerHTML=html+credit();
  document.querySelectorAll("[data-opt]").forEach(b=>b.onclick=()=>answer(+b.dataset.opt));
  document.querySelectorAll("[data-strike]").forEach(b=>b.onclick=()=>{quiz.struck=quiz.struck||{};const k=r.id+":"+b.dataset.strike;quiz.struck[k]=!quiz.struck[k];render();});
  document.querySelectorAll("[data-reason]").forEach(b=>b.onclick=()=>{S.reasons[r.id]=b.dataset.reason;save();render();});
  const noteEl=$("#qNote");if(noteEl)noteEl.onchange=()=>{S.notes[r.id]=noteEl.value;save();};
  const hintBtn=$("#hintBtn");if(hintBtn)hintBtn.onclick=()=>{quiz.hint=true;render();};
  $("#fontBtn").onclick=()=>{S.fontBig=!S.fontBig;document.documentElement.style.fontSize=S.fontBig?"19px":"";save();render();};
  if(quiz.deadline&&!quiz.finished){clearTimeout(window._qt);window._qt=setTimeout(()=>{if(quiz&&!quiz.finished&&Date.now()>=quiz.deadline){alert("Time is up.");finishQuiz();}},Math.max(1000,quiz.deadline-Date.now()));}
  document.querySelectorAll("[data-jump]").forEach(b=>b.onclick=()=>{quiz.index=+b.dataset.jump;persistSession();render();});
  $("#flagBtn").onclick=()=>{flagged?quiz.flags.delete(r.id):quiz.flags.add(r.id);S.flags=[...quiz.flags];save();render();};
  $("#bookmarkBtn").onclick=()=>{S.bookmarks=bookmarked?S.bookmarks.filter(x=>x!==r.id):[...S.bookmarks,r.id];save();render();};
  $("#prevBtn").onclick=()=>{quiz.index--;persistSession();render();};
  const nb=$("#nextBtn");if(nb)nb.onclick=()=>{quiz.index++;persistSession();render();};
  const fb=$("#finishBtn")||$("#finishBtn2");if(fb)fb.onclick=finishQuiz;
  const fb2=$("#finishBtn2");if(fb2&&fb2!==fb)fb2.onclick=finishQuiz;
}
function persistSession(){if(quiz&&!quiz.finished){S.session={title:quiz.title,ids:quiz.ids,index:quiz.index,answers:quiz.answers,mode:quiz.mode,started:quiz.started};save();}}
function validSession(){
  const ses=S.session;
  if(!ses||!Array.isArray(ses.ids)||!ses.ids.length||typeof ses.title!=="string")return false;
  if(!ses.ids.every(id=>byId[id])){S.session=null;save();return false;}
  ses.index=Math.min(Math.max(0,ses.index||0),ses.ids.length-1);
  const answers={};
  Object.entries(ses.answers||{}).forEach(([id,val])=>{
    if(byId[id]&&typeof val==="number"&&val>=0&&val<byId[id].q.options.length)answers[id]=val;
  });
  ses.answers=answers;
  return true;
}
function resumeQuiz(){
  if(!validSession()){render();return;}
  const ses=S.session;
  mode=ses.mode==="exam"?"exam":"learn";
  quiz={title:ses.title,ids:ses.ids.slice(),index:ses.index||0,answers:Object.assign({},ses.answers),flags:new Set(S.flags),mode,started:ses.started||Date.now(),finished:false};
  view="quiz";render();
}
function answer(i){
  const r=byId[quiz.ids[quiz.index]];
  if(quiz.mode==="learn"&&quiz.answers[r.id]!==undefined)return;
  quiz.answers[r.id]=i;
  if(quiz.mode==="learn")recordAnswer(r,i);
  persistSession();render();
}
function finishQuiz(){
  if(quiz.mode==="exam"){
    quiz.ids.forEach(id=>{if(quiz.answers[id]!==undefined)recordAnswer(byId[id],quiz.answers[id]);});
  }
  if(!quiz.finished){
    const attempted=quiz.ids.filter(id=>quiz.answers[id]!==undefined).length;
    const correct=quiz.ids.filter(id=>quiz.answers[id]===byId[id].q.answer).length;
    const seconds=Math.max(0,Math.round((Date.now()-quiz.started)/1000));
    if(attempted>0){
      S.sessions.unshift({ts:new Date().toISOString(),title:quiz.title,total:quiz.ids.length,attempted,correct,seconds});
      S.sessions=S.sessions.slice(0,50);
      const dy=S.days[today()]||(S.days[today()]={attempted:0,correct:0,seconds:0});
      dy.seconds=(dy.seconds||0)+seconds;
    }
  }
  quiz.finished=true;S.session=null;save();view="result";render();
}
function renderResult(){
  if(!quiz){view="home";return render();}
  const total=quiz.ids.length;
  const correct=quiz.ids.filter(id=>quiz.answers[id]===byId[id].q.answer).length;
  const attempted=quiz.ids.filter(id=>quiz.answers[id]!==undefined).length;
  const pct=total?Math.round(100*correct/total):0;
  const mins=Math.max(1,Math.round((Date.now()-quiz.started)/60000));
  app.innerHTML='<section class="result-hero"><h2>'+(pct>=70?"Strong work":pct>=50?"Good effort":"Keep going")+'</h2>'
  +'<p class="text-muted">'+esc(quiz.title)+' · '+attempted+' attempted · '+mins+' min</p></section>'
  +'<div class="stats-grid"><div class="stat-card"><div class="stat-value" style="color:var(--success)">'+correct+'</div><div class="stat-label">Correct</div></div>'
  +'<div class="stat-card"><div class="stat-value" style="color:var(--error)">'+(attempted-correct)+'</div><div class="stat-label">Wrong</div></div>'
  +'<div class="stat-card"><div class="stat-value">'+pct+'%</div><div class="stat-label">Score</div></div></div>'
  +'<div class="progressbar"><i style="width:'+pct+'%"></i></div>'
  +'<button class="btn btn-primary btn-block mt-3" id="seeProgress">See progress →</button>'
  +'<button class="btn btn-ghost btn-block mt-2" id="reviewWrong">Review mistakes</button>'
  +'<button class="btn btn-ghost btn-block mt-2" id="shareBtn">Share progress</button>'
  +'<button class="btn btn-ghost btn-block mt-2" id="homeBtn">Back to Home</button>'
  +'<h3 class="section-title">Answer review</h3>'
  +quiz.ids.map((id,i)=>{const r=byId[id],q=r.q,a=quiz.answers[id];
    return '<div class="card" style="padding:16px;margin:10px 0"><strong>'+(i+1)+'. '+esc(q.q)+'</strong>'
    +'<p class="'+(a===q.answer?"":"text-accent")+'">Your answer: '+(a===undefined?"Not attempted":"ABCDE"[a]+". "+esc(q.options[a]))+'</p>'
    +'<p>Correct: '+"ABCDE"[q.answer]+'. '+esc(q.options[q.answer])+'</p>'
    +'<p class="text-muted">'+esc(q.explanation||"Explanation not confirmed.")+'</p></div>';}).join("")
  +credit();
  $("#seeProgress").onclick=()=>{view="progress";render();};
  $("#reviewWrong").onclick=()=>{view="review";render();};
  $("#homeBtn").onclick=()=>{view="home";render();};
  $("#shareBtn").onclick=async()=>{
    const text="FMU Quiz: I scored "+pct+"% ("+correct+"/"+total+") in "+quiz.title+". Free 1st Year MBBS MCQs by Dr. Habib Ullah Batch 30 FMU.";
    if(navigator.share){try{await navigator.share({title:"FMU Quiz progress",text});}catch(e){}}
    else{try{await navigator.clipboard.writeText(text);alert("Progress text copied.");}catch(e){alert(text);}}
  };
}

function refList(title,refs,empty){
  return '<h3 class="section-title">'+title+' ('+refs.length+')</h3>'
  +(refs.length?refs.slice(0,50).map(r=>'<div class="card" style="padding:16px;margin:10px 0"><span class="chip">'+esc(r.q.subject)+'</span>'
    +'<p class="mt-2"><strong>'+esc(r.q.q)+'</strong></p><p>Correct: '+"ABCDE"[r.q.answer]+'. '+esc(r.q.options[r.q.answer])+'</p>'
    +'<p class="text-muted">'+esc(chapterLabel(r.q))+'</p></div>').join("")
    :'<p class="text-muted">'+empty+'</p>');
}
function renderReview(){
  const mistakes=Object.keys(S.mistakes).map(id=>byId[id]).filter(Boolean);
  const bookmarks=S.bookmarks.map(id=>byId[id]).filter(Boolean);
  const due=dueRefs();
  app.innerHTML='<h2 class="section-title">Review</h2>'+modeRow()
  +'<div class="grid2"><button class="card list-card" id="startDue"><strong>Due for Review</strong><span>'+due.length+' due now (spaced repetition)</span></button>'
  +'<button class="card list-card" id="startMistakes"><strong>Mistakes</strong><span>'+mistakes.length+' to fix</span></button></div>'
  +'<button class="btn btn-primary btn-block" id="downloadMistakes">Download my mistakes</button>'
  +refList("Mistake review",mistakes,"No mistakes saved yet. Wrong answers will appear here.")
  +refList("Bookmarks",bookmarks,"No bookmarks yet. Use Bookmark during a quiz.")
  +credit();
  bindMode();
  $("#startDue").onclick=()=>startQuiz("Due for Review",due);
  $("#startMistakes").onclick=()=>startQuiz("Mistake Review",mistakes);
  $("#downloadMistakes").onclick=()=>{
    if(!mistakes.length){alert("No mistakes to download yet.");return;}
    const text="FMU Quiz — My Mistakes\nDeveloped by Dr. Habib Ullah Batch 30 FMU\n\n"+mistakes.map((r,i)=>{
      const q=r.q;return (i+1)+". ["+q.subject+"] "+q.q+"\n"+q.options.map((o,j)=>"   "+"ABCDE"[j]+". "+o).join("\n")
      +"\nCorrect: "+"ABCDE"[q.answer]+". "+q.options[q.answer]+"\nExplanation: "+(q.explanation||"Not confirmed")
      +"\nChapter: "+chapterLabel(q)+(q.source?"\nSource: "+q.source:"")+"\n";
    }).join("\n");
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([text],{type:"text/plain"}));
    a.download="fmu-quiz-my-mistakes.txt";a.click();URL.revokeObjectURL(a.href);
  };
}
/* ---------- Student dashboard (Progress tab) ---------- */
let dashTab="subject";
const DAILY_GOAL=20;
function dayKey(offset){return new Date(Date.now()-offset*864e5).toISOString().slice(0,10);}
function fmtTime(sec){sec=sec||0;if(sec<60)return sec+"s";const m=Math.round(sec/60);return m<60?m+"m":Math.floor(m/60)+"h "+(m%60)+"m";}
function shuffle(arr){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function accRow(label,sub,attempted,correct,drillAttr){
  const p=attempted?Math.round(100*correct/attempted):null;
  return '<div class="dash-row"><div class="dash-row-main"><div class="flex-between"><strong>'+esc(label)+'</strong>'
  +'<span class="dash-acc">'+(p==null?"Not started":p+"%")+'</span></div>'
  +'<div class="progressbar" role="img" aria-label="'+esc(label)+' accuracy '+(p==null?"not started":p+" percent")+'"><i style="width:'+(p||0)+'%"></i></div>'
  +'<span class="text-muted dash-sub">'+esc(sub)+'</span></div>'
  +(drillAttr?'<button class="btn btn-ghost btn-sm dash-drill" '+drillAttr+'>Drill 20</button>':"")+'</div>';
}
function drillRefs(refs,n){
  const unseen=refs.filter(r=>!S.attempts[r.id]);
  const wrong=refs.filter(r=>S.mistakes[r.id]!==undefined);
  const rest=refs.filter(r=>S.attempts[r.id]&&S.mistakes[r.id]===undefined);
  return shuffle(wrong).concat(shuffle(unseen),shuffle(rest)).slice(0,n||20);
}
function todaysMix(){
  const due=shuffle(dueRefs()).slice(0,7);
  const weakKeys=weakChapters().slice(0,3).map(x=>x.k);
  const weak=shuffle(ALL.filter(r=>weakKeys.includes(r.q.subject+" · "+chapterLabel(r.q))&&!due.includes(r))).slice(0,7);
  const unseen=shuffle(ALL.filter(r=>!S.attempts[r.id]&&!due.includes(r)&&!weak.includes(r)));
  const picked=due.concat(weak,unseen).slice(0,DAILY_GOAL);
  if(picked.length<DAILY_GOAL)picked.push(...shuffle(ALL.filter(r=>!picked.includes(r))).slice(0,DAILY_GOAL-picked.length));
  return picked;
}
function renderProgress(){
  const t=today(),day=S.days[t]||{attempted:0,correct:0,seconds:0};
  const done=day.attempted||0;
  const acc=S.stats.attempted?Math.round(100*S.stats.correct/S.stats.attempted):0;
  const totalSeconds=Object.values(S.days).reduce((a,d)=>a+(d.seconds||0),0);
  const due=dueRefs();
  const now=Date.now();
  const queue=Object.entries(S.srs).map(([id,v])=>({r:byId[id],due:v.due})).filter(x=>x.r).sort((a,b)=>a.due-b.due);
  const dueToday=queue.filter(x=>x.due<=now).length;
  const dueTomorrow=queue.filter(x=>x.due>now&&x.due<=now+864e5).length;
  const dueLater=queue.length-dueToday-dueTomorrow;
  const mistakes=Object.keys(S.mistakes).filter(id=>byId[id]).length;
  const ringPct=Math.min(100,Math.round(100*done/DAILY_GOAL));
  const ringC=2*Math.PI*34;
  let html='<div class="flex-between mt-3"><h2 class="section-title" style="margin:0">My Dashboard</h2>'
  +'<span class="chip" aria-live="polite">'+S.streak.count+'-day streak'+(S.streak.best>S.streak.count?' · best '+S.streak.best:"")+'</span></div>'
  +'<p class="text-muted">Stored on this device only · no account, no server</p>';
  if(!S.stats.attempted){
    html+='<section class="card hero"><h3>Start your first quiz</h3><p class="text-muted">Your accuracy, weak chapters and revision queue will appear here after you answer MCQs. Nothing is shown until it is real.</p>'
    +'<button class="btn btn-accent btn-block mt-3" id="dashStart">Start today\'s '+DAILY_GOAL+'</button></section>';
  }else{
    html+='<section class="card dash-today"><div class="dash-ring" role="img" aria-label="'+done+' of '+DAILY_GOAL+' questions done today">'
    +'<svg viewBox="0 0 84 84" width="84" height="84"><circle cx="42" cy="42" r="34" class="ring-bg"/><circle cx="42" cy="42" r="34" class="ring-fg" stroke-dasharray="'+ringC.toFixed(1)+'" stroke-dashoffset="'+(ringC*(1-ringPct/100)).toFixed(1)+'"/></svg>'
    +'<div class="dash-ring-text"><strong>'+done+' / '+DAILY_GOAL+'</strong><span>today</span></div></div>'
    +'<div class="dash-tiles">'
    +'<div class="stat-card"><div class="stat-value">'+S.stats.attempted.toLocaleString()+'</div><div class="stat-label">Attempted</div></div>'
    +'<div class="stat-card"><div class="stat-value">'+acc+'%</div><div class="stat-label">Accuracy</div></div>'
    +'<div class="stat-card"><div class="stat-value">'+fmtTime(totalSeconds)+'</div><div class="stat-label">Practice time</div></div>'
    +'</div></section>'
    +'<div class="grid2"><button class="btn btn-primary" id="dashStart">Start today\'s '+DAILY_GOAL+'</button>'
    +'<button class="btn btn-accent" id="dashDue" '+(due.length?"":"disabled")+'>Revise due ('+due.length+')</button></div>';
  }
  /* Your record: opens + practice */
  html+='<h3 class="section-title">Your record</h3><section class="card dash-card">'
  +'<div class="stats-grid">'
  +'<div class="stat-card" style="border-top:4px solid #2e9e6b"><div class="stat-value">'+(S.opens.total||0).toLocaleString()+'</div><div class="stat-label">Times opened</div></div>'
  +'<div class="stat-card" style="border-top:4px solid #d4a017"><div class="stat-value">'+(S.opens.byDay[t]||0)+'</div><div class="stat-label">Opened today</div></div>'
  +'<div class="stat-card" style="border-top:4px solid #3a7bd5"><div class="stat-value">'+S.stats.attempted.toLocaleString()+'</div><div class="stat-label">Total MCQs practiced</div></div>'
  +'</div><p class="text-muted mt-2">Last opened: '+(S.opens.last||t)+' · Record is stored on this device only.</p></section>';
  /* Where you stand */
  html+='<h3 class="section-title">Where you stand</h3>'
  +'<div class="dash-tabs" role="tablist">'
  +[["subject","By subject"],["chapter","Weakest chapters"],["paper","By paper"]].map(([k,label])=>
    '<button role="tab" aria-selected="'+(dashTab===k)+'" class="'+(dashTab===k?"active":"")+'" data-dtab="'+k+'">'+label+'</button>').join("")
  +'</div><section class="card dash-card">';
  if(dashTab==="subject"){
    html+=CHAPTER_SUBJECTS.map(sub=>{
      const bank=ALL.filter(r=>r.q.subject===sub).length;
      if(!bank)return "";
      const v=S.stats.bySubject[sub]||{attempted:0,correct:0};
      const seen=ALL.filter(r=>r.q.subject===sub&&S.attempts[r.id]).length;
      return accRow(sub,v.attempted+" answered · "+seen+" of "+bank+" questions seen",v.attempted,v.correct,'data-drill-subject="'+esc(sub)+'"');
    }).join("");
  }else if(dashTab==="chapter"){
    const weak=weakChapters().slice(0,5);
    html+=weak.length?weak.map(w=>accRow(w.k,w.attempted+" attempted · "+w.correct+" correct",w.attempted,w.correct,'data-drill-chapter="'+esc(w.k)+'"')).join("")
      :'<p class="text-muted">Weak chapters appear after at least 5 attempts in a chapter.</p>';
  }else{
    html+=BATCH_ORDER.map(batch=>{
      const papers=PAPER_NAMES.filter(p=>batchOf(p)===batch);
      if(!papers.length)return "";
      return '<div class="batch-title">'+batch+' Papers</div>'+papers.map(p=>{
        const bank=PAST.filter(r=>paperNames(r.q).includes(p)).length;
        const v=S.stats.byPaper[p]||{attempted:0,correct:0};
        const seen=PAST.filter(r=>paperNames(r.q).includes(p)&&S.attempts[r.id]).length;
        return accRow(p,seen+" of "+bank+" questions seen · "+v.attempted+" answered",v.attempted,v.correct,'data-drill-paper="'+esc(p)+'"');
      }).join("");
    }).join("");
  }
  html+='</section>';
  /* Revision queue */
  html+='<h3 class="section-title">Revision queue</h3><section class="card dash-card">'
  +'<p class="text-muted">Wrong answers come back until you get them right. Correct answers return after 1, then 3, then more days.</p>'
  +'<div class="dash-badges" aria-live="polite">'
  +'<span class="chip">Due now: '+dueToday+'</span><span class="chip">Due in 1 day: '+dueTomorrow+'</span><span class="chip">Later: '+dueLater+'</span></div>'
  +'<p class="mt-2">'+mistakes+' mistakes saved · '+S.bookmarks.length+' bookmarks</p>'
  +(queue.length?queue.slice(0,5).map(x=>'<div class="dash-queue-row"><span>'+esc(x.r.q.subject)+' — '+esc(x.r.q.q.slice(0,90))+(x.r.q.q.length>90?"…":"")+'</span>'
    +'<span class="chip">'+(x.due<=now?"due now":"in "+Math.max(1,Math.ceil((x.due-now)/864e5))+"d")+'</span></div>').join(""):"")
  +'<div class="grid2"><button class="btn btn-primary" id="dashClear" '+(due.length?"":"disabled")+'>Clear the queue ('+due.length+')</button>'
  +'<button class="btn btn-ghost" id="dashReview">See mistakes &amp; bookmarks</button></div></section>';
  /* Last 14 days */
  const last14=[];for(let i=13;i>=0;i--){const d=dayKey(i);last14.push({d,...(S.days[d]||{attempted:0,correct:null})});}
  const accDays=last14.filter(d=>d.attempted>0&&d.correct!=null);
  html+='<h3 class="section-title">Last 14 days</h3><section class="card dash-card">';
  if(accDays.length>=3){
    const W=320,H=90,pad=8;
    const pts=last14.map((d,i)=>{
      const x=pad+i*(W-2*pad)/13;
      const a=d.attempted>0&&d.correct!=null?Math.round(100*d.correct/d.attempted):null;
      return {x,a,d:d.d,attempted:d.attempted};
    });
    const line=pts.filter(p=>p.a!=null).map(p=>p.x.toFixed(1)+","+(H-10-(p.a/100)*(H-24)).toFixed(1)).join(" ");
    const best=accDays.reduce((b,d)=>{const a=Math.round(100*d.correct/d.attempted);return a>b.a?{d:d.d,a}:b;},{d:"",a:-1});
    html+='<p class="text-muted">Accuracy per day</p>'
    +'<svg class="dash-spark" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Accuracy over the last 14 days. Best day '+best.d+' at '+best.a+' percent.">'
    +'<polyline points="'+line+'" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/>'
    +pts.filter(p=>p.a!=null).map(p=>'<circle cx="'+p.x.toFixed(1)+'" cy="'+(H-10-(p.a/100)*(H-24)).toFixed(1)+'" r="3" fill="var(--accent)"><title>'+p.d+': '+p.a+'% · '+p.attempted+' attempted</title></circle>').join("")
    +'</svg>'
    +'<div class="flex-between text-muted dash-sub"><span>'+last14[0].d+'</span><span>'+last14[13].d+'</span></div>'
    +'<p class="mt-2">Best day: <strong>'+best.d+'</strong> ('+best.a+'% accuracy)</p>';
  }else{
    html+='<p class="text-muted">Your 14-day trend appears after 3 days of practice. Come back tomorrow — today counts.</p>'
    +'<p class="mt-2">'+last14.reduce((a,d)=>a+(d.attempted||0),0)+' questions attempted in the last 14 days.</p>';
  }
  if(S.sessions.length){
    const ls=S.sessions[0];
    html+='<p class="text-muted mt-2">Last session: '+esc(ls.title)+' · '+ls.correct+'/'+ls.attempted+' correct · '+fmtTime(ls.seconds)+'</p>';
  }
  html+='</section>';
  /* Score predictor + block progress + reasons */
  const seenCount=Object.keys(S.attempts).filter(id=>byId[id]).length;
  const xp=S.stats.correct*10+S.stats.attempted*2;
  html+='<h3 class="section-title">Score predictor</h3><section class="card dash-card">'
  +(S.stats.attempted>=20
    ?'<p>Estimated paper score: <strong style="font-size:1.6rem">'+acc+'%</strong></p><p class="text-muted">Estimate only, based on '+S.stats.attempted+' practiced MCQs ('+seenCount+' different questions). Your real marks depend on the actual paper.</p>'
    :'<p class="text-muted">Practice at least 20 MCQs to see an estimated paper percentage. Nothing is guessed before that.</p>')
  +'<p class="mt-2"><span class="chip">XP '+xp+'</span> <span class="chip">Level '+(1+Math.floor(xp/500))+'</span></p></section>';
  html+='<h3 class="section-title">Block progress</h3><section class="card dash-card">'
  +["A","B","C"].map(bl=>{
      const refs=ALL.filter(r=>blockOf(r)===bl);
      const seen=refs.filter(r=>S.attempts[r.id]);
      const att=seen.reduce((a,r)=>a+S.attempts[r.id].seen,0);
      const cor=seen.reduce((a,r)=>a+S.attempts[r.id].right,0);
      return accRow("Block "+bl,seen.length+" of "+refs.length+" questions seen · "+att+" answered",att,cor,'data-drill-block="'+bl+'"');
    }).join("")+'</section>';
  const reasonCounts={};Object.values(S.reasons||{}).forEach(x=>reasonCounts[x]=(reasonCounts[x]||0)+1);
  html+='<h3 class="section-title">Why answers were missed</h3><section class="card dash-card">'
  +(Object.keys(reasonCounts).length
    ?Object.entries(reasonCounts).map(([k,v])=>'<p><strong>'+esc(k)+':</strong> '+v+'</p>').join("")
    :'<p class="text-muted">After a wrong answer, pick a reason. Your pattern will appear here.</p>')
  +'<p class="text-muted mt-2">Class commonly-wrong questions need class data from a server, so that part is pending. Nothing is shown without real data.</p></section>';
  /* Your data */
  html+='<h3 class="section-title">Your data</h3><section class="card dash-card">'
  +'<p class="text-muted">Progress lives in this browser only. Clearing site data erases it, so keep a backup file if your streak matters to you.</p>'
  +'<button class="btn btn-ghost btn-block mt-2" id="exportBtn">Export progress</button>'
  +'<label class="btn btn-ghost btn-block mt-2" for="importFile">Import progress</label>'
  +'<input type="file" id="importFile" accept="application/json" hidden>'
  +'<button class="btn btn-ghost btn-block mt-2 dash-danger" id="resetBtn">Reset progress</button></section>'
  +credit();
  app.innerHTML=html;
  const startBtn=$("#dashStart");if(startBtn)startBtn.onclick=()=>startQuiz("Today's "+DAILY_GOAL,todaysMix());
  const dueBtn=$("#dashDue");if(dueBtn)dueBtn.onclick=()=>startQuiz("Due for Review",dueRefs());
  const clearBtn=$("#dashClear");if(clearBtn)clearBtn.onclick=()=>startQuiz("Due for Review",dueRefs());
  $("#dashReview").onclick=()=>{view="review";render();};
  document.querySelectorAll("[data-dtab]").forEach(b=>b.onclick=()=>{dashTab=b.dataset.dtab;render();});
  document.querySelectorAll("[data-drill-subject]").forEach(b=>b.onclick=()=>{
    const sub=b.dataset.drillSubject;
    startQuiz("Drill · "+sub,drillRefs(ALL.filter(r=>r.q.subject===sub)));
  });
  document.querySelectorAll("[data-drill-chapter]").forEach(b=>b.onclick=()=>{
    const k=b.dataset.drillChapter;
    startQuiz("Drill · "+k,drillRefs(ALL.filter(r=>r.q.subject+" · "+chapterLabel(r.q)===k)));
  });
  document.querySelectorAll("[data-drill-block]").forEach(b=>b.onclick=()=>{
    startQuiz("Block "+b.dataset.drillBlock+" Drill",drillRefs(ALL.filter(r=>blockOf(r)===b.dataset.drillBlock),30));
  });
  document.querySelectorAll("[data-drill-paper]").forEach(b=>b.onclick=()=>{
    const p=b.dataset.drillPaper;
    startQuiz("Drill · "+p,drillRefs(PAST.filter(r=>paperNames(r.q).includes(p))));
  });
  $("#exportBtn").onclick=()=>{
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:"application/json"}));
    a.download="fmu-quiz-progress.json";a.click();URL.revokeObjectURL(a.href);
  };
  $("#importFile").onchange=e=>{
    const f=e.target.files[0];if(!f)return;
    f.text().then(t=>{try{const data=JSON.parse(t);S=Object.assign(S,data);save();applyTheme();render();alert("Progress imported.");}catch(err){alert("That file could not be imported.");}});
  };
  $("#resetBtn").onclick=()=>{
    if(!confirm("Reset all progress on this device? Mistakes, streak and dashboard data will be erased. This cannot be undone."))return;
    const keep={theme:S.theme,welcomeSeen:S.welcomeSeen};
    S={theme:keep.theme,welcomeSeen:keep.welcomeSeen,mistakes:{},bookmarks:[],flags:[],srs:{},attempts:{},days:{},sessions:[],stats:{attempted:0,correct:0,bySubject:{},byChapter:{},byPaper:{}},daily:{},streak:{last:"",count:0,best:0},opens:{total:0,byDay:{},last:""},flash:{},reasons:{},notes:{},fontBig:false,session:null};
    save();render();
  };
}
/* ---------- QuizMate helper (English, bank/site data only) ---------- */
function quizMateHTML(){
  return '<section class="card" style="padding:20px;margin-top:18px"><h3>QuizMate</h3>'
  +'<p class="text-muted">Search any topic or ask a question. First understand the topic, then practice its MCQs.</p>'
  +'<input type="search" id="qmInput" placeholder="e.g. brachial plexus, iron deficiency anemia" aria-label="Ask QuizMate">'
  +'<button class="btn btn-accent btn-block mt-2" id="qmAsk">Ask QuizMate</button>'
  +'<div id="qmOut" class="mt-3"></div></section>';
}
function bindQuizMate(){
  const btn=$("#qmAsk");if(!btn)return;
  const run=()=>{
    const out=$("#qmOut"),raw=$("#qmInput").value.trim(),q=raw.toLowerCase();
    if(!q){out.innerHTML='<p class="text-muted">Type any topic or question, for example: brachial plexus, or why does iron deficiency cause anemia?</p>';return;}
    if(q.includes("developer")||q.includes("who made")||q.includes("who developed")){
      out.innerHTML='<p>FMU Quiz was developed by <strong>Dr. Habib Ullah Batch 30 FMU</strong>.</p>';return;
    }
    if(q.includes("how many")||q.includes("total mcq")){
      out.innerHTML='<p>The bank has <strong>'+ALL.length.toLocaleString()+' MCQs</strong> and <strong>'+PAPER_NAMES.length+' papers</strong>.</p>';return;
    }
    const stop=new Set(["what","why","how","does","the","and","for","with","from","which","when","where","explain","about","cause","causes"]);
    const words=q.split(/[^a-z0-9]+/).filter(w=>w.length>2&&!stop.has(w));
    const scored=ALL.map(r=>{
      const hay=(r.q.q+" "+r.q.subject+" "+chapterLabel(r.q)+" "+(r.q.paper||"")+" "+(r.q.explanation||"")).toLowerCase();
      return {r,score:words.filter(w=>hay.includes(w)).length};
    }).filter(x=>x.score>=Math.min(2,words.length)).sort((a,b)=>b.score-a.score);
    if(!scored.length){
      out.innerHTML='<div class="card" style="padding:14px;border-left:5px solid #d4a017"><strong>Not confirmed yet</strong>'
      +'<p class="mt-2">No matching detail was found in the question bank for &ldquo;'+esc(raw)+'&rdquo;. Nothing is guessed here.</p>'
      +'</div>';
      return;
    }
    const top=scored.slice(0,5);
    const subjects=[...new Set(top.map(x=>x.r.q.subject))];
    const chapters=[...new Set(top.map(x=>chapterLabel(x.r.q)))].slice(0,3);
    const sources=[...new Set(top.map(x=>x.r.q.source||x.r.q.chapter_book).filter(Boolean))].slice(0,3);
    const points=[];
    for(const {r} of top){const e=(r.q.explanation||"").trim();if(e&&!points.includes(e))points.push(e);if(points.length>=3)break;}
    let html='<div class="card" style="padding:16px;border-left:5px solid #2e9e6b"><span class="chip">First understand</span>'
    +'<h4 class="mt-2">'+esc(raw)+'</h4>'
    +'<p><strong>Subject:</strong> '+esc(subjects.join(", "))+'</p>'
    +'<p><strong>Chapter:</strong> '+esc(chapters.join(" · "))+'</p>'
    +(points.length?'<p><strong>Main points</strong></p><ul>'+points.map(pt=>'<li>'+esc(pt)+'</li>').join("")+'</ul>':"")
    +(sources.length?'<p class="text-muted"><strong>Source:</strong> '+esc(sources.join(" · "))+'</p>':"")
    +'</div>';
    html+='<h4 class="mt-3">Practice MCQs ('+scored.length+' found)</h4>';
    html+=top.map(({r})=>'<div class="card" style="padding:14px;margin:8px 0"><span class="chip">'+esc(r.q.subject)+'</span>'
      +'<p class="mt-2"><strong>'+esc(r.q.q)+'</strong></p><p>Correct: '+"ABCDE"[r.q.answer]+'. '+esc(r.q.options[r.q.answer])+'</p>'
      +(r.q.explanation?'<p class="text-muted">'+esc(r.q.explanation)+'</p>':"")
      +'<p class="text-muted">'+esc(chapterLabel(r.q))+'</p></div>').join("");
    out.innerHTML=html;
  };
  btn.onclick=run;
  $("#qmInput").addEventListener("keydown",e=>{if(e.key==="Enter")run();});
}
document.addEventListener("keydown",e=>{
  if(view!=="quiz"||!quiz||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;
  const n=parseInt(e.key,10);
  const r=byId[quiz.ids[quiz.index]];
  if(n>=1&&n<=r.q.options.length)answer(n-1);
  else if(e.key==="Enter"){
    if(quiz.index<quiz.ids.length-1){quiz.index++;persistSession();render();}
    else finishQuiz();
  }
});
/* ---------- Flashcards ---------- */
let flashState=null;
function flashDeck(){
  const now=Date.now();
  const due=ALL.filter(r=>S.flash[r.id]&&S.flash[r.id].due<=now);
  const seed=[...new Map([...due,...Object.keys(S.mistakes).map(id=>byId[id]).filter(Boolean),
    ...S.bookmarks.map(id=>byId[id]).filter(Boolean),...dueRefs()].map(r=>[r.id,r])).values()];
  return seed.length?seed:shuffle(ALL.filter(isRepeated)).slice(0,30);
}
function renderFlash(){
  if(!flashState)flashState={deck:flashDeck(),index:0,shown:false,done:0};
  const f=flashState;
  if(f.index>=f.deck.length){
    app.innerHTML='<section class="result-hero"><h2>Flashcards done</h2><p class="text-muted">'+f.done+' cards reviewed. Cards return before you forget them.</p></section>'
    +'<button class="btn btn-primary btn-block" id="flashAgain">Review more cards</button>'
    +'<button class="btn btn-ghost btn-block mt-2" id="flashHome">Back to Home</button>'+credit();
    $("#flashAgain").onclick=()=>{flashState=null;render();};
    $("#flashHome").onclick=()=>{view="home";render();};
    return;
  }
  const r=f.deck[f.index],q=r.q;
  app.innerHTML='<h2 class="section-title">Flashcards</h2><p class="text-muted">Card '+(f.index+1)+' of '+f.deck.length+' · '+esc(q.subject)+'</p>'
  +'<div class="progressbar"><i style="width:'+Math.round(100*f.index/f.deck.length)+'%"></i></div>'
  +'<section class="card flashcard"><span class="chip">'+esc(q.subject)+'</span>'
  +(isRepeated(r)?' <span class="chip chip-repeated">Repeated in '+repeatedCount(r)+' papers</span>':"")
  +'<p class="flash-q">'+esc(q.q)+'</p>'
  +(f.shown?'<div class="explanation"><div class="explanation-title">Answer: '+esc(q.options[q.answer])+'</div>'
    +'<p>'+esc(q.explanation||"Explanation not confirmed.")+'</p>'
    +'<p class="text-muted mt-2">Book: '+esc(q.source||q.chapter_book||"Source not confirmed")+' · '+esc(chapterLabel(q))+'</p></div>'
    :'<button class="btn btn-accent btn-block" id="flashShow">Show answer</button>')
  +'</section>'
  +(f.shown?'<div class="flex gap-2 mt-3"><button class="btn btn-ghost" data-grade="again" style="flex:1">Again</button>'
    +'<button class="btn btn-primary" data-grade="good" style="flex:1">Good</button>'
    +'<button class="btn btn-accent" data-grade="easy" style="flex:1">Easy</button></div>':"")
  +'<button class="btn btn-ghost btn-block mt-3" id="flashHome">Back to Home</button>'+credit();
  const show=$("#flashShow");if(show)show.onclick=()=>{f.shown=true;render();};
  $("#flashHome").onclick=()=>{view="home";render();};
  document.querySelectorAll("[data-grade]").forEach(b=>b.onclick=()=>{
    const cur=S.flash[r.id]||{interval:0};
    const days=b.dataset.grade==="again"?0:b.dataset.grade==="good"?Math.max(1,cur.interval?cur.interval*2:1):Math.max(4,cur.interval?cur.interval*3:4);
    S.flash[r.id]={interval:days,due:Date.now()+(days?days*864e5:10*60e3),last:today()};
    save();f.done++;f.index++;f.shown=false;render();
  });
}
/* shared paper link: ?paper=m12.p3... */
try{
  const code=new URLSearchParams(location.search).get("paper");
  if(code){
    const refs=code.split(".").map(tok=>{
      const bank=tok[0],idx=parseInt(tok.slice(1),36);
      return ALL.find(r=>r.bank===bank&&r.index===idx);
    }).filter(Boolean);
    if(refs.length){mode="exam";quiz={title:"Shared Paper",ids:refs.map(r=>r.id),index:0,answers:{},flags:new Set(),mode,started:Date.now(),finished:false,deadline:Date.now()+refs.length*60000,struck:{},hint:false};view="quiz";}
  }
}catch(e){}
render();
