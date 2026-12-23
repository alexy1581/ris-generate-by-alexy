(() => {
  "use strict";
  const $=id=>document.getElementById(id),R=RISExport,V=RISValidator,P=RISPagination,C=RISCSV,T=RISReferences;
  let articles=[],editing=-1,activeIssue={},partial=false,loading=false,prepared=null;
  const fields=[
    ["title","Título"],["authors","Autores (uno por línea; Apellido, Nombre si se conoce)","list"],["year","Año"],["doi","DOI"],
    ["journal","Revista"],["volume","Volumen"],["issue","Número"],["firstPage","Página inicial / identificador"],["lastPage","Página final"],
    ["issn","ISSN (uno por línea)","list"],["language","Idioma real del artículo (es, en, pt…)"],["titleLanguage","Idioma del título"],["url","URL del artículo"],
    ["type","Tipo de publicación","type"],["section","Sección original (si está disponible)"],
    ["abstract","Resumen","long"],["abstractLanguage","Idioma del resumen (confirma es, en, pt…)"],["keywordVariants","Descriptores por idioma (es | palabra clave, una por línea)","variants"],
    ["titleVariants","Títulos alternativos (idioma | texto, uno por línea)","variants"],
    ["abstractVariants","Resúmenes alternativos (idioma | texto, uno por línea)","variants"],["subtitle","Subtítulo publicado (opcional)"],["references","Referencias bibliográficas (una por línea)","list"]
  ];
  $("current-year").textContent=new Date().getFullYear();
  const els={};
  for(const [key,label,type] of fields){
    const wrap=document.createElement("label");wrap.textContent=label;
    const input=document.createElement(type==="type"?"select":type?"textarea":"input");
    input.id="edit-"+key;
    if(type==="type"){for(const [value,name] of Object.entries(R.categories))input.add(new Option(name,value));}
    else if(type)input.rows=type==="long"?4:3;
    wrap.append(input);$("edit-fields").append(wrap);els[key]=input;
  }
  function diag(message,kind="info"){
    const el=$("diagnostics");el.className="diagnostic "+kind;el.textContent=message;
  }
  const selected=()=>articles.filter(a=>a.selected);
  const options=(withCitations=false)=>({withCitations,bilingualTitle:true,languageFormat:"iso3",alternatives:false,workType:true});
  function refreshExport(){
    prepared=null;$("preview-panel").hidden=true;$("preview-button").setAttribute("aria-expanded","false");
    $("ris-preview").value="";$("citations-preview").value="";
    $("export-consent").checked=false;$("partial-consent").checked=false;
    const records=selected(),n=records.length;
    const referenceCount=records.reduce((sum,a)=>sum+a.references.length,0);
    const sectionCount=R.sectionGroups(records).filter(g=>g.key).length;
    $("export-section-count").textContent=String(sectionCount);
    $("export-count").textContent=String(n);
    $("export-reference-count").textContent=String(referenceCount);
    $("citations-summary").textContent=n?records.filter(a=>a.references.length).length+" de "+n+" artículos con referencias detectadas.":"";
    $("citations-summary").hidden=!n;
    $("export-panel").hidden=loading||articles.length===0;
    $("export-utilities").hidden=$("export-panel").hidden;
    $("csv-panel").hidden=$("export-panel").hidden;
    $("references-panel").hidden=$("export-panel").hidden;
    const empty=records.filter(a=>!a.references.length).length;
    $("txt-coverage").textContent=n?n+" TXT · "+referenceCount+" referencias"+(empty?" · "+empty+" TXT vacíos (sin referencias detectadas o confirmadas). Revisa los artículos.":"."):"Selecciona al menos un artículo.";
    // Analizar todos los artículos del ejemplar, para mantener el diagnóstico al seleccionar una sección.
    const allPagination=P.analyze(articles);
    const indexMap=new Map(articles.map((a,i)=>[a,i]));
    const paginationItems=records.map(a=>allPagination.items[indexMap.get(a)]);
    const independent=paginationItems.filter(i=>i.type==="Independiente probable").length;
    const overlaps=paginationItems.filter(i=>i.conflicts.length);
    const missing=paginationItems.filter(i=>i.type==="Sin paginación detectada").length;
    const PN=$("pagination-notice"),PC=$("pagination-conflicts");PC.replaceChildren();
    PN.hidden=!n||!(independent||overlaps.length||missing);
    PN.className="diagnostic "+(overlaps.length?"warning":"info");
    $("pagination-heading").textContent=overlaps.length?"Paginación: solapamientos por revisar":independent?"Paginación independiente probable":"Paginación no detectada";
    $("pagination-summary").textContent=[
      independent?independent+" de "+n+" artículos seleccionados tienen paginación que comienza en 1 en un ejemplar con reinicio de páginas. Comprueba la configuración en NEXO.":"",
      overlaps.length?overlaps.length+" artículo(s) seleccionado(s) se solapan con otros del ejemplar. Revisa sus páginas en Editar.":"",
      missing?missing+" artículo(s) sin páginas detectadas. Verifica los metadatos.":"",
      "Se conservan las páginas originales; no se genera una numeración ficticia."
    ].filter(Boolean).join(" ");
    for(const item of overlaps){
      const li=document.createElement("li");
      li.textContent=item.title+" ("+item.sp+"–"+item.ep+") coincide con "+item.conflicts.map(j=>{const other=allPagination.items[j];return other.title+" ("+other.sp+"–"+other.ep+")";}).join("; ");
      PC.append(li);
    }
    PC.hidden=!overlaps.length;
    const result=V.validateSelection(records,options()),cited=V.validateSelection(records,options(true));
    const errors=result.reduce((s,v)=>s+v.required.length,0),warnings=result.reduce((s,v)=>s+v.warnings.length,0);
    const citationWarnings=cited.reduce((s,v)=>s+v.warnings.length,0);
    const bibliographyWarnings=citationWarnings-warnings;
    const el=$("export-feedback");
    el.className="diagnostic "+(!n?"info":errors?"error":citationWarnings||partial?"warning":"success");
    const notices=[
      warnings?warnings+" "+(warnings===1?"aviso general de validación":"avisos generales de validación"):"",
      bibliographyWarnings?bibliographyWarnings+" "+(bibliographyWarnings===1?"aviso de validación bibliográfica":"avisos de validación bibliográfica")+" (solo RIS con referencias)":""
    ].filter(Boolean);
    if(!n)el.textContent="Selecciona al menos un artículo.";
    else if(errors)el.textContent=errors+" "+(errors===1?"error de validación":"errores de validación")+". Corrige o deselecciona los registros con errores.";
    else if(notices.length)el.textContent=notices.join(" y ")+". Revisa el detalle antes de descargar.";
    else el.textContent=n+" "+(n===1?"artículo listo":"artículos listos")+" para exportar.";
    if(n&&partial)el.textContent+=" El análisis puede estar incompleto.";
    $("export-consent-text").textContent=bibliographyWarnings&&!warnings
      ?"He revisado los avisos bibliográficos y acepto descargar el RIS con referencias."
      :"He revisado los avisos y acepto exportar los registros seleccionados.";
    const list=$("export-issues-list");list.replaceChildren();
    for(const [i,v] of result.entries()){
      const citationOnly=cited[i].warnings.filter(msg=>!v.warnings.includes(msg));
      for(const [kind,items] of [["Error",v.required],["Aviso",v.warnings],["Solo con referencias",citationOnly]])for(const msg of items){
        const li=document.createElement("li");li.textContent=kind+" · "+(v.article.title||"Sin título")+": "+msg;list.append(li);
      }
    }
    $("export-issues").hidden=!errors&&!citationWarnings;$("export-issues").open=!!errors;
    $("export-consent-wrap").hidden=!citationWarnings||!!errors;
    $("partial-consent-wrap").hidden=!partial||!n||!!errors;
    prepared={records,errors,warnings,citationWarnings,pagination:{items:paginationItems}};
    updateExportButtons();
  }
  function updateExportButtons(){
    const valid=Boolean(prepared&&prepared.records.length&&!prepared.errors&&!loading);
    const consent=$("export-consent").checked,partialOK=!partial||$("partial-consent").checked;
    $("preview-button").disabled=!valid;
    $("download-links").disabled=!prepared||!prepared.records.length||loading;
    $("download-tsv").disabled=$("download-links").disabled;
    $("download-reference-zip").disabled=$("download-links").disabled;
    $("download-button").disabled=!valid||!partialOK||Boolean(prepared?.warnings&&!consent);
    $("download-citations-button").disabled=!valid||!partialOK||Boolean(prepared?.citationWarnings&&!consent);
  }
  function renderSections(){
    const list=$("section-list");list.replaceChildren();
    const groups=R.sectionGroups(articles);
    $("section-panel").hidden=loading||!articles.length;
    let selectedGroups=0;
    for(const group of groups){
      const count=group.articles.filter(a=>a.selected).length;
      if(count)selectedGroups++;
      const label=document.createElement("label");label.className="section-option";
      const box=document.createElement("input");box.type="checkbox";
      box.checked=count===group.articles.length;box.indeterminate=count>0&&count<group.articles.length;
      box.setAttribute("aria-label","Seleccionar sección "+group.label);
      box.disabled=loading;
      box.addEventListener("change",()=>{group.articles.forEach(a=>a.selected=box.checked);$("select-type").value="custom";render();});
      const name=document.createElement("span");name.textContent=group.label;
      const summary=document.createElement("small");summary.textContent=count+"/"+group.articles.length;
      label.append(box,name,summary);list.append(label);
    }
    $("section-summary").textContent=selectedGroups+" de "+groups.length+" grupos con artículos seleccionados."+
      (groups.some(g=>!g.key)?" Los artículos sin sección identificada pueden revisarse en Editar.":"");
  }
  function updateSelection(){
    const n=selected().length;
    $("selection-count").textContent=n+" de "+articles.length+" seleccionados";
    $("select-all").checked=n===articles.length&&n>0;
    $("select-all").indeterminate=n>0&&n<articles.length;
    $("validate-button").disabled=!n||loading;
    $("select-type").disabled=!articles.length||loading;
    renderSections();refreshExport();
  }
  function render(){
    const body=$("articles-body");body.replaceChildren();
    for(const [i,a] of articles.entries()){
      const row=document.createElement("tr");
      const cell=value=>{const c=row.insertCell();if(value instanceof Node)c.append(value);else c.textContent=value;return c;};
      const c=document.createElement("input");c.type="checkbox";c.checked=a.selected;c.setAttribute("aria-label","Seleccionar artículo "+(i+1));
      c.addEventListener("change",()=>{a.selected=c.checked;$("select-type").value="custom";updateSelection();});cell(c);
      const title=document.createElement("div");const b=document.createElement("strong");b.textContent=a.title||"Título no disponible";title.append(b);
      const small=document.createElement("small");small.textContent=[a.language,a.source,a.titleVariants.length>1?a.titleVariants.length+" títulos":""].filter(Boolean).join(" · ");title.append(small);cell(title);
      cell(a.authors.join("; ")||"—");cell(a.year||"—");cell(a.doi||"—");cell(a.section||"Sin sección identificada");cell(R.categories[a.type]||R.categories.unknown);cell(a.references.length?a.references.length:(a.referencesStatus==="reviewed"?"0":"No detectadas"));
      const v=V.validate(a,options()),count=v.required.length+v.warnings.length;
      const status=document.createElement("span");status.className=v.required.length?"state error":count?"state warning":"state success";status.textContent=v.required.length?v.required.length+" error(es)":count?count+" aviso(s)":"Correcto";
      status.title=[...v.required,...v.warnings].join("; ");cell(status);
      const actions=document.createElement("div");
      const button=document.createElement("button");button.type="button";button.className="text-button";button.textContent="Editar";button.addEventListener("click",()=>edit(i));actions.append(button);
      const one=document.createElement("button");one.type="button";one.className="text-button";one.textContent="Solo este RIS";one.setAttribute("aria-label","Preparar RIS del artículo "+(i+1));
      one.addEventListener("click",()=>{articles.forEach((x,j)=>x.selected=j===i);$("select-type").value="custom";render();$("export-panel").scrollIntoView({block:"nearest"});});actions.append(one);
      const txt=document.createElement("button");txt.type="button";txt.className="text-button";txt.textContent="TXT referencias";txt.setAttribute("aria-label","Descargar referencias TXT del artículo "+(i+1));
      txt.addEventListener("click",()=>downloadReferenceText(a,i));actions.append(txt);
      cell(actions);body.append(row);
    }
    $("article-count").textContent=articles.length+" artículos";updateSelection();
  }
  function edit(i){
    editing=i;const a=articles[i];
    for(const [key,,type] of fields){
      // Las variantes alternativas no duplican el campo principal en el editor.
      const main=key==="titleVariants"?a.title:key==="abstractVariants"?a.abstract:null;
      els[key].value=type==="variants"?(a[key]||[]).filter(x=>main===null||x.text!==main||R.baseLang(x.lang)!==R.baseLang(key==="titleVariants"?a.titleLanguage:a.abstractLanguage)).map(x=>(x.lang||"")+" | "+x.text).join("\n"):type==="list"?a[key].join("\n"):a[key]||"";
    }
    $("edit-no-references").checked=a.referencesStatus==="reviewed"&&!a.references.length;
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
    a.referencesStatus=a.references.length?"found":$("edit-no-references").checked?"reviewed":"unknown";
    a.languageConflict=false;articles[editing]=R.normalize(a);$("edit-dialog").close();$("select-type").value="custom";render();diag("Cambios guardados en este análisis.","success");
  });
  for(const [id,checked] of [["sections-all",true],["sections-none",false]])$(id).addEventListener("click",()=>{articles.forEach(a=>a.selected=checked);$("select-type").value=checked?"all":"custom";render();});
  $("cancel-edit").addEventListener("click",()=>$("edit-dialog").close());
  $("select-all").addEventListener("change",e=>{articles.forEach(a=>a.selected=e.target.checked);$("select-type").value=e.target.checked?"all":"custom";render();});
  $("select-type").addEventListener("change",e=>{const type=e.target.value;if(type==="custom")return;articles.forEach(a=>a.selected=type==="all"||a.type===type);render();});
  $("validate-button").addEventListener("click",()=>{
    const records=selected(),v=V.validateSelection(records,options(true));
    const errors=v.reduce((s,x)=>s+x.required.length,0),warnings=v.reduce((s,x)=>s+x.warnings.length,0);
    diag("Validación: "+records.length+" artículos, "+errors+" errores y "+warnings+" avisos. Consulta el detalle de exportación.",errors?"error":warnings?"warning":"success");refreshExport();
  });
  for(const id of ["export-consent","partial-consent"])$(id).addEventListener("change",updateExportButtons);
  function prepareFile(withCitations=false){
    if(!prepared||prepared.errors||!prepared.records.length)return null;
    const data=R.serialize(prepared.records,options(withCitations));
    const filename=R.fileName(prepared.records[0],prepared.records.length,activeIssue.journal,withCitations);
    return {data,filename};
  }
  function showPreview(){
    for(const [withCitations,id,name] of [[false,"ris-preview","filename-preview"],[true,"citations-preview","citations-filename-preview"]]){
      const file=prepareFile(withCitations);if(!file)return;
      $(id).value=file.data;$(name).textContent=file.filename+" · "+new Blob([file.data]).size+" bytes";
    }
    $("preview-panel").hidden=false;$("preview-button").setAttribute("aria-expanded","true");
  }
  $("preview-button").addEventListener("click",()=>{
    if($("preview-panel").hidden)showPreview();
    else{$("preview-panel").hidden=true;$("preview-button").setAttribute("aria-expanded","false");}
  });
  function downloadBlob(data,name,type){
    const url=URL.createObjectURL(new Blob([data],{type}));
    const a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function downloadReferenceText(a,i){
    const name=T.fileName(a,i);
    downloadBlob(T.text(a),name,"text/plain;charset=utf-8");
    diag(a.references.length?"TXT de referencias preparado: "+name:"TXT vacío: no hay referencias recuperadas para este artículo.",a.references.length?"success":"warning");
  }
  $("download-reference-zip").addEventListener("click",()=>{
    if($("download-reference-zip").disabled||!prepared?.records.length)return;
    try{
      const file=T.archive(prepared.records,activeIssue.journal);
      downloadBlob(file.bytes,file.filename,"application/zip");
      diag("ZIP preparado con "+file.entries.length+" listados TXT: "+file.filename,"success");
    }catch(error){diag("No se pudo generar el ZIP: "+error.message,"error");}
  });
  for(const [id,withCitations] of [["download-button",false],["download-citations-button",true]])$(id).addEventListener("click",()=>{
    if($(id).disabled)return;
    const file=prepareFile(withCitations);if(!file)return;
    const url=URL.createObjectURL(new Blob([file.data],{type:"application/x-research-info-systems;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download=file.filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    diag("Archivo RIS preparado para descargar: "+file.filename,"success");
  });
  for(const [id,tabulated] of [["download-links",false],["download-tsv",true]])$(id).addEventListener("click",()=>{
    if($(id).disabled||!prepared?.records.length)return;
    const name=C.fileName(prepared.records[0],prepared.records.length,activeIssue.journal,tabulated);
    const data=C.serialize(prepared.records,{tabulated,pagination:prepared.pagination});
    const url=URL.createObjectURL(new Blob([data],{type:"text/csv;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    diag((tabulated?"CSV para NEXO preparado: ":"CSV completo preparado: ")+name,"success");
  });
  for(const [id,withCitations,previewId] of [["copy-ris",false,"ris-preview"],["copy-citations",true,"citations-preview"]])$(id).addEventListener("click",async()=>{
    // Copia el archivo original con saltos CRLF, no la versión normalizada del textarea.
    const file=prepareFile(withCitations);if(!file)return;
    try{await navigator.clipboard.writeText(file.data);diag("Texto RIS copiado.","success");}
    catch{$(previewId).focus();$(previewId).select();diag("Texto seleccionado. Pulsa Ctrl+C para copiar.","info");}
  });
  $("volume-form").addEventListener("submit",async e=>{
    e.preventDefault();const button=$("analyze-button"),progress=$("progress");if(loading)return;
    $("form-message").textContent="";articles=[];activeIssue={};partial=false;loading=true;render();$("results-panel").hidden=false;
    $("volume-title").textContent="Analizando volumen";$("volume-summary").textContent="";diag("Conectando con la revista…");
    button.disabled=true;button.textContent="Analizando…";progress.hidden=false;progress.removeAttribute("value");
    try{
      const r=await OJSParser.analyze($("volume-url").value.trim(),(done,total)=>{progress.max=total;progress.value=done;$("volume-summary").textContent=done+" de "+total+" artículos consultados";});
      activeIssue=r.issue;articles=r.articles.map(R.normalize);partial=!!(r.failures||r.truncated);
      $("volume-title").textContent=r.issue.title||"Artículos detectados";$("volume-summary").textContent=r.issue.journal;
      $("select-type").value="all";
      diag((r.oai.available?"OAI-PMH disponible. "+r.enriched+" registros enriquecidos. ":"OAI-PMH no confirmado; lectura HTML. ")+(r.failures?r.failures+" páginas no pudieron recuperarse. ":"")+(r.truncated?"Límite de análisis alcanzado; no se procesó el número completo.":"Revisa los metadatos antes de exportar."),partial?"warning":"success");
    }catch(err){$("volume-title").textContent="No se pudo analizar el volumen";diag(err.message||String(err),"error");}
    finally{loading=false;progress.hidden=true;button.disabled=false;button.textContent="Analizar volumen →";render();}
  });
  render();
})();
