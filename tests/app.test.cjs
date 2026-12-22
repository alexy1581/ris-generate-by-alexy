/* Ensayo del flujo de controles sin navegador: DOM mínimo y análisis simulado. */
const assert=require("node:assert/strict"),{readFileSync}=require("node:fs"),vm=require("node:vm");
const R=require("../assets/js/ris.js"),V=require("../assets/js/validator.js");
const html=readFileSync(require.resolve("../index.html"),"utf8");
class Element{
  constructor(){this.value="";this.checked=false;this.hidden=false;this.disabled=false;this.children=[];this.events={};this.textContent="";this.className="";this.open=false;}
  append(...args){this.children.push(...args);}
  replaceChildren(...args){this.children=[...args];}
  insertCell(){const cell=new Element();this.append(cell);return cell;}
  add(x){this.append(x);}
  addEventListener(n,fn){(this.events[n]??=[]).push(fn);}
  setAttribute(){}
  removeAttribute(){}
  showModal(){this.open=true;}
  close(){this.open=false;}
  scrollIntoView(){}
  focus(){}
  select(){}
  click(){return this.fire("click");}
  remove(){}
  fire(n){return Promise.all((this.events[n]||[]).map(fn=>fn({preventDefault(){},target:this})));}
}
const elements=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Element()]));
const $=id=>{assert.ok(elements[id],"Falta elemento HTML "+id);return elements[id];};
$("export-language").value="iso3";$("export-work-type").checked=true;$("export-alternatives").checked=false;
const document={getElementById:$,createElement:()=>new Element(),body:new Element()};
const sample={title:"Artículo de prueba",authors:["Pérez, Ana"],year:"2025",journal:"Revista de prueba",volume:"13",issue:"2",firstPage:"1",lastPage:"5",issn:["2708-6992"],doi:"10.1234/prueba",url:"https://example.org/index.php/revista/article/view/1",language:"es",abstract:"Un resultado.",abstractLanguage:"es",keywordVariants:[{lang:"es",text:"educación"}],titleVariants:[{lang:"en",text:"Test article"}],abstractVariants:[{lang:"en",text:"A result."}],type:"research",section:"Artículos de investigación",references:["Autor A (2020). Primera referencia.","Autor B (2021). Segunda referencia."],source:"HTML + OAI-PMH",selected:true};
let partial=false,gotBlob,extra=false;
const context={document,window:{},RISExport:R,RISValidator:V,OJSParser:{analyze:async (_,progress)=>{
 progress(2,2);return {articles:[sample,{...sample,title:"Editorial",type:"editorial",section:"Editorial",references:[],doi:"10.1234/another",url:sample.url+"2"},...(extra?[{...sample,title:"Segundo artículo",doi:"10.1234/third",url:sample.url+"3"}]:[])],issue:{title:"Vol 13, 2",journal:sample.journal},oai:{available:true},enriched:2,failures:partial?1:0,truncated:false};
}},Node:Element,Option:class{},Blob,URL:{createObjectURL:b=>{gotBlob=b;return "blob:test";},revokeObjectURL(){}},setTimeout:()=>{},navigator:{clipboard:{writeText:async()=>{}}}};
vm.runInNewContext(readFileSync(require.resolve("../assets/js/app.js"),"utf8"),context);
(async()=>{
 await $("volume-form").fire("submit");
 assert.equal($("article-count").textContent,"2 artículos");
 assert.equal($("selection-count").textContent,"2 de 2 seleccionados");
 assert.equal($("download-button").disabled,false);
 await $("preview-button").click();
 assert.equal(($("ris-preview").value.match(/^TY  - JOUR$/gm)||[]).length,2);
 await $("download-button").click();
 assert.match(await gotBlob.text(),/\r\nER  - \r\n/);
 // Selección editorial múltiple, parcial y exportación de solo el subconjunto.
 assert.equal($("section-list").children.length,2);
 await $("sections-none").click();assert.equal($("selection-count").textContent,"0 de 2 seleccionados");assert.equal($("download-button").disabled,true);
 let check=$("section-list").children[0].children[0];check.checked=true;await check.fire("change");
 assert.equal($("selection-count").textContent,"1 de 2 seleccionados");
 $("export-mode").value="citations";await $("export-mode").fire("change");await $("preview-button").click();
 assert.match($("ris-preview").value,/N1  - References: Autor A \(2020\). Primera referencia.; \r\nAutor B/);
 assert.ok(!$("ris-preview").value.includes("TI  - Editorial"));
 assert.equal($("export-alternatives").disabled,true);
 await $("download-links").click();
 let csv=await gotBlob.text();assert.match(csv,/Artículos de investigación/);assert.ok(!csv.includes('"Editorial";'));
 let second=$("section-list").children[1].children[0];second.checked=true;await second.fire("change");assert.equal($("selection-count").textContent,"2 de 2 seleccionados");
 $("export-mode").value="normal";await $("export-mode").fire("change");await $("preview-button").click();
 assert.ok(!$("ris-preview").value.includes("N1  - References:"));
 await $("sections-all").click();assert.equal($("selection-count").textContent,"2 de 2 seleccionados");
 $("select-type").value="research";await $("select-type").fire("change");
 assert.equal($("selection-count").textContent,"1 de 2 seleccionados");
 $("export-language").value="iso2";await $("export-language").fire("change");await $("preview-button").click();
 assert.match($("ris-preview").value,/LA  - es/);
 assert.match($("ris-preview").value,/TI  - Artículo de prueba/);
 $("export-language").value="iso3";await $("export-language").fire("change");
 // Primer botón de la última celda = editar.
 await $("articles-body").children[0].children.at(-1).children[0].children[0].click();
 assert.equal($("edit-dialog").open,true);
 const fields=$("edit-fields").children.map(x=>x.children[0]);
 // Campo autores ocupa posición 1; título posición 0.
 fields[0].value="Título cambiado";fields[1].value="";
 await $("edit-form").fire("submit");assert.equal($("download-button").disabled,true);assert.equal($("preview-button").disabled,true);
 await $("articles-body").children[0].children.at(-1).children[0].children[0].click();
 fields[1].value="Pérez, Ana";fields[3].value="";
 await $("edit-form").fire("submit");assert.equal($("download-button").disabled,true);assert.equal($("preview-button").disabled,false);
 await $("preview-button").click();assert.match($("ris-preview").value,/TI  - Título cambiado/);
 $("export-consent").checked=true;await $("export-consent").fire("change");assert.equal($("download-button").disabled,false);
 partial=true;await $("volume-form").fire("submit");assert.equal($("download-button").disabled,true);
 $("partial-consent").checked=true;await $("partial-consent").fire("change");assert.equal($("download-button").disabled,false);
 // Sección con varios artículos, selección parcial y corrección manual de sección.
 partial=false;extra=true;await $("volume-form").fire("submit");
 assert.equal($("selection-count").textContent,"3 de 3 seleccionados");
 const row=$("articles-body").children[2].children[0].children[0];row.checked=false;await row.fire("change");
 assert.equal($("section-list").children[0].children[0].indeterminate,true);
 assert.equal($("selection-count").textContent,"2 de 3 seleccionados");
 await $("articles-body").children[2].children.at(-1).children[0].children[0].click();
 const sectionField=$("edit-fields").children.map(x=>x.children[0])[14];
 sectionField.value="Reseñas";
 await $("edit-form").fire("submit");
 assert.equal($("section-list").children.length,3);
 assert.equal($("section-list").children[2].children[1].textContent,"Reseñas");
 assert.equal($("section-list").children[2].children[0].checked,false);
 console.log("OK: flujo de controles con DOM simulado, edición, selección, descarga Blob, idioma, bloqueo, confirmación de análisis parcial.");
})().catch(e=>{console.error(e);process.exit(1)});
