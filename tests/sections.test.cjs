const assert=require("node:assert/strict"),R=require("../assets/js/ris.js"),V=require("../assets/js/validator.js");
const base={title:"Título en español",titleLanguage:"es",subtitle:"Published subtitle",authors:["Autor, Ana"],journal:"Revista",year:"2025",volume:"1",issue:"1",firstPage:"1",lastPage:"3",issn:["1234-5678"],doi:"10.1234/one",url:"https://example.org/index.php/revista/article/view/1",language:"SPA",abstract:"Resumen",abstractLanguage:"es",keywordVariants:[{lang:"es",text:"ciencia"}],type:"research",section:"Investigación",references:Array.from({length:34},(_,i)=>"Autor "+(i+1)+" (2024). Obra."),selected:true};
const records=[base,{...base,title:"Segunda",section:"investigación",doi:"10.1234/two",url:base.url+"2"},{...base,title:"Editorial",section:"Editorial",type:"editorial",references:[],referencesStatus:"reviewed",doi:"10.1234/three",url:base.url+"3"},{...base,title:"Sin sección",section:"",doi:"10.1234/four",url:base.url+"4"}];
const groups=R.sectionGroups(records);
assert.deepEqual(groups.map(g=>[g.label,g.articles.length]),[["Investigación",2],["Editorial",1],["Sin sección identificada",1]]);
const citations=R.serialize([base],{withCitations:true,bilingualTitle:true,alternatives:true});
assert.match(citations,/TI  - Título en español: Published subtitle/);
assert.match(citations,/UR  - https:\/\/example.org\/index.php\/revista\/article\/view\/1/);
assert.equal((citations.match(/^N1  - References:/gm)||[]).length,1);
assert.equal((citations.match(/; \r\n/g)||[]).length,33);
assert.match(citations,/Autor 34 \(2024\)\. Obra\.\r\nER  - \r\n$/);
assert.match(citations,/SE  - Investigación/);assert.ok(!citations.includes("Sección editorial:"));
const normal=R.serialize([base],{});
assert.match(normal,/SE  - Investigación/);assert.ok(!normal.includes("N1  - References:"));
assert.ok(!V.validate(records[2],{withCitations:true}).warnings.some(x=>x.includes("No se detectaron referencias")));
assert.ok(V.validate({...base,references:[],referencesStatus:"unknown"},{withCitations:true}).warnings.some(x=>x.includes("No se detectaron referencias")));
assert.equal(R.normalize({...base,references:["A","A"]}).references.length,2);
for(const withCitations of [false,true]){
 const output=R.serialize(records,{withCitations,bilingualTitle:true});
 const sections=output.split(/\r\n\r\n/).map(record=>record.match(/^SE  - (.*)$/m)?.[1]||"");
 assert.deepEqual(sections,["Investigación","investigación","Editorial",""]);
 assert.equal((output.match(/^UR  - /gm)||[]).length,4);
 assert.equal((output.match(/^N1  - References:/gm)||[]).length,withCitations?3:0);
 assert.ok(V.validate(records[3],{withCitations}).warnings.some(x=>x.includes("Sin sección editorial")));
}
const csv=R.linkCsv([base,{...base,title:"=FORMULA()",section:"Editorial"}]);
assert.match(csv,/Investigación/);assert.ok(csv.includes("'=FORMULA()"));assert.match(csv,/;"34"/);
console.log("OK: grupos editoriales, desconocidos, 34 referencias en estructura validada, título completo, UR, CSV y revisión.");
