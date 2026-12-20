'use strict';
(() => {
const C = CueCore, $ = id => document.getElementById(id);
const icons = {
  loop:'M5 16a5 5 0 0 1 1-9h13m-3-3 3 3-3 3M19 8a5 5 0 0 1-1 9H5m3 3-3-3 3-3',
  rhythm:'M2 12h2m3-5v10m4-14v18m4-13v8m4-11v14m3-7h.1',
  type:'M4 8V4h16v4m-8-4v16m-4 0h8',
  folder:'M3 19V5h7l2 3h9v11z M3 11h18',
  download:'M12 3v12m-5-5 5 5 5-5 M4 15v5h16v-5',
  file:'M5 3h9l5 5v13H5z M14 3v6h5M8 13h8M8 17h5',
  shield:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6z M8 12l3 3 5-6',
  undo:'M9 5 3 11l6 6 M3 11h10q8 0 8 8',
  redo:'M15 5l6 6-6 6 M21 11H11q-8 0-8 8',
  more:'M5 12h.1M12 12h.1M19 12h.1',
  close:'M6 6l12 12M18 6 6 18',
  video:'M3 6h12v12H3z M15 10l6-4v12l-6-4',
  back:'M6 5v14M18 5 8 12l10 7z',forward:'M18 5v14M6 5l10 7-10 7z',
  play:'M7 4l13 8-13 8z',pause:'M8 5h2v14H8zM14 5h2v14h-2z',
  sound:'M3 9v6h4l5 4V5L7 9z M16 8q4 4 0 8M19 5q7 7 0 14',
  silent:'M3 9v6h4l5 4V5L7 9zM16 10l5 5m0-5-5 5',
  expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2',
  cc:'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2 M10 9H6v6h4 M18 9h-4v6h4',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  cut:'M9 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 8l13 13M8 16 21 3',
  merge:'M5 20v-2q0-4 7-7t7-7M19 20v-2q0-4-7-7T5 4 M12 11V3M9 6l3-3 3 3',
  trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
  help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 5 2q-2 1-2 3m0 3h.1'
};
function icon(el,name){
  el.querySelector('svg')?.remove();
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  for (const [k,v] of Object.entries({width:17,height:17,viewBox:'0 0 24 24',fill:['play','pause'].includes(name)?'currentColor':'none',stroke:'currentColor','stroke-width':name==='more'?3.5:1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':true})) svg.setAttribute(k,v);
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',icons[name]);svg.append(path);el.prepend(svg);
}
document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon));
function el(tag,cls,text){
  const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;
}
function option(parent,text,value){parent.add(new Option(text,value))}
function action(label,fn,cls=''){
  const b=el('button',cls,label); b.onclick=fn;return b;
}
let timer;
function notify(s){
  $('message').textContent=s;$('message').hidden=false;
  clearTimeout(timer);timer=setTimeout(()=>$('message').hidden=true,4500);
}
function attempt(fn){try{return fn()}catch(e){notify(e.message)}}
const example = `1
00:00:00,500 --> 00:00:03,000
Ready on camera two?

2
00:00:04,500 --> 00:00:06,250
Three, two, one.

3
00:00:06,750 --> 00:00:09,000
The last train left at midnight.

4
00:00:09,300 --> 00:00:12,125
So who was on the platform?

5
00:00:12,900 --> 00:00:15,000
[Footsteps]
Someone was coming closer.`;
const sample=()=>({name:'demo.srt',cues:C.parseSrt(example),sample:true});
let tracks=[sample()],active=0,selected=2,position=7500,span=15000,frameMode=false;
let videoURL='',playing=false,startAt=0,animation,frameIndex=null,loading=false;
const video=$('video'), history=[], future=[];
const track=()=>tracks[active], cues=()=>track().cues;
const fps=()=>Number($('fps').value);
const pretty=ms=>C.stamp(ms,true).replace(/^00:/,'');
for(const [rate,label] of [[24000/1001,23.976],[24,24],[25,25],[30000/1001,29.97],[30,30],[48,48],[50,50],[60000/1001,59.94],[60,60],[120,120]]) option($('fps'),label+' fps',rate);
$('fps').value='24';
const snapshot=()=>({tracks,active,selected,position});
function record(){
  history.push(snapshot()); if(history.length>40)history.shift();
  future.length=0;
}
function restore(source,dest){
  if(!source.length)return;
  pause();dest.push(snapshot());
  ({tracks,active,selected,position}=source.pop());
  clearSearch();render();seek(position);
}
$('undo').onclick=()=>restore(history,future);
$('redo').onclick=()=>restore(future,history);
function updateOne(rows,index,where){
  record();
  tracks=tracks.map((t,i)=>i===active?{...t,cues:rows,edited:true}:t);
  selected=Math.max(0,Math.min(index,rows.length-1));
  if(where!==undefined)position=where;
  render();
  if(where!==undefined)seek(where);
}
function switchTo(i){
  pause();setLoop(false); active=i;selected=0;clearSearch();
  position=cues()[0]?.start||0;render();seek(position);
}
$('tracks').onchange=()=>switchTo(Number($('tracks').value));
function clearSearch(){
  $('query').value='';$('searchBox').hidden=true;
}
function render(){
  $('tracks').replaceChildren();
  tracks.forEach((t,i)=>option($('tracks'),t.name,i));
  $('tracks').value=String(active);
  $('fileKind').textContent=track().sample?'Sample':(active+1)+' / '+tracks.length;
  $('allWrap').hidden=tracks.length<2;if(tracks.length<2)$('all').checked=false;
  $('undo').disabled=!history.length;$('redo').disabled=!future.length;
  $('export').disabled=!tracks.some(t=>t.cues.length);
  $('count').textContent=cues().length;
  frameIndex=null;
  rebuildTimeline();renderList();impact();paint();
}

// Timeline and preview use the video clock when a clip is attached.
let ordered=[],prefix=[],displayed='',playingRows=new Set(),clips=[];
function rebuildTimeline(){
  ordered=cues().map((c,i)=>({...c,i})).sort((a,b)=>a.start-b.start);
  let last=0;prefix=ordered.map(c=>last=Math.max(last,c.end));
  span=videoURL && Number.isFinite(video.duration) && video.duration>0 ?
    Math.min(359999999,Math.max(1,Math.round(video.duration*1000))) : Math.max(1000,last);
  position=Math.min(position,span);
  $('total').textContent=pretty(span);$('seek').max=span;
  $('ticks').replaceChildren();$('clips').replaceChildren();
  const divisions=span<10000 ? 4 : 5;
  for(let i=0;i<=divisions;i++){
    const at=Math.round(span*i/divisions);
    const label=span<10000 ? (at/1000).toFixed(span<1000?3:2)+'s' : pretty(at).split('.')[0];
    $('ticks').append(el('span','',label));
  }
  clips=[];
  const step=Math.max(1,Math.ceil(ordered.length/600));
  for(let j=0;j<ordered.length;j+=step){
    const c=ordered[j];if(c.start>=span)break;
    const end=prefix[Math.min(ordered.length-1,j+step-1)];
    const block=el('span','',step===1?String(c.i+1).padStart(2,'0'):'');
    block.style.left=c.start/span*100+'%';block.style.width=(Math.min(span,end)-c.start)/span*100+'%';
    $('clips').append(block);clips[c.i]=block;
  }
  playingRows=new Set();displayed='';showGrid();
}
function paint(){
  $('now').textContent=pretty(position);
  $('seek').value=position;$('needle').style.left=position/span*100+'%';
  let lo=0,hi=ordered.length;
  while(lo<hi){const mid=(lo+hi)>>1;if(ordered[mid].start<=position)lo=mid+1;else hi=mid}
  const live=[];
  for(let j=lo-1;j>=0 && prefix[j]>position;j--)if(ordered[j].end>position)live.unshift(ordered[j]);
  const text=live.map(c=>CaptionStyle.plain(c.text)).join('\n');
  if(text!==displayed||$('subtitle').textContent!==text){$('subtitle').textContent=text;displayed=text}
  const current=new Set(live.map(c=>c.i));
  for(const i of playingRows)if(!current.has(i)){
    clips[i]?.classList.remove('active');rows.get(i)?.classList.remove('playing');
  }
  for(const i of current){
    clips[i]?.classList.add('active');rows.get(i)?.classList.add('playing');
  }
  if(playing && !loopCue() && live.length && !playingRows.has(live[0].i) && !$('list').contains(document.activeElement) && !$('query').value){
    select(live[0].i,true);
  }
  playingRows=current;
}
function pause(){
  $('screen').classList.remove('running');playing=false;cancelAnimationFrame(animation);video.pause();icon($('play'),'play');
}
function seek(ms,step=false){
  if(!step)frameIndex=null;
  position=Math.min(span,Math.max(0,Math.round(ms)));
  if(videoURL&&video.readyState)video.currentTime=position/1000;
  startAt=performance.now()-position/speed;paint();
}
function tick(){
  if(!playing)return;
  position=Math.min(span,Math.round(videoURL?video.currentTime*1000:(performance.now()-startAt)*speed));
  const clip=loopCue();
  if(clip&&position>=Math.min(clip.end,span)){
    seek(clip.start);
    if(videoURL&&video.ended){pause();toggle();return}
  }
  paint();
  if(position>=span){pause();return}
  animation=requestAnimationFrame(tick);
}
async function toggle(){
  if(playing){pause();return}
  const clip=loopCue();
  if(clip&&(position<clip.start||position>=Math.min(clip.end,span)))seek(clip.start);
  else if(position>=span)seek(0);
  if(videoURL&&!video.readyState)return notify('Wait for the video to load.');
  playing=true;frameIndex=null;icon($('play'),'pause');
  $('screen').classList.add('running');
  startAt=performance.now()-position/speed;video.playbackRate=speed;
  if(videoURL)try{await video.play()}catch{pause();notify('Playback failed. Try a browser-compatible MP4 or WebM.');return}
  tick();
}
function stepFrame(n){
  pause();
  if(frameIndex==null)frameIndex=position*fps()/1000;
  frameIndex=Math.max(0,Math.min(span*fps()/1000,frameIndex+n));
  seek(Math.round(frameIndex*1000/fps()),true);
}
$('fps').onchange=()=>{frameIndex=null;impact()};
$('play').onclick=toggle;
$('screen').onclick=e=>{if(!e.target.closest('button'))toggle()};
$('next').onclick=()=>stepFrame(1);$('prev').onclick=()=>stepFrame(-1);
$('seek').oninput=()=>{
  pause();seek(Number($('seek').value));
  if(playingRows.size)select(playingRows.values().next().value,true);
};
$('mute').onclick=()=>{video.muted=!video.muted;icon($('mute'),video.muted?'silent':'sound')};
$('fullscreen').onclick=async()=>{
  const m=$('monitor');
  if(document.fullscreenElement)return document.exitFullscreen();
  if(!m.classList.contains('big') && m.requestFullscreen)try{await m.requestFullscreen();return}catch{}
  m.classList.toggle('big');
};
function detach(){
  pause();const old=videoURL;videoURL='';video.removeAttribute('src');video.load();
  if(old)URL.revokeObjectURL(old);
  video.hidden=true;$('scene').hidden=false;
  $('mediaName').textContent='SAMPLE PREVIEW';$('mute').disabled=true;$('removeVideo').hidden=true;
  render();seek(position);
}
function attach(file){
  if(!file)return;
  detach();origin=0;setLoop(false);seek(0);videoURL=URL.createObjectURL(file);
  video.src=videoURL;video.hidden=false;$('scene').hidden=true;
  $('mediaName').textContent=file.name;$('removeVideo').hidden=false;$('mute').disabled=false;
}
video.onloadedmetadata=()=>{if(videoURL){rebuildTimeline();seek(position)}};
video.onended=()=>{
  if(!video.ended)return;
  const clip=loopCue();pause();seek(clip?clip.start:span);
  if(clip)toggle();
};
video.onerror=()=>{if(videoURL){detach();notify('Cannot play this file. Try an MP4 or WebM supported by your browser.')}};
$('openVideo').onclick=()=>$('media').click();
$('media').onchange=e=>{attach(e.target.files[0]);e.target.value=''};
$('removeVideo').onclick=detach;

// Limit editable DOM nodes even for feature-length subtitle files.
const rows=new Map(), pageSize=100;
let page=0, cursor=null;
function select(index,follow=false){
  if(index!==selected)cursor=null;
  rows.get(selected)?.classList.remove('selected');selected=index;
  if(follow&&!rows.has(index)&&!$('query').value)renderList();
  const row=rows.get(index);row?.classList.add('selected');
  if(follow&&row){
    const parent=$('list'),top=row.getBoundingClientRect().top-parent.getBoundingClientRect().top;
    if(top<0||top+row.offsetHeight>parent.clientHeight)parent.scrollTop+=top-parent.clientHeight*.33;
  }
  $('split').disabled=$('delete').disabled=!cues()[index];
  if(!cues()[index])setLoop(false);
  $('merge').disabled=!cues()[index+1]||!!$('query').value;
}
function edit(i,key,field){
  const c=cues()[i];
  const old=key==='text'?c.text:C.stamp(c[key],true);
  try{
    const value=key==='text'?field.value.trim():C.parseTime(field.value);
    if(value===c[key]){field.value=old;return}
    const changed=C.validate({...c,[key]:value});
    field.value=key==='text'?value:C.stamp(value,true);
    record();
    const next=cues().slice();next[i]=changed;
    tracks=tracks.map((t,j)=>j===active?{...t,cues:next,edited:true}:t);
    $('undo').disabled=false;$('redo').disabled=true;
    rebuildTimeline();paint();impact();
  }catch(e){field.value=old;notify(e.message)}
}
function renderList(target){
  const list=$('list'), filter=$('query').value.toLowerCase().trim();
  const indices=cues().map((_,i)=>i).filter(i=>!filter||cues()[i].text.toLowerCase().includes(filter));
  page=target??Math.max(0,Math.floor(indices.indexOf(selected)/pageSize));
  list.replaceChildren();rows.clear();cursor=null;
  if(!indices.length)list.append(el('p','empty',filter?'No matching captions.':'Click Add to write your first caption.'));
  if(page)list.append(action('Previous captions',()=>renderList(page-1),'flat'));
  const frag=document.createDocumentFragment();
  for(const i of indices.slice(page*pageSize,(page+1)*pageSize)){
    const c=cues()[i],row=el('div','cue'),body=el('div','cuebody'),times=el('div','times');
    const jump=()=>{select(i);pause();seek(cues()[i].start)};
    const number=el('button','flat num',String(i+1).padStart(2,'0'));number.title='Jump to caption '+(i+1);
    row.onclick=e=>{if(!e.target.matches('input,textarea'))jump()};
    for(const key of ['start','end']){
      const field=el('input','timecode');field.value=C.stamp(c[key],true);
      field.setAttribute('aria-label','Caption '+(i+1)+' '+key);
      field.onfocus=()=>{if(selected!==i)jump();pause()};
      field.onchange=()=>edit(i,key,field);
      field.onkeydown=e=>{if(e.key==='Enter')field.blur()};
      times.append(field);if(key==='start')times.append(el('span','','→'));
    }
    const field=el('textarea');field.value=c.text;field.rows=Math.min(6,c.text.split('\n').length);
    field.setAttribute('aria-label','Caption '+(i+1)+' text');
    field.onfocus=()=>{if(selected!==i)jump();pause()};
    field.onchange=()=>edit(i,'text',field);
    const remember=()=>{cursor={i,k:field.selectionStart}};
    field.onkeyup=field.onclick=field.onselect=remember;
    field.oninput=()=>{field.style.height='auto';field.style.height=Math.min(190,field.scrollHeight+3)+'px'};
    body.append(times,field);row.append(number,body);rows.set(i,row);
    if(playingRows.has(i))row.classList.add('playing');frag.append(row);
  }
  list.append(frag);
  if((page+1)*pageSize<indices.length)list.append(action('Next captions',()=>renderList(page+1),'flat'));
  if(filter&&!rows.has(selected)&&indices.length)selected=indices[page*pageSize];
  select(selected);list.scrollTop=0;
  if(rows.has(selected)&&target===undefined)select(selected,true);
}
$('find').onclick=()=>{
  if($('searchBox').hidden){$('searchBox').hidden=false;$('query').focus()}
  else{clearSearch();renderList()}
};
$('query').oninput=()=>renderList(0);
$('add').onclick=()=>attempt(()=>{
  pause();clearSearch();
  const start=position,end=Math.min(359999999,start+2000,videoURL?span:Infinity);
  if(end<=start)throw Error('Move the playhead before the end of the video.');
  const newCue={start,end,text:'New caption'};
  const arr=[...cues(),newCue].sort((a,b)=>a.start-b.start);
  updateOne(arr,arr.indexOf(newCue));
  const field=rows.get(selected).querySelector('textarea');field.focus();field.select();
});
$('split').onclick=()=>attempt(()=>{
  pause();const next=cues().slice();
  const parts=C.split(next[selected],position,cursor?.i===selected?cursor.k:null);
  next.splice(selected,1,...parts);clearSearch();updateOne(next,selected+1);
});
$('merge').onclick=()=>attempt(()=>{
  pause();const next=cues().slice();
  next.splice(selected,2,C.merge(next[selected],next[selected+1]));
  updateOne(next,selected,next[selected].start);
});
$('delete').onclick=()=>{
  pause();const next=cues().slice();next.splice(selected,1);updateOne(next,selected);notify('Caption deleted. Undo to restore it.');
};

function delta(){
  const amount=$('offset').valueAsNumber;
  if(!Number.isFinite(amount)||amount<0||!$('offset').validity.valid)throw Error(frameMode?'Enter a whole frame count.':'Use up to 3 decimal places.');
  return Number($('direction').value)*(frameMode?C.framesToMs(amount,fps()):Math.round(amount*1000));
}
function targets(){return tracks.filter((t,i)=>i===active||$('all').checked)}
function impact(){
  $('apply').disabled=true;
  try{
    const d=delta(), files=targets();
    if(!d)throw Error('Choose a non-zero offset.');
    let removed=0,shortened=0,kept=0;
    for(const t of files){
      const rows=C.shift(t.cues,d);
      if(!rows.some(r=>!r.removed))throw Error('No captions would remain in '+t.name+'.');
      for(const r of rows){if(r.removed)removed++;else kept++;if(r.shortened)shortened++}
    }
    $('impact').textContent=(frameMode?Math.abs(d)+' ms · ':'')+kept+' kept · '+removed+' removed · '+shortened+' shortened';
    $('apply').disabled=false;
  }catch(e){$('impact').textContent=e.message}
}
function setUnit(frames){
  if(frames===frameMode)return;
  const n=$('offset').valueAsNumber||0;
  frameMode=frames;$('offset').step=frames?'1':'0.001';
  $('offset').value=frames?Math.round(n*fps()):(C.framesToMs(Math.round(n),fps())/1000).toFixed(3);
  $('frames').setAttribute('aria-pressed',frames);$('seconds').setAttribute('aria-pressed',!frames);impact();
}
$('seconds').onclick=()=>setUnit(false);$('frames').onclick=()=>setUnit(true);
$('direction').onchange=$('offset').oninput=$('all').onchange=impact;
for(const [id,d] of [['minus',-1],['plus',1]])$(id).onclick=()=>{
  $('offset').value=Math.max(0,($('offset').valueAsNumber||0)+d*(frameMode?1:.1)).toFixed(frameMode?0:3);impact();
};
$('apply').onclick=()=>attempt(()=>{
  const d=delta(),batch=$('all').checked;
  let i=selected;
  const updated=tracks.map((t,j)=>{
    if(j!==active&&!batch)return t;
    const shifted=C.shift(t.cues,d),remaining=C.materialize(shifted);
    if(!remaining.length)throw Error('No captions would remain in '+t.name+'.');
    if(j===active)i=Math.min(remaining.length-1,shifted.slice(0,selected).filter(c=>!c.removed).length);
    return {...t,cues:remaining,edited:true};
  });
  pause();record();tracks=updated;selected=i;clearSearch();render();seek(position);
  notify('Shifted '+(batch?tracks.length+' files':track().name)+' by '+d+' ms. Undo available.');
});

// Imports append to the session. Replacing an untouched sample is the only automatic removal.
async function loadFiles(input){
  const files=Array.from(input);
  if(!files.length)return;
  if(loading)return notify('An import is still running.');
  const media=files.filter(f=>/^(video|audio)\//.test(f.type)||/\.(mp4|mov|webm|m4v|mp3|wav)$/i.test(f.name));
  if(media.length>1)return notify('Open one video at a time.');
  const subs=files.filter(f=>!media.includes(f));
  if(!subs.length){if(media.length)attach(media[0]);return}
  if(subs.length>50||subs.reduce((s,f)=>s+f.size,0)>20000000)return notify('Import up to 50 subtitles or 20 MB at a time.');
  loading=true;
  let name='';
  try{
    const next=[];
    for(const file of subs){
      name=file.name;
      if(!/\.(srt|vtt)$/i.test(name))throw Error('Use .srt or .vtt subtitle files.');
      if(file.size>5000000)throw Error('Each subtitle file can be up to 5 MB.');
      const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
      next.push({name,cues:C.parseSrt(text)});
    }
    const keep=tracks.filter(t=>!t.sample||t.edited);
    if(keep.length+next.length>50)throw Error('Close some tracks first. The session limit is 50 files.');
    pause();record();tracks=keep.concat(next);switchTo(keep.length);
    if(media.length)attach(media[0]);
    if(next.length>1)notify('Opened '+next.length+' files. Select All files to shift the batch.');
  }catch(e){notify('Import cancelled. '+name+' • '+e.message)}
  finally{loading=false}
}
$('import').onclick=()=>$('files').click();
$('files').onchange=e=>{loadFiles(e.target.files);e.target.value=''};
document.addEventListener('dragover',e=>{
  e.preventDefault();if(!$('modal').open)document.body.classList.add('drag');
});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('drag')});
document.addEventListener('drop',e=>{
  e.preventDefault();document.body.classList.remove('drag');
  if(!$('modal').open)loadFiles(e.dataTransfer.files);
});
const modal=$('modal'),body=$('dialogBody');
function dialog(title){
  pause();$('dialogTitle').textContent=title;body.replaceChildren();$('message').hidden=true;
  if(!modal.open)modal.showModal();
}
$('dismiss').onclick=()=>modal.close();
function manage(){
  dialog('Subtitle files');
  body.append(el('p','','Select a file to edit it. Closing a file removes it from this session. Use Undo to restore it.'));
  tracks.forEach((t,i)=>{
    const row=el('div','row file');
    const pick=action(t.name+' · '+t.cues.length,()=>{modal.close();switchTo(i)},'filename'+(i===active?' current':''));
    const close=action('Close',()=>{
      record();tracks=tracks.filter((_,j)=>j!==i);
      if(!tracks.length)tracks=[sample()];
      switchTo(Math.max(0,Math.min(active-(i<active?1:0),tracks.length-1)));modal.close();
    });
    row.append(pick,close);body.append(row);
  });
  const actions=el('div','actions');
  actions.append(action('Import files',()=>{modal.close();$('files').click()}),
    action('New blank file',()=>{
      if(tracks.length>=50)return;
      record();tracks=tracks.filter(t=>!t.sample||t.edited).concat({name:'untitled.srt',cues:[]});
      switchTo(tracks.length-1);modal.close();
    }));
  body.append(actions);
}
$('manage').onclick=manage;
function download(blob,name){
  const link=el('a');link.href=URL.createObjectURL(blob);link.download=name;
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}
function base(name){return name.replace(/\.(srt|vtt)$/i,'').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,90)||'captions'}
function menu(label,items){
  const row=el('label','field',label),select=el('select');
  for(const [key,value] of items)option(select,value,key);
  row.append(select);body.append(row);return select;
}
function exportDialog(){
  dialog('Export subtitles');
  const modes=[['one','Current file • '+track().name],['divide','Split at '+pretty(position)+' • ZIP']];
  if(tracks.length>1)modes.push(['batch','All '+tracks.length+' files • ZIP'],['join','Join all files in list order']);
  const mode=menu('Export range',modes);
  const format=menu('Output format',[['srt','SubRip (.srt)'],['vtt','WebVTT (.vtt)'],['ass','Styled subtitles (.ass)']]);
  if(track().name.toLowerCase().endsWith('.vtt'))format.value='vtt';
  const note=el('p'),warning=el('p','quiet','Only applied shifts are included. Converting formats keeps text and timing. Check formatting tags in your player.');
  const save=action('Download',()=>{
    try{
      const fmt=format.value,stem=base(track().name);
      function file(name,list){
        if(!list.length)throw Error('An empty track cannot be exported. Add captions or close it first.');
        return {name:name+'.'+fmt,text:fmt==='ass'?CaptionStyle.encode(list,styleSettings()):C.encode(list,fmt)};
      }
      let results;
      switch(mode.value){
        case 'batch': results=tracks.map(t=>file(base(t.name)+'-retimed',t.cues));break;
        case 'join': results=[file('joined',C.join(tracks.map(t=>t.cues)))];break;
        case 'divide': results=C.divide(cues(),position).map((part,i)=>file(stem+'-part-'+(i+1),part));break;
        default: results=[file(stem+'-retimed',cues())];
      }
      if(results.length===1)download(new Blob([results[0].text],{type:fmt==='srt'?'text/plain;charset=utf-8':'text/vtt;charset=utf-8'}),results[0].name);
      else download(makeZip(results),'CueCut-'+fmt+'.zip');
      modal.close();
    }catch(e){note.textContent=e.message}
  },'primary');
  function describe(){
    warning.textContent=format.value==='ass'?
      'Uses your current Style at '+(portrait?'1080 × 1920':'1920 × 1080')+'. Timings round to 10 ms. Font rendering depends on the player. No video is included.':
      'Only applied shifts are included. For custom colors, type and position, select Styled subtitles (.ass).';
    note.textContent={
      one:cues().length+' captions • '+pretty(C.duration(cues()))+' end time',
      divide:'Captions crossing the playhead appear in both parts. Part 2 starts its clock at zero.',
      batch:'Each track keeps its own timing. The ZIP contains one file per track.',
      join:'Each file follows the last end time of the previous file. Leading gaps are preserved. Order • '+tracks.map(t=>t.name).join(' → ')
    }[mode.value];
    save.textContent='Download '+(['divide','batch'].includes(mode.value)?'ZIP':format.value.toUpperCase());
  }
  mode.onchange=format.onchange=describe;describe();body.append(note,warning,save);
}
$('export').onclick=exportDialog;
$('help').onclick=()=>{
  dialog('Quick guide');
  for(const s of [
    'Import one or more UTF-8 SRT or VTT files. Use the file menu (…) for a blank track or to close files. The sample scene is a still image.',
    'Open a local video to check sync. Click a caption number to seek. Edit words and timestamps directly, then click outside the field to save.',
    'Choose Earlier after trimming a video or Later after adding an intro. Set the timeline fps to match your edit. Check the counts, then choose Apply. Repeated shifts add up.',
    'Split at the playhead inside the selected cue. Place the text cursor at a word boundary or let CueCut choose a nearby space. Merge next combines two cues. Check any inline formatting afterward.',
    'Beat sync • Enter BPM or tap along at 1×. Set beat here anchors the grid at the playhead. Snap moves caption starts and preserves durations. Lyrics creates a new track from pasted lines.',
    'Loop repeats the selected caption. The playback speed menu only changes the preview. Switch 16:9 to 9:16 for a center crop.',
    'Style • Choose a preset, color, size and position. Export as ASS for styled subtitles. Fonts can vary by device. Plain SRT and VTT retain their original text.',
    'Space plays or pauses. Arrow keys step by one frame. Ctrl or ⌘ Z undoes an edit. Add Shift to redo.',
    'Export the current file, a batch ZIP, joined tracks or two parts. Video stays on your device and is never included. Export your edits before leaving this page.'
  ])body.append(el('p','',s));
};
document.addEventListener('keydown',e=>{
  if(modal.open)return;
  if(e.key==='Escape')$('monitor').classList.remove('big');
  if(e.target.matches('input,select,textarea'))return;
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){
    e.preventDefault();$(e.shiftKey?'redo':'undo').click();return;
  }
  if(e.code==='Space'&&!e.target.closest('button,a')){e.preventDefault();toggle()}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();stepFrame(e.key==='ArrowLeft'?-1:1)}
});
// Tempo and preview settings belong to this editing session, independently of track undo.
let pane='timing',origin=0,taps=[],portrait=false,looping=false,speed=1;
const panes=['timing','beat','style'];
function openPane(name){
  pane=name;
  for(const p of panes){
    $(p+'Tab').setAttribute('aria-pressed',String(name===p));
    $(p+'Pane').hidden=name!==p;
  }
  showGrid();
}
for(const name of panes)$(name+'Tab').onclick=()=>openPane(name);
function bpm(){
  const n=$('bpm').valueAsNumber;
  Rhythm.interval(n);
  return n;
}
function showGrid(){
  $('beats').replaceChildren();
  if(pane!=='beat')return;
  try{
    const rate=bpm();
    const ticks=Rhythm.grid(span,origin,rate);
    for(const t of ticks){
      const mark=el('i',t.major?'major':'');
      mark.style.left=t.at/span*100+'%';
      $('beats').append(mark);
    }
    $('beatInfo').textContent='Beat origin '+pretty(origin)+' · '+Math.round(Rhythm.interval(rate))+' ms per beat'+
      (span/Rhythm.interval(rate)>120?' · Grid condensed':'');
  }catch(e){$('beatInfo').textContent=e.message}
}
$('bpm').oninput=()=>{taps=[];showGrid()};
$('tap').onclick=()=>{
  const now=performance.now();
  if(taps.length&&now-taps.at(-1)>2200)taps=[];
  taps=taps.slice(-8).concat(now);
  const rate=Rhythm.tempo(taps);
  if(rate===null){$('beatInfo').textContent=taps.length===1?'Tap again on the next beat.':'Tap between 30 and 300 BPM.';return}
  $('bpm').value=String(rate);showGrid();
};
$('anchor').onclick=()=>{origin=position;showGrid()};
$('resetBeat').onclick=()=>{origin=0;showGrid()};
function snap(single){
  attempt(()=>{
    if(!cues().length)throw Error('Add a caption first.');
    const tempo=bpm(), index=single?selected:null;
    const {rows:adjusted,moved,overlaps}=Rhythm.snap(cues(),origin,tempo,index);
    if(!moved)return notify('Already aligned to the nearest beat.');
    const changed=adjusted.filter((c,i)=>c!==cues()[i]);
    const outside=videoURL&&changed.some(c=>c.end>span);
    dialog(single?'Snap selected caption':'Snap current track');
    body.append(el('p','',moved+' caption start'+(moved===1?'':'s')+' will move to the nearest beat at '+tempo+' BPM. Durations stay the same.'));
    for(let i=0,seen=0;i<adjusted.length&&seen<4;i++){
      if(adjusted[i]===cues()[i])continue;
      body.append(el('p','quiet','#'+(i+1)+'   '+pretty(cues()[i].start)+' → '+pretty(adjusted[i].start)));
      seen++;
    }
    if(overlaps)body.append(el('p','warn','After snapping, '+overlaps+' caption(s) overlap earlier captions. Check these before exporting.'));
    if(outside)body.append(el('p','warn','Some captions will extend past the end of your media.'));
    body.append(action('Apply snap',()=>{
      modal.close();clearSearch();updateOne(adjusted,selected,adjusted[selected].start);
      notify('Snapped '+moved+' caption(s). Undo available.');
    },'primary'));
  });
}
$('snapOne').onclick=()=>snap(true);
$('snapAll').onclick=()=>snap(false);
$('lyrics').onclick=()=>attempt(()=>{
  const tempo=bpm();
  if(tracks.length>=50)throw Error('Close a file first. The session limit is 50 tracks.');
  dialog('Time lyrics to the beat');
  const lines=el('textarea');lines.id='lines';lines.maxLength=200000;
  lines.placeholder='Paste your lyrics here, one caption per line';lines.setAttribute('aria-label','Lyric lines');
  body.append(lines);
  const start=menu('Start at',[['beat','Beat origin · '+pretty(origin)],['current','Playhead · '+pretty(position)],['zero','Beginning · 00:00.000']]);
  const length=menu('Beats per line',[['0.5','½ beat'],['1','1 beat'],['2','2 beats'],['4','4 beats'],['8','8 beats']]);
  length.value='2';
  const note=el('p');
  let generated=[];
  function preview(){
    const anchor=start.value==='beat'?origin:start.value==='current'?position:0;
    try{
      generated=Rhythm.lyrics(lines.value,anchor,tempo,Number(length.value));
      const end=C.duration(generated),overflow=videoURL&&end>span;
      note.className=overflow?'warn':'';
      note.textContent=generated.length+' captions · '+tempo+' BPM · Ends at '+pretty(end)+(overflow?' (past the end of your media)':'');
    }catch(e){generated=[];note.className='';note.textContent=lines.value?e.message:'A new track will be created. Blank lines are skipped.'}
    create.disabled=!generated.length;
  }
  const create=action('Create lyrics track',()=>{
    if(!generated.length)return;
    record();
    tracks=tracks.filter(t=>!t.sample||t.edited);
    let name='lyrics.srt',copy=1;
    while(tracks.some(t=>t.name===name))name='lyrics-'+(++copy)+'.srt';
    tracks=tracks.concat({name,cues:generated,edited:true});
    modal.close();switchTo(tracks.length-1);
    notify('Created '+name+'. Export to save it.');
  },'primary');
  body.append(note,create);lines.oninput=start.onchange=length.onchange=preview;preview();lines.focus();
});
function styleSettings(){
  return {preset:$('preset').value,color:$('color').value,size:Number($('size').value),placement:$('placement').value,portrait};
}
function applyStyle(){
  const {preset,color,size,placement}=styleSettings();
  const subtitle=$('subtitle');
  subtitle.className=preset+' '+placement;
  subtitle.style.color=color;
  subtitle.style.textTransform=CaptionStyle.profiles[preset].upper?'uppercase':'none';
  subtitle.style.fontSize=(size*(portrait?1:9/16))+'cqw';
  $('sizeLabel').textContent=size+'%';
  $('picture').classList.toggle('vertical',portrait);
  $('portrait').textContent=portrait?'9:16':'16:9';
  $('portrait').setAttribute('aria-pressed',String(portrait));
}
for(const key of ['color','size','placement','preset'])$(key).oninput=applyStyle;
$('preset').onchange=()=>{
  const punch=$('preset').value==='punch';
  $('size').value=punch?8:6.5;
  $('color').value=punch?'#ffcf48':'#ffffff';
  $('placement').value=punch?'middle':'bottom';applyStyle();
};
$('resetStyle').onclick=()=>{$('preset').value='clean';$('preset').onchange()};
$('portrait').onclick=()=>{portrait=!portrait;applyStyle()};
function loopCue(){
  const c=cues()[selected];
  return looping&&c&&c.start<span ? c : null;
}
function setLoop(value){
  looping=value;
  $('loop').setAttribute('aria-pressed',String(value));
}
$('loop').onclick=()=>{
  if(!looping&&(!cues()[selected]||cues()[selected].start>=span))return notify('Select a caption inside the preview.');
  setLoop(!looping);
  if(looping){
    seek(cues()[selected].start);
    if(!playing)toggle();
  }
};
$('rate').onchange=()=>{
  speed=Number($('rate').value);video.playbackRate=speed;
  startAt=performance.now()-position/speed;
};

applyStyle();
render();
drawScene($('scene'));
})();
