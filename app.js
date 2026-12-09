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
let S={theme:"dark",welcomeSeen:false,mistakes:{},bookmarks:[],flags:[],srs:{},stats:{attempted:0,correct:0,bySubject:{},byChapter:{}},daily:{},streak:{last:"",count:0},session:null};
try{const raw=localStorage.getItem(KEY);if(raw)S=Object.assign(S,JSON.parse(raw));}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
const today=()=>new Date().toISOString().slice(0,10);
function applyTheme(){document.documentElement.dataset.theme=S.theme==="light"?"light":"dark";}
applyTheme();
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
  }
  save();return ok;
}

/* ---------- views ---------- */
function modeRow(){
  return '<div class="mode-row" role="group" aria-label="Quiz mode">'
  +'<button class="btn '+(mode==="learn"?"btn-accent active":"btn-ghost")+'" data-mode="learn">Learn mode</button>'
  +'<button class="btn '+(mode==="exam"?"btn-accent active":"btn-ghost")+'" data-mode="exam">Exam mode</button></div>';
}
function bindMode(){document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{mode=b.dataset.mode;render();});}
function startQuiz(title,refs,startAt){
  if(!refs.length){alert("No questions here yet.");return;}
  quiz={title,ids:refs.map(r=>r.id),index:startAt||0,answers:{},flags:new Set(S.flags),mode,started:Date.now(),finished:false};
  S.session={title,ids:quiz.ids,index:quiz.index,mode};save();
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
}
function renderHome(){
  const due=dueRefs().length,weak=weakChapters()[0],done=S.daily[today()]||0;
  app.innerHTML='<section class="card hero fade-up"><span class="chip">Test version</span>'
  +'<h1>Practice smarter</h1><p class="text-muted">Real past-paper MCQs for 1st Year MBBS · FMU</p>'
  +'<div class="stats-grid mt-3"><div class="stat-card"><div class="stat-value">'+ALL.length.toLocaleString()+'</div><div class="stat-label">Total MCQs</div></div>'
  +'<div class="stat-card"><div class="stat-value">'+PAPER_NAMES.length+'</div><div class="stat-label">Papers</div></div>'
  +'<div class="stat-card"><div class="stat-value">'+PRACTICE.length+'</div><div class="stat-label">Practice MCQs</div></div></div></section>'
  +modeRow()
  +(S.session&&S.session.ids&&S.session.ids.length?'<button class="card list-card" id="continueBtn"><strong>Continue where you left off</strong><span>'+esc(S.session.title)+' · Question '+((S.session.index||0)+1)+' of '+S.session.ids.length+'</span></button>':"")
  +'<div class="grid2"><button class="card list-card" id="dueBtn"><strong>Due for Review</strong><span>'+due+' questions waiting</span></button>'
  +'<button class="card list-card" id="weakBtn"><strong>Weak Areas</strong><span>'+(weak?esc(weak.k)+' · '+weak.acc+"%":"Answer MCQs to find weak chapters")+'</span></button></div>'
  +'<button class="btn btn-primary btn-block" id="dailyBtn">Daily goal: '+done+' / 20 MCQs — start 20</button>'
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
  const c=$("#continueBtn");if(c)c.onclick=()=>{mode=S.session.mode||"learn";startQuiz(S.session.title,S.session.ids.map(id=>byId[id]).filter(Boolean),S.session.index||0);};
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
  let html='<div class="flex-between mt-3"><span class="text-muted">'+esc(quiz.title)+'</span><span class="chip">'+(quiz.mode==="exam"?"Exam mode":"Learn mode")+'</span></div>'
  +'<p class="text-muted mt-2">Question '+(quiz.index+1)+' of '+quiz.ids.length+' · '+esc(q.subject)+'</p>'
  +'<div class="progressbar"><i style="width:'+Math.round(100*(quiz.index+1)/quiz.ids.length)+'%"></i></div>'
  +'<section class="card" style="padding:22px"><p style="font-size:1.12rem;line-height:1.55">'+esc(q.q)+'</p>'
  +'<p class="text-muted" style="font-size:.85rem;margin-top:8px">'+esc(chapterLabel(q))+(q.paper?' · '+esc(q.paper):r.bank==="p"?' · Practice MCQ':"")+'</p><div class="mt-3">';
  q.options.forEach((opt,i)=>{
    let cls="option";
    if(revealed&&i===q.answer)cls+=" correct";
    else if(revealed&&i===chosen)cls+=" wrong";
    else if(chosen===i)cls+=" selected";
    html+='<button class="'+cls+'" data-opt="'+i+'" '+(revealed?"disabled":"")+'><span class="letter">'+"ABCDE"[i]+'</span><span>'+esc(opt)+'</span></button>';
  });
  html+='</div>';
  if(revealed){
    html+='<div class="explanation"><div class="explanation-title">'+(chosen===q.answer?"Correct":"Correct answer: "+"ABCDE"[q.answer])+'</div>'
    +'<p>'+esc(q.explanation||"Explanation not confirmed.")+'</p>'
    +(q.source?'<p class="text-muted mt-2">Source: '+esc(q.source)+'</p>':"")+'</div>';
  }
  html+='</section>'
  +'<div class="flex gap-2 mt-3"><button class="btn btn-ghost" id="flagBtn">'+(flagged?"Flagged":"Flag")+'</button>'
  +'<button class="btn btn-ghost" id="bookmarkBtn">'+(bookmarked?"Bookmarked":"Bookmark")+'</button></div>'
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
  document.querySelectorAll("[data-jump]").forEach(b=>b.onclick=()=>{quiz.index=+b.dataset.jump;persistSession();render();});
  $("#flagBtn").onclick=()=>{flagged?quiz.flags.delete(r.id):quiz.flags.add(r.id);S.flags=[...quiz.flags];save();render();};
  $("#bookmarkBtn").onclick=()=>{S.bookmarks=bookmarked?S.bookmarks.filter(x=>x!==r.id):[...S.bookmarks,r.id];save();render();};
  $("#prevBtn").onclick=()=>{quiz.index--;persistSession();render();};
  const nb=$("#nextBtn");if(nb)nb.onclick=()=>{quiz.index++;persistSession();render();};
  const fb=$("#finishBtn")||$("#finishBtn2");if(fb)fb.onclick=finishQuiz;
  const fb2=$("#finishBtn2");if(fb2&&fb2!==fb)fb2.onclick=finishQuiz;
}
function persistSession(){if(quiz){S.session={title:quiz.title,ids:quiz.ids,index:quiz.index,mode:quiz.mode};save();}}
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
  +'<button class="btn btn-primary btn-block mt-3" id="reviewWrong">Review mistakes</button>'
  +'<button class="btn btn-ghost btn-block mt-2" id="shareBtn">Share progress</button>'
  +'<button class="btn btn-ghost btn-block mt-2" id="homeBtn">Back to Home</button>'
  +'<h3 class="section-title">Answer review</h3>'
  +quiz.ids.map((id,i)=>{const r=byId[id],q=r.q,a=quiz.answers[id];
    return '<div class="card" style="padding:16px;margin:10px 0"><strong>'+(i+1)+'. '+esc(q.q)+'</strong>'
    +'<p class="'+(a===q.answer?"":"text-accent")+'">Your answer: '+(a===undefined?"Not attempted":"ABCDE"[a]+". "+esc(q.options[a]))+'</p>'
    +'<p>Correct: '+"ABCDE"[q.answer]+'. '+esc(q.options[q.answer])+'</p>'
    +'<p class="text-muted">'+esc(q.explanation||"Explanation not confirmed.")+'</p></div>';}).join("")
  +credit();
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
function renderProgress(){
  const done=S.daily[today()]||0,acc=S.stats.attempted?Math.round(100*S.stats.correct/S.stats.attempted):0;
  const weak=weakChapters().slice(0,5);
  app.innerHTML='<h2 class="section-title">Progress</h2>'
  +'<div class="stats-grid"><div class="stat-card"><div class="stat-value">'+done+'/20</div><div class="stat-label">Daily goal</div></div>'
  +'<div class="stat-card"><div class="stat-value">'+S.streak.count+'</div><div class="stat-label">Day streak</div></div>'
  +'<div class="stat-card"><div class="stat-value">'+acc+'%</div><div class="stat-label">Accuracy</div></div></div>'
  +'<div class="progressbar"><i style="width:'+Math.min(100,done*5)+'%"></i></div>'
  +'<p class="text-muted">'+S.stats.attempted+' attempted · '+S.stats.correct+' correct · '+dueRefs().length+' due for review</p>'
  +'<h3 class="section-title">Accuracy by subject</h3>'
  +(Object.keys(S.stats.bySubject).length?Object.entries(S.stats.bySubject).map(([s,v])=>{
      const p=v.attempted?Math.round(100*v.correct/v.attempted):0;
      return '<div class="bar-row"><div class="flex-between"><span>'+esc(s)+'</span><strong>'+p+'%</strong></div><div class="progressbar"><i style="width:'+p+'%"></i></div></div>';
    }).join(""):'<p class="text-muted">Answer MCQs to see subject accuracy.</p>')
  +'<h3 class="section-title">Weak chapters</h3>'
  +(weak.length?weak.map(w=>'<div class="card list-card"><strong>'+esc(w.k)+'</strong><span>'+w.acc+'% · '+w.attempted+' attempted</span></div>').join("")
    :'<p class="text-muted">Weak chapters appear after at least 5 attempts in a chapter.</p>')
  +'<h3 class="section-title">Your data</h3>'
  +'<button class="btn btn-ghost btn-block" id="exportBtn">Export progress</button>'
  +'<label class="btn btn-ghost btn-block mt-2" for="importFile">Import progress</label>'
  +'<input type="file" id="importFile" accept="application/json" hidden>'
  +credit();
  $("#exportBtn").onclick=()=>{
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:"application/json"}));
    a.download="fmu-quiz-progress.json";a.click();URL.revokeObjectURL(a.href);
  };
  $("#importFile").onchange=e=>{
    const f=e.target.files[0];if(!f)return;
    f.text().then(t=>{try{S=Object.assign(S,JSON.parse(t));save();applyTheme();render();alert("Progress imported.");}catch(err){alert("That file could not be imported.");}});
  };
}
/* ---------- QuizMate helper (English, bank/site data only) ---------- */
function quizMateHTML(){
  return '<section class="card" style="padding:20px;margin-top:18px"><h3>QuizMate</h3>'
  +'<p class="text-muted">Ask where to find a paper or chapter, or search the bank by topic.</p>'
  +'<input type="search" id="qmInput" placeholder="e.g. upper limb lymphatics" aria-label="Ask QuizMate">'
  +'<button class="btn btn-accent btn-block mt-2" id="qmAsk">Ask QuizMate</button>'
  +'<div id="qmOut" class="mt-3"></div></section>';
}
function bindQuizMate(){
  const btn=$("#qmAsk");if(!btn)return;
  btn.onclick=()=>{
    const out=$("#qmOut"),raw=$("#qmInput").value.trim(),q=raw.toLowerCase();
    if(!q){out.innerHTML='<p class="text-muted">Type a topic, paper or chapter name.</p>';return;}
    if(quiz&&quiz.mode==="exam"&&!quiz.finished){
      out.innerHTML='<p>Exam mode is running, so QuizMate cannot reveal answers. Finish the exam first.</p>';return;
    }
    if(q.includes("developer")||q.includes("who made")||q.includes("who developed")){
      out.innerHTML='<p>FMU Quiz was developed by <strong>Dr. Habib Ullah Batch 30 FMU</strong>.</p>';return;
    }
    if(q.includes("how many")||q.includes("total")){
      out.innerHTML='<p>The bank has <strong>'+ALL.length.toLocaleString()+' MCQs</strong> and <strong>'+PAPER_NAMES.length+' papers</strong>.</p>';return;
    }
    const words=q.split(/[^a-z0-9]+/).filter(w=>w.length>2);
    const scored=ALL.map(r=>{
      const hay=(r.q.q+" "+r.q.subject+" "+chapterLabel(r.q)+" "+(r.q.paper||"")).toLowerCase();
      return {r,score:words.filter(w=>hay.includes(w)).length};
    }).filter(x=>x.score>=Math.min(2,words.length)).sort((a,b)=>b.score-a.score).slice(0,5);
    if(!scored.length){out.innerHTML='<p>Not confirmed in the bank. Try a chapter name from Chapters, or a paper name from Papers.</p>';return;}
    out.innerHTML=scored.map(({r})=>'<div class="card" style="padding:14px;margin:8px 0"><span class="chip">'+esc(r.q.subject)+'</span>'
      +'<p class="mt-2"><strong>'+esc(r.q.q)+'</strong></p><p>Correct: '+"ABCDE"[r.q.answer]+'. '+esc(r.q.options[r.q.answer])+'</p>'
      +'<p class="text-muted">'+esc(chapterLabel(r.q))+'</p></div>').join("");
  };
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
render();
