const $=id=>document.getElementById(id);
const DB_NAME='my-books-db', STORE='books';
let db, currentBook=null, currentPage=0, pages=[], utterance=null, pdfjs;
const PAGE_CHARS=2600;
function toast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600)}
function openDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB_NAME,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE,{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function allBooks(){return new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).getAll();r.onsuccess=()=>resolve(r.result.sort((a,b)=>b.added-a.added));r.onerror=()=>reject(r.error)})}
function saveBook(book){return new Promise((resolve,reject)=>{const r=db.transaction(STORE,'readwrite').objectStore(STORE).put(book);r.onsuccess=resolve;r.onerror=()=>reject(r.error)})}
function getBook(id){return new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).get(id);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function splitPages(text){const clean=text.replace(/\r/g,'').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();const paras=clean.split(/\n\s*\n/);let out=[],buf='';for(const p of paras){if((buf+p).length>PAGE_CHARS&&buf){out.push(buf.trim());buf=''}if(p.length>PAGE_CHARS){for(let i=0;i<p.length;i+=PAGE_CHARS){if(buf){out.push(buf.trim());buf=''}out.push(p.slice(i,i+PAGE_CHARS))}}else buf+=(buf?'\n\n':'')+p}if(buf)out.push(buf.trim());return out.length?out:['No readable text was found in this PDF.']}
async function extractPDF(file){if(!pdfjs){pdfjs=await import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs'}const bytes=await file.arrayBuffer();const pdf=await pdfjs.getDocument({data:bytes}).promise;let full='',pagesWithText=0;for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n);const content=await page.getTextContent();const line=content.items.map(x=>x.str).join(' ').trim();if(line.length>20)pagesWithText++;full+=`\n\n${line}`}if(full.trim().length>100){return {text:full.trim(),needsOCR:pagesWithText<pdf.numPages*.65,pdf,pages:pdf.numPages}}return {text:'',needsOCR:true,pdf,pages:pdf.numPages}}
async function runOCR(pdf,total){if(!window.Tesseract){await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js')}const worker=await Tesseract.createWorker('eng');let text='';for(let n=1;n<=total;n++){toast(`Reading scanned page ${n} of ${total}…`);const page=await pdf.getPage(n);const viewport=page.getViewport({scale:1.7});const canvas=document.createElement('canvas');canvas.width=viewport.width;canvas.height=viewport.height;await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;const result=await worker.recognize(canvas);text+=`\n\n${result.data.text}`}await worker.terminate();return text.trim()}
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.append(s)})}
async function renderLibrary(){const books=await allBooks();$('bookGrid').innerHTML='';$('emptyState').hidden=books.length>0;$('bookCount').textContent=books.length?`${books.length} ${books.length===1?'book':'books'} on your shelf`:'Your next chapter is waiting.';for(const b of books){const card=document.createElement('button');card.className='book-card';card.innerHTML=`<div class="cover">♡</div><strong></strong><small>${b.pages.length} reading pages · ${b.progress||0}% read</small>`;card.querySelector('strong').textContent=b.name;card.addEventListener('click',()=>openBook(b.id));$('bookGrid').append(card)}}
async function importFile(file){if(!file)return;if(file.type!=='application/pdf'&&!file.name.toLowerCase().endsWith('.pdf'))return toast('Please choose a PDF file.');toast('Opening your PDF…');try{const result=await extractPDF(file);let text=result.text;if(result.needsOCR){if(confirm('Some pages look scanned or image-based. Run OCR to recognize the text? This may take a little while.'))text=await runOCR(result.pdf,result.pages);else if(!text)throw Error('No selectable text. OCR is needed for this scanned PDF.')}if(!text.trim())throw Error('No text could be extracted.');const book={id:crypto.randomUUID(),name:file.name.replace(/\.pdf$/i,''),sourceName:file.name,pages:splitPages(text),added:Date.now(),progress:0,lastPage:0};await saveBook(book);await renderLibrary();toast('Added to your library ♡');}catch(e){toast(e.message||'Could not read this PDF.')}} 
async function openBook(id){currentBook=await getBook(id);pages=currentBook.pages;currentPage=Math.min(currentBook.lastPage||0,pages.length-1);$('libraryView').hidden=true;$('readerView').hidden=false;renderPage();window.scrollTo(0,0)}
function renderPage(){if(!currentBook)return;const text=pages[currentPage]||'';$('bookText').textContent=text;$('readerBookTitle').textContent=currentBook.name;$('pageNumber').textContent=currentPage+1;$('pageCounter').textContent=`${currentPage+1} / ${pages.length}`;$('readerProgress').textContent=`${Math.round((currentPage+1)/pages.length*100)}% through this book`;$('prevPage').disabled=currentPage===0;$('nextPage').disabled=currentPage===pages.length-1;currentBook.lastPage=currentPage;currentBook.progress=Math.round((currentPage+1)/pages.length*100);saveBook(currentBook)}
function movePage(delta){const next=currentPage+delta;if(next<0||next>=pages.length)return;currentPage=next;renderPage();$('readerPage').scrollTop=0}

function stopSpeech(){
  speechRunId++;
  speechSynthesis.cancel();
  utterance=null;
  speechChunks=[];
  speechChunkIndex=0;
  $('listenBtn').textContent='▶ Listen';
}

function makeSpeechChunks(text,max=850){
  const words=text.replace(/\s+/g,' ').trim().split(' ');
  const chunks=[];
  let part='';
  for(const word of words){
    if(part && part.length+word.length+1>max){
      chunks.push(part);
      part=word;
    }else{
      part+=(part?' ':'')+word;
    }
  }
  if(part)chunks.push(part);
  return chunks;
}

function speakNextChunk(runId){
  if(runId!==speechRunId)return;

  if(speechChunkIndex>=speechChunks.length){
    utterance=null;
    $('listenBtn').textContent='▶ Listen';
    toast('Finished reading this book ♡');
    return;
  }

  const u=new SpeechSynthesisUtterance(
    speechChunks[speechChunkIndex]
  );

  utterance=u;
  u.rate=Number($('speechRate').value);
  u.lang=navigator.language||'en-US';

  const voices=speechSynthesis.getVoices();
  const english=voices.filter(v=>
    v.lang&&v.lang.toLowerCase().startsWith('en')
  );

  const preferred=english.find(v=>
    /natural|enhanced|neural/i.test(v.name)
  )||english.find(v=>
    /female|samantha|aria|jenny/i.test(v.name)
  )||english[0];

  if(preferred){
    u.voice=preferred;
    u.lang=preferred.lang;
  }

  u.onend=()=>{
    if(runId!==speechRunId)return;
    speechChunkIndex++;
    speakNextChunk(runId);
  };

  u.onerror=e=>{
    if(runId!==speechRunId)return;
    if(e.error==='canceled'||e.error==='interrupted')return;
    stopSpeech();
    toast('Voice playback failed. Check your phone TTS settings.');
  };

  speechSynthesis.speak(u);
}

function listen(){
  if(!('speechSynthesis' in window) ||
     typeof SpeechSynthesisUtterance==='undefined'){
    return toast('Voice playback is not supported.');
  }

  if(speechSynthesis.paused){
    speechSynthesis.resume();
    $('listenBtn').textContent='Ⅱ Pause';
    return;
  }

  if(speechSynthesis.speaking){
    speechSynthesis.pause();
    $('listenBtn').textContent='▶ Resume';
    return;
  }

  const text=pages.slice(currentPage).join('\n\n').trim();

  if(!text)return toast('There is no text to read.');

  speechSynthesis.cancel();
  speechChunks=makeSpeechChunks(text);
  speechChunkIndex=0;

  const runId=++speechRunId;
  $('listenBtn').textContent='Ⅱ Pause';
  speakNextChunk(runId);
}
$('importBtn').onclick=()=>$('fileInput').click();$('emptyImport').onclick=()=>$('fileInput').click();$('fileInput').onchange=e=>{importFile(e.target.files[0]);e.target.value=''};$('backBtn').onclick=()=>{stopSpeech();$('readerView').hidden=true;$('libraryView').hidden=false;renderLibrary()};$('prevPage').onclick=()=>movePage(-1);$('nextPage').onclick=()=>movePage(1);$('listenBtn').onclick=listen;$('stopListen').onclick=stopSpeech;$('settingsBtn').onclick=()=>$('settingsDialog').showModal();$('fontSize').oninput=e=>{document.documentElement.style.setProperty('--reader-font',e.target.value+'px');$('bookText').style.fontSize=e.target.value+'px';$('fontOut').value=e.target.value+'px'};$('lineSpacing').oninput=e=>{$('bookText').style.lineHeight=(e.target.value/10);$('lineOut').value=(e.target.value/10).toFixed(1)};$('fontFace').onchange=e=>$('bookText').style.fontFamily=e.target.value;$('pageTone').onchange=e=>{document.body.classList.remove('tone-white','tone-night');if(e.target.value!=='cream')document.body.classList.add('tone-'+e.target.value)};
let touchX=0;$('readerPage').addEventListener('touchstart',e=>touchX=e.changedTouches[0].screenX,{passive:true});$('readerPage').addEventListener('touchend',e=>{const dx=e.changedTouches[0].screenX-touchX;if(Math.abs(dx)>65)movePage(dx<0?1:-1)},{passive:true});document.addEventListener('keydown',e=>{if($('readerView').hidden)return;if(e.key==='ArrowRight')movePage(1);if(e.key==='ArrowLeft')movePage(-1)});
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
db=await openDB();renderLibrary();
