// RESUME GENERATE By Jabes — acceso público, sin lista de dominios.
// Desplegar en Cloudflare Workers con RIS_RATE_LIMITER y global_fetch_strictly_public.
const APP_ORIGIN = "https://alexy1581.github.io";
const MAX_BYTES = 2_000_000;
const HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "Access-Control-Allow-Origin": APP_ORIGIN,
  "Vary": "Origin",
  "X-Content-Type-Options": "nosniff"
};
const answer = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...HEADERS, ...extra } });

function validate(raw, selfHost) {
  const u = new URL(raw);
  const host = u.hostname.toLowerCase();
  if (u.protocol !== "https:" || u.username || u.password || u.port) {
    throw Error("Introduce una URL HTTPS pública, sin credenciales ni puertos personalizados.");
  }
  // Rechazar IP literales, hosts locales, destinos reservados y el propio servicio.
  if (!/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(host) || !/[a-z]{2,}$/i.test(host) ||
      /\.(local|localhost|internal|test|invalid|example|onion|workers\.dev)$/.test(host) ||
      host === selfHost || host === new URL(APP_ORIGIN).hostname) {
    throw Error("El destino debe ser un dominio público de una revista científica.");
  }
  u.hash = "";
  if (u.href.length > 4000 || /%(?:2f|5c|00|3f|23|25)/i.test(u.pathname)) {
    throw Error("Ruta OJS no admitida.");
  }
  const route = u.pathname.match(/^(.*)\/(issue|article)\/view\/([^/]+)\/?$/i);
  const oaiPath = u.pathname.match(/^(.*)\/oai\/?$/i);
  const page = u.searchParams.get("page"), op = u.searchParams.get("op");
  const queryRoute = ["issue", "article"].includes(page) && op === "view" &&
    u.searchParams.getAll("path[]").length === 1 && !!u.searchParams.get("path[]");
  const queryOai = page === "oai";
  if (!(route || oaiPath || queryRoute || queryOai)) {
    throw Error("Solo se admiten páginas de número, artículo y OAI-PMH de OJS.");
  }
  const keys = [...u.searchParams.keys()];
  const isOai = !!oaiPath || queryOai;
  const allowed = isOai ? ["journal","page","verb","identifier","metadataPrefix"]
    : queryRoute ? ["journal","page","op","path[]"] : [];
  if (keys.some(k => !allowed.includes(k)) || keys.some(k => u.searchParams.getAll(k).length > 1)) {
    throw Error("Parámetros OJS no admitidos.");
  }
  if (isOai) {
    const verb = u.searchParams.get("verb");
    if (!["Identify","GetRecord"].includes(verb)) throw Error("Operación OAI-PMH no admitida.");
    if (verb === "GetRecord" && (!u.searchParams.get("identifier") ||
        u.searchParams.get("identifier").length > 300 || u.searchParams.get("metadataPrefix") !== "oai_dc")) {
      throw Error("Registro OAI no válido.");
    }
    if (verb === "Identify" && (u.searchParams.has("identifier") || u.searchParams.has("metadataPrefix"))) {
      throw Error("Parámetros Identify no admitidos.");
    }
  }
  return { u, kind: isOai ? "oai" : route ? route[2].toLowerCase() : page,
    prefix: route ? route[1] : u.pathname, query: queryRoute || queryOai };
}
async function readLimited(response) {
  if (Number(response.headers.get("content-length") || 0) > MAX_BYTES) throw Error("Respuesta superior a 2 MB.");
  const reader = response.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder(); let size = 0, text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) throw Error("Respuesta superior a 2 MB.");
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  } finally { await reader.cancel().catch(() => {}); }
}
const esc = value => String(value || "").replace(/[&<>"']/g, c => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[c]));
const clean = value => String(value || "").replace(/\s+/g, " ").trim();
const META = new Set([
  "citation_title","citation_author","citation_publication_date","citation_date",
  "citation_doi","citation_abstract","citation_language","citation_journal_title",
  "citation_volume","citation_issue","citation_firstpage","citation_lastpage","citation_issn",
  "citation_keywords","dc.title","dc.creator","dc.date","dc.identifier.doi","dc.description",
  "dc.language","dc.subject","og:title","og:site_name","og:locale","article:published_time",
  "prism.publicationname","prism.issn","prism.eissn","keywords","dc.type","citation_article_type","citation_section"
]);

// En lugar de reenviar las páginas completas, conservar únicamente metadatos y enlaces OJS.
async function projectHTML(html, source, selfHost) {
  const metas = [], links = new Map(), headings = [];
  let language = "", docTitle = "", abstract = "", ojsEvidence = false;
  let articleSection="", subtitle="", refText="", refDepth=0, refStructured=false, skipRef=0;
  const sectionStack=[];let legacyHeading="",legacyDepth=0;
  function readText(store, max = 10000) {
    let active = false, value = "";
    return {
      element(el) {
        active = true; value = "";
        el.onEndTag(() => { if (active) store(clean(value)); active = false; });
      },
      text(chunk) { if (active && value.length < max) value += chunk.text.slice(0, max - value.length); }
    };
  }
  const rewriter = new HTMLRewriter()
    .on("html",{element(el){language=(el.getAttribute("lang")||"").slice(0,30);}})
    .on("meta", {element(el) {
      const name=(el.getAttribute("name")||el.getAttribute("property")||"").toLowerCase();
      const value=el.getAttribute("content")||"";
      if(name==="generator" && /open journal systems|\bojs\b/i.test(value)) ojsEvidence=true;
      if(META.has(name) && value && metas.length<300){
        metas.push({name,value:value.slice(0,12000),lang:(el.getAttribute("xml:lang")||el.getAttribute("lang")||"").slice(0,40)});
        if(name.startsWith("citation_"))ojsEvidence=true;
      }
    }})
    .on("title",readText(t=>{if(!docTitle)docTitle=t;},500))
    .on("h1",readText(t=>{if(t&&headings.length<3)headings.push(t);},500))
    .on(".item.abstract p, .article-abstract, section.abstract",readText(t=>{if(!abstract)abstract=t;},12000))
    .on(".obj_issue_toc, .obj_article_summary, .page_issue, .page_article", {element(){ojsEvidence=true;}});
  if(source.kind==="article"){
    rewriter
      .on(".item.section .value, .item.article-section .value, #articleSection .value, .article-section .value",
        readText(t=>{if(!articleSection)articleSection=t;},500))
      .on(".page_article .subtitle, .article-details .subtitle, .obj_article_details .subtitle, h2.subtitle",
        readText(t=>{if(!subtitle)subtitle=t;},1200));
    // Solo texto bibliográfico, nunca HTML remoto ni enlaces activos. Señalizar límites de párrafo/lista/BR.
    rewriter.on(".item.references, #articleCitations, #articleReferences, .article-references",{
      element(el){refDepth++;el.onEndTag(()=>{refDepth--;if(refDepth===0)refText+="\u001e";});},
      text(chunk){if(refDepth===1&&!skipRef)refText+=chunk.text;}
    });
    const boundary={element(el){if(refDepth){refStructured=true;refText+="\u001e";el.onEndTag(()=>{if(refDepth)refText+="\u001e";});}}};
    rewriter.on("p, li",boundary).on("br",{element(){if(refDepth){refStructured=true;refText+="\u001e";}}})
      .on("script,style",{element(el){if(refDepth){skipRef++;el.onEndTag(()=>{skipRef--;});}}});
  }
  if (source.kind === "issue") {
    let current = null, label = "", currentSection="";
    // Contenedores modernos, y encabezados/tabla tocArticle de OJS 2.
    rewriter.on(".section, .issue-section, .section-toc, .toc-section",{
      element(el){const group={name:""};sectionStack.push(group);el.onEndTag(()=>{const i=sectionStack.lastIndexOf(group);if(i>=0)sectionStack.splice(i,1);});}
    }).on(".section > h2, .section > h3, .section > h4, .issue-section > h2, .issue-section > h3, .section-toc > h2, .section-toc > h3, .toc-section > h2, .toc-section > h3, .section > .section-title, .section > .section_title, .section > header h2, .section > header h3",
      readText(t=>{if(sectionStack.length&&!sectionStack.at(-1).name)sectionStack.at(-1).name=t;},500))
      .on("#content h4, .issue-toc h4",readText(t=>{if(!sectionStack.length)legacyHeading=t;},500))
      .on("table.tocArticle, table.toc-article",{element(el){legacyDepth++;el.onEndTag(()=>{legacyDepth--;});}});
    rewriter.on("a[href]",{
      element(el){
        current = null; label = ""; currentSection="";
        const raw=el.getAttribute("href");
        if(!raw||links.size>=500)return;
        try{
          const u=new URL(raw,source.u);
          // Enlaces de galeradas: conservar la página del artículo, no el PDF.
          const m=u.pathname.match(/^(.*)\/article\/view\/([^/]+)(?:\/.*)?$/i);
          if(m){u.pathname=m[1]+"/article/view/"+m[2];u.search="";u.hash="";}
          else if(u.searchParams.get("page")==="article"&&u.searchParams.get("op")==="view"){
            const id=u.searchParams.getAll("path[]")[0];
            if(!id)return;
            const journal=u.searchParams.get("journal");
            u.search=""; if(journal)u.searchParams.set("journal",journal);
            u.searchParams.set("page","article");u.searchParams.set("op","view");u.searchParams.append("path[]",id);
          }
          const article=validate(u.href,selfHost);
          if(article.kind!=="article" || article.u.origin!==source.u.origin ||
             article.prefix!==source.prefix || article.query!==source.query ||
             (article.query && article.u.searchParams.get("journal")!==source.u.searchParams.get("journal")))return;
          current=article.u.href; currentSection=sectionStack.at(-1)?.name||(legacyDepth?legacyHeading:"");
          el.onEndTag(()=>{
            if(!current)return;
            const title=clean(label);
            const prev=links.get(current)||{title:"",section:""};
            links.set(current,{title:prev.title||(/^(pdf|html|epub|xml|doi)$/i.test(title)?"":title),
              section:prev.section||currentSection});
            current=null;
          });
        }catch(_){}
      },
      text(chunk){if(current&&label.length<500)label+=chunk.text.slice(0,500-label.length);}
    });
  }
  // Consumir la salida activa el analizador streaming. No se utiliza ni se devuelve esa salida.
  await rewriter.transform(new Response(html,{headers:{"content-type":"text/html; charset=utf-8"}})).arrayBuffer();
  if (!ojsEvidence && !links.size) throw Error("No se reconocieron metadatos ni enlaces OJS en la página.");
  if (source.kind==="issue" && !links.size) throw Error("No se encontraron artículos en el número OJS.");
  return '<!doctype html><html lang="'+esc(language)+'"><head><title>'+esc(docTitle)+'</title>'+
    metas.map(m=>'<meta name="'+esc(m.name)+'" content="'+esc(m.value)+'"'+(m.lang?' lang="'+esc(m.lang)+'"':'')+'>').join("")+
    (articleSection?'<meta name="ris_section" content="'+esc(articleSection)+'">':'')+
    (subtitle?'<meta name="ris_subtitle" content="'+esc(subtitle)+'">':'')+
    '</head><body><div class="page_'+source.kind+'">'+headings.map(t=>'<h1 class="page_title">'+esc(t)+'</h1>').join("")+
    (abstract?'<section class="abstract">'+esc(abstract)+'</section>':'')+
    (refText.trim()?'<div data-ris-references>'+refText.split(refStructured?/\u001e/:/\u001e|\r?\n/).map(clean)
      .filter(t=>t&&!/^(?:citas|referencias(?: bibliogr[aá]ficas)?|references|bibliography|bibliografia)$/i.test(t))
      .map(t=>'<p>'+esc(t)+'</p>').join("")+'</div>':'')+
    (source.kind==="issue"?'<div class="obj_issue_toc">'+[...links].map(([url,t])=>
      '<div class="obj_article_summary" data-ris-section="'+esc(t.section)+'"><h3 class="title"><a href="'+esc(url)+'">'+esc(t.title)+'</a></h3></div>').join("")+'</div>':'')+
    '</div></body></html>';
}

export default {
  async fetch(request, env = {}) {
    const url = new URL(request.url), selfHost=url.hostname;
    const rateLimitReady=typeof env.RIS_RATE_LIMITER?.limit==="function";
    if (request.method==="GET" && url.pathname==="/")
      return answer({ok:true,service:"RESUME GENERATE By Jabes",status:rateLimitReady?"ready":"configure_rate_limiter",mode:"public_ojs",version:"3.2.0",rateLimitReady});
    if (request.headers.get("Origin")!==APP_ORIGIN) return answer({ok:false,error:"Origen no autorizado."},403);
    if (request.method==="OPTIONS") return new Response(null,{status:204,headers:{...HEADERS,"Access-Control-Allow-Methods":"GET, OPTIONS","Access-Control-Allow-Headers":"Accept"}});
    if (request.method!=="GET"||url.pathname!=="/fetch") return answer({ok:false,error:"Ruta o método no permitido."},405);
    if (!rateLimitReady)return answer({ok:false,error:"El administrador debe activar la protección RIS_RATE_LIMITER."},503);
    let target;
    try { target=validate(url.searchParams.get("url")||"",selfHost); }
    catch(e){ return answer({ok:false,error:e.message},400); }
    try {
      // Cloudflare proporciona la IP de conexión; Origin por sí solo no autentica.
      const ip=request.headers.get("CF-Connecting-IP");
      if(!ip)return answer({ok:false,error:"No se pudo identificar la conexión."},403);
      const visitor=await env.RIS_RATE_LIMITER.limit({key:"visitor:"+ip});
      if(!visitor.success)return answer({ok:false,error:"Demasiadas consultas. Espera un minuto y vuelve a intentar."},429,{"Retry-After":"60"});
      async function limitHost(host) {
        const result=await env.RIS_RATE_LIMITER.limit({key:"host:"+host});
        return result.success;
      }
      const signal=AbortSignal.timeout(18000);
      let response;
      for(let n=0;n<4;n++){
        if(!await limitHost(target.u.hostname))return answer({ok:false,error:"La revista recibe demasiadas consultas. Espera un minuto."},429,{"Retry-After":"60"});
        response=await fetch(target.u.href,{redirect:"manual",signal,headers:{
          "Accept":target.kind==="oai"?"application/xml,text/xml":"text/html,application/xhtml+xml",
          "User-Agent":"RIS-GENERATE-By-Alexy/3.2 (academic metadata)"
        }});
        if(![301,302,303,307,308].includes(response.status))break;
        const location=response.headers.get("location");
        await response.body?.cancel();
        if(!location||n===3)throw Error("Demasiadas redirecciones.");
        const next=validate(new URL(location,target.u).href,selfHost);
        if(next.u.hostname.replace(/^www\./,"")!==target.u.hostname.replace(/^www\./,"")||next.kind!==target.kind)
          throw Error("La revista redirige a otro dominio. Introduce la URL final del número.");
        target=next;
      }
      if(!response.ok)return answer({ok:false,error:"La revista respondió HTTP "+response.status+"."},502);
      const type=response.headers.get("content-type")||"";
      if(target.kind==="oai"){
        if(!/^(?:application|text)\/(?:[^;]+\+)?xml(?:;|$)/i.test(type))throw Error("La revista no devolvió XML OAI-PMH.");
        const text=await readLimited(response);
        if(!/<(?:[\w-]+:)?OAI-PMH(?:\s|>)/i.test(text)||!text.includes("http://www.openarchives.org/OAI/2.0/")||/<!DOCTYPE|<!ENTITY/i.test(text))
          throw Error("La respuesta no es XML OAI-PMH compatible.");
        return answer({ok:true,url:target.u.href,text});
      }
      if(!/^(text\/html|application\/xhtml\+xml)(?:;|$)/i.test(type))throw Error("La revista no devolvió HTML.");
      const html=await readLimited(response);
      return answer({ok:true,url:target.u.href,text:await projectHTML(html,target,selfHost)});
    }catch(e){
      return answer({ok:false,error:e.name==="TimeoutError"?"La revista tardó demasiado.":e.message||"No se pudo consultar la revista."},502);
    }
  }
};
