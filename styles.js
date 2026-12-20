/* Styled subtitles are exported separately from the user's original video. */
'use strict';
const CaptionStyle = (() => {
  const profiles={
    clean:{font:'Arial',bold:true,italic:false,upper:false,outline:2,shadow:2},
    punch:{font:'Impact',bold:true,italic:true,upper:true,outline:4,shadow:3},
    mono:{font:'Courier New',bold:true,italic:false,upper:true,outline:1,shadow:1}
  };
  function plain(text) {
    return text.replace(/<\/?(?:b|u|i|ruby|rt|font|c|v|lang)(?:[ .][^>]*)?>|<[\d:.]+>/gi,'')
      .replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
  }
  function format(ms) {
    const h=Math.floor(ms/3600/1000),m=Math.floor(ms/60000)%60,s=Math.floor(ms/1000)%60;
    const pad=n=>String(n).padStart(2,'0');
    return h+':'+pad(m)+':'+pad(s)+'.'+pad(Math.floor(ms/10)%100);
  }
  function encode(cues, settings) {
    const {preset, color, size, placement, portrait}=settings;
    const p=profiles[preset];
    if(!p || !/^#[a-f\d]{6}$/i.test(color) || !Number.isFinite(size) || size<2 || size>12)throw Error('Invalid caption style.');
    const [w,h]=portrait?[1080,1920]:[1920,1080];
    const align={top:8,middle:5,bottom:2}[placement];
    if(!align)throw Error('Choose a caption position.');
    const bgr='&H00'+color.slice(5,7)+color.slice(3,5)+color.slice(1,3);
    const margin=Math.round(w*.055), vertical=Math.round(h*(placement==='middle'?0:.1));
    const lines=[
      '[Script Info]','Title: CueCut','ScriptType: v4.00+','WrapStyle: 0','ScaledBorderAndShadow: yes',
      'PlayResX: '+w,'PlayResY: '+h,'','[V4+ Styles]',
      'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
      'Style: '+['CueCut',p.font,Math.round(1080*size/100),bgr,bgr,'&H00101010','&H72000000',p.bold?-1:0,p.italic?-1:0,0,0,100,100,0,0,1,p.outline,p.shadow,align,margin,margin,vertical,1].join(','),
      '','[Events]','Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text'
    ];
    for (const c of cues) {
      const start=Math.round(c.start/10)*10,end=Math.max(start+10,Math.round(c.end/10)*10);
      // Avoid interpreting pasted text as ASS positioning or drawing overrides.
      let text=plain(c.text).replace(/\\/g,'＼').replace(/{/g,'｛').replace(/}/g,'｝').replace(/\r\n?|\n/g,'\\N');
      if(p.upper)text=text.toUpperCase();
      lines.push('Dialogue: 0,'+format(start)+','+format(end)+',CueCut,,0,0,0,,'+text);
    }
    return lines.join('\r\n')+'\r\n';
  }
  return {profiles,plain,encode};
})();
if(typeof module!=='undefined') module.exports=CaptionStyle;
