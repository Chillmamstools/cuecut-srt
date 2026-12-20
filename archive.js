/* ZIP "store" method for local batch exports. No external scripts or server. */
function makeZip(files) {
  const utf8 = new TextEncoder(), body = [], directory = [];
  const used = new Set();
  let offset = 0, directoryLength = 0;
  const table = Uint32Array.from({length:256}, (_,v) => {
    for(let i=0;i<8;i++) v=(v>>>1)^((v&1)?0xedb88320:0);
    return v;
  });
  const word = n => [n&255,(n>>>8)&255];
  const long = n => [...word(n), ...word(n>>>16)];
  for (const file of files) {
    let name=file.name, copy=1;
    while(used.has(name.toLowerCase())) name=file.name.replace(/(\.\w+)$/, '-'+(++copy)+'$1');
    used.add(name.toLowerCase());
    const path=utf8.encode(name), data=utf8.encode(file.text);
    let crc=-1;
    for(const b of data) crc=(crc>>>8)^table[(crc^b)&255];
    const meta=[...word(20),...word(2048),0,0,0,0,33,0,...long(~crc),
      ...long(data.length),...long(data.length),...word(path.length),0,0];
    const local=Uint8Array.from([80,75,3,4,...meta,...path]);
    const central=Uint8Array.from([80,75,1,2,20,0,...meta,0,0,0,0,0,0,0,0,0,0,...long(offset),...path]);
    body.push(local,data);directory.push(central);
    offset+=local.length+data.length;directoryLength+=central.length;
  }
  const end=Uint8Array.from([80,75,5,6,0,0,0,0,...word(files.length),...word(files.length),
    ...long(directoryLength),...long(offset),0,0]);
  return new Blob([...body,...directory,end],{type:'application/zip'});
}
if(typeof module!=='undefined') module.exports=makeZip;
