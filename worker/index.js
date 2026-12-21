// Worker restringido a dominios de revistas que el administrador autorice.
const APP_ORIGIN = "https://alexy1581.github.io";
const MAX_BYTES = 2_000_000;
const headers = {"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","Access-Control-Allow-Origin":APP_ORIGIN,"Vary":"Origin"};
const answer=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
function validate(raw,env) {
  const u=new URL(raw);
  if(u.protocol!=="https:"||u.username||u.password||u.port)throw Error("Solo se permiten URLs HTTPS públicas sin credenciales ni puertos personalizados.");
  const host=u.hostname.toLowerCase();
  const allowed=String(env.ALLOWED_HOSTS||"").split(",").map(s=>s.trim().toLowerCase()).filter(Boolean);
  // No se aceptan IP literales, localhost, comodines ni sufijos privados.
  if(!/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(host)||!/[a-z]{2,}$/i.test(host)||/\.(local|localhost|internal|test|invalid)$/.test(host)||!allowed.includes(host))
    throw Error("Dominio no autorizado. El administrador debe añadir "+host+" a ALLOWED_HOSTS en el Worker.");
  if(u.hash)u.hash="";
  if(u.href.length>4000||/%(?:2f|5c|00)/i.test(u.pathname))throw Error("Ruta no admitida.");
  const standard=/\/(?:issue|article)\/view\/[^/]+\/?$/i.test(u.pathname);
  const oai=/\/oai\/?$/i.test(u.pathname);
  const page=u.searchParams.get("page"),op=u.searchParams.get("op");
  const queryRoute=page&&["issue","article"].includes(page)&&op==="view"&&u.searchParams.getAll("path[]").length===1;
  const queryOai=page==="oai";
  if(!(standard||oai||queryRoute||queryOai))throw Error("Solo se permiten páginas de número, artículo y OAI-PMH.");
  const keys=[...u.searchParams.keys()];
  const permitted=(oai||queryOai)?["journal","page","verb","identifier","metadataPrefix"]:queryRoute?["journal","page","op","path[]"]:[];
  if(keys.some(k=>!permitted.includes(k)))throw Error("Parámetros OJS no admitidos.");
  if(oai||queryOai){
    const verb=u.searchParams.get("verb");
    if(!["Identify","GetRecord"].includes(verb))throw Error("Operación OAI-PMH no admitida.");
    if(verb==="GetRecord"&&(!u.searchParams.get("identifier")||u.searchParams.get("metadataPrefix")!=="oai_dc"))throw Error("Registro OAI no válido.");
  }
  return u;
}
async function readLimited(response){
  if(Number(response.headers.get("content-length")||0)>MAX_BYTES)throw Error("Respuesta superior a 2 MB.");
  const reader=response.body?.getReader();if(!reader)return "";
  const decoder=new TextDecoder();let total=0,text="";
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_BYTES)throw Error("Respuesta superior a 2 MB.");text+=decoder.decode(value,{stream:true});}return text+decoder.decode();}
  finally{await reader.cancel().catch(()=>{});}
}
export default {
 async fetch(request,env={}) {
  const url=new URL(request.url);
  if(request.method==="GET"&&url.pathname==="/")return answer({ok:true,service:"RIS GENERATE By Alexy",status:"ready",configured:Boolean(String(env.ALLOWED_HOSTS||"").trim())});
  if(request.headers.get("Origin")!==APP_ORIGIN)return answer({ok:false,error:"Origen no autorizado."},403);
  if(request.method==="OPTIONS")return new Response(null,{status:204,headers:{...headers,"Access-Control-Allow-Methods":"GET, OPTIONS","Access-Control-Allow-Headers":"Accept"}});
  if(request.method!=="GET"||url.pathname!=="/fetch")return answer({ok:false,error:"Ruta o método no permitido."},405);
  let target;try{target=validate(url.searchParams.get("url")||"",env);}catch(e){return answer({ok:false,error:e.message},400);}
  try{
    const signal=AbortSignal.timeout(18000);
    let response;
    for(let n=0;n<4;n++){
      response=await fetch(target.href,{redirect:"manual",signal,headers:{"Accept":"text/html,application/xhtml+xml,application/xml,text/xml","User-Agent":"RIS-GENERATE-By-Alexy/2.0"}});
      if(![301,302,303,307,308].includes(response.status))break;
      const location=response.headers.get("location");await response.body?.cancel();if(!location||n===3)throw Error("Demasiadas redirecciones.");
      target=validate(new URL(location,target).href,env);
    }
    if(!response.ok)return answer({ok:false,error:"La revista respondió HTTP "+response.status+"."},502);
    const type=response.headers.get("content-type")||"";
    if(!/^(text\/html|application\/xhtml\+xml|application\/xml|text\/xml)(?:;|$)/i.test(type))throw Error("La revista no devolvió HTML o XML.");
    return answer({ok:true,url:target.href,text:await readLimited(response)});
  }catch(e){return answer({ok:false,error:e.name==="TimeoutError"?"La revista tardó demasiado.":e.message||"No se pudo conectar con la revista."},502);}
 }
};
