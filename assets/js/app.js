(() => {
  "use strict";
  const $=id=>document.getElementById(id),R=RISExport,V=RISValidator;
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
  const options=()=>({withCitations:$("export-mode").value==="citations",bilingualTitle:$("export-bilingual").checked,sectionNote:$("export-section-note").checked,languageFormat:$("export-language").value,alternatives:$("export-alternatives").checked,workType:$("export-work-type").checked});
  function refreshExport(){
    prepared=null;$("preview-panel").hidden=true;$("ris-preview").value="";
    $("export-consent").checked=false;$("partial-consent").checked=false;
    const records=selected(),n=records.length;
    const citationMode=$("export-mode").value==="citations";
    $("export-alternatives").disabled=citationMode;$("export-section-note").disabled=citationMode;
    const referenceCount=records.reduce((sum,a)=>sum+a.references.length,0);
    $("citations-summary").textContent=referenceCount+" referencias en "+records.filter(a=>a.references.length).length+" de "+n+" artículos seleccionados."+(citationMode?" Se incluirán como N1 - References:.":" No se incluirán en el RIS normal.");
    $("export-panel").hidden=loading||articles.length===0;
    $("export-count").textContent=n+" registro(s)";
    const result=V.validateSelection(records,options());
    const errors=result.reduce((s,v)=>s+v.required.length,0),warnings=result.reduce((s,v)=>s+v.warnings.length,0);
    const el=$("export-feedback");el.className="diagnostic "+(errors?"error":warnings||partial?"warning":"success");
    el.textContent=!n?"Selecciona al menos un artículo.":errors?errors+" error(es) y "+warnings+" aviso(s). Corrige o deselecciona los registros con errores.":warnings?warnings+" aviso(s) en "+n+" registros. Revísalos antes de descargar.":n+" registros listos para exportar.";
    if(n&&partial)el.textContent+=" El análisis puede estar incompleto.";
    const list=$("export-issues-list");list.replaceChildren();
    for(const v of result){
      for(const [kind,items] of [["Error",v.required],["Aviso",v.warnings]])for(const msg of items){
        const li=document.createElement("li");li.textContent=kind+" · "+(v.article.title||"Sin título")+": "+msg;list.append(li);
      }
    }
    $("export-issues").hidden=!errors&&!warnings;$("export-issues").open=!!errors;
    $("export-consent-wrap").hidden=!warnings||!!errors;
    $("partial-consent-wrap").hidden=!partial||!n||!!errors;
    prepared={records,errors,warnings,options:options()};
    updateExportButtons();
  }
  function updateExportButtons(){
    const valid=prepared&&prepared.records.length&&!prepared.errors&&!loading;
    $("preview-button").disabled=!valid;
    $("download-links").disabled=!prepared||!prepared.records.length||loading;
    $("download-button").disabled=!valid||(prepared.warnings&&!$("export-consent").checked)||(partial&&!$("partial-consent").checked);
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
      one.addEventListener("click",()=>{articles.forEach((x,j)=>x.selected=j===i);$("select-type").value="custom";render();$("export-panel").scrollIntoView({block:"nearest"});if(!$("preview-button").disabled)showPreview();});actions.append(one);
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
    const records=selected(),v=V.validateSelection(records,options());
    const errors=v.reduce((s,x)=>s+x.required.length,0),warnings=v.reduce((s,x)=>s+x.warnings.length,0);
    diag("Validación: "+records.length+" artículos, "+errors+" errores y "+warnings+" avisos. Consulta el detalle de exportación.",errors?"error":warnings?"warning":"success");refreshExport();
  });
  for(const id of ["export-mode","export-language","export-alternatives","export-work-type","export-bilingual","export-section-note"])$(id).addEventListener("change",refreshExport);
  for(const id of ["export-consent","partial-consent"])$(id).addEventListener("change",updateExportButtons);
  function showPreview(){
    if(!prepared||prepared.errors||!prepared.records.length)return null;
    const data=R.serialize(prepared.records,prepared.options);
    const filename=R.fileName(prepared.records[0],prepared.records.length,activeIssue.journal,prepared.options.withCitations);
    $("ris-preview").value=data;$("filename-preview").textContent=filename+" · "+new Blob([data]).size+" bytes";
    $("preview-panel").hidden=false;return {data,filename};
  }
  $("preview-button").addEventListener("click",showPreview);
  $("download-button").addEventListener("click",()=>{
    if($("download-button").disabled)return;
    const file=showPreview();if(!file)return;
    const url=URL.createObjectURL(new Blob([file.data],{type:"application/x-research-info-systems;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download=file.filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    diag("Archivo RIS preparado para descargar: "+file.filename,"success");
  });
  $("download-links").addEventListener("click",()=>{
    if($("download-links").disabled||!prepared?.records.length)return;
    const name=R.fileName(prepared.records[0],prepared.records.length,activeIssue.journal).replace(/\.ris$/,"_enlaces_secciones.csv");
    const url=URL.createObjectURL(new Blob([R.linkCsv(prepared.records)],{type:"text/csv;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    diag("Listado de enlaces y secciones preparado: "+name,"success");
  });
  $("copy-ris").addEventListener("click",async()=>{
    // La vista previa de textarea normaliza sus saltos de línea; copiar el original CRLF.
    const file=showPreview();if(!file)return;
    try{await navigator.clipboard.writeText(file.data);diag("Texto RIS copiado.","success");}
    catch{$("ris-preview").focus();$("ris-preview").select();diag("Texto seleccionado. Pulsa Ctrl+C para copiar.","info");}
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
