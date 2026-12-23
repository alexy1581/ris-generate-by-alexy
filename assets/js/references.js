/* Listados TXT por artículo y ZIP sin dependencias de red (ZIP32, método STORE). */
(() => {
  "use strict";
  const R=typeof module!=="undefined"&&module.exports?require("./ris.js"):window.RISExport;
  const encoder=new TextEncoder();
  const slug=s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/-+/g,"-").replace(/^[-_]+|[-_]+$/g,"");
  function text(raw){
    const a=R.normalize(raw);
    // Una referencia por línea, sin encabezados, numeración añadida ni texto de aviso.
    return a.references.length?a.references.join("\r\n")+"\r\n":"";
  }
  function fileName(raw,index=0){
    const a=R.normalize(raw);
    let id="";
    try {
      const path=new URL(a.url).pathname;
      id=path.match(/\/article\/view\/([^/]+)/i)?.[1]||"";
    }catch{}
    const title=slug(a.title).slice(0,65).replace(/[-_]+$/g,"");
    return String(index+1).padStart(3,"0")+"_articulo-"+(slug(id).slice(0,32)||"sin-id")+(title?"_"+title:"")+"_"+a.references.length+"_referencias.txt";
  }
  const table=Uint32Array.from({length:256},(_,n)=>{
    for(let i=0;i<8;i++)n=(n&1)?(0xEDB88320^(n>>>1)):(n>>>1);
    return n>>>0;
  });
  function crc32(data){
    let crc=0xFFFFFFFF;
    for(const b of data)crc=(crc>>>8)^table[(crc^b)&255];
    return (crc^0xFFFFFFFF)>>>0;
  }
  function zip(entries){
    if(entries.length>65535)throw Error("Demasiados archivos para ZIP32.");
    const chunks=[],central=[];let offset=0,centralSize=0;
    const used=new Set();
    const block=n=>{const bytes=new Uint8Array(n),v=new DataView(bytes.buffer);return {bytes,u16:(p,x)=>v.setUint16(p,x,true),u32:(p,x)=>v.setUint32(p,x,true)};};
    for(const e of entries){
      if(!/^[A-Za-z0-9_.-]+$/.test(e.name)||used.has(e.name))throw Error("Nombre ZIP no válido o repetido.");
      used.add(e.name);
      const name=encoder.encode(e.name),data=typeof e.data==="string"?encoder.encode(e.data):e.data;
      const size=data.length,crc=crc32(data),local=block(30),dir=block(46);
      if(size>0xffffffff||offset+30+name.length+size>0xffffffff)throw Error("ZIP demasiado grande.");
      // Fecha DOS fija válida; los metadatos de fecha no afectan al texto exportado.
      local.u32(0,0x04034b50);local.u16(4,20);local.u16(6,0x0800);local.u16(12,33);
      local.u32(14,crc);local.u32(18,size);local.u32(22,size);local.u16(26,name.length);
      dir.u32(0,0x02014b50);dir.u16(4,20);dir.u16(6,20);dir.u16(8,0x0800);dir.u16(14,33);
      dir.u32(16,crc);dir.u32(20,size);dir.u32(24,size);dir.u16(28,name.length);dir.u32(42,offset);
      chunks.push(local.bytes,name,data);central.push(dir.bytes,name);
      offset+=30+name.length+size;centralSize+=46+name.length;
    }
    const end=block(22);end.u32(0,0x06054b50);end.u16(8,entries.length);end.u16(10,entries.length);end.u32(12,centralSize);end.u32(16,offset);
    if(offset+centralSize+22>0xffffffff)throw Error("ZIP demasiado grande.");
    const result=new Uint8Array(offset+centralSize+22);let pos=0;
    for(const chunk of [...chunks,...central,end.bytes]){result.set(chunk,pos);pos+=chunk.length;}
    return result;
  }
  function archive(records,fallback=""){
    const entries=records.map((record,index)=>({name:fileName(record,index),data:text(record)}));
    const name=R.fileName(records[0],records.length,fallback).replace(/^RIS_/,"Referencias_").replace(/\.ris$/,".zip");
    return {filename:name,bytes:zip(entries),entries};
  }
  const api={text,fileName,archive,zip,crc32};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;else window.RISReferences=api;
})();
