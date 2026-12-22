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
    const map={spa:"es",esp:"es",spanish:"es",español:"es",eng:"en",english:"en",por:"pt",portuguese:"pt",português:"pt",fra:"fr",fre:"fr",french:"fr",francés:"fr",inglés:"en",portugués:"pt",cat:"ca",catalan:"ca",catalán:"ca",glg:"gl",galician:"gl",gallego:"gl",eus:"eu",baq:"eu",basque:"eu",ita:"it",italian:"it",italiano:"it",deu:"de",ger:"de",german:"de",alemán:"de",zho:"zh",chi:"zh",jpn:"ja",rus:"ru",ara:"ar",nld:"nl",dut:"nl",kor:"ko",tur:"tr",pol:"pl",ron:"ro",rum:"ro",ell:"el",gre:"el",ukr:"uk",swe:"sv",dan:"da",fin:"fi",nor:"no",hin:"hi",ind:"id"};
    return map[l]||l;
  };
  const baseLang=s=>lang(s).split("-")[0];
  const languages={es:["SPA","Español"],en:["ENG","Inglés"],pt:["POR","Portugués"],fr:["FRA","Francés"],ca:["CAT","Catalán"],gl:["GLG","Gallego"],eu:["EUS","Euskera"],it:["ITA","Italiano"],de:["DEU","Alemán"],zh:["ZHO","Chino"],ja:["JPN","Japonés"],ru:["RUS","Ruso"],ar:["ARA","Árabe"],nl:["NLD","Neerlandés"],ko:["KOR","Coreano"],tr:["TUR","Turco"],pl:["POL","Polaco"],ro:["RON","Rumano"],el:["ELL","Griego"],uk:["UKR","Ucraniano"],sv:["SWE","Sueco"],da:["DAN","Danés"],fi:["FIN","Finés"],no:["NOR","Noruego"],hi:["HIN","Hindi"],id:["IND","Indonesio"]};
  function languageCode(value,format="iso3"){
    const l=baseLang(value);
    if(!/^[a-z]{2,3}$/.test(l)||["und","mul","zxx","xx","zz"].includes(l))return "";
    if(format==="iso2")return l.length===2?l:"";
    if(format==="name")return languages[l]?.[1]||"";
    return languages[l]?.[0]||(l.length===3?l.toUpperCase():"");
  }
  const doi=s=>text(s).replace(/^(?:doi\s*:\s*|https?:\/\/(?:dx\.)?doi\.org\/)/i,"");
  const author=s=>text(s).replace(/\s*,\s*/g,", ");
  const categories={"article":"Artículo","research":"Investigación","review":"Revisión","editorial":"Editorial","other":"Otro","unknown":"Sin clasificar"};
  function detectType(...values){
    for(const value of values){
      const s=text(value).toLowerCase().normalize("NFD").replace(/\p{M}/gu,"");
      if(/\b(editorial|editorials|editoriales)\b/.test(s))return "editorial";
      if(/\b(review article|review articles|articulos? de revision|revisao|resenas?)\b/.test(s))return "review";
      if(/\b(research articles?|articulos? (?:de investigacion|originales?)|original articles?|artigos? (?:de pesquisa|originais?))\b/.test(s))return "research";
      if(/\b(carta al editor|letter to the editor|book review|correccion|erratum|obituario)\b/.test(s))return "other";
      if(/^(?:articulo|article|journal article|info:eu-repo\/semantics\/article|http:\/\/purl\.org\/coar\/resource_type\/c_6501)$/.test(s))return "article";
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
  // Los valores con idioma declarado prevalecen sobre un valor HTML sin idioma.
  const matching=(xs,l)=>variants(xs).filter(v=>v.lang&&baseLang(v.lang)===baseLang(l));
  const classLabel=type=>({article:"Artículo",research:"Artículo",review:"Artículo",editorial:"Editorial"})[type]||"";
  function normalize(a){
    const out={...a};
    for(const key of ["title","year","journal","volume","issue","firstPage","lastPage","url","abstract","section","subtitle","extractionWarning"])out[key]=text(a[key]);
    out.doi=doi(a.doi);out.language=lang(a.language);out.titleLanguage=lang(a.titleLanguage??a.language);out.abstractLanguage=lang(a.abstractLanguage);
    out.authors=unique((a.authors||[]).map(author));out.issn=unique(a.issn);
    out.titleVariants=variants([{text:out.title,lang:out.titleLanguage},...(a.titleVariants||[])]);
    out.abstractVariants=variants([{text:out.abstract,lang:out.abstractLanguage},...(a.abstractVariants||[])]);
    out.keywordVariants=variants(a.keywordVariants??(a.keywords||[]).map(t=>({text:t,lang:""})));
    out.keywords=unique(out.keywordVariants.map(v=>v.text));
    out.references=(a.references||[]).map(text).filter(Boolean);
    out.referencesStatus=out.references.length?"found":a.referencesStatus==="reviewed"?"reviewed":"unknown";
    out.type=Object.hasOwn(categories,a.type)?a.type:detectType(out.section);
    if(out.firstPage && !out.lastPage){
      const p=out.firstPage.match(/^([Ee]?\d+)\s*[-–—]\s*([Ee]?\d+)$/);
      if(p){out.firstPage=p[1];out.lastPage=p[2];}
    }
    return out;
  }
  // Exportación NEXO: LA se refiere al artículo real, no al idioma de la interfaz
  // ni al de una traducción. Solo AB/KW con idioma coincidente se exportan como campos principales.
  function localized(raw){
    const n=normalize(raw),l=n.language;
    const title=matching(n.titleVariants,l)[0],ab=matching(n.abstractVariants,l)[0];
    return {...n,title:title?.text||n.title,titleLanguage:title?.lang||n.titleLanguage,
      abstract:ab?.text||"",abstractLanguage:ab?.lang||"",
      keywords:unique(matching(n.keywordVariants,l).map(x=>x.text)),
      omittedAbstracts:n.abstractVariants.filter(v=>!v.lang||baseLang(v.lang)!==baseLang(l)),
      omittedKeywords:n.keywordVariants.filter(v=>!v.lang||baseLang(v.lang)!==baseLang(l))};
  }
  function serialize(records,{languageFormat="iso3",alternatives=false,workType=true,withCitations=false,bilingualTitle=false}={}){
    return records.map(raw=>{
      const a=localized(raw),lines=[];
      const add=(tag,value)=>{const v=text(value);if(v)lines.push(tag+"  - "+v);};
      add("TY","JOUR");
      // M3 es una etiqueta RIS de tipo de trabajo. El mapeo de la clase en NEXO debe probarse.
      if(workType)add("M3",classLabel(a.type));
      let title=a.title;
      if(bilingualTitle){
        const en=matching(a.titleVariants,"en")[0]?.text;
        const sub=a.subtitle||(baseLang(a.language)!=="en"?en:"");
        if(sub&&title&&!title.toLowerCase().includes(sub.toLowerCase()))title+=": "+sub;
      }
      add("TI",title);a.authors.forEach(x=>add("AU",x));
      add("T2",a.journal);add("PY",a.year);add("VL",a.volume);add("IS",a.issue);
      // SE conserva el nombre original de la sección en ambos formatos. Su mapeo en NEXO requiere prueba.
      add("SE",a.section);
      add("SP",a.firstPage);add("EP",a.lastPage);a.issn.forEach(x=>add("SN",x));
      add("DO",a.doi);add("UR",a.url);add("LA",languageCode(a.language,languageFormat));add("AB",a.abstract);
      a.keywords.forEach(x=>add("KW",x));
      // N1 conserva variantes como notas, no como descriptores o resúmenes nativos de NEXO.
      if(alternatives&&!withCitations){
        for(const [label,arr,used] of [["Título alternativo",a.titleVariants,[a.title]],["Resumen alternativo",a.abstractVariants,[a.abstract]],["Descriptor alternativo",a.keywordVariants,a.keywords]]){
          const seen=new Set(used.filter(Boolean));
          for(const v of arr)if(!seen.has(v.text)){add("N1",label+(v.lang?" ["+(languageCode(v.lang)||v.lang)+"]":" [idioma sin confirmar]")+": "+v.text);seen.add(v.text);}
        }
      }
      // El bloque de citas usa exactamente la variante N1 validada por Alexy.
      // No se mezclan otras notas N1 con las referencias.
      if(withCitations&&a.references.length){
        // Evitar que una referencia que empiece por una etiqueta RIS se interprete como un campo nuevo.
        const refs=a.references.map(r=>/^[A-Z0-9]{2}\s+-/.test(r)?" "+r:r);
        refs.forEach((ref,i)=>lines.push((i===0?"N1  - References: ":"")+ref+(i<refs.length-1?"; ":"")));
      }
      lines.push("ER  - ");return lines.join("\r\n");
    }).join("\r\n\r\n")+(records.length?"\r\n":"");
  }
  function fileName(a, count, fallback="",withCitations=false){
    const parts=[a?.journal||fallback||"revista",a?.year,a?.volume?"vol-"+a.volume:"",a?.issue?"num-"+a.issue:"",count===1?"1-registro":count+"-registros"];
    if(count===1 && a?.title)parts.push(a.title.slice(0,45));
    return ("RIS_"+parts.filter(Boolean).join("_")).normalize("NFD").replace(/\p{M}/gu,"").replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/-+/g,"-").slice(0,withCitations?135:145).replace(/[-_]+$/,"")+(withCitations?"_con-citas":"")+".ris";
  }
  function sectionGroups(records){
    const groups=new Map();
    for(const a of records){
      const name=text(a.section), key=name?name.normalize("NFC").toLocaleLowerCase("es"):"";
      if(!groups.has(key))groups.set(key,{key,label:name||"Sin sección identificada",articles:[]});
      groups.get(key).articles.push(a);
    }
    return [...groups.values()];
  }
  function linkCsv(records){
    const field=v=>{let s=text(v);if(/^[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
    const header=["Sección editorial","Título","DOI","URL del artículo","Referencias detectadas"];
    return "\uFEFF"+[header,...records.map(raw=>{const a=normalize(raw);return [a.section,a.title,a.doi,a.url,a.references.length];})]
      .map(r=>r.map(field).join(";")).join("\r\n")+"\r\n";
  }
  const api={sectionGroups,linkCsv,text,unique,lang,baseLang,languageCode,matching,classLabel,doi,author,variants,normalize,localized,serialize,fileName,detectType,categories};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;else window.RISExport=api;
})();
