(() => {
  "use strict";
  const M=window.RISMetadata;
  async function get(url) {
    try {
      const r=await fetch(url,{credentials:"omit",signal:AbortSignal.timeout(18000),referrerPolicy:"no-referrer"});
      if(!r.ok)throw Error("HTTP "+r.status);
      const text=await r.text();if(text.length>2_000_000)throw Error("Respuesta demasiado grande");
      return {text,url:r.url||url};
    } catch (directError) {
      const worker=window.RIS_CONFIG.workerUrl.trim().replace(/\/$/,"");
      if(!worker)throw Error("No se pudo acceder directamente a la revista. Configura el Worker en assets/js/config.js (consulta README.md).");
      const endpoint=new URL(worker+"/fetch");endpoint.searchParams.set("url",url);
      let r;try{r=await fetch(endpoint,{credentials:"omit",signal:AbortSignal.timeout(25000)});}catch(_){throw Error("No se pudo conectar con el Worker. Comprueba su URL y configuración.");}
      const data=await r.json();if(!r.ok||!data.ok)throw Error(data.error||"Error HTTP "+r.status);
      return {text:data.text,url:data.url||url};
    }
  }
  function oaiEndpoint(issue) {
    const info=M.route(issue),u=new URL(issue);
    if(!info)return "";
    if(info.query){
      u.searchParams.set("page","oai");u.searchParams.delete("op");u.searchParams.delete("path[]");
    }else{u.pathname=info.prefix+"/oai";u.search="";}
    return u.href;
  }
  async function probe(issue) {
    try{
      const endpoint=oaiEndpoint(issue),u=new URL(endpoint);u.searchParams.set("verb","Identify");
      const d=M.oaiDocument((await get(u.href)).text);
      const identify=d?.getElementsByTagNameNS("*","Identify")[0];
      if(!identify)return {available:false};
      const sample=identify.getElementsByTagNameNS("*","sampleIdentifier")[0]?.textContent?.trim()||"";
      const prefix=sample.match(/^(oai:[^:]+:article\/)\d+$/)?.[1]||"";
      return {available:true,endpoint,prefix};
    }catch(_){return {available:false};}
  }
  async function analyze(url,progress=()=>{}) {
    const requested=M.route(url);
    if(!requested||requested.kind!=="issue")throw Error("Introduce la URL pública de un número OJS: /issue/view/ID.");
    const page=await get(requested.url);
    const issue=M.issueInfo(page.text,page.url);
    if(!issue.links.length)throw Error("No se detectaron enlaces de artículos en este número. Revisa la dirección o la plantilla de la revista.");
    const max=window.RIS_CONFIG.maxArticles||250;
    const links=issue.links.slice(0,max);
    const oai=await probe(page.url),articles=[];let failures=0,enriched=0;
    for(let i=0;i<links.length;i++){
      const link=links[i];progress(i,links.length);
      let a;
      try{a=M.parseArticle((await get(link.url)).text,link,issue);}
      catch(e){failures++;a=M.parseArticle("",link,issue);a.extractionWarning=e.message;}
      if(oai.prefix&&/^\d+$/.test(link.id)){
        try{
          const u=new URL(oai.endpoint);u.searchParams.set("verb","GetRecord");u.searchParams.set("identifier",oai.prefix+link.id);u.searchParams.set("metadataPrefix","oai_dc");
          if(M.enrichOai(a,(await get(u.href)).text,window.RIS_CONFIG.preferredLanguage||"es"))enriched++;
        }catch(_){}
      }
      articles.push(a);progress(i+1,links.length);
    }
    return {issue,articles,oai,failures,enriched,truncated:issue.links.length>max};
  }
  window.OJSParser={analyze,oaiEndpoint};
})();
