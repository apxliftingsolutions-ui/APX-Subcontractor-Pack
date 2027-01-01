/* ---------- Lifting knowledge test (APX Subcontractor Pack) ----------
   Typed answers, one question per screen, with a timer and integrity checks:
   leaving the app, paste attempts, text appearing in one go, and long pauses.
   QS (the questions) is injected by scripts/make-worker.js. */
(function(){
const LIMIT_MIN=45, BURST=25, SLOW_Q=180000, AWAY_MIN=3000;
const $=id=>document.getElementById(id);
const now=()=>Date.now();
const fmt=ms=>{ms=Math.max(0,Math.round(ms/1000));const m=Math.floor(ms/60),s=ms%60;return m+'m '+String(s).padStart(2,'0')+'s'};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function T(){if(!S.ltest)S.ltest={attempts:[],seq:1};return S.ltest}
const cur=()=>{const t=T();return t.attempts.find(a=>a.id===t.cur&&!a.done)||null};
const me=()=>(S.workers&&S.workers[0]&&S.workers[0].name)||'';

/* marking: count key points found in the answer */
function mark(i,txt){const q=QS[i],a=' '+String(txt||'').toLowerCase().replace(/\s+/g,' ')+' ';let got=0;
  q.keys.forEach(alts=>{if(alts.some(k=>a.includes(k)))got++});return {got:Math.min(got,q.need),need:q.need}}

/* integrity */
function review(a){
  const flags=[];let level=0;const up=l=>{if(l>level)level=l};
  const away=a.events.filter(e=>e.type==='away'&&e.ms>=AWAY_MIN),awayMs=away.reduce((s,e)=>s+e.ms,0);
  if(away.length){flags.push(`Left the app ${away.length} time${away.length>1?'s':''} (${fmt(awayMs)} away in total).`);up(awayMs>120000||away.length>=3?2:1)}
  const closed=a.events.filter(e=>e.type==='closed');
  if(closed.length){flags.push(`The app was closed or restarted during the test ${closed.length} time${closed.length>1?'s':''} (${fmt(closed.reduce((s,e)=>s+e.ms,0))} gone).`);up(2)}
  const pastes=a.qs.reduce((s,q)=>s+q.pastes,0);
  if(pastes){flags.push(`Tried to paste text ${pastes} time${pastes>1?'s':''} (blocked).`);up(2)}
  const bursts=a.qs.reduce((s,q)=>s+q.bursts,0);
  if(bursts){flags.push(`Text appeared in one go ${bursts} time${bursts>1?'s':''} (pasted, dictated or auto-filled).`);up(bursts>=3?2:1)}
  const slow=a.qs.map((q,i)=>({i,ms:q.ms})).filter(x=>x.ms>SLOW_Q);
  if(slow.length){flags.push(`Over 3 minutes on question${slow.length>1?'s':''} ${slow.map(x=>x.i+1).join(', ')}.`);up(slow.length>=4?2:1)}
  const quiet=a.qs.map((q,i)=>({i,q})).filter(x=>x.q.firstKey>90000&&(x.q.ans||'').length>60);
  if(quiet.length){flags.push(`Long pause then a long answer on question${quiet.length>1?'s':''} ${quiet.map(x=>x.i+1).join(', ')}.`);up(1)}
  const typedLess=a.qs.map((q,i)=>({i,q})).filter(x=>(x.q.ans||'').length>x.q.keys*1.5+15);
  if(typedLess.length){flags.push(`More text in the answer than was typed on question${typedLess.length>1?'s':''} ${typedLess.map(x=>x.i+1).join(', ')}.`);up(1)}
  if(a.timedOut)flags.push(`Ran out of time (${LIMIT_MIN} minutes): unanswered questions were submitted blank.`);
  const label=['Clean','Check','Likely outside help'][level];
  return {flags,level,label,awayMs,pastes,bursts}
}

/* timing: only the question on screen collects time, and only while the app is in front */
let tick=null,shownAt=0,hiddenAt=0,onQ=-1;
function stopClock(){const a=cur();if(a&&onQ>=0&&shownAt){a.qs[onQ].ms+=now()-shownAt;shownAt=0;a.last=now();save()}}
function startClock(){const a=cur();if(a&&onQ>=0&&!document.hidden){shownAt=now()}}
function used(a){return a.qs.reduce((s,q)=>s+q.ms,0)+(shownAt?now()-shownAt:0)}

document.addEventListener('visibilitychange',()=>{const a=cur();if(!a)return;
  if(document.hidden){stopClock();hiddenAt=now();a.hidden={t:hiddenAt,q:onQ};save()}
  else if(hiddenAt){const ms=now()-hiddenAt;a.events.push({type:'away',q:onQ,ms,t:hiddenAt});hiddenAt=0;delete a.hidden;save();startClock();render()}});
window.addEventListener('pagehide',()=>{const a=cur();if(a){stopClock();a.hidden={t:now(),q:onQ};save()}});

function begin(){const t=T();const a={id:'LT'+Math.random().toString(36).slice(2,8),ref:`APX-TEST-${new Date().getFullYear()}-${String(t.seq).padStart(3,'0')}`,
  attempt:t.attempts.length+1,name:me(),start:now(),last:now(),qs:QS.map(()=>({ans:'',ms:0,keys:0,pastes:0,bursts:0,firstKey:0,seen:0})),events:[],i:0,done:false};
  t.seq++;t.attempts.push(a);t.cur=a.id;save();render()}

function finish(timedOut){const a=cur();if(!a)return;stopClock();a.done=true;a.end=now();a.timedOut=!!timedOut;a.review=review(a);
  a.marks=a.qs.map((q,i)=>mark(i,q.ans));save();onQ=-1;clearInterval(tick);tick=null;render()}

function go(n){const a=cur();if(!a)return;stopClock();a.i=Math.max(0,Math.min(QS.length-1,n));save();render()}

function render(){
  const box=$('ltBody');if(!box)return;const a=cur();
  if(!a){onQ=-1;clearInterval(tick);tick=null;
    const done=T().attempts.filter(x=>x.done).slice().reverse();
    box.innerHTML=`<div class="card"><h3>Before you start</h3>
      <p>${QS.length} questions on lifting operations. Type your own answers in your own words: there are no multiple-choice options.</p>
      <ul><li>You have <b>${LIMIT_MIN} minutes</b>. The clock keeps running if you leave the app.</li>
      <li><b>Stay in this app</b> until you submit. Leaving the app, pasting text, or closing the app is recorded and shown to APX.</li>
      <li>You can go back to earlier questions before you submit. Once submitted, answers are locked.</li>
      <li>Don't use Google, other apps or anyone else's help. It's fine to leave a question blank.</li></ul>
      <label class="f">Your name<input id="ltName" value="${esc(me())}" autocomplete="off"></label>
      <div class="row"><button class="btn" id="ltStart">Start test</button></div><p class="msg" id="ltMsg"></p></div>`+
      (done.length?`<div class="card"><h3>Submitted tests</h3>${done.map(x=>`<div class="person"><div><b>${esc(x.ref)}</b> · attempt ${x.attempt}<br><span class="muted">${new Date(x.start).toLocaleString('en-GB')} · ${fmt(x.end-x.start)} · ${esc(x.review.label)}</span></div>
        <div class="row"><button class="btn ghost" data-ltpdf="${x.id}">Export PDF</button></div></div>`).join('')}<p class="msg" id="ltPdfMsg"></p></div>`:'');
    $('ltStart').onclick=()=>{const n=$('ltName').value.trim();if(!n){$('ltMsg').className='msg bad';$('ltMsg').textContent='Enter your name first.';return}
      if(!confirm(`Start the lifting test now? You'll have ${LIMIT_MIN} minutes and must stay in the app until you submit.`))return;
      if(S.workers&&S.workers[0]&&!S.workers[0].name)S.workers[0].name=n;begin();cur().name=n;save()};
    box.querySelectorAll('[data-ltpdf]').forEach(b=>b.onclick=()=>pdf(T().attempts.find(x=>x.id===b.dataset.ltpdf)));
    return}
  if(a.hidden){const ms=now()-a.hidden.t;a.events.push({type:'closed',q:a.hidden.q,ms,t:a.hidden.t});delete a.hidden;save()}
  const i=a.i,q=a.qs[i];onQ=i;q.seen++;
  const answered=a.qs.filter(x=>x.ans.trim()).length;
  box.innerHTML=`<div class="card lt-q"><div class="row" style="justify-content:space-between"><b>Question ${i+1} of ${QS.length}</b><span class="pill" id="ltClock"></span></div>
    <div class="lt-bar"><i style="width:${Math.round(answered/QS.length*100)}%"></i></div>
    <p class="lt-text">${esc(QS[i].q)}</p>
    <textarea id="ltAns" rows="6" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" placeholder="Type your answer here">${esc(q.ans)}</textarea>
    <div class="row"><button class="btn ghost" id="ltPrev" ${i?'':'disabled'}>Back</button>${i<QS.length-1?'<button class="btn" id="ltNext">Next</button>':''}<button class="btn ${i<QS.length-1?'ghost':''}" id="ltSubmit">Submit test</button></div>
    <p class="muted">${answered} of ${QS.length} answered. Leaving the app or pasting is recorded.</p></div>`;
  const ta=$('ltAns');
  ta.addEventListener('paste',e=>{e.preventDefault();q.pastes++;a.events.push({type:'paste',q:i,t:now()});save();alert('Pasting is not allowed in the test. This has been recorded.')});
  ta.addEventListener('drop',e=>{e.preventDefault();q.pastes++;save()});
  ta.addEventListener('contextmenu',e=>e.preventDefault());
  ta.addEventListener('beforeinput',e=>{const d=e.data||'';
    if(e.inputType==='insertFromPaste'||e.inputType==='insertFromDrop'){e.preventDefault();q.pastes++;save();return}
    if(!q.firstKey)q.firstKey=(q.ms+(shownAt?now()-shownAt:0))||1;
    if(e.inputType==='insertText'||e.inputType==='insertCompositionText'||e.inputType==='insertReplacementText')q.keys+=Math.min(d.length,3)||1;
  });
  let last=q.ans.length;
  ta.addEventListener('input',()=>{const n=ta.value.length;if(n-last>=BURST){q.bursts++;a.events.push({type:'burst',q:i,n:n-last,t:now()})}last=n;q.ans=ta.value;a.last=now();save()});
  $('ltPrev').onclick=()=>go(i-1);
  if($('ltNext'))$('ltNext').onclick=()=>go(i+1);
  $('ltSubmit').onclick=()=>{const blank=a.qs.filter(x=>!x.ans.trim()).length;
    if(confirm(blank?`${blank} question${blank>1?'s are':' is'} blank. Submit anyway? Answers are locked after this.`:'Submit your test? Answers are locked after this.'))finish(false)};
  startClock();
  clearInterval(tick);tick=setInterval(()=>{const left=LIMIT_MIN*60000-(now()-a.start);const el=$('ltClock');if(el)el.textContent=fmt(left)+' left';
    if(left<=0)finish(true)},500);
}

/* PDF report for APX */
async function pdf(a){const msg=$('ltPdfMsg');msg.className='msg';msg.textContent='Building PDF…';
  try{const {PDFDocument,StandardFonts,rgb}=PDFLib;const doc=await PDFDocument.create();
  const f=await doc.embedFont(StandardFonts.Helvetica),fb=await doc.embedFont(StandardFonts.HelveticaBold);
  const W=595,H=842,M=40;let pg,y;const navy=rgb(.07,.16,.29),grey=rgb(.35,.38,.42),red=rgb(.75,.15,.12),amber=rgb(.72,.45,0),green=rgb(.1,.5,.25);
  const clean=s=>String(s==null?'':s).replace(/[^\x20-\x7E\u00A3\u00B0\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026\u00E9]/g,' ');
  const wrap=(t,font,size,w)=>{const out=[];clean(t).split(/\n/).forEach(par=>{let line='';par.split(' ').forEach(word=>{const tryl=line?line+' '+word:word;if(font.widthOfTextAtSize(tryl,size)>w&&line){out.push(line);line=word}else line=tryl});out.push(line)});return out};
  const page=()=>{pg=doc.addPage([W,H]);y=H-M;pg.drawRectangle({x:0,y:H-6,width:W,height:6,color:navy})};
  const need=h=>{if(y-h<M+20)page()};
  const text=(t,{font=f,size=10,color=rgb(0,0,0),x=M,w=W-2*M,gap=3}={})=>{wrap(t,font,size,w).forEach(l=>{need(size+gap);pg.drawText(l,{x,y:y-size,size,font,color});y-=size+gap})};
  page();
  text('LIFTING KNOWLEDGE TEST: RESULTS',{font:fb,size:16,color:navy});
  text(`${S.biz&&S.biz.name||'APX Lifting Solutions Ltd'}  |  ${a.ref}  |  attempt ${a.attempt}`,{size:9,color:grey});y-=6;
  const r=a.review,tot=a.marks.reduce((s,m)=>s+m.got,0),max=a.marks.reduce((s,m)=>s+m.need,0);
  [['Name',a.name||'-'],['Started',new Date(a.start).toLocaleString('en-GB')],['Submitted',new Date(a.end).toLocaleString('en-GB')],['Time taken',fmt(a.end-a.start)+` (limit ${LIMIT_MIN} min)`],
   ['Answered',`${a.qs.filter(q=>q.ans.trim()).length} of ${QS.length}`],['Suggested mark',`${tot} / ${max} key points (${max?Math.round(tot/max*100):0}%)`]].forEach(([k,v])=>{need(14);pg.drawText(k,{x:M,y:y-10,size:10,font:fb});pg.drawText(clean(v),{x:M+120,y:y-10,size:10,font:f});y-=14});
  y-=6;text('INTEGRITY: '+r.label.toUpperCase(),{font:fb,size:12,color:[green,amber,red][r.level]});
  if(r.flags.length)r.flags.forEach(fl=>text('\u2022 '+fl,{size:10}));else text('No signs of outside help: stayed in the app, no paste attempts, no text appearing in one go.',{size:10});
  const ev=a.events.filter(e=>(e.type==='away'&&e.ms>=AWAY_MIN)||e.type==='closed'||e.type==='paste');
  if(ev.length){y-=4;text('Event log',{font:fb,size:10});ev.forEach(e=>text(`${new Date(e.t).toLocaleTimeString('en-GB')}  Q${e.q+1}  ${e.type==='away'?'left the app for '+fmt(e.ms):e.type==='closed'?'app closed for '+fmt(e.ms):'paste attempt blocked'}`,{size:9,color:grey}))}
  y-=4;text('How to read this: the app records time on each question, time spent outside the app, blocked paste attempts and text that appears in one go. Suggested marks count key points found in each answer and are a guide only: APX marks the final result.',{size:8,color:grey});
  y-=8;text('ANSWERS',{font:fb,size:12,color:navy});
  a.qs.forEach((q,i)=>{need(60);y-=4;pg.drawLine({start:{x:M,y},end:{x:W-M,y},thickness:.5,color:rgb(.8,.82,.85)});y-=6;
    const m=a.marks[i],fl=[];if(q.ms>SLOW_Q)fl.push('over 3 min');if(q.pastes)fl.push('paste blocked');if(q.bursts)fl.push('text in one go');if((q.ans||'').length>q.keys*1.5+15)fl.push('more text than typed');
    const away=a.events.filter(e=>e.q===i&&((e.type==='away'&&e.ms>=AWAY_MIN)||e.type==='closed'));if(away.length)fl.push('left app '+fmt(away.reduce((s,e)=>s+e.ms,0)));
    text(`Q${i+1}. ${QS[i].q}`,{font:fb,size:10});
    text(`Time ${fmt(q.ms)}  |  suggested ${m.got}/${m.need}${fl.length?'  |  '+fl.join(', '):''}`,{size:8,color:fl.length?amber:grey});
    text(q.ans.trim()?q.ans.trim():'(left blank)',{size:10,color:q.ans.trim()?rgb(0,0,0):grey,x:M+10,w:W-2*M-10})});
  y-=16;need(50);text('Signed by the subcontractor: ____________________________   Date: ____________',{size:10});
  text('Marked by APX: ____________________________   Final mark: ________   Date: ____________',{size:10});
  const pages=doc.getPages();pages.forEach((p,k)=>p.drawText(`${a.ref}  |  Page ${k+1} of ${pages.length}`,{x:M,y:20,size:8,font:f,color:grey}));
  const bytes=await doc.save();await saveFile(bytes,`Lifting_Test_${a.ref}_${(a.name||'').replace(/[^A-Za-z0-9]+/g,'_')}.pdf`,msg)}
  catch(e){msg.className='msg bad';msg.textContent='PDF failed: '+(e&&e.message||e)}}

window.ltRender=render;
const _show=show;show=function(n){_show(n);if(n==='test')render()};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-tab="test"]');if(b)setTimeout(render,0)});
if(cur())setTimeout(()=>{try{show('test')}catch(e){}render()},300);
})();
