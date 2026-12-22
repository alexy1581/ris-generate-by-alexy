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
      const section=clean(a.closest(".section, .issue-section, .section-toc")?.querySelector("h2,h3,.section-title")?.textContent);
      const candidate={url:r.url,id:r.id,section,title:isTitle&&!/^(pdf|html|epub|xml|doi)$/i.test(title)?title:""};
      if(!map.has(r.url)||(!map.get(r.url).title&&candidate.title))map.set(r.url,candidate);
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
    const language=m(["citation_language","dc.language","og:locale"]) || d.documentElement.getAttribute("lang") || "";
    const keywords=unique(v(["citation_keywords","dc.subject","keywords"]).flatMap(x=>x.split(/[;|]/)));
    const abstract=m(["citation_abstract","dc.description"]) || clean(d.querySelector(".item.abstract p, .article-abstract, section.abstract")?.textContent);
    const titles=unique([title,...v(["citation_title","dc.title"])]);
    return {
      id:link.url,url:link.url,title, authors, year:dates.map(x=>x.match(/\b(?:19|20|21)\d{2}\b/)?.[0]).find(Boolean)||"",
      doi:m(["citation_doi","dc.identifier.doi"]).replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,""),
      journal:m(["citation_journal_title","prism.publicationname"])||issue.journal,
      volume:m(["citation_volume"]),issue:m(["citation_issue"]),
      firstPage:m(["citation_firstpage"]),lastPage:m(["citation_lastpage"]),
      issn:unique(v(["citation_issn","prism.issn","prism.eissn"])),language,abstract,keywords,
      titleVariants:titles.map(t=>({text:t,lang:t===title?language:""})),
      abstractVariants:unique([abstract,...v(["citation_abstract","dc.description"])]).map(t=>({text:t,lang:t===abstract?language:""})),
      section:link.section||"",type:RISExport.detectType(link.section, m(["dc.type","citation_article_type"]), /^editorial(?:\s|$|:)/i.test(title)?"editorial":""),
      selected:true,source:"HTML",extractionWarning:(!m(["citation_title","dc.title"])&&!authors.length)?"La página no expuso metadatos bibliográficos habituales.":""
    };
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
    const langMatch=e=>e.lang.toLowerCase().split(/[-_]/)[0]===prefer.split(/[-_]/)[0];
    const combine=(a,b)=>RISExport.variants([...a,...b]);
    article.titleVariants=combine(article.titleVariants,entries("title"));
    article.abstractVariants=combine(article.abstractVariants,entries("description"));
    const t=article.titleVariants.find(langMatch);if(t){article.title=t.text;article.language=t.lang;}
    if(!article.title)article.title=article.titleVariants[0]?.text||"";
    const ab=article.abstractVariants.find(langMatch)||article.abstractVariants.find(e=>e.lang===article.language);
    if(ab||!article.abstract)article.abstract=(ab||article.abstractVariants[0])?.text||"";
    if(!article.authors.length)article.authors=unique(entries("creator").map(x=>x.text));
    if(!article.year)article.year=entries("date").map(x=>x.text.match(/\b(?:19|20|21)\d{2}\b/)?.[0]).find(Boolean)||"";
    if(!article.doi)article.doi=ids.map(id=>id.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,"")).find(id=>/^10\.\d+\/\S+$/i.test(id))||"";
    article.keywords=unique([...article.keywords,...entries("subject").map(x=>x.text)]);
    if(!article.language)article.language=entries("language")[0]?.text||"";
    if(article.title&&article.authors.length)article.extractionWarning="";
    if(article.type==="unknown")article.type=RISExport.detectType(...entries("type").map(x=>x.text));
    article.source="HTML + OAI-PMH";
    return true;
  }
  window.RISMetadata={route,issueInfo,parseArticle,oaiDocument,enrichOai};
})();
