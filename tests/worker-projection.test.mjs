// Prueba de la proyección mediante una simulación de los eventos de HTMLRewriter.
// No sustituye a la prueba con el runtime real Cloudflare.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const code=await readFile(new URL("../worker/index.js",import.meta.url),"utf8");
const worker=(await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"))).default;
const base="https://journal.example.org/index.php/demo";
const node=(selectors,attrs={},children=[])=>({selectors,attrs,children});
const a=(id,label)=>node(["a[href]"],{href:base+"/article/view/"+id},[label]);
const section=(label,items)=>node([".section"],{},[node([".section > h2"],{},[label]),...items.map(item=>node([".obj_article_summary"],{},[item]))]);
const issue=[
 node(["html"],{lang:"es"}),
 node(["meta"],{name:"citation_journal_title",content:"Revista de prueba"}),
 node(["title"],{},["Vol. 7"]),
 node([".obj_issue_toc"],{},[section("Editorial",[a("1","Editorial")]),section("Artículos",[a("2","Investigación A"),a("2/9","PDF"),a("3","Investigación B")]),a("4","Sin sección")])
];
const article=[
 node(["meta"],{name:"generator",content:"Open Journal Systems"}),
 node(["meta"],{name:"citation_title",content:"Título","xml:lang":"es"}),
 node([".item.section .value"],{},["Artículos"]),
 node([".page_article .subtitle"],{},["English title"]),
 node([".item.references"],{},[
  node(["h2"],{},["Citas"]),
  node(["p"],{},["Referencia A (2021). <dato>"]),
  node(["p"],{},["Referencia B (2022).\n Texto continuado."]),
  node(["script"],{},["ignorar()"])
 ])
];
let fixture=issue;
globalThis.HTMLRewriter=class{
 constructor(){this.handlers=[];}
 on(selector,handler){this.handlers.push({selectors:selector.split(",").map(x=>x.trim()),handler});return this;}
 transform(){
  const traverse=(n,parents)=>{
   if(typeof n==="string"){for(const h of parents)h.text?.({text:n});return;}
   const active=this.handlers.filter(r=>r.selectors.some(s=>n.selectors.includes(s))).map(x=>x.handler);
   const ends=[];for(const h of active)h.element?.({getAttribute:key=>n.attrs[key]??null,onEndTag:fn=>ends.push(fn)});
   for(const child of n.children)traverse(child,[...parents,...active]);
   for(const fn of ends)fn({});
  };
  for(const n of fixture)traverse(n,[]);
  return new Response("");
 }
};
const originalFetch=globalThis.fetch;
globalThis.fetch=async()=>new Response("<html></html>",{headers:{"Content-Type":"text/html"}});
try{
 const env={RIS_RATE_LIMITER:{limit:async()=>({success:true})}};
 const invoke=async target=>{
  const res=await worker.fetch(new Request("https://ris-test.workers.dev/fetch?url="+encodeURIComponent(target),{headers:{Origin:"https://alexy1581.github.io","CF-Connecting-IP":"203.0.113.1"}}),env);
  const data=await res.json();assert.equal(res.status,200,JSON.stringify(data));return data.text;
 };
 const out=await invoke(base+"/issue/view/1");
 assert.match(out,/data-ris-section="Editorial"[^>]*><h3[^>]*><a href="[^"]*\/article\/view\/1"/);
 assert.match(out,/data-ris-section="Artículos"[^>]*><h3[^>]*><a href="[^"]*\/article\/view\/2"/);
 assert.match(out,/data-ris-section="Artículos"[^>]*><h3[^>]*><a href="[^"]*\/article\/view\/3"/);
 assert.match(out,/data-ris-section=""[^>]*><h3[^>]*><a href="[^"]*\/article\/view\/4"/);
 assert.equal((out.match(/class="obj_article_summary"/g)||[]).length,4);
 fixture=article;
 const details=await invoke(base+"/article/view/2");
 assert.match(details,/name="ris_section" content="Artículos"/);
 assert.match(details,/name="ris_subtitle" content="English title"/);
 assert.match(details,/name="citation_title" content="Título" lang="es"/);
 assert.match(details,/<div data-ris-references><p>Referencia A \(2021\)\. &lt;dato&gt;<\/p><p>Referencia B \(2022\)\. Texto continuado\.<\/p><\/div>/);
 assert.ok(!details.includes("ignorar()"));
 console.log("OK: proyección simulada de secciones, agrupación real del sumario, galeradas deduplicadas, sección desconocida, referencias, subtítulo y escape.");
}finally{globalThis.fetch=originalFetch;delete globalThis.HTMLRewriter;}
