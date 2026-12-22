(() => {
  "use strict";
  const clean = window.RISExport.text;
  const unique = xs => [...new Set(xs.map(clean).filter(Boolean))];
  const doc = html => new DOMParser().parseFromString(html, "text/html");
  function values(d, names) {
    const metas = [...d.querySelectorAll("meta")];
    return unique(names.flatMap(name => metas.filter(m =>
      (m.getAttribute("name") || m.getAttribute("property") || "").toLowerCase() === name.toLowerCase()
    ).map(m => m.getAttribute("content"))));
  }
  const first = (d, names) => values(d, names)[0] || "";
  function entriesHtml(d,names){
    return names.flatMap(name=>[...d.querySelectorAll("meta")].filter(m=>
      (m.getAttribute("name")||m.getAttribute("property")||"").toLowerCase()===name
    ).map(m=>({text:clean(m.getAttribute("content")),lang:RISExport.lang(m.getAttribute("xml:lang")||m.getAttribute("lang"))}))).filter(x=>x.text);
  }
  function uniqueLanguage(xs){
    const langs=RISExport.unique(xs.map(RISExport.baseLang)).filter(l=>RISExport.languageCode(l));
    return langs.length===1?langs[0]:"";
  }
  function subjects(xs){return xs.flatMap(v=>v.text.split(/[;|]/).map(text=>({text,lang:v.lang}))).filter(v=>v.text.trim());}
  function mergeAuthoritative(old, fresh){
    const official=RISExport.variants(fresh), tagged=new Set(official.filter(v=>v.lang).map(v=>v.text));
    return RISExport.variants([...official,...(old||[]).filter(v=>!tagged.has(clean(v.text)))]);
  }
  function selectMetadata(a){
    const l=a.language;
    const t=RISExport.matching(a.titleVariants,l)[0],ab=RISExport.matching(a.abstractVariants,l)[0];
    if(t){a.title=t.text;a.titleLanguage=t.lang;}
    if(ab){a.abstract=ab.text;a.abstractLanguage=ab.lang;}
    a.keywords=RISExport.unique(a.keywordVariants.map(v=>v.text));
  }
  function route(raw, base) {
    try {
      const u = new URL(raw, base);
      if (!["http:", "https:"].includes(u.protocol) || u.username || u.password) return null;
      const m = u.pathname.match(/^(.*)\/(issue|article)\/view\/([^/]+)(?:\/.*)?$/i);
      if (m) {
        u.pathname = m[1] + "/" + m[2].toLowerCase() + "/view/" + m[3];
        u.search = ""; u.hash = "";
        return {url:u.href, kind:m[2].toLowerCase(), id:decodeURIComponent(m[3]), prefix:m[1]};
      }
      const page=u.searchParams.get("page"), op=u.searchParams.get("op"), ids=u.searchParams.getAll("path[]");
      if (["article","issue"].includes(page) && op==="view" && ids[0]) {
        const id=ids[0], journal=u.searchParams.get("journal");
        u.search=""; if(journal)u.searchParams.set("journal",journal);
        u.searchParams.set("page",page);u.searchParams.set("op","view");u.searchParams.append("path[]",id);u.hash="";
        return {url:u.href,kind:page,id,prefix:u.pathname,query:true};
      }
    } catch (_) {}
    return null;
  }
  // Los nombres de sección son los publicados por la revista, no categorías inferidas.
  function sectionForLink(a){
    const group=a.closest(".section, .issue-section, .section-toc, .toc-section");
    const heading=group?.querySelector(":scope > h2, :scope > h3, :scope > h4, :scope > .section-title, :scope > .section_title, :scope > header h2, :scope > header h3");
    if(heading)return heading.textContent;
    // En OJS 2, el encabezado de sección puede preceder una tabla tocArticle.
    const table=a.closest("table.tocArticle, table.toc-article");
    if(table){
      let prev=table.previousElementSibling;
      while(prev&&prev.matches("table.tocArticle, table.toc-article, hr, .separator"))prev=prev.previousElementSibling;
      if(prev?.matches("h2,h3,h4,.section-title,.section_title"))return prev.textContent;
    }
    return "";
  }
  function articleSection(d){
    return first(d,["ris_section","citation_section"])||
      clean(d.querySelector(".item.section .value, .item.article-section .value, #articleSection .value, .article-section .value")?.textContent);
  }
  function articleReferences(d){
    const root=d.querySelector("[data-ris-references], .item.references .value, #articleCitations, #articleReferences, .article-references, .item.references");
    if(!root)return {references:[],referencesStatus:"unknown"};
    const content=root.cloneNode(true);
    content.querySelectorAll("h1,h2,h3,h4,h5,script,style,.label,button").forEach(el=>el.remove());
    // Párrafos/listas/BR y, en plantillas antiguas, líneas de texto.
    const structured=content.querySelectorAll("p,li,br").length>0;
    content.querySelectorAll("br").forEach(el=>el.replaceWith("\u001e"));
    content.querySelectorAll("p,li").forEach(el=>{el.prepend("\u001e");el.append("\u001e");});
    const references=content.textContent.split(structured?/\u001e/:/\r?\n/).map(clean)
      .filter(x=>x&&!/^(?:citas|referencias(?: bibliogr[aá]ficas)?|references|bibliography|bibliografia)$/i.test(x));
    return {references,referencesStatus:references.length?"found":"unknown"};
  }
  function issueInfo(html, url) {
    const d=doc(html), base=new URL(url), map=new Map();
    const mainLinks = d.querySelectorAll(".obj_issue_toc .obj_article_summary a[href], .page_issue .obj_article_summary a[href], .issue-toc .article-summary a[href], .obj_article_summary .title a[href], .obj_article_summary a.title[href]");
    const source = route(url);
    for (const a of mainLinks.length ? mainLinks : d.querySelectorAll("a[href]")) {
      const r=route(a.getAttribute("href"),url);
      if (!r || r.kind!=="article" || new URL(r.url).origin!==base.origin) continue;
      if(source && (r.prefix!==source.prefix || (r.query && new URL(r.url).searchParams.get("journal")!==base.searchParams.get("journal"))))continue;
      const isTitle=!!a.closest(".title, .article-title, h2, h3, h4, .obj_article_summary");
      const title=clean(a.textContent);
      const section=clean(a.getAttribute("data-ris-section")||a.closest("[data-ris-section]")?.getAttribute("data-ris-section")||
        sectionForLink(a));
      const candidate={url:r.url,id:r.id,section,title:isTitle&&!/^(pdf|html|epub|xml|doi)$/i.test(title)?title:""};
      const prev=map.get(r.url);
      if(!prev)map.set(r.url,candidate);
      else map.set(r.url,{...prev,title:prev.title||candidate.title,section:prev.section||candidate.section});
    }
    return {title:clean(d.querySelector(".page_issue h1, .page_title, h1")?.textContent)||clean(d.title),
      journal:first(d,["citation_journal_title","og:site_name"]),
      links:[...map.values()]};
  }
  function parseArticle(html, link, issue) {
    const d=doc(html), m=names=>first(d,names), v=names=>values(d,names);
    const title=m(["citation_title","dc.title","og:title"]) || clean(d.querySelector(".page_article h1, .article-title, h1.page_title")?.textContent) || link.title;
    const dates=v(["citation_publication_date","citation_date","dc.date","article:published_time"]);
    const authors=v(["citation_author"]); if(!authors.length)authors.push(...v(["dc.creator"]));
    const language=uniqueLanguage(v(["citation_language"]))||uniqueLanguage(v(["dc.language"]));
    const titleEntries=entriesHtml(d,["citation_title","dc.title"]);
    const abstractEntries=entriesHtml(d,["citation_abstract","dc.description"]);
    const keywordVariants=RISExport.variants(subjects(entriesHtml(d,["citation_keywords","dc.subject","keywords"])));
    const keywords=RISExport.unique(keywordVariants.map(v=>v.text));
    const abstract=m(["citation_abstract","dc.description"]) || clean(d.querySelector(".item.abstract p, .article-abstract, section.abstract")?.textContent);
    const subtitle=clean(d.querySelector(".page_article .subtitle, .article-details .subtitle, .obj_article_details .subtitle, h2.subtitle")?.textContent)||m(["ris_subtitle"]);
    const titles=unique([title,...v(["citation_title","dc.title"])]);
    const section=articleSection(d)||link.section||"";
    const article={
      id:link.url,url:link.url,title, subtitle, authors, year:dates.map(x=>x.match(/\b(?:19|20|21)\d{2}\b/)?.[0]).find(Boolean)||"",
      doi:m(["citation_doi","dc.identifier.doi"]).replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,""),
      journal:m(["citation_journal_title","prism.publicationname"])||issue.journal,
      volume:m(["citation_volume"]),issue:m(["citation_issue"]),
      firstPage:m(["citation_firstpage"]),lastPage:m(["citation_lastpage"]),
      issn:unique(v(["citation_issn","prism.issn","prism.eissn"])),language,titleLanguage:titleEntries.find(x=>x.text===title)?.lang||"",abstract,abstractLanguage:abstractEntries.find(x=>x.text===abstract)?.lang||"",keywords,keywordVariants,
      titleVariants:RISExport.variants([...titleEntries,...titles.map(text=>({text,lang:""}))]),
      abstractVariants:RISExport.variants([...abstractEntries,{text:abstract,lang:""}]),
      section,...articleReferences(d),type:RISExport.detectType(section, m(["dc.type","citation_article_type"]), /^editorial(?:\s|$|:)/i.test(title)?"editorial":""),
      selected:true,source:"HTML",extractionWarning:(!m(["citation_title","dc.title"])&&!authors.length)?"La página no expuso metadatos bibliográficos habituales.":""
    };
    selectMetadata(article);return article;
  }
  function oaiDocument(xml) {
    const d=new DOMParser().parseFromString(xml,"application/xml");
    if(d.getElementsByTagName("parsererror").length || d.getElementsByTagNameNS("*","error").length)return null;
    return d;
  }
  function enrichOai(article, xml, prefer) {
    const d=oaiDocument(xml);if(!d)return false;
    const dc=d.getElementsByTagNameNS("http://www.openarchives.org/OAI/2.0/oai_dc/","dc")[0];if(!dc)return false;
    const entries=key=>[...dc.getElementsByTagNameNS("http://purl.org/dc/elements/1.1/",key)].map(e=>({text:clean(e.textContent),lang:e.getAttributeNS("http://www.w3.org/XML/1998/namespace","lang")||""})).filter(e=>e.text);
    const ids=entries("identifier").map(e=>e.text);
    const target=route(article.url);
    // Solo incorporar el registro si uno de sus identificadores apunta al artículo exacto.
    if(!target||!ids.some(id=>route(id)?.url===target.url))return false;
    // dc:language describe la publicación. Nunca sustituirlo por el idioma del título alternativo.
    const oaiLanguage=uniqueLanguage(entries("language").map(x=>x.text));
    if(oaiLanguage){
      if(article.language&&RISExport.baseLang(article.language)!==RISExport.baseLang(oaiLanguage))
        article.languageConflict=true;
      else article.language=oaiLanguage;
    }
    article.titleVariants=mergeAuthoritative(article.titleVariants,entries("title"));
    article.abstractVariants=mergeAuthoritative(article.abstractVariants,entries("description"));
    article.keywordVariants=mergeAuthoritative(article.keywordVariants,subjects(entries("subject")));
    selectMetadata(article);
    // Mantener un resumen sin idioma disponible para revisión manual, no exportarlo como español.
    if(!article.title)article.title=article.titleVariants[0]?.text||"";
    if(!article.authors.length)article.authors=unique(entries("creator").map(x=>x.text));
    if(!article.year)article.year=entries("date").map(x=>x.text.match(/\b(?:19|20|21)\d{2}\b/)?.[0]).find(Boolean)||"";
    if(!article.doi)article.doi=ids.map(id=>id.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,"")).find(id=>/^10\.\d+\/\S+$/i.test(id))||"";

    if(article.title&&article.authors.length)article.extractionWarning="";
    if(article.type==="unknown")article.type=RISExport.detectType(...entries("type").map(x=>x.text));
    article.source="HTML + OAI-PMH";
    return true;
  }
  window.RISMetadata={route,issueInfo,parseArticle,oaiDocument,enrichOai};
})();
