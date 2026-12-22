/* CSV editorial y CSV tabulado experimental. 1 fila por artículo seleccionado. */
(() => {
  "use strict";
  const R=typeof module!=="undefined"&&module.exports?require("./ris.js"):window.RISExport;
  const P=typeof module!=="undefined"&&module.exports?require("./pagination.js"):window.RISPagination;
  const headers=["Orden","Revista","ISSN","Año","Volumen","Número","Sección editorial","Clase documental","Tipo de publicación","Título","Idioma del título","Subtítulo publicado","Título en inglés","Autores","Idioma del artículo","Idioma ISO 639-2","Resumen","Idioma del resumen","Descriptores","Idioma de los descriptores","Página inicial","Página final","Paginación detectada","DOI","URL del artículo","Número de referencias","Referencias bibliográficas","Estado de referencias","Títulos por idioma (JSON)","Resúmenes por idioma (JSON)","Descriptores por idioma (JSON)"];
  function rows(records,{tabulated=false,pagination=P.analyze(records)}={}){
    // En el CSV editorial los valores repetibles quedan en una sola celda con saltos.
    // La variante tabulada mantiene una fila física por artículo mediante listas JSON inequívocas.
    const list=values=>tabulated?JSON.stringify(values):values.join("\n");
    return records.map((raw,index)=>{
      const a=R.localized(raw),english=R.matching(a.titleVariants,"en")[0]?.text||"";
      return [
        index+1,a.journal,list(a.issn),a.year,a.volume,a.issue,a.section,R.classLabel(a.type),R.categories[a.type]||"",
        a.title,a.titleLanguage,a.subtitle,english,list(a.authors),a.language,R.languageCode(a.language),
        a.abstract,a.abstractLanguage,list(a.keywords),a.keywords.length?R.baseLang(a.language):"",
        a.firstPage,a.lastPage,pagination.items[index]?.type||"",a.doi,a.url,a.references.length,list(a.references),
        ({found:"Detectadas",reviewed:"Sin referencias (confirmado)",unknown:"No detectadas"})[a.referencesStatus],
        JSON.stringify(a.titleVariants),JSON.stringify(a.abstractVariants),JSON.stringify(a.keywordVariants)
      ];
    });
  }
  function serialize(records,{tabulated=false,pagination}={}){
    const delimiter=tabulated?"\t":";",bom=tabulated?"":"\uFEFF";
    const field=value=>{
      let s=String(value??"");
      // Protección contra fórmulas de hojas de cálculo; se aplica también al formato de prueba.
      if(/^[\s\u200B\uFEFF]*[=+@\-]/u.test(s)||/^[\t\r\n]/.test(s))s="'"+s;
      return '"'+s.replace(/"/g,'""')+'"';
    };
    return bom+[headers,...rows(records,{tabulated,pagination})].map(row=>row.map(field).join(delimiter)).join("\r\n")+"\r\n";
  }
  function fileName(a,count,fallback="",tabulated=false){
    return R.fileName(a,count,fallback).replace(/^RIS_/,"CSV_").replace(/\.ris$/,tabulated?"_tabulado_prueba_NEXO.csv":"_completo.csv");
  }
  const api={headers,rows,serialize,fileName};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;else window.RISCSV=api;
})();
