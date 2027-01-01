// Builds www/index.html (APX Subcontractor Pack) from src/jobpack-index.html (APX Job Pack).
// To bring in a newer APX Job Pack: copy its www/index.html over src/jobpack-index.html, then run
// "npm run make-worker". If APX Job Pack's code has moved on, this stops and names the step that no longer matches.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
let h = fs.readFileSync(path.join(root, 'src', 'jobpack-index.html'), 'utf8');

const rep = (name, from, to, all) => {
  const n = typeof from === 'string' ? h.split(from).length - 1 : (h.match(new RegExp(from.source, 'g')) || []).length;
  if (!n) { console.error('  make-worker: step "' + name + '" found nothing to change. APX Job Pack has changed here; update scripts/make-worker.js.'); process.exit(1); }
  h = all ? h.split(from).join(to) : h.replace(from, to);
};

// Sections workers don't get. They stay in the page (the shared code expects them) but are never shown,
// and the app starts with none of APX's business details filled in.
const OFFICE = ['toe', 'quote', 'inv', 'exp', 'cis', 'esign', 'ref', 'te', 'rev', 'aucal'];

// 1. Name, storage and branding
rep('title', '<title>APX Job Pack</title>', '<title>APX Subcontractor Pack</title>');
rep('storage key', "const LS='apx-jobpack-v1';", "const LS='apx-subpack-v1';");
rep('logo alt', 'alt="APX Job Pack"', 'alt="APX Subcontractor Pack"');
rep('header logo', /<img class="mark" alt="APX Subcontractor Pack" src="data:image\/png;base64,[^"]*"/,
  '<img class="mark" alt="APX Subcontractor Pack" src="data:image/png;base64,' + fs.readFileSync(path.join(root, 'assets', 'header-mark.png')).toString('base64') + '"');
rep('brand', '<b>APX JOB PACK</b>', '<b>APX SUBCONTRACTOR PACK</b>');

// 2. Menus: worker sections only
rep('menu groups', /const GROUPS=\[.*?\];/,
  "const GROUPS=[['Job & sign-offs','Sign-offs',['job','plan','load','permit','rescue','brief','tbt']],['Checks','Checks',['loler','pc','audit']],['Timesheets','Hours',['ts']],['Me','Me',['wk','test']],['Export pack','Export',['pack']]];");
rep('leftover tabs', "tabs.filter(b=>!used.has(b.dataset.tab)).forEach(",
  "const OFFICE=" + JSON.stringify(OFFICE) + ";tabs.filter(b=>!used.has(b.dataset.tab)&&!OFFICE.includes(b.dataset.tab)).forEach(");
OFFICE.forEach(t => rep('hide tab ' + t, `data-tab="${t}" aria-selected="false"`, `data-tab="${t}" aria-selected="false" hidden`));
rep('tab: workers', 'data-tab="wk" aria-selected="false">Workers<', 'data-tab="wk" aria-selected="false">My details<');
rep('tab: timesheets', 'data-tab="ts" aria-selected="false">Timesheets<', 'data-tab="ts" aria-selected="false">My timesheets<');

// 3. No APX bank, VAT or insurance details in the worker app
rep('bank sort', "'60-01-39'", "''", true);
rep('bank acct', "'47221348'", "''", true);
rep('vat no', "'GB 532 8351 94'", "''", true);
rep('policy no', "'CE89673'", "''", true);

// 4. Worker-facing wording
rep('banner button', '>Open workers</button>', '>Open my details</button>');
rep('backup wording', 'Saves everything in the app (jobs, invoices, quotes, expenses with receipts, timesheets, checks, signatures and the lift plan PDF)',
  'Saves everything in the app (jobs, timesheets, checks, signatures, your details and the lift plan PDF)');
rep('my details intro', /<h2>Workers<\/h2><p class="lede">.*?<\/p>/,
  '<h2>My details</h2><p class="lede">Your details, cards and expiry dates, and your APX subcontractor agreement. Fill them in once, sign the agreement, then export the PDF and send it to APX by WhatsApp or email.</p>');
rep('timesheet intro', /<h2>Timesheets<\/h2><p class="lede">.*?<\/p>/,
  '<h2>My timesheets</h2><p class="lede">One weekly timesheet per week. Hours work out from start, finish and breaks. Get the client\'s authorised signatory to sign, then export the PDF and send it to APX.</p>');

// 5. Hide office-only controls and APX's own checks
const css = `
/* APX Subcontractor Pack: worker edition */
/* Android 16 draws the app under the status and navigation bars: keep the header and last buttons clear of them */
header{top:0!important;padding-top:env(safe-area-inset-top,0px)}
body{padding-bottom:env(safe-area-inset-bottom,0px)}
@media (max-width:600px){#wkQuals .person,#tsList .person{grid-template-columns:1fr}}
#revBanner,#auBanner,#tsToInv,#wkWarn{display:none!important}
.card:has(#wkList),.card:has(#wk-rtw),.card:has(#biz\\.tsNote){display:none!important}
label.f:has(#wk-cis),label.f:has(#wk-cisRef),label.f:has(#wk-cisDate),label.row:has(#wqSeen){display:none!important}
`;
rep('worker css', '</style>', css + '</style>');

// 6. One profile, not a list of workers
rep('single worker', 'if(!S.workers){S.workers=[];S.wkCur=0;S.wkSeq=1}',
  'if(!S.workers){S.workers=[];S.wkCur=0;S.wkSeq=1}\nif(!S.workers.length){S.workers.push(newWorker());S.wkCur=0}');


// 7. Worker signs only their own part; APX countersigns when it gets the PDF
rep('apx sig', "['worker','Signed by the subcontractor',()=>w.name],['apx','Signed for '+(S.biz.name||'APX'),()=>S.biz.director||'Andrej Peles']]",
  "['worker','Signed by the subcontractor',()=>w.name]]");
rep('cards hint', 'No cards recorded yet. Add each card below after seeing the original.', 'No cards added yet. Add each of your cards below.');
rep('add cards hint', "'Add their cards first.'", "'Add your cards first.'");
// 8. New timesheets start with the worker's own name and role
rep('ts operative', "{order:'',operative:'',trade:'',client:", "{order:'',operative:(S.workers[0]&&S.workers[0].name)||'',trade:((S.workers[0]&&S.workers[0].roles)||'').split(/[,/]/)[0].trim(),client:");

// 9. No employer-only notes on cards and timesheets; lists stack on narrow phone screens
rep('card seen note', "q.seen?'original seen '+dLong(q.seenDate):'original not seen'", "''");
rep('ts pay note', "if(!pay&&tsCur().operative){", "if(false){");

// 10. More machines on the Plant daily checks list (see scripts/extra-equipment.js)
rep('extra equipment', 'const PC_DAYS=', 'Object.assign(PC_TYPES,' + JSON.stringify(require('./extra-equipment.js')) + ');\nconst PC_DAYS=');

// 11. Sample data is made up: no real people, employers, contracts or serial numbers
rep('sample LOLER', /function seedLoler\(\)\{[\s\S]*?\n\}\n/, `function seedLoler(){
  const it=(item,serial,swl)=>({id:Math.random().toString(36).slice(2,9),item,serial,swl,te:'2027-02-20',q:false});
  const items=[it('4M Web Sling','SAMPLE-WS4-01','3T'),it('4M Web Sling','SAMPLE-WS4-02','3T'),it('8M Web Sling','SAMPLE-WS8-01','3T'),it('8M Web Sling','SAMPLE-WS8-02','3T'),
    it('2M Round Sling','SAMPLE-RS2-01','3T'),it('6M Web Sling','SAMPLE-WS6-01','3T'),it('4 leg Chain','SAMPLE-CH4-01','11.2T'),it('2 leg Chain','SAMPLE-CH2-01','7.5T'),
    it('Collar chain','SAMPLE-CC-01','3.15T'),it('Collar chain','SAMPLE-CC-02','3.15T')];
  const results={};items.forEach(i=>results[i.id]={r:'pass'});
  return {contract:'Example: Riverside Unit 4',contractNo:'C-2291',forCo:'Example: Northgate Developments Ltd',by:'Example: J. Carter',inPack:true,items,sample:true,
    history:[{date:'2026-10-23',items:items.map(i=>({...i})),results,by:'Example: J. Carter',img:null,t:null,paper:true}],
    cur:{date:'2026-10-30',results:{}}};
}
`);
rep('sample LOLER on old installs', 'if(!S.loler) S.loler=seedLoler();',
  "if(!S.loler||(S.loler.forCo==='Joseph Gallagher Ltd'&&S.loler.contract==='Chessington')) S.loler=seedLoler();");
rep('sample AP', "ap:'Andrej (AP)'", "ap:'Example: S. Patel (AP)'");
rep('old install sample AP', 'if(!S||!S.job) S=example();', "if(!S||!S.job) S=example();\nif(S.job&&S.job.ap==='Andrej (AP)')S.job.ap='Example: S. Patel (AP)';");
rep('tbt presenter', "s.presenter=(S.biz&&S.biz.director)||'Andrej Peles'", "s.presenter=(S.workers&&S.workers[0]&&S.workers[0].name)||''");
rep('loler by', "form.querySelector('.by').value=S.biz.director||'Andrej Peles'", "form.querySelector('.by').value=(S.workers&&S.workers[0]&&S.workers[0].name)||''");

// 12. Site audits for workers: no Audit calendar, and the auditor is the worker
rep('audit empty text', "No audits planned. Book one in Audit calendar, or add one with + New audit.", "No audits yet. Tap + New audit to start one.");
rep('audit open text', "Open an audit from the list above or the calendar, or book one in Audit calendar.", "Open an audit from the list above, or tap + New audit.");
rep('audit auditor', "auditor:S.biz.director||'Andrej Peles'", "auditor:(S.workers&&S.workers[0]&&S.workers[0].name)||''");
rep('audit auditor field', "g('auSAuditor').value=S.biz.director||'Andrej Peles'", "g('auSAuditor').value=(S.workers&&S.workers[0]&&S.workers[0].name)||''");

// 13. Lifting knowledge test (typed answers, timer and integrity checks) under Me
rep('test tab', '<button role="tab" data-tab="wk" aria-selected="false">My details</button>',
  '<button role="tab" data-tab="wk" aria-selected="false">My details</button>\n      <button role="tab" data-tab="test" aria-selected="false">Lifting test</button>');
rep('test section', '<section class="view" id="v-pack" hidden>', `<section class="view" id="v-test" hidden>
  <div><h2>Lifting test</h2><p class="lede">A short test of lifting knowledge for APX. Type your answers, submit, then export the PDF and send it to APX.</p></div>
  <div id="ltBody"></div>
</section>
<section class="view" id="v-pack" hidden>`);
rep('test css', '/* APX Subcontractor Pack: worker edition */', `/* APX Subcontractor Pack: worker edition */
.lt-text{font-size:17px;line-height:1.45;font-weight:600;margin:12px 0;user-select:none;-webkit-user-select:none}
.lt-bar{height:6px;background:var(--line,#dde2e8);border-radius:3px;overflow:hidden;margin-top:8px}.lt-bar i{display:block;height:100%;background:var(--accent,#f3c300)}
#ltAns{width:100%;font-size:16px}`);
rep('test script', 'setInterval(refresh,60000);\n})();', 'setInterval(refresh,60000);\nconst QS=' + JSON.stringify(require('./lifting-test-questions.js')) + ';\n' + fs.readFileSync(path.join(__dirname,'lifting-test.js'),'utf8').split('$').join('$$') + '\n})();');

fs.writeFileSync(path.join(root, 'www', 'index.html'), h);
console.log('  built www/index.html (APX Subcontractor Pack)');
