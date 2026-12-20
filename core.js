/* CueCut timing engine. All internal positions are integer milliseconds. */
'use strict';
const CueCore = (() => {
  const limit = 360000000;
  const clock = /^(?:(\d{1,2}):)?([0-5]\d):([0-5]\d)[,.](\d{3})$/;
  function parseTime(value) {
    const m = clock.exec(value.trim());
    if (!m) throw Error('Use HH:MM:SS.mmm or MM:SS.mmm.');
    return (((Number(m[1] || 0) * 60 + Number(m[2])) * 60 + Number(m[3])) * 1000 + Number(m[4]));
  }

  function stamp(ms, dot = false) {
    if (!Number.isSafeInteger(ms) || ms < 0 || ms >= limit) throw Error('Keep times between 00:00:00.000 and 99:59:59.999.');
    const pad = (n, len = 2) => String(n).padStart(len, '0');
    return [Math.floor(ms / 3600000), Math.floor(ms / 60000) % 60, Math.floor(ms / 1000) % 60]
      .map(n => pad(n)).join(':') + (dot ? '.' : ',') + pad(ms % 1000, 3);
  }

  function validate(c) {
    stamp(c.start); stamp(c.end);
    if (c.end <= c.start) throw Error('End time must be after start time.');
    if (!c.text.trim() || /\n[ \t]*\n/.test(c.text)) throw Error('Enter caption text without blank lines.');
    if (c.text.includes('-->')) throw Error('The timing arrow --> is reserved for subtitle timestamps.');
    return c;
  }

  function parseSrt(raw) {
    const clean = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
    if (!clean) throw Error('The subtitle file is empty.');
    const blocks = clean.split(/\n(?:[ \t]*\n)+/);
    const vtt = /^WEBVTT(?:[ \t]|\n|$)/.test(blocks[0]);
    if (vtt) {
      if (blocks[0].includes('-->')) throw Error('Insert a blank line after the WEBVTT header.');
      blocks.shift();
    }
    const cues = [];
    for (const [i, block] of blocks.entries()) {
      if (vtt && /^(?:NOTE|STYLE|REGION)(?:[\s]|$)/.test(block)) continue;
      try {
        const lines = block.split('\n');
        if (!lines[0].includes('-->') && (vtt || /^\d+$/.test(lines[0].trim()))) lines.shift();
        const timing = (lines.shift() || '').trim().match(/^(\S+?)\s*-->\s*([^\s]+)([ \t].*)?$/);
        if (!timing) throw Error('Check the timestamps and blank lines between captions.');
        cues.push(validate({start: parseTime(timing[1]), end: parseTime(timing[2]),
          text: lines.join('\n').trim(), extra: timing[3] || '', source: vtt ? 'vtt' : 'srt'}));
      } catch (e) {
        throw Error('Caption block ' + (i + 1) + ' • ' + e.message);
      }
    }
    if (!cues.length) throw Error('No captions found.');
    return cues;
  }

  function framesToMs(frames, fps) {
    if (!Number.isSafeInteger(frames) || !Number.isFinite(fps) || fps <= 0) throw Error('Enter a whole frame count and a valid frame rate.');
    return Math.sign(frames) * Math.round(Math.abs(frames) * 1000 / fps);
  }

  function shift(cues, delta) {
    if (!Number.isSafeInteger(delta)) throw Error('Enter a whole number of milliseconds.');
    return cues.map(c => {
      const from = Math.max(0, c.start + delta), to = c.end + delta;
      if (to > 0) stamp(to);
      return {...c, from, to, removed: to <= 0, shortened: to > 0 && c.start + delta < 0};
    });
  }

  function materialize(rows) {
    return rows.filter(c => !c.removed).map(({start, end, from, to, text, extra, source}) =>
      ({start: from ?? start, end: to ?? end, text, extra, source}));
  }

  function encode(rows, format = 'srt') {
    const vtt = format === 'vtt';
    const blocks = materialize(rows).map((c, i) => {
      validate(c);
      const attrs = c.source === format ? c.extra || '' : '';
      return (vtt ? '' : (i + 1) + '\n') + stamp(c.start, vtt) + ' --> ' + stamp(c.end, vtt) + attrs + '\n' + c.text;
    });
    return ((vtt ? 'WEBVTT\n\n' : '') + blocks.join('\n\n') + (blocks.length ? '\n' : '')).replace(/\n/g, '\r\n');
  }

  function split(c, at, cursor) {
    if (!(at > c.start && at < c.end)) throw Error('Move the playhead inside this caption to split it.');
    const t = c.text;
    let k = cursor;
    if (!k || k >= t.length) {
      const target = t.length * (at - c.start) / (c.end - c.start);
      const spaces = [...t.matchAll(/\s+/gu)].map(m => m.index);
      k = spaces.reduce((a, b) => Math.abs(a-target) < Math.abs(b-target) ? a : b, spaces[0]);
    }
    if (!k || !t.slice(0,k).trim() || !t.slice(k).trim() || /[\uD800-\uDBFF]/.test(t[k-1]))
      throw Error('Place the text cursor between two words first.');
    return [validate({...c, end: at, text: t.slice(0,k).trimEnd()}),
      validate({...c, start: at, text: t.slice(k).trimStart()})];
  }

  function merge(a,b) {
    if (!b) throw Error('Select a caption with another one after it.');
    return validate({...a, start: Math.min(a.start,b.start), end: Math.max(a.end,b.end), text: a.text + '\n' + b.text});
  }

  function duration(cues) { return cues.reduce((n,c) => Math.max(n, c.end), 0); }
  function join(groups) {
    let offset = 0;
    const result = [];
    for (const group of groups) {
      for (const c of group) result.push(validate({...c, start:c.start + offset, end:c.end + offset}));
      offset += duration(group);
    }
    return result;
  }
  function divide(cues, at) {
    const left = cues.filter(c=>c.start < at).map(c=>({...c,end:Math.min(at,c.end)}));
    const right = materialize(shift(cues,-at));
    if (!left.length || !right.length) throw Error('Move the playhead between the first and last captions.');
    return [left,right];
  }
  return {parseTime, stamp, validate, parseSrt, framesToMs, shift, materialize, encode, split, merge, duration, join, divide};
})();
if (typeof module !== 'undefined') module.exports = CueCore;
