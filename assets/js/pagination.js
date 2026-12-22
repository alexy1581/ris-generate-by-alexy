/* Detección orientativa de paginación; nunca modifica los metadatos. */
(() => {
  "use strict";
  const R=typeof module!=="undefined"&&module.exports?require("./ris.js"):window.RISExport;
  function analyze(records){
    const groups=new Map(),items=records.map((raw,index)=>{
      const a=R.normalize(raw),sp=a.firstPage,ep=a.lastPage;
      const numeric=v=>/^\d+$/.test(v)&&Number.isSafeInteger(Number(v))&&Number(v)>0;
      const range=numeric(sp)&&numeric(ep)&&Number(ep)>=Number(sp)?[Number(sp),Number(ep)]:null;
      const item={index,title:a.title,sp,ep,range,type:!sp&&!ep?"Sin paginación detectada":range?"Rango numérico":"No determinada",conflicts:[]};
      const key=JSON.stringify([a.journal.toLowerCase(),a.year,a.volume,a.issue]);
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(item);
      return item;
    });
    let independent=0,overlaps=0;
    for(const group of groups.values()){
      const ranges=group.filter(i=>i.range);
      // Dos o más rangos completos que comienzan en 1: es un indicio, no una certificación.
      const probable=ranges.length>=2&&ranges.length===group.length&&ranges.every(i=>i.range[0]===1);
      if(probable){for(const i of ranges)i.type="Independiente probable";independent+=ranges.length;continue;}
      for(let i=0;i<ranges.length;i++)for(let j=i+1;j<ranges.length;j++){
        const a=ranges[i],b=ranges[j];
        if(a.range[0]<=b.range[1]&&b.range[0]<=a.range[1]){
          a.conflicts.push(b.index);b.conflicts.push(a.index);
        }
      }
      for(const i of ranges){
        if(i.conflicts.length){i.type="Solapamiento por revisar";overlaps++;}
        else i.type=ranges.length>1?"Sin solapamiento detectado":"Rango numérico";
      }
    }
    return {items,independent,overlaps,missing:items.filter(i=>i.type==="Sin paginación detectada").length};
  }
  const api={analyze};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;else window.RISPagination=api;
})();
