import * as pdfjs from './book-reader-pdf.mjs';
pdfjs.GlobalWorkerOptions.workerSrc='./book-reader-worker.mjs';
const $=id=>document.getElementById(id), ar=document.body.dataset.lang==='ar';
const source=document.body.dataset.pdf, status=$('status'), sheet=$('sheet'), scroll=$('scroll'), canvas=$('canvas'), links=$('links');
let documentPDF, pageNo=1, zoom=1, task, sequence=0, prevWidth=0;
const all=['prev','next','minus','plus','fit','page'];
function buttons(){for(const id of all) $(id).disabled=!documentPDF; if(documentPDF){$('prev').disabled=pageNo===1;$('next').disabled=pageNo===documentPDF.numPages;$('minus').disabled=zoom<=.65;$('plus').disabled=zoom>=3;}}
function showStatus(message){status.textContent=message;status.hidden=false;}
function failed(error){console.error(error);showStatus(ar?'تعذر العرض داخل التطبيق. استخدم زر فتح PDF أعلى الصفحة.':'Unable to display the book in the app. Use Open PDF above.');}
async function gotoDest(dest){try{let d=typeof dest==='string'?await documentPDF.getDestination(dest):dest;if(!d)return;let n=typeof d[0]==='number'?d[0]+1:(await documentPDF.getPageIndex(d[0]))+1;await show(n,true);}catch(e){console.error(e);}}
async function show(number, reset=false){
 if(!documentPDF)return;
 const current=++sequence;pageNo=Math.max(1,Math.min(documentPDF.numPages,Math.floor(Number(number)||1)));$('page').value=pageNo;buttons();
 if(task){task.cancel();try{await task.promise;}catch{}}
 const page=await documentPDF.getPage(pageNo);if(current!==sequence)return;
 const original=page.getViewport({scale:1});
 const available=Math.max(120,scroll.clientWidth-(innerWidth<=600?16:32));
 const cssScale=Math.min(1.6,available/original.width)*zoom, viewport=page.getViewport({scale:cssScale});
 const ratio=Math.min(devicePixelRatio||1,2.5,Math.sqrt(15000000/(viewport.width*viewport.height)));
 const view=page.getViewport({scale:cssScale*ratio});
 canvas.width=Math.ceil(view.width);canvas.height=Math.ceil(view.height);canvas.style.width=viewport.width+'px';canvas.style.height=viewport.height+'px';
 links.replaceChildren();sheet.hidden=false;
 task=page.render({canvas,viewport:view});
 try{await task.promise;}catch(e){if(e.name!=='RenderingCancelledException')failed(e);return;}if(current!==sequence)return;
 status.hidden=true;if(reset)scroll.scrollTo({top:0,left:0});
 const annotation=await page.getAnnotations({intent:'display'});if(current!==sequence)return;
 for(const item of annotation){if(item.subtype!=='Link'||!item.rect||(!item.url&&!item.dest))continue;
 const r=viewport.convertToViewportRectangle(item.rect), a=document.createElement('a');
 a.style.left=Math.min(r[0],r[2])+'px';a.style.top=Math.min(r[1],r[3])+'px';a.style.width=Math.abs(r[2]-r[0])+'px';a.style.height=Math.abs(r[3]-r[1])+'px';
 if(item.url&&/^https?:\/\//i.test(item.url)){a.href=item.url;a.target='_blank';a.rel='noopener';a.title=ar?'فتح الاستراتيجية أو المصدر':'Open strategy or source';}
 else if(item.dest){a.href='#page';a.title=ar?'انتقال داخل الكتاب':'Navigate within book';a.onclick=e=>{e.preventDefault();gotoDest(item.dest);};}
 else continue;
 a.setAttribute('aria-label',a.title);links.append(a);
 }
}
$('prev').onclick=()=>show(pageNo-1,true).catch(failed);$('next').onclick=()=>show(pageNo+1,true).catch(failed);
$('page').addEventListener('change',()=>show($('page').value,true).catch(failed));
$('minus').onclick=()=>{zoom=Math.max(.65,zoom/1.25);show(pageNo).catch(failed);};
$('plus').onclick=()=>{zoom=Math.min(3,zoom*1.25);show(pageNo).catch(failed);};
$('fit').onclick=()=>{zoom=1;show(pageNo).catch(failed);};
document.addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||!documentPDF)return;if(e.key==='PageDown'||e.key===(ar?'ArrowLeft':'ArrowRight')){e.preventDefault();show(pageNo+1,true).catch(failed);}else if(e.key==='PageUp'||e.key===(ar?'ArrowRight':'ArrowLeft')){e.preventDefault();show(pageNo-1,true).catch(failed);}});
new ResizeObserver(()=>{let w=scroll.clientWidth;if(Math.abs(w-prevWidth)<2)return;prevWidth=w;if(documentPDF)show(pageNo).catch(failed);}).observe(scroll);
try{documentPDF=await pdfjs.getDocument({url:source,disableRange:true,disableStream:true,isEvalSupported:false,useWasm:false}).promise;$('count').textContent='/ '+documentPDF.numPages;$('page').max=documentPDF.numPages;buttons();await show(1,true);}catch(e){failed(e);}
