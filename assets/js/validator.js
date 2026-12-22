(() => {
  const R=typeof module!=="undefined"&&module.exports?require("./ris.js"):window.RISExport;
  function validate(raw) {
    const a=R.normalize(raw),required=[],warnings=[];
    if(!a.title)required.push("Falta el título");
    if(!a.authors.length)required.push("Faltan autores");
    if(!/^(?:1[0-9]{3}|2[0-9]{3})$/.test(a.year))required.push("Año ausente o inválido");
    try{const u=new URL(a.url);if(!["http:","https:"].includes(u.protocol)||u.username||u.password)throw Error();}catch{required.push("URL pública ausente o inválida");}
    if(!a.journal)required.push("Falta el nombre de la revista");
    if(!a.doi)warnings.push("Sin DOI (opcional)");
    else if(!/^10\.\d{4,}\/\S+$/i.test(a.doi))warnings.push("Formato DOI dudoso");
    if(!a.volume)warnings.push("Sin volumen");
    if(!a.issue)warnings.push("Sin número");
    if(!a.issn.length)warnings.push("Sin ISSN");
    else if(a.issn.some(x=>!/^\d{4}-?\d{3}[\dX]$/i.test(x)))warnings.push("Formato ISSN dudoso");
    if(!a.firstPage)warnings.push("Sin página inicial o identificador de artículo");
    if(/^\d+$/.test(a.firstPage)&&/^\d+$/.test(a.lastPage)&&Number(a.firstPage)>Number(a.lastPage))warnings.push("Páginas en orden inverso");
    if(!a.language)warnings.push("Sin idioma");
    if(!a.abstract)warnings.push("Sin resumen");
    if(!a.keywords.length)warnings.push("Sin palabras clave");
    if([a.title,a.abstract,...a.authors,...a.titleVariants.map(x=>x.text),...a.abstractVariants.map(x=>x.text)].some(x=>/\uFFFD|&(?:amp|lt|gt|quot|#\w+);/.test(x)))warnings.push("Posibles caracteres dañados o entidades sin resolver");
    if(a.extractionWarning)warnings.push(a.extractionWarning);
    return {required,warnings};
  }
  function validateSelection(records,options={}){
    const seenDoi=new Map(),seenUrl=new Map();
    return records.map((raw,i)=>{
      const a=R.localized(raw,options.language),v=validate(a);
      for(const [key,map] of [[a.doi.toLowerCase(),seenDoi],[a.url,seenUrl]]){
        if(!key)continue;
        if(map.has(key))v.required.push("Registro duplicado del seleccionado "+(map.get(key)+1)+" (DOI o URL)");
        else map.set(key,i);
      }
      return {...v,article:a,index:i};
    });
  }
  const api={validate,validateSelection};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;else window.RISValidator=api;
})();
