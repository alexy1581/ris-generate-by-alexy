import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";

const root=new URL("../",import.meta.url);
const context=vm.createContext({window:{},URL,console});
for(const file of ["metadata","validator","ojs-parser"])vm.runInContext(await readFile(new URL("assets/js/"+file+".js",root),"utf8"),context);
const {RISMetadata:M,RISValidator:V,OJSParser:P}=context.window;
const base="https://revista.example.org/index.php/demo";
assert.equal(M.route(base+"/article/view/7/12?locale=es").url,base+"/article/view/7");
assert.equal(M.route("../article/view/7",base+"/issue/").kind,"article");
assert.equal(M.route("javascript:alert(1)"),null);
assert.equal(M.route(base+"/issue/view/25").id,"25");
assert.equal(P.oaiEndpoint(base+"/issue/view/25"),base+"/oai");
const query="https://revista.example.org/index.php?journal=demo&page=issue&op=view&path%5B%5D=25";
assert.equal(M.route(query).id,"25");
assert.match(P.oaiEndpoint(query),/page=oai/);
assert.equal(V.validate({title:"X",authors:["A"],year:"2025",url:base,journal:"R",doi:"",volume:"1",issn:["1234-5678"]}).required.length,0);
assert.equal(V.validate({title:"",authors:[],year:"?",url:"",journal:"",doi:"",volume:"",issn:[]}).required.length,4);

const source=await readFile(new URL("worker/index.js",root),"utf8");
const worker=(await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"))).default;
const env={ALLOWED_HOSTS:"revista.example.org"};
const invoke=(target,origin="https://alexy1581.github.io")=>worker.fetch(new Request("https://worker.example.org/fetch?url="+encodeURIComponent(target),{headers:{Origin:origin}}),env);
assert.equal((await invoke("https://notallowed.example.org/issue/view/1")).status,400);
assert.equal((await invoke("https://127.0.0.1/issue/view/1")).status,400);
assert.equal((await invoke("http://revista.example.org/issue/view/1")).status,400);
assert.equal((await invoke(base+"/admin")).status,400);
assert.equal((await invoke(base+"/issue/view/1","https://untrusted.example.org")).status,403);
const realFetch=globalThis.fetch;
try{
 globalThis.fetch=async()=>new Response("<html>Prueba</html>",{headers:{"content-type":"text/html; charset=utf-8"}});
 const ok=await invoke(base+"/issue/view/1");assert.equal(ok.status,200);assert.equal((await ok.json()).text,"<html>Prueba</html>");
 globalThis.fetch=async()=>new Response(null,{status:302,headers:{location:"https://other.example.org/issue/view/1"}});
 assert.equal((await invoke(base+"/issue/view/1")).status,502);
 globalThis.fetch=async()=>new Response("x".repeat(2_000_001),{headers:{"content-type":"text/html"}});
 assert.equal((await invoke(base+"/issue/view/1")).status,502);
}finally{globalThis.fetch=realFetch;}
console.log("OK: rutas OJS, OAI endpoint, validación, autorización, redirecciones y límite de respuesta.");
