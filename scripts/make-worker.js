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
const OFFICE = ['toe', 'quote', 'inv', 'exp', 'ref', 'te', 'rev', 'aucal', 'audit'];

// 1. Name, storage and branding
rep('title', '<title>APX Job Pack</title>', '<title>APX Subcontractor Pack</title>');
rep('storage key', "const LS='apx-jobpack-v1';", "const LS='apx-subpack-v1';");
rep('logo alt', 'alt="APX Job Pack"', 'alt="APX Subcontractor Pack"');
rep('header logo', /<img class="mark" alt="APX Subcontractor Pack" src="data:image\/png;base64,[^"]*"/,
  '<img class="mark" alt="APX Subcontractor Pack" src="data:image/png;base64,' + fs.readFileSync(path.join(root, 'assets', 'header-mark.png')).toString('base64') + '"');
rep('brand', '<b>APX JOB PACK</b>', '<b>APX SUBCONTRACTOR PACK</b>');

// 2. Menus: worker sections only
rep('menu groups', /const GROUPS=\[.*?\];/,
  "const GROUPS=[['Job & sign-offs','Sign-offs',['job','plan','load','permit','rescue','brief','tbt']],['Checks','Checks',['loler','pc']],['Timesheets','Hours',['ts']],['My details','Me',['wk']],['Export pack','Export',['pack']]];");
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

fs.writeFileSync(path.join(root, 'www', 'index.html'), h);
console.log('  built www/index.html (APX Subcontractor Pack)');
