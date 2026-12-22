/* Normalización y serialización RIS (UTF-8, CRLF). Sin dependencias externas. */
(() => {
  "use strict";
  const text = value => {
    let s=String(value??"");
    // Los metadatos OJS pueden llegar con entidades HTML codificadas varias veces.
    // Decodificar entidades aisladas en un elemento inerte; nunca interpretar HTML arbitrario.
    for(let i=0;i<3;i++){
      const next=s.replace(/&(?:#[0-9]{1,7}|#x[0-9a-f]{1,6}|[a-z][a-z0-9]{1,31});/gi,entity=>{
        if(typeof document!=="undefined"){
          const t=document.createElement("textarea");t.innerHTML=entity;return t.value;
        }
        if(/^&#/i.test(entity)){
          const n=/^&#x/i.test(entity)?parseInt(entity.slice(3,-1),16):parseInt(entity.slice(2,-1),10);
          return n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):"\uFFFD";
        }
        return ({amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" "})[entity.slice(1,-1)]??entity;
      });
      if(next===s)break;s=next;
    }
    return s.replace(/<\/?(?:p|br|div|span|strong|b|i|em|u|sup|sub|ul|ol|li|h[1-6])\b[^>]*>/gi," ")
      .replace(/[\u0000-\u001f\u007f-\u009f\u200b\uFEFF]/g," ").replace(/\s+/gu," ").trim().normalize("NFC");
  };
  const unique = xs => [...new Set((xs||[]).map(text).filter(Boolean))];
  const lang = s => {
    const l=text(s).toLowerCase().replace(/_/g,"-");
    const map={spa:"es",esp:"es",spanish:"es",español:"es",eng:"en",english:"en",por:"pt",portuguese:"pt",português:"pt",fra:"fr",fre:"fr",french:"fr"};
    return map[l]||l;
  };
  const baseLang=s=>lang(s).split("-")[0];
  const doi=s=>text(s).replace(/^(?:doi\s*:\s*|https?:\/\/(?:dx\.)?doi\.org\/)/i,"");
  const author=s=>text(s).replace(/\s*,\s*/g,", ");
  const categories={"research":"Investigación","review":"Revisión","editorial":"Editorial","other":"Otro","unknown":"Sin clasificar"};
  function detectType(...values){
    for(const value of values){
      const s=text(value).toLowerCase().normalize("NFD").replace(/\p{M}/gu,"");
      if(/\b(editorial|editorials|editoriales)\b/.test(s))return "editorial";
      if(/\b(review article|review articles|articulos? de revision|revisao|resenas?)\b/.test(s))return "review";
      if(/\b(research articles?|articulos? (?:de investigacion|originales?)|original articles?|artigos? (?:de pesquisa|originais?))\b/.test(s))return "research";
      if(/\b(carta al editor|letter to the editor|book review|correccion|erratum|obituario)\b/.test(s))return "other";
    }return "unknown";
  }
  function variants(xs){
    const m=new Map();
    for(const v of xs||[]){
      const t=text(v.text),l=lang(v.lang);if(!t)continue;
      const entries=m.get(t)||[];
      if(l){
        const same=entries.find(x=>baseLang(x.lang)===baseLang(l)&&x.lang);
        if(!same)m.set(t,[...entries.filter(x=>x.lang),{text:t,lang:l}]);
        else if(!same.lang.includes("-")&&l.includes("-"))m.set(t,entries.map(x=>x===same?{text:t,lang:l}:x));
      }else if(!entries.length)m.set(t,[{text:t,lang:""}]);
    }
    return [...m.values()].flat();
  }
  function normalize(a){
    const out={...a};
    for(const key of ["title","year","journal","volume","issue","firstPage","lastPage","url","abstract","section","extractionWarning"])out[key]=text(a[key]);
    out.doi=doi(a.doi);out.language=lang(a.language);
    out.authors=unique((a.authors||[]).map(author));out.issn=unique(a.issn);out.keywords=unique(a.keywords);
    out.titleVariants=variants([{text:out.title,lang:out.language},...(a.titleVariants||[])]);
    out.abstractVariants=variants([{text:out.abstract,lang:out.language},...(a.abstractVariants||[])]);
    out.type=Object.hasOwn(categories,a.type)?a.type:detectType(out.section);
    if(out.firstPage && !out.lastPage){
      const p=out.firstPage.match(/^([Ee]?\d+)\s*[-–—]\s*([Ee]?\d+)$/);
      if(p){out.firstPage=p[1];out.lastPage=p[2];}
    }
    return out;
  }
  function localized(a, preference="primary"){
    const n=normalize(a);if(preference==="primary")return n;
    const preferred=baseLang(preference);
    if(preferred===baseLang(n.language))return n;
    const t=n.titleVariants.find(x=>baseLang(x.lang)===preferred);
    // Si no existe traducción del título, conservar el idioma principal.
    if(!t)return n;
    const ab=n.abstractVariants.find(x=>baseLang(x.lang)===preferred);
    // No etiquetar un resumen del idioma original como si estuviese traducido.
    return {...n,title:t.text,language:t.lang,abstract:ab?.text||""};
  }
  function serialize(records,{language="primary",alternatives=true}={}){
    return records.map(raw=>{
      const a=localized(raw,language),lines=[];
      const add=(tag,value)=>{const v=text(value);if(v)lines.push(tag+"  - "+v);};
      add("TY","JOUR");add("TI",a.title);a.authors.forEach(x=>add("AU",x));
      add("T2",a.journal);add("PY",a.year);add("VL",a.volume);add("IS",a.issue);
      add("SP",a.firstPage);add("EP",a.lastPage);a.issn.forEach(x=>add("SN",x));
      add("DO",a.doi);add("UR",a.url);add("LA",a.language);add("AB",a.abstract);
      a.keywords.forEach(x=>add("KW",x));
      // RIS no normaliza campos multilingües repetidos: usar notas opcionales.
      if(alternatives){
        const seen=new Set([a.title,a.abstract].filter(Boolean));
        for(const [label,arr] of [["Título alternativo",a.titleVariants],["Resumen alternativo",a.abstractVariants]]){
          for(const v of arr)if(!seen.has(v.text)){add("N1",label+(v.lang?" ["+v.lang+"]":"")+": "+v.text);seen.add(v.text);}
        }
      }
      lines.push("ER  - ");return lines.join("\r\n");
    }).join("\r\n\r\n")+(records.length?"\r\n":"");
  }
  function fileName(a, count, fallback=""){
    const parts=[a?.journal||fallback||"revista",a?.year,a?.volume?"vol-"+a.volume:"",a?.issue?"num-"+a.issue:"",count===1?"1-registro":count+"-registros"];
    if(count===1 && a?.title)parts.push(a.title.slice(0,45));
    return ("RIS_"+parts.filter(Boolean).join("_")).normalize("NFD").replace(/\p{M}/gu,"").replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/-+/g,"-").slice(0,145).replace(/[-_]+$/,"")+".ris";
  }
  const api={text,unique,lang,baseLang,doi,author,variants,normalize,localized,serialize,fileName,detectType,categories};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;else window.RISExport=api;
})();
