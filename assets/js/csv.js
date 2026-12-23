/* CSV editorial y CSV NEXO: una fila por artículo seleccionado. */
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
  // Perfil 04A/06A validado por Alexy en NEXO. Las aliases se conservan hasta
  // que exista una especificación oficial. No exporta citas ni promete asignar la clase.
  const nexoHeaders="anyo volumen numero orden revista issn seccion tipo clase titulo idioma idioma_titulo autores resumen palabrasclave idioma_palabrasclave doi url pagina_inicial pagina_final paginaIni paginaFin paginaini paginafin pagina_ini pagina_fin paginaInicio pagina_inicio pagIni pagFin pagini pagfin paginas paginacion idioma_resumen idiomaResumen idiomaresumen resumenIdioma resumen_idioma resumenidioma idiomaResumenes idioma_resumenes resumenes_idioma idioma_resumen_1 resumen_es resumenes idioma_resumen1 descriptores palabras_clave keywords enlace_es enlaces_es url_es texto_completo_es textocompleto_es enlace_texto_completo_es url_texto_completo_es urltextocompleto urltexto enlace1 url1 idioma_enlace1 idioma_url1 enlaces".split(" ");
  const summaryLangFields=["idioma_resumen","idiomaResumen","idiomaresumen","resumenIdioma","resumen_idioma","resumenidioma","idiomaResumenes","idioma_resumenes","resumenes_idioma","idioma_resumen_1","idioma_resumen1"];
  const linkPrefixes=["enlace","enlaces","url","texto_completo","textocompleto","enlace_texto_completo","url_texto_completo"];
  function nexoAuthor(name){
    // OJS puede publicar "Apellido(s), Nombre(s)" en sus metadatos.
    const parts=name.split(",");
    return parts.length===2&&parts.every(x=>x.trim())?parts[1].trim()+" "+parts[0].trim():name;
  }
  function nexoTitle(a){
    const english=R.baseLang(a.language)!=="en"?R.matching(a.titleVariants,"en")[0]?.text:"";
    const subtitle=a.subtitle||english;
    // NEXO separa el subtítulo en el primer ':'. Si ya hay uno publicado,
    // se conserva, sin reemplazarlo por una traducción.
    return a.title&&subtitle&&!a.title.includes(":")&&!a.title.toLowerCase().includes(subtitle.toLowerCase())?a.title+": "+subtitle:a.title;
  }
  function nexoRows(records){
    const columns=[...nexoHeaders];
    const result=records.map((raw,index)=>{
      const a=R.localized(raw),l=R.baseLang(a.language),al=R.baseLang(a.abstractLanguage);
      const idioma=R.languageCode(l,"iso2")||R.languageCode(l),resLang=R.languageCode(al),keywordLang=a.keywords.length?idioma:"";
      const fullPages=[a.firstPage,a.lastPage].filter(Boolean).join("-");
      const clase=["article","research","review"].includes(a.type)?"ARTICULO":a.type==="editorial"?"EDITORIAL":"";
      const o={anyo:a.year,volumen:a.volume,numero:a.issue,orden:String(index+1),revista:a.journal,issn:JSON.stringify(a.issn),seccion:a.section,
        tipo:R.categories[a.type]||"",clase,titulo:nexoTitle(a),idioma,idioma_titulo:R.languageCode(a.titleLanguage,"iso2")||R.languageCode(a.titleLanguage),
        autores:a.authors.map(nexoAuthor).join("; "),resumen:a.abstract,palabrasclave:a.keywords.join("; "),idioma_palabrasclave:keywordLang,doi:a.doi,url:a.url,
        paginas:fullPages,paginacion:fullPages,resumenes:a.abstract,urltextocompleto:a.url,urltexto:a.url,enlace1:a.url,url1:a.url,idioma_enlace1:a.url?idioma:"",idioma_url1:a.url?idioma:"",enlaces:a.url&&idioma?idioma+"|"+a.url:""};
      for(const k of ["pagina_inicial","paginaIni","paginaini","pagina_ini","paginaInicio","pagina_inicio","pagIni","pagini"])o[k]=a.firstPage;
      for(const k of ["pagina_final","paginaFin","paginafin","pagina_fin","pagFin","pagfin"])o[k]=a.lastPage;
      for(const k of summaryLangFields)o[k]=a.abstract?resLang:"";
      for(const k of ["descriptores","palabras_clave","keywords"])o[k]=o.palabrasclave;
      const set=(k,v)=>{if(!columns.includes(k))columns.push(k);o[k]=v;};
      if(a.abstract&&/^[a-z]{2,3}$/.test(al))set("resumen_"+al,a.abstract);
      if(a.url&&/^[a-z]{2,3}$/.test(l))for(const pre of linkPrefixes)set(pre+"_"+l,a.url);
      return o;
    });
    return {headers:columns,rows:result.map(o=>columns.map(k=>o[k]??""))};
  }
  function serializeNexo(records){
    const {headers,rows}=nexoRows(records);
    // UTF-8 sin BOM, tabulador, CRLF, comillas mínimas como en el fichero 04A.
    const field=v=>{let s=String(v??"").replace(/[\t\r\n]+/g," ");if(/^[\s\u200B\uFEFF]*[=+@-]/u.test(s))s="'"+s;return s.includes('"')?'"'+s.replace(/"/g,'""')+'"':s;};
    return [headers,...rows].map(row=>row.map(field).join("\t")).join("\r\n")+"\r\n";
  }
  function serialize(records,{tabulated=false,pagination}={}){
    if(tabulated)return serializeNexo(records);
    const delimiter=";",bom="\uFEFF";
    const field=value=>{
      let s=String(value??"");
      // Protección contra fórmulas de hojas de cálculo; se aplica también al formato de prueba.
      if(/^[\s\u200B\uFEFF]*[=+@\-]/u.test(s)||/^[\t\r\n]/.test(s))s="'"+s;
      return '"'+s.replace(/"/g,'""')+'"';
    };
    return bom+[headers,...rows(records,{tabulated,pagination})].map(row=>row.map(field).join(delimiter)).join("\r\n")+"\r\n";
  }
  function fileName(a,count,fallback="",tabulated=false){
    return R.fileName(a,count,fallback).replace(/^RIS_/,"CSV_").replace(/\.ris$/,tabulated?"_NEXO.csv":"_completo.csv");
  }
  const api={headers,rows,serialize,fileName,nexoHeaders,nexoRows,serializeNexo};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;else window.RISCSV=api;
})();
