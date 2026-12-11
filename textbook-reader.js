/* Textbook-first reader. Original scan is never edited or transcribed by OCR. */
(() => {
const chapterStarts=[10,12,16,19,21,24,27,30,33,37,41,43,45,48,52,55,58,62,63,67,69,71,72];
const sections=[{id:'front',title:'封面、目录与引言',first:1,last:9},...chapterStarts.slice(0,22).map((p,i)=>({id:'ch'+String(i+1).padStart(2,'0'),title:'第'+(i+1)+'章 · '+chapters[i][0],first:p,last:chapterStarts[i+1]-1})),{id:'answers',title:'教材原版练习答案',first:72,last:82},{id:'back',title:'关于作者、致谢与封底',first:83,last:85}];
const byId=id=>sections.find(x=>x.id===id);
const dbName='fretboard-lab-textbook-v1';
let localBlob=null,localURL=null,dbPromise=null;
function db(){if(!dbPromise)dbPromise=new Promise((res,rej)=>{if(!window.indexedDB){rej(Error('浏览器不支持本地存储'));return}const q=indexedDB.open(dbName,1);q.onupgradeneeded=()=>q.result.createObjectStore('files');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});return dbPromise}
async function storeBlob(blob){const d=await db();return new Promise((res,rej)=>{const t=d.transaction('files','readwrite');if(blob)t.objectStore('files').put(blob,'book');else t.objectStore('files').delete('book');t.oncomplete=res;t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})}
function useBlob(blob){if(localURL)URL.revokeObjectURL(localURL);localBlob=blob;localURL=blob?URL.createObjectURL(blob):null}
const restored=(async()=>{try{const d=await db();const f=await new Promise((res,rej)=>{const q=d.transaction('files').objectStore('files').get('book');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});if(f instanceof Blob&&!localBlob)useBlob(f)}catch{}})();
const availability=new Map();
async function hosted(id){if(availability.has(id))return availability.get(id);const path=id==='full'?'textbook.pdf':'textbook-pages/'+id+'.pdf';try{const r=await fetch(path,{method:'HEAD',cache:'no-cache'});if(r.ok&&/pdf/i.test(r.headers.get('content-type')||'')){availability.set(id,path);return path}}catch{}return null}
function reader(parent,initialId,options={}){
let section=byId(initialId),pageNum=section.first,token=0,source=null;const node=document.createElement('section');node.className='textbook-reader';node.innerHTML='<div class="row spread"><div><span class="tag">教材原文 · 未改写</span><h2 style="margin:8px 0 4px">原版教材阅读</h2><p class="muted" style="margin:0">保留原始扫描页的文字、图示、练习与版式。</p></div><div class="row"><button data-action="import">导入原版PDF</button><input type="file" accept="application/pdf,.pdf" data-file hidden><button data-action="forget">清除本地PDF</button></div></div><div class="controls"><label>阅读范围<select data-section></select></label><label>原PDF页码<input type="number" data-page min="1" max="85"></label></div><div class="row"><button data-action="prev">← 上一页</button><button data-action="next">下一页 →</button><a data-open target="_blank" rel="noopener" hidden>新窗口打开原页</a><span class="muted" data-range></span></div><p data-status class="muted" aria-live="polite"></p><div data-view></div><p class="muted">扫描版：支持浏览器原生 PDF 缩放与滚动；若设备不支持内嵌，请使用新窗口打开。原书PDF不经过OCR或改写。</p>';
parent.append(node);const get=x=>node.querySelector(x),btn=x=>get('[data-action="'+x+'"]'), sel=get('[data-section]'), pn=get('[data-page]'), status=get('[data-status]'), view=get('[data-view]'), open=get('[data-open]');sel.innerHTML=sections.map(s=>'<option value="'+s.id+'">'+esc(s.title)+'</option>').join('');
async function draw(){let my=++token;sel.value=section.id;pn.min=section.first;pn.max=section.last;pn.value=pageNum;btn('prev').disabled=pageNum===section.first;btn('next').disabled=pageNum===section.last;get('[data-range]').textContent='原PDF '+section.first+'–'+section.last+' 页'+(section.id.startsWith('ch')||section.id==='answers'?' · 印刷 '+(section.first-4)+'–'+(section.last-4)+' 页':'');status.textContent='检查教材来源…';open.hidden=true;view.replaceChildren();await restored;let full=localURL?null:await hosted('full');let path=full||localURL?null:await hosted(section.id);if(my!==token||!node.isConnected)return;source=localURL?{url:localURL,p:pageNum,kind:'本地原版PDF'}:full?{url:full,p:pageNum,kind:'仓库完整原版PDF'}:path?{url:path,p:pageNum-section.first+1,kind:'仓库原版章节PDF'}:null;
btn('forget').disabled=!localBlob;if(!source){status.textContent='尚未找到教材文件。点击“导入原版PDF”并选择你持有的85页扫描版，或由站点维护者上传教材章节文件。';view.innerHTML='<div class="notice">导入后，本站会按教材原始页码自动定位各章；原文件只保存在此浏览器，不会上传到服务器。下方网站扩展与强化练习仍可使用。</div>';return}let url=source.url+'#page='+source.p+'&view=FitH';open.href=url;open.hidden=false;status.textContent=source.kind+' · 原PDF第 '+pageNum+' 页';let f=document.createElement('iframe');f.className='textbook-frame';f.src=url;f.title=section.title+'，原PDF第'+pageNum+'页';view.append(f)}
sel.onchange=()=>{section=byId(sel.value);pageNum=section.first;draw()};pn.onchange=()=>{pageNum=Math.min(section.last,Math.max(section.first,Math.trunc(Number(pn.value)||section.first)));draw()};btn('prev').onclick=()=>{pageNum=Math.max(section.first,pageNum-1);draw()};btn('next').onclick=()=>{pageNum=Math.min(section.last,pageNum+1);draw()};btn('import').onclick=()=>get('[data-file]').click();get('[data-file]').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{let signature=await f.slice(0,5).text();if(signature!=='%PDF-')throw Error('请选择有效PDF文件');useBlob(f);try{await storeBlob(f)}catch{status.textContent='本地持久化失败，本次仍可阅读。'}await draw()}catch(err){status.textContent='导入失败：'+err.message}e.target.value=''};btn('forget').onclick=async()=>{if(!confirm('清除当前浏览器保存的教材PDF？'))return;useBlob(null);try{await storeBlob(null)}catch{}draw()};draw();return {jump(id,p){section=byId(id);pageNum=Math.max(section.first,Math.min(section.last,p||section.first));draw()},node}
}
// Source-synchronized original question conditions. The unmodified printed questions remain in the PDF reader.
const e9=[[3,2],[5,3],[2,4],[4,6],[6,7],[6,9],[3,11],[4,4],[6,8],[5,7],[2,7],[2,11],[4,8],[3,10],[1,13]];
const e10=[['F',6],['F♯',4],['B♭',3],['G',5],['A',5],['E♭',4],['C',8],['B',2],['D♭',11],['C',15]];
const noteItems=(order)=>order.map(s=>({label:'第'+s+'弦',answer:N[pc(s,0)],type:'note'}));
const original={
1:{p:11,a:72,items:noteItems([5,4,3,2,1]),given:'第6弦 E（教材已给出）'},
2:{p:11,a:72,items:noteItems([1,2,4,5,6]),given:'第3弦 G（教材已给出）'},
3:{p:11,a:72,items:[['第3弦的字母名称是什么？','G','note'],['B弦是第几弦？','2'],['第4弦的字母名称是什么？','D','note'],['G弦是第几弦？','3'],['第6弦的字母名称是什么？','E','note'],['A弦是第几弦？','5'],['第2弦的字母名称是什么？','B','note'],['E弦是第几弦？','1、6','two'],['第1弦的字母名称是什么？','E','note'],['D弦是第几弦？','4']].map(([label,answer,type])=>({label,answer,type}))},
9:{p:20,a:73,items:e9.map(([s,f])=>({label:'第'+s+'弦第'+f+'品',answer:N[pc(s,f)],type:'note',s,f}))},
10:{p:22,a:74,items:e10.slice(1).map(([n,f],i)=>({label:n+' · 第'+f+'品',type:'board',f,n,answer:range(1,6).filter(s=>pc(s,f)===parseNote(n)).map(s=>pos(s,f)),number:i+2})),given:'第1小题为教材已完成的示例。'}
};

// Phase 4: scanned exercises 4–8, 11 (printed pp.10–14, 21–22).
const naturalPC=[0,2,4,5,7,9,11], sharpNames=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'], flatNames=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
const actualPatterns=[[[2,0],[5,2]],[[5,0],[3,2]],[[3,0],[1,3],[6,3]],[[1,0],[6,0],[4,2]],[[4,0],[2,3]]];
const boardKeys=(min,max)=>range(1,6).flatMap(s=>range(min,max).map(f=>pos(s,f)));
function patternOccurrences(s,f,min,max,local=false){
  const seed=pos(s,f), root=pc(s,f), hits=[];
  actualPatterns.forEach((p,i)=>{for(let a=min-3;a<=max;a++){let cells=p.map(([t,o])=>pos(t,a+o));if(local?cells.includes(seed):pc(p[0][0],a)===root){if(cells.every(k=>{let n=+k.split(':')[1];return n>=min&&n<=max}))hits.push({id:i+1,a,cells})}}});
  return hits.sort((a,b)=>a.a-b.a||a.id-b.id)
}
function patternItem(s,f,i,local){let min=0,max=local?8:19,hits=patternOccurrences(s,f,min,max,local),seed=pos(s,f),answer=[...new Set(local?hits.flatMap(x=>x.cells):boardKeys(min,max).filter(k=>{let [t,n]=k.split(':').map(Number);return pc(t,n)===pc(s,f)}))];return {type:'board',number:i+2,label:local?'补全给定位置所属的两种根音型式（相对品格）':'补全所有同名音并标注从左到右的型式编号',min,max,seed:[seed],answer,patterns:hits.map(x=>x.id),relative:local}}
function namedBoard(s,min,max,reverse=false){let fs=range(min,max).filter(f=>naturalPC.includes(pc(s,f)));if(reverse)fs.reverse();return {type:'board',label:'第'+s+'弦 · '+(reverse?'从12品向琴枕推导':'自然音定位及命名'),min,max,strings:[s],answer:fs.map(f=>pos(s,f)),seed:[pos(s,reverse?12:0)],names:Object.fromEntries(fs.map(f=>[pos(s,f),N[pc(s,f)]]))}}
function majorSpell(root){const letters='CDEFGAB',base=[0,2,4,5,7,9,11],start=letters.indexOf(root[0]),pc0=parseNote(root);return [0,2,4,5,7,9,11,12].map((n,i)=>{let j=(start+i)%7,d=((pc0+n-base[j]+18)%12)-6;return letters[j]+(d>0?'#'.repeat(d):'b'.repeat(-d))})}
const majorSeeds=[['G',1,3],['A',3,2],['Eb',2,4],['B',5,2],['Ab',3,1],['D',2,3],['Bb',5,1],['E',4,2],['F#',6,2],['Db',5,4]];
Object.assign(original,{
4:{p:14,a:72,given:'第1小题为教材已完成的示例。以下品格为相对坐标，不代表教材指定绝对音高。',items:[[4,4],[1,5],[5,5],[6,5],[2,5],[3,2],[4,5],[1,3],[5,3]].map(([s,f],i)=>patternItem(s,f,i,true))},
5:{p:14,a:72,given:'第1小题为教材示例。将整条19品指板上的同名音标出，再按从低品到高品顺序填写完整型式编号。',items:[[2,3],[1,6],[5,6],[1,8],[4,5],[3,9],[5,2],[3,6],[2,7]].map(([s,f],i)=>patternItem(s,f,i,false))},
6:{p:17,a:73,given:'第6弦为教材示例；其余五根弦需要标记自然音并命名。',items:[5,4,3,2,1].map(s=>namedBoard(s,0,15))},
7:{p:18,a:73,given:'第6弦为教材示例。其余琴弦的每个非自然音需要同时写出升号名和降号名。',items:[5,4,3,2,1].map(s=>({type:'enharmonic',label:'第'+s+'弦 · 非自然音',s,min:0,max:15,frets:range(1,15).filter(f=>!naturalPC.includes(pc(s,f))),answers:Object.fromEntries(range(1,15).filter(f=>!naturalPC.includes(pc(s,f))).map(f=>[f,[sharpNames[pc(s,f)],flatNames[pc(s,f)]]]))}))},
8:{p:18,a:73,given:'从第12品向琴枕逆向推导自然音；第6弦为示例。',items:[5,4,3,2,1].map(s=>namedBoard(s,0,12,true))},
11:{p:25,a:74,items:majorSeeds.map(([root,s,f])=>{let fs=[0,2,4,5,7,9,11,12].map(x=>f+x),names=majorSpell(root);return {type:'board',label:root+' 大调 · 第'+s+'弦 · 由第'+f+'品起向上一个八度',min:0,max:19,strings:[s],seed:[pos(s,f)],answer:fs.map(n=>pos(s,n)),names:Object.fromEntries(fs.map((n,i)=>[pos(s,n),names[i]])),givenNames:{[pos(s,f)]:root},strictNames:true}})}
});
original[3].note='校勘提示：原版答案第3小题印为 A，但题目问第4弦；按标准调弦正确答案应为 D。原版扫描页未改动。';
function noteSpelling(v){return String(v||'').trim().replace(/[♯＃]/g,'#').replace(/[♭]/g,'b').replace(/^([a-g])/i,m=>m.toUpperCase()).replace(/B$/,'B')}
function splitNames(v){return String(v||'').trim().split(/[\s,，、;；/]+/).filter(Boolean).map(noteSpelling)}
function normalizeWork(item,value){if(item.type==='board'){let v=Array.isArray(value)?{cells:value}:value||{};return {cells:[...new Set([...(item.seed||[]),...(v.cells||[])])],names:{...(item.givenNames||{}),...(v.names||{})},patternText:v.patternText||''}}return value||''}
function sameNoteName(a,b,strict){return strict?noteSpelling(a)===noteSpelling(b):parseNote(String(a||''))!==null&&parseNote(String(a||''))===parseNote(b)}


// Verified against the original answer diagrams, printed pp.70–72.
// Each row corresponds to strings 1–6; offsets are relative to the full diatonic position.
const majorShapes=[
[[0,1,3],[0,1,3],[0,2],[0,2,3],[0,2,3],[0,1,3]],
[[1,3],[1,3,4],[0,2,3],[0,1,3],[0,1,3],[1,3]],
[[1,3,4],[1,2,4],[0,1,3],[1,3],[1,3,4],[1,3,4]],
[[0,1,3],[1,3],[0,2,3],[0,2,3],[0,1,3],[0,1,3]],
[[1,3,4],[1,3,4],[0,1,3],[0,1,3],[1,3],[1,3,4]]
];
const minorShapeNumber=t=>t%5+1;
const scaleShapeCells=(base,t)=>majorShapes[t-1].flatMap((fs,i)=>fs.map(f=>pos(i+1,base+f)));
const cellPC=k=>{let [s,f]=k.split(':').map(Number);return pc(s,f)};
const rootsIn=(cells,root)=>cells.filter(k=>cellPC(k)===parseNote(root));
const pentCells=(cells,root,minor)=>cells.filter(k=>(minor?[0,3,5,7,10]:[0,2,4,7,9]).includes(mod(cellPC(k)-parseNote(root))));
const major12=[
['D',2,1,'2:3','B'],['G',2,4,'6:3','E'],['C',2,2,'5:3','A'],['E',1,5,'4:2','C#'],['Bb',2,3,'6:6','G'],
['G',4,5,'2:8','E'],['A',4,4,'4:7','F#'],['Gb',3,5,'2:7','Eb'],['Ab',0,3,'3:1','F'],['Eb',3,1,'5:6','C']];
const minor13=[
['E',2,4,'4:2','G'],['C',3,1,'5:3','Eb'],['E',4,5,'2:5','G'],['A',2,2,'6:5','C'],['D',7,2,'1:10','F'],
['G',2,3,'4:5','Bb'],['F',5,5,'2:6','Ab'],['Bb',3,2,'3:3','Db'],['F',8,1,'5:8','Ab'],['F#',4,4,'2:7','A']];
const major16=[
['A',4,4,'6:5','F#'],['D',2,1,'5:5','B'],['F',2,5,'4:3','D'],['C',2,2,'3:5','A'],['F',9,3,'3:10','D']];
const minor17=[
['D',5,1,'5:5','F'],['Bb',5,3,'6:6','Db'],['B',9,4,'2:12','D'],['G#',8,5,'5:11','B'],['D',7,2,'1:10','F']];
const major20=[
['Bb',5,4,'6:6','G'],['B',3,3,'6:7','G#'],['E',6,2,'5:7','C#'],['G',7,1,'2:8','E'],['Eb',12,5,'2:16','C'],
['C',4,3,'6:8','A'],['F',2,5,'4:3','D'],['Bb',10,1,'5:13','G'],['Eb',10,4,'4:13','C'],['Ab',10,2,'3:13','F']];
const minor21=[
['D',5,1,'5:5','F'],['F',3,4,'4:3','Ab'],['A',4,3,'4:7','C'],['G',7,5,'2:8','Bb'],['G#',6,4,'2:9','B'],
['D',9,3,'4:12','F'],['F#',4,4,'2:7','A'],['E',4,5,'5:7','G'],['Bb',13,1,'5:13','Db'],['Eb',8,2,'3:8','Gb']];
function scaleQuestion(row,i,{minor=false,pent=false,cross=false,relative=false,known=false,number=i+1,sourceLabel='' }={}){
const [root,base,shape,seed,rel]=row,full=scaleShapeCells(base,shape),final=pent?pentCells(full,root,minor):full;
const r=relative?rel:root,t=relative?(minor?shape:minorShapeNumber(shape)):(minor?minorShapeNumber(shape):shape);
return {type:'scaleShape',number,label:sourceLabel+(relative?'在原指型上标出关系'+(minor?'大调':'小调')+'根音':(known?root+' ':'')+(minor?'小调':'大调')+(pent?'五声音阶':'音阶')+' · 根据已知根音构建'),min:Math.max(0,base-1),max:base+6,base,seed,root,r,shape,t,minor,pent,cross,relative,known,full,final,answer:relative?rootsIn(final,rel):cross?full:final,roots:rootsIn(final,r),crossed:cross?full.filter(k=>!final.includes(k)):[]};
}
const mkGroup=(rows,options,skip=false)=>rows.map((row,i)=>scaleQuestion(row,i,{...options,number:i+1,known:typeof options.known==='function'?options.known(i):!!options.known})).filter((_,i)=>!skip||i!==0);
Object.assign(original,{
12:{p:28,a:74,given:'第1小题为原书完成示例。填写指型编号，标记全部音阶音，并圈出根音。',items:mkGroup(major12,{known:true},true)},
13:{p:30,a:75,given:'第1小题为原书示例。请按原图把位和给定根音构建自然小调，填写调名和指型编号。',items:mkGroup(minor13,{minor:true,known:i=>i<3},true)},
14:{p:32,a:75,given:'回到练习13；保留原小调指型，只标记关系大调的根音，并写出关系大调名称与指型编号。',items:mkGroup(minor13,{minor:true,relative:true},true)},
15:{p:32,a:75,given:'回到练习12；保留原大调指型，只标记关系小调根音，并写出关系小调名称与指型编号。',items:mkGroup(major12,{relative:true},true)},
16:{p:33,a:76,given:'第1小题为原书示例。先标记完整大调，再切换到删除音模式划掉4、7级；圈出根音并填写调名及型式。',items:mkGroup(major16,{pent:true,cross:true},true)},
17:{p:34,a:76,given:'第1小题为原书示例。先构建自然小调，再划掉2、6级；填写调名和型式。',items:mkGroup(minor17,{minor:true,pent:true,cross:true},true)},
18:{p:35,a:76,given:'回到练习16，在大调五声音阶上标记关系小调根音，并写出关系小调名称和型式。',items:mkGroup(major16,{pent:true,relative:true},true)},
19:{p:35,a:76,given:'回到练习17，在小调五声音阶上标记关系大调根音，并写出关系大调名称和型式。',items:mkGroup(minor17,{minor:true,pent:true,relative:true},true)},
20:{p:35,a:76,given:'第1小题原书给出参考指型；其他小题直接构建大调五声音阶，填写调名与型式。',items:mkGroup(major20,{pent:true},true)},
21:{p:36,a:76,given:'第1小题给出调名与型式，但仍需构建指板；其他小题填调名与型式。',items:mkGroup(minor21,{minor:true,pent:true,known:i=>i===0})},
22:{p:36,a:76,given:'回到练习20与21，分别标记关系小调与关系大调的根音，填写调名及型式。',items:[...mkGroup(major20,{pent:true,relative:true,sourceLabel:'练习20 · '}),...mkGroup(minor21,{minor:true,pent:true,relative:true,sourceLabel:'练习21 · '})].map((x,i)=>({...x,number:i+1}))}
});
const setEq=(a,b)=>new Set(a).size===new Set(b).size&&b.every(k=>a.includes(k));
function scaleState(item,v){let x=v&&typeof v==='object'&&!Array.isArray(v)?v:{};return {cells:[...new Set([...(item.relative?[]:[item.seed]),...(x.cells||[])])],roots:[...new Set([...(item.relative?[]:[item.seed]),...(x.roots||[])])],crossed:x.crossed||[],key:x.key??(item.known&&!item.relative?item.root:''),pattern:x.pattern??'',mode:x.mode||'cells'}}
function checkScale(item,value){let v=scaleState(item,value);return sameNoteName(v.key,item.r,true)&&String(v.pattern).trim()===String(item.t)&&setEq(item.relative?v.roots:v.cells,item.answer)&&setEq(v.roots,item.roots)&&(!item.cross||setEq(v.crossed,item.crossed))}
function renderScaleShape(row,item,value,{checked,reveal,save,rerender,input}){
let v=scaleState(item,value);if(item.relative)v.mode='roots';
let control=document.createElement('div');control.className='row';control.style.margin='12px 0';
let keyLabel=item.relative?'关系调主音':'音阶主音';control.append(input(keyLabel,v.key,x=>{v.key=x;save(v)},'如 F#'));
control.append(input('指型编号',v.pattern,x=>{v.pattern=x;save(v)},'1–5'));row.append(control);
let hint=document.createElement('p');hint.className='muted';hint.textContent='原题把位标识：'+item.base+'品'+(item.relative?'；灰蓝圆点表示原音阶指型，金色圆点为你选出的关系调根音。':'；金色为圈出的根音，蓝色为构成音，×为划掉的音。');row.append(hint);
let modes=document.createElement('div');modes.className='row';for(let [k,name] of (item.relative?[['roots','标记关系调根音']]:[['cells','添加/删除音符'],['roots','圈出根音'],...(item.cross?[['crossed','划掉音符']]:[])])){let btn=document.createElement('button');btn.textContent=name;btn.className=v.mode===k?'primary':'';btn.onclick=()=>{v.mode=k;save(v);rerender()};modes.append(btn)}row.append(modes);
let b=document.createElement('div');b.className='board-wrap';row.append(b);
let marks={},visible=new Set(item.relative?item.final:reveal?item.answer:v.cells);
for(let k of visible){let good=item.relative?item.roots.includes(k):item.answer.includes(k),root=(reveal?item.roots:v.roots).includes(k),cross=(reveal?item.crossed:v.crossed).includes(k);
marks[k]={text:cross?'×':root?'◎':'●',cls:checked&&!reveal&&!item.relative&&!good?'bad':root?'root':reveal?'good':'chosen'};if(k===item.seed&&!item.relative)marks[k].cls='given root'}
if(checked&&!reveal&&!item.relative)item.answer.filter(k=>!visible.has(k)).forEach(k=>marks[k]={text:'○',cls:'miss'});
if(checked&&!reveal&&item.relative)v.roots.filter(k=>!item.roots.includes(k)).forEach(k=>marks[k]={text:'×',cls:'bad'});
board(b,{min:item.min,max:item.max,marks,click:(s,f)=>{let k=pos(s,f);tone(pitch(s,f));if(item.relative){if(!item.final.includes(k))return;v.roots=v.roots.includes(k)?v.roots.filter(x=>x!==k):[...v.roots,k]}else if(k===item.seed)return;else if(v.mode==='cells'){if(v.cells.includes(k)){v.cells=v.cells.filter(x=>x!==k);v.roots=v.roots.filter(x=>x!==k);v.crossed=v.crossed.filter(x=>x!==k)}else v.cells.push(k)}else if(v.cells.includes(k)){let a=v.mode==='roots'?'roots':'crossed',other=a==='roots'?'crossed':'roots';v[a]=v[a].includes(k)?v[a].filter(x=>x!==k):[...v[a],k];if(v[a].includes(k))v[other]=v[other].filter(x=>x!==k)}save(v);rerender()}});
if(checked){let feedback=document.createElement('p');feedback.className='muted';feedback.textContent='调名：'+(sameNoteName(v.key,item.r,true)?'正确':'待修正')+' · 型式：'+(String(v.pattern).trim()===String(item.t)?'正确':'待修正')+' · 音符位置：'+(setEq(item.relative?v.roots:v.cells,item.answer)?'正确':'待修正')+' · 根音：'+(setEq(v.roots,item.roots)?'正确':'待修正')+(item.cross?' · 划除音：'+(setEq(v.crossed,item.crossed)?'正确':'待修正'):'');row.append(feedback)}
if(reveal){let ans=document.createElement('p');ans.className='success';ans.textContent='参考答案：'+item.r+' '+(item.relative?(item.minor?'大调':'小调'):(item.minor?'小调':'大调'))+(item.pent?'五声音阶':'音阶')+' · 指型 '+item.t+'。圈出根音：'+item.roots.map(x=>x.replace(':','弦 ')+'品').join('、');row.append(ans)}
}

const questionPages=[null,11,11,11,14,14,17,18,18,20,22,25,28,30,32,32,33,34,35,35,35,36,36,39,40,40,42,42,43,44,45,46,46,47,49,49,50,50,52,53,53,54,54,56,56,56,57,57,59,60,61,62,65,65,66,67,68,68,69,70];

// Correct boundaries by checking the printed answer index: the answer for exercise 48 is on page 80.
function answerPage(n){if(n<=5)return 72;if(n<=9)return 73;if(n<=12)return 74;if(n<=15)return 75;if(n<=22)return 76;if(n<=27)return 77;if(n<=37)return 78;if(n<=47)return 79;if(n<=51)return 80;if(n<=54)return 81;return 82}
let fixedState={};try{fixedState=JSON.parse(localStorage.getItem('fretboard-original-v1')||'{}')}catch{}
function persistFixed(){try{localStorage.setItem('fretboard-original-v1',JSON.stringify(fixedState))}catch{}}

function validFixed(item,value){
if(item.type==='scaleShape')return checkScale(item,value);
if(item.type==='board'){let v=normalizeWork(item,value),a=new Set(v.cells);if(a.size!==item.answer.length||!item.answer.every(k=>a.has(k)))return false;
if(item.names&&!Object.entries(item.names).every(([k,n])=>sameNoteName(v.names[k],n,item.strictNames)))return false;
if(item.patterns){let ns=String(v.patternText).match(/[1-5]/g)||[];if(ns.length!==item.patterns.length||!item.patterns.every((n,i)=>String(n)===ns[i]))return false}return true}
if(item.type==='enharmonic')return item.frets.every(f=>{let a=splitNames(value?.[f]);return a.length===2&&item.answers[f].every(n=>a.includes(n))});
if(item.type==='note')return sameNoteName(value,item.answer,false);if(item.type==='two'){let nums=String(value||'').match(/[1-6]/g)||[];return nums.length===2&&nums.includes('1')&&nums.includes('6')}return String(value||'').trim()===item.answer}
function originalWork(parent,chapterIndex,rd){
const c=chapters[chapterIndex];if(!c[1])return;let n=c[1],checked=false,reveal=false,index=0,showAll=false;const node=document.createElement('section');node.className='textbook-reader';parent.append(node);
function renderWork(){let def=original[n],items=def?.items||[],state=fixedState[n]||(fixedState[n]={values:{}});if(!state.values)state.values={};node.innerHTML='<span class="tag">教材同步 · 原题作答</span><h2 style="margin:8px 0">教材原题与原版答案</h2><div class="row"><select data-ex>'+range(c[1],c[2]).map(i=>'<option value="'+i+'" '+(i===n?'selected':'')+'>练习 '+i+' · '+(original[i]?'已交互录入':'原版阅读')+'</option>').join('')+'</select><button data-question>定位原题页</button><button data-answer>显示原版答案页</button><button data-new>同类强化新题</button></div><p class="muted">'+(def?'以下是原题的网页作答区；原书原文与图示保持在上方阅读器。':'此组尚未录入自动判分数据。可阅读原题、查看原版答案或进行同类训练。')+'</p><div data-items></div><div data-controls></div>';
let find=x=>node.querySelector(x);find('[data-ex]').onchange=e=>{n=+e.target.value;index=0;checked=reveal=showAll=false;renderWork()};find('[data-question]').onclick=()=>{rd.jump('ch'+String(chapterIndex+1).padStart(2,'0'),def?.p||questionPages[n]);rd.node.scrollIntoView({behavior:'smooth'})};find('[data-answer]').onclick=()=>{rd.jump('answers',def?.a||answerPage(n));rd.node.scrollIntoView({behavior:'smooth'})};find('[data-new]').onclick=()=>start(spec[n][1],n);
if(!def)return;let container=find('[data-items]');if(def.given||def.note){let p=document.createElement('p');p.className='muted';p.textContent=[def.given,def.note].filter(Boolean).join(' ');container.append(p)}
const nav=document.createElement('div');nav.className='row';nav.style.margin='12px 0';nav.innerHTML='<button data-prev '+(index===0?'disabled':'')+'>← 上一小题</button><select data-sub>'+items.map((it,i)=>'<option value="'+i+'" '+(index===i?'selected':'')+'>小题 '+(it.number||i+1)+' / '+items.length+'</option>').join('')+'</select><button data-next '+(index===items.length-1?'disabled':'')+'>下一小题 →</button><button data-all>'+(showAll?'单题视图':'展开整组')+'</button>';container.append(nav);nav.querySelector('[data-prev]').onclick=()=>{index--;renderWork()};nav.querySelector('[data-next]').onclick=()=>{index++;renderWork()};nav.querySelector('[data-sub]').onchange=e=>{index=+e.target.value;renderWork()};nav.querySelector('[data-all]').onclick=()=>{showAll=!showAll;renderWork()};
function changed(i,v,row){state.values[i]=v;persistFixed();if(checked){checked=false;node.querySelectorAll('[data-verdict]').forEach(e=>e.remove());node.querySelector('[data-score]')?.remove()}}
items.forEach((item,i)=>{if(!showAll&&i!==index)return;let row=document.createElement('div');row.className='fixed-item';let num=item.number||i+1,ok=validFixed(item,state.values[i]);row.innerHTML='<div class="row spread"><strong>'+num+'. '+esc(item.label)+'</strong>'+(checked?'<span data-verdict class="'+(ok?'success':'error')+'">'+(ok?'✓ 正确':'✗ 待修正')+'</span>':'')+'</div>';
function input(label,value,callback,placeholder){let l=document.createElement('label');l.style.display='inline-grid';l.style.margin='5px 9px 5px 0';l.style.gap='3px';let text=document.createElement('small');text.textContent=label;l.append(text);let inp=document.createElement('input');inp.value=value||'';inp.placeholder=placeholder||'音名';inp.setAttribute('aria-label',label);inp.oninput=()=>callback(inp.value);l.append(inp);return l}
if(item.type==='scaleShape'){renderScaleShape(row,item,state.values[i],{checked,reveal,save:v=>changed(i,v,row),rerender:renderWork,input});}
else if(item.type==='board'){let b=document.createElement('div');b.className='board-wrap';row.append(b);let v=normalizeWork(item,state.values[i]),marks={},sel=new Set(v.cells),given=new Set(item.seed||[]);
let all=[...new Set([...v.cells,...(reveal||checked?item.answer:[])])];all.forEach(k=>{let yes=item.answer.includes(k),has=sel.has(k),label=reveal?(item.names?.[k]||item.n||'●'):v.names[k]||'●';if(reveal&&!yes)return;marks[k]={text:label,cls:given.has(k)?'given root':reveal?'good':checked?has?(yes?'good':'bad'):'miss':'chosen'}});
board(b,{min:item.min??Math.max(0,item.f-2),max:item.max??item.f+2,strings:item.strings,marks,click:(s,f)=>{if(!item.relative)tone(pitch(s,f));let k=pos(s,f);if(given.has(k))return;if(sel.has(k)){sel.delete(k);delete v.names[k]}else sel.add(k);v.cells=[...sel];changed(i,v,row);renderWork()}});
if(item.relative){let p=document.createElement('p');p.className='muted';p.textContent='0–8 为相对品格编号；只考察形状，不要求识别绝对音高。';row.append(p)}
if(item.names){let names=document.createElement('div');names.className='row';const order=item.answer.slice();const sorted=[...sel].sort((a,b)=>{let x=order.indexOf(a),y=order.indexOf(b);return (x<0?100:x)-(y<0?100:y)||+a.split(':')[1]-+b.split(':')[1]});for(let k of sorted){let lab=k.replace(':','弦 · ')+'品';if(item.givenNames?.[k]){let p=document.createElement('small');p.textContent=lab+'：'+item.givenNames[k]+'（已知）';names.append(p);continue}let field=input(lab,v.names[k],x=>{v.names[k]=x;changed(i,v,row)},'音名');if(reveal){let a=document.createElement('small');a.textContent='答案：'+(item.names[k]||'非目标位置');field.append(a)}names.append(field)}row.append(names)}
if(item.patterns){row.append(input('从左到右的型式序号',v.patternText,x=>{v.patternText=x;changed(i,v,row)},'例如 2,3'));if(reveal){let a=document.createElement('p');a.className='success';a.textContent='型式序号：'+item.patterns.join(' → ');row.append(a)}}
if(reveal){let a=document.createElement('p');a.className='success';a.textContent='正确位置：'+item.answer.map(k=>k.replace(':','弦 ')+'品'+(item.names?' '+item.names[k]:'')).join('、');row.append(a)}}
else if(item.type==='enharmonic'){let b=document.createElement('div');b.className='board-wrap';row.append(b);let marks={};range(item.min,item.max).forEach(f=>{let n=pc(item.s,f);if(naturalPC.includes(n))marks[pos(item.s,f)]={text:N[n],cls:'given'};else if(reveal)marks[pos(item.s,f)]={text:sharpNames[n],cls:'good'};else marks[pos(item.s,f)]={text:'?',cls:'chosen'}});board(b,{min:item.min,max:item.max,strings:[item.s],marks,click:(s,f)=>tone(pitch(s,f))});let v=typeof state.values[i]==='object'&&state.values[i]?state.values[i]:{};let fields=document.createElement('div');fields.className='row';item.frets.forEach(f=>{let l=input('第'+f+'品 · 两个名称',v[f],x=>{v[f]=x;changed(i,v,row)},'例如 C# / Db');if(reveal){let a=document.createElement('small');a.textContent='答案：'+item.answers[f].join(' / ');l.append(a)}fields.append(l)});row.append(fields)}
else{row.append(input(item.type==='note'?'音名':'弦号',state.values[i],v=>changed(i,v,row),item.type==='note'?'音名':'弦号'));if(item.s){let b=document.createElement('div');b.className='board-wrap';row.append(b);board(b,{min:Math.max(0,item.f-2),max:item.f+2,marks:{[pos(item.s,item.f)]:{text:reveal?item.answer:'?',cls:'given root'}},click:(s,f)=>tone(pitch(s,f))})}if(reveal){let a=document.createElement('p');a.className='success';a.textContent='参考答案：'+item.answer;row.append(a)}}
container.append(row)});
find('[data-controls]').innerHTML='<div class="row"><button data-check class="primary">检查全部答案</button><button data-reveal>'+(reveal?'隐藏答案':'显示答案')+'</button><button data-reset>重新作答本组</button></div>'+(checked?'<p data-score>本组得分：'+items.filter((x,i)=>validFixed(x,state.values[i])).length+' / '+items.length+'</p>':'');find('[data-check]').onclick=()=>{checked=true;renderWork()};find('[data-reveal]').onclick=()=>{reveal=!reveal;renderWork()};find('[data-reset]').onclick=()=>{if(!confirm('清除本组所有作答？'))return;state.values={};checked=reveal=false;persistFixed();renderWork()}}
renderWork()}
const previousCourse=course;
course=function(){previousCourse();const panel=app.querySelector('.layout > section.panel');if(!panel)return;const tabs=panel.querySelector('#ltabs');if(!tabs)return;const mount=document.createElement('div');panel.insertBefore(mount,tabs);const rd=reader(mount,'ch'+String(chapter+1).padStart(2,'0'));originalWork(mount,chapter,rd);const heading=document.createElement('div');heading.className='extension-title';heading.innerHTML='<span class="tag">网站原创扩展 · 非教材原文</span><h2 style="margin-top:8px">扩展讲解与指板实验</h2><p class="muted">在完整教材内容之上，补充概念推导、听觉体验、可视化演示与动态训练。</p>';panel.insertBefore(heading,tabs);const originalSummary=panel.querySelector(':scope > p');if(originalSummary)originalSummary.remove();tabs.querySelectorAll('button').forEach(b=>{if(b.dataset.tab==='learn')b.textContent='扩展讲解';if(b.dataset.tab==='book')b.textContent='同类题索引'})};
if(page==='课程')course();
window.FretboardTextbook={sections,original,validFixed,answerPage,majorShapes,scaleShapeCells,pentCells};
})();