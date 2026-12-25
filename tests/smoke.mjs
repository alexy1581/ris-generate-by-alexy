import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const source=await readFile(new URL("../worker/index.js",import.meta.url),"utf8");
const worker=(await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"))).default;
const config={RIS_RATE_LIMITER:{limit:async()=>({success:true})}};
const base="https://revista.example.org/index.php/demo";
const invoke=(target,env=config,origin="https://alexy1581.github.io")=>worker.fetch(
  new Request("https://ris-test.workers.dev/fetch?url="+encodeURIComponent(target),{headers:{
    "Origin":origin,"CF-Connecting-IP":"203.0.113.1"
  }}),env);
const health=await worker.fetch(new Request("https://ris-test.workers.dev/"),config);
const healthData=await health.json();
assert.equal(healthData.mode,"public_ojs");
assert.equal(healthData.service,"RESUME GENERATE By Jabes");
assert.equal(healthData.status,"ready");
assert.equal(healthData.rateLimitReady,true);
const absent=await worker.fetch(new Request("https://ris-test.workers.dev/"),{});
assert.equal((await absent.json()).rateLimitReady,false);
assert.equal((await invoke(base+"/issue/view/1",{})).status,503);
for (const target of ["https://127.0.0.1/issue/view/1","https://[::1]/issue/view/1","https://demo.local/issue/view/1","http://revista.example.org/issue/view/1","https://ris-test.workers.dev/issue/view/1","https://revista.example.org/admin","https://admin:secret@revista.example.org/issue/view/1","https://revista.example.org:8443/issue/view/1",base+"/issue/view/1?action=delete",base+"/oai?verb=ListRecords",base+"/issue/view/1?url=https://example.org"])assert.equal((await invoke(target)).status,400,target);
assert.equal((await invoke(base+"/issue/view/1",config,"https://untrusted.example.org")).status,403);
assert.equal((await invoke(base+"/issue/view/1",{RIS_RATE_LIMITER:{limit:async()=>({success:false})}})).status,429);
const realFetch=globalThis.fetch;
try {
 let seen=[];
 globalThis.fetch=async url=>{
   seen.push(url);
   return new Response('<OAI-PMH xmlns="http://www.openarchives.org/OAI/2.0/"><Identify/></OAI-PMH>',{headers:{"content-type":"text/xml; charset=utf-8"}});
 };
 for(const host of ["revista.example.org","editorial.example.net","journals.example.edu"]){
   const response=await invoke("https://"+host+"/index.php/revista/oai?verb=Identify");
   assert.equal(response.status,200,JSON.stringify(await response.clone().json()));
 }
 assert.equal(seen.length,3);
 globalThis.fetch=async()=>new Response(null,{status:302,headers:{location:"https://other.example.org/issue/view/1"}});
 assert.equal((await invoke(base+"/issue/view/1")).status,502);
 globalThis.fetch=async()=>new Response(null,{status:302,headers:{location:"https://127.0.0.1/issue/view/1"}});
 assert.equal((await invoke(base+"/issue/view/1")).status,502);
 globalThis.fetch=async()=>new Response("x".repeat(2_000_001),{headers:{"content-type":"text/html"}});
 assert.equal((await invoke(base+"/issue/view/1")).status,502);
 globalThis.fetch=async()=>new Response("not xml",{headers:{"content-type":"text/xml"}});
 assert.equal((await invoke(base+"/oai?verb=Identify")).status,502);
}finally{globalThis.fetch=realFetch;}
console.log("OK: tres dominios desconocidos, bloqueo de destinos no permitidos, rate limit obligatorio, redirecciones, tamaño y OAI.");
