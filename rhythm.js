/* Absolute beat positions avoid compounding millisecond rounding errors. */
'use strict';
const Rhythm = (() => {
  function interval(bpm) {
    if (!Number.isFinite(bpm) || bpm < 30 || bpm > 300) throw Error('Enter a tempo from 30 to 300 BPM.');
    return 60000 / bpm;
  }
  function beat(origin, bpm, index) {
    return Math.round(origin + interval(bpm) * index);
  }
  function nearest(time, origin, bpm) {
    const n = Math.round((time - origin) / interval(bpm));
    const t = beat(origin,bpm,n);
    return t < 0 ? beat(origin,bpm,n+1) : t;
  }
  function grid(duration, origin, bpm, max=120) {
    const step = interval(bpm);
    const stride = 2 ** Math.max(0, Math.ceil(Math.log2(duration / step / max)));
    const ticks = [];
    for (let i = Math.ceil(-origin / (step * stride)) * stride; i * step + origin <= duration; i += stride) {
      ticks.push({at:beat(origin,bpm,i), major:i%4===0});
    }
    return ticks;
  }
  function tempo(taps) {
    if(taps.length<2)return null;
    const intervals = taps.slice(1).map((v,i)=>v-taps[i]).sort((a,b)=>a-b);
    const m = Math.floor(intervals.length/2);
    const median = (intervals[m]+intervals[intervals.length-1-m])/2;
    if (median < 200 || median > 2000) return null;
    return Math.round(600000 / median)/10;
  }
  function snap(cues, origin, bpm, selected=null) {
    let moved=0;
    const rows=cues.map((c,i)=>{
      if(selected!==null && selected!==i)return c;
      const start=nearest(c.start,origin,bpm);
      if(start===c.start)return c;
      const end=c.end+start-c.start;
      if(end>=360000000)throw Error('The shift would exceed 99:59:59.999.');
      moved++;
      return {...c,start,end};
    });
    // Endpoints keep their original duration. Flag intersections before applying.
    let overlaps=0,last=0;
    for(const c of [...rows].sort((a,b)=>a.start-b.start)){
      if(c.start<last)overlaps++;
      last=Math.max(c.end,last);
    }
    return {rows,moved,overlaps};
  }
  function lyrics(text, origin, bpm, beats) {
    interval(bpm);
    if(![0.5,1,2,4,8].includes(beats))throw Error('Choose a valid line length.');
    const lines=text.split(/\r\n?|\n/).map(line=>line.trim()).filter(Boolean);
    if(!lines.length)throw Error('Paste at least one line of text.');
    if(lines.length>3000)throw Error('Use up to 3,000 lines at once.');
    return lines.map((text,i)=>{
      if(text.includes('-->'))throw Error('Remove the timing arrow from line '+(i+1)+'.');
      const end=beat(origin,bpm,(i+1)*beats);
      if(end>=360000000)throw Error('This track would exceed 99:59:59.999.');
      return {start:beat(origin,bpm,i*beats),end,text};
    });
  }
  return {interval,beat,nearest,grid,tempo,snap,lyrics};
})();
if (typeof module!=='undefined') module.exports=Rhythm;
