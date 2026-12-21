(() => {
  function validate(a) {
    const required=[], warnings=[];
    if(!a.title)required.push("Falta el título");
    if(!a.authors.length)required.push("Faltan autores");
    if(!/^\d{4}$/.test(a.year))required.push("Año ausente o inválido");
    if(!a.url)required.push("Falta la URL");
    if(!a.journal)warnings.push("Falta la revista");
    if(!a.doi)warnings.push("Sin DOI (opcional)");
    else if(!/^10\.\d{4,}\/\S+$/i.test(a.doi))warnings.push("Formato DOI dudoso");
    if(!a.volume)warnings.push("Sin volumen");
    if(!a.issn.length)warnings.push("Sin ISSN");
    if(a.extractionWarning)warnings.push(a.extractionWarning);
    return {required,warnings};
  }
  window.RISValidator={validate};
})();
