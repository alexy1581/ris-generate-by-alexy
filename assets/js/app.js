(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  let articles=[], editing=-1;
  const fields=[
    ["title","Título"],["authors","Autores (uno por línea)","list"],["year","Año"],["doi","DOI"],
    ["journal","Revista"],["volume","Volumen"],["issue","Número"],["firstPage","Página inicial"],["lastPage","Página final"],
    ["issn","ISSN (uno por línea)","list"],["language","Idioma"],["url","URL del artículo"],
    ["abstract","Resumen","long"],["keywords","Palabras clave (una por línea)","list"],
    ["titleVariants","Títulos alternativos (idioma | texto, uno por línea)","variants"],
    ["abstractVariants","Resúmenes alternativos (idioma | texto, uno por línea)","variants"]
  ];
  $("current-year").textContent=new Date().getFullYear();
  const els={};
  for(const [key,label,type] of fields){
    const wrap=document.createElement("label");wrap.textContent=label;
    const input=document.createElement(type?"textarea":"input");
    input.id="edit-"+key;if(type)input.rows=type==="long"?4:3;
    wrap.append(input);$("edit-fields").append(wrap);els[key]=input;
  }
  function diag(message,kind="info"){
    const el=$("diagnostics");el.className="diagnostic "+kind;el.textContent=message;
  }
  function updateSelection(){
    const n=articles.filter(a=>a.selected).length;
    $("selection-count").textContent=n+" de "+articles.length+" seleccionados";
    $("select-all").checked=n===articles.length&&n>0;
    $("select-all").indeterminate=n>0&&n<articles.length;
    $("validate-button").disabled=!n;
  }
  function render(){
    const body=$("articles-body");body.replaceChildren();
    for(const [i,a] of articles.entries()){
      const row=document.createElement("tr");
      const cell=value=>{const c=row.insertCell();if(value instanceof Node)c.append(value);else c.textContent=value;return c;};
      const c=document.createElement("input");c.type="checkbox";c.checked=a.selected;c.setAttribute("aria-label","Seleccionar artículo "+(i+1));c.addEventListener("change",()=>{a.selected=c.checked;updateSelection();});cell(c);
      const title=document.createElement("div");const b=document.createElement("strong");b.textContent=a.title||"Título no disponible";title.append(b);
      const small=document.createElement("small");small.textContent=[a.language,a.source,a.titleVariants.length>1?a.titleVariants.length+" títulos":""].filter(Boolean).join(" · ");title.append(small);cell(title);
      cell(a.authors.join("; ")||"—");cell(a.year||"—");cell(a.doi||"—");
      const v=RISValidator.validate(a),count=v.required.length+v.warnings.length;
      const status=document.createElement("span");status.className=v.required.length?"state error":count?"state warning":"state success";status.textContent=v.required.length?v.required.length+" error(es)":count?count+" aviso(s)":"Correcto";
      status.title=[...v.required,...v.warnings].join("; ");cell(status);
      const button=document.createElement("button");button.type="button";button.className="text-button";button.textContent="Editar";button.addEventListener("click",()=>edit(i));cell(button);body.append(row);
    }
    $("article-count").textContent=articles.length+" artículos";updateSelection();
  }
  function edit(i){
    editing=i;const a=articles[i];
    for(const [key,,type] of fields)els[key].value=type==="variants"?a[key].map(x=>(x.lang||"")+" | "+x.text).join("\n"):type==="list"?a[key].join("\n"):a[key]||"";
    $("edit-dialog").showModal();
  }
  $("edit-form").addEventListener("submit",e=>{
    e.preventDefault();const a=articles[editing];if(!a)return;
    for(const [key,,type] of fields){
      const raw=els[key].value.trim();
      if(type==="list")a[key]=raw.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
      else if(type==="variants")a[key]=raw.split(/\r?\n/).filter(Boolean).map(line=>{const pos=line.indexOf("|");return pos<0?{lang:"",text:line.trim()}:{lang:line.slice(0,pos).trim(),text:line.slice(pos+1).trim()};}).filter(x=>x.text);
      else a[key]=raw;
    }
    $("edit-dialog").close();render();diag("Cambios guardados en este análisis.","success");
  });
  $("cancel-edit").addEventListener("click",()=>$("edit-dialog").close());
  $("select-all").addEventListener("change",e=>{articles.forEach(a=>a.selected=e.target.checked);render();});
  $("validate-button").addEventListener("click",()=>{
    const selected=articles.filter(a=>a.selected),v=selected.map(RISValidator.validate);
    const errors=v.reduce((s,x)=>s+x.required.length,0),warnings=v.reduce((s,x)=>s+x.warnings.length,0);
    diag("Validación: "+selected.length+" artículos, "+errors+" campos obligatorios ausentes o inválidos y "+warnings+" avisos. Pasa el ratón por el estado de cada registro para ver el detalle.",errors?"error":warnings?"warning":"success");render();
  });
  $("volume-form").addEventListener("submit",async e=>{
    e.preventDefault();const button=$("analyze-button"),progress=$("progress");if(button.disabled)return;
    $("form-message").textContent="";articles=[];render();$("results-panel").hidden=false;
    $("volume-title").textContent="Analizando volumen";$("volume-summary").textContent="";diag("Conectando con la revista…");
    button.disabled=true;button.textContent="Analizando…";progress.hidden=false;progress.removeAttribute("value");
    try{
      const r=await OJSParser.analyze($("volume-url").value.trim(),(done,total)=>{progress.max=total;progress.value=done;$("volume-summary").textContent=done+" de "+total+" artículos consultados";});
      articles=r.articles;render();$("volume-title").textContent=r.issue.title||"Artículos detectados";
      $("volume-summary").textContent=r.issue.journal;
      diag((r.oai.available?"OAI-PMH disponible. "+r.enriched+" registros enriquecidos. ":"OAI-PMH no confirmado; lectura HTML. ")+(r.failures?r.failures+" páginas no pudieron recuperarse. ":"")+(r.truncated?"Límite de análisis alcanzado; no se procesó el número completo.":"Revisa los metadatos antes de exportar."),r.failures||r.truncated?"warning":"success");
    }catch(err){$("volume-title").textContent="No se pudo analizar el volumen";diag(err.message||String(err),"error");}
    finally{progress.hidden=true;button.disabled=false;button.textContent="Analizar volumen →";}
  });
  render();
})();
