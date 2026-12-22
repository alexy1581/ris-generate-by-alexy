(() => {
  const R=typeof module!=="undefined"&&module.exports?require("./ris.js"):window.RISExport;
  function validate(raw,options={}) {
    const a=R.localized(raw),required=[],warnings=[];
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
    if(!R.languageCode(a.language,options.languageFormat))required.push("Indica el idioma real del artículo con un código reconocido");
    if(a.languageConflict)required.push("Las fuentes discrepan en el idioma del artículo. Confírmalo en Editar y guarda.");
    if(a.titleLanguage&&R.baseLang(a.titleLanguage)!==R.baseLang(a.language))required.push("El idioma del título no coincide con el del artículo. Revisa las variantes.");
    if(options.workType!==false&&!R.classLabel(a.type))warnings.push("Clase no identificada: elige Artículo, Revisión, Investigación o Editorial en Editar si corresponde.");
    if(!a.abstract){
      if(a.abstractVariants.length)required.push("Hay resúmenes, pero ninguno está confirmado en el idioma del artículo. Edita el idioma del resumen o sus variantes.");
      else warnings.push("Sin resumen");
    }
    if(!a.keywords.length){
      if(a.keywordVariants.length)required.push("Hay descriptores, pero ninguno está confirmado en el idioma del artículo. Etiquétalos en Editar.");
      else warnings.push("Sin palabras clave");
    }else if(a.omittedKeywords.some(v=>!v.lang))warnings.push("Se omiten descriptores sin idioma confirmado; revisa su idioma en Editar.");

    if([a.title,a.abstract,...a.authors,...a.titleVariants.map(x=>x.text),...a.abstractVariants.map(x=>x.text)].some(x=>/\uFFFD|&(?:amp|lt|gt|quot|#\w+);/.test(x)))warnings.push("Posibles caracteres dañados o entidades sin resolver");
    if(options.withCitations&&!a.references.length&&a.referencesStatus!=="reviewed")warnings.push("No se detectaron referencias; revisa la bibliografía pública o indícalas en Editar.");
    if(options.withCitations&&a.references.some(x=>x.includes(";")))warnings.push("Hay puntos y coma dentro de referencias. El importador NEXO podría interpretarlos como separadores.");
    if(options.sectionNote&&!options.withCitations&&!a.section)warnings.push("Sin sección editorial identificada.");
    if(a.extractionWarning)warnings.push(a.extractionWarning);
    return {required,warnings};
  }
  function validateSelection(records,options={}){
    const seenDoi=new Map(),seenUrl=new Map();
    return records.map((raw,i)=>{
      const a=R.localized(raw),v=validate(raw,options);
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
