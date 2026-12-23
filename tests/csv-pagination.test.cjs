const assert=require("node:assert/strict"),R=require("../assets/js/ris.js"),P=require("../assets/js/pagination.js"),C=require("../assets/js/csv.js");
const base={title:"Investigación, «sesgo»",titleLanguage:"es",subtitle:"Un subtítulo",authors:["Pérez, Ana","García, Juan"],journal:"Revista ficticia",year:"2025",volume:"2",issue:"1",firstPage:"1",lastPage:"14",issn:["1234-5678"],doi:"10.1234/test",url:"https://example.org/article/view/1",language:"es",abstract:"Texto con \"comillas\" y punto; coma",abstractLanguage:"es",keywordVariants:[{lang:"es",text:"gestión"},{lang:"en",text:"management"}],titleVariants:[{lang:"en",text:"Research"}],abstractVariants:[{lang:"en",text:"English abstract"}],type:"research",section:"Investigación",references:["Autor A (2020). A; B.","Autor B (2021). \"C\"."],selected:true};
const records=[base,{...base,title:"=FAKE()",section:"Editorial",firstPage:"1",lastPage:"12",doi:"10.1234/test2",url:"https://example.org/article/view/2",references:[]}];
const p=P.analyze(records);
assert.equal(p.independent,2);assert.equal(p.overlaps,0);
assert.equal(P.analyze([{...base,firstPage:"1",lastPage:"14"},{...base,firstPage:"10",lastPage:"30"}]).overlaps,2);
assert.equal(P.analyze([{...base,firstPage:"1",lastPage:"14"},{...base,firstPage:"15",lastPage:"30"}]).overlaps,0);
assert.equal(P.analyze([{...base,firstPage:"",lastPage:""}]).missing,1);
assert.equal(P.analyze([{...base,issue:"1"},{...base,issue:"2"}]).independent,0);
assert.equal(P.analyze([{...base,firstPage:"e123",lastPage:""}]).items[0].type,"No determinada");
assert.equal(P.analyze([{...base,firstPage:"14",lastPage:"1"}]).items[0].type,"No determinada");
assert.equal(R.serialize(records,{withCitations:true}).match(/^SP  - 1$/gm).length,2);
// Parser de celdas entrecomilladas con separador arbitrario, inclusivo de saltos dentro de celda.
function parse(data,delimiter){
 const s=data.replace(/^\uFEFF/,""),out=[];let row=[],cell="",quoted=false;
 for(let i=0;i<s.length;i++){
  const ch=s[i];
  if(ch==='"'){if(quoted&&s[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}
  else if(!quoted&&ch===delimiter){row.push(cell);cell="";}
  else if(!quoted&&ch==="\r"&&s[i+1]==="\n"){row.push(cell);out.push(row);row=[];cell="";i++;}
  else cell+=ch;
 }
 assert.equal(quoted,false);assert.equal(row.length,0);assert.equal(cell,"");return out;
}
for(const tabulated of [false]){
 const file=C.serialize(records,{tabulated});
 assert.equal(file.startsWith("\uFEFF"),!tabulated);
 if(tabulated)assert.equal(file.split("\r\n").length,4);
 const lines=parse(file,tabulated?"\t":";");
 assert.equal(lines.length,3);assert.deepEqual(lines[0],C.headers);
 for(const line of lines)assert.equal(line.length,C.headers.length);
 const obj=Object.fromEntries(C.headers.map((h,i)=>[h,lines[1][i]]));
 assert.equal(obj["Sección editorial"],"Investigación");assert.equal(obj["Página inicial"],"1");assert.equal(obj["Página final"],"14");
 assert.equal(obj["Paginación detectada"],"Independiente probable");
 assert.equal(obj["Resumen"],'Texto con "comillas" y punto; coma');
 assert.equal(obj["Título en inglés"],"Research");assert.equal(obj["Idioma ISO 639-2"],"SPA");
 assert.equal(obj["Descriptores"],tabulated?'["gestión"]':"gestión");
 assert.deepEqual(JSON.parse(obj["Descriptores por idioma (JSON)"]).map(x=>x.lang),["es","en"]);
 assert.equal(obj["Número de referencias"],"2");
 assert.deepEqual(tabulated?JSON.parse(obj["Referencias bibliográficas"]):obj["Referencias bibliográficas"].split("\n"),base.references);
 assert.deepEqual(tabulated?JSON.parse(obj["Autores"]):obj["Autores"].split("\n"),base.authors);
 assert.equal(lines[2][C.headers.indexOf("Título")],"'=FAKE()");
 assert.match(C.fileName(base,2,"",tabulated),tabulated?/_tabulado_prueba_NEXO\.csv$/:/_completo\.csv$/);
}
const tsv=C.serialize(records,{tabulated:true});
assert.equal(tsv.startsWith("\uFEFF"),false);
assert.equal(tsv.split("\r\n").length,4);
const nexo=parse(tsv,"\t");
assert.deepEqual(nexo[0],C.nexoHeaders);
assert.equal(nexo[0].length,64);
const obj=Object.fromEntries(nexo[0].map((h,i)=>[h,nexo[1][i]]));
assert.equal(obj.anyo,"2025");
assert.equal(obj.seccion,"Investigación");assert.equal(obj.clase,"ARTICULO");
assert.equal(obj.titulo,"Investigación, «sesgo»: Un subtítulo");assert.equal(obj.idioma,"es");
assert.equal(obj.autores,"Ana Pérez; Juan García");
assert.equal(obj.paginaIni,"1");assert.equal(obj.paginaFin,"14");assert.equal(obj.paginacion,"1-14");
assert.equal(obj.resumen_es,base.abstract);assert.equal(obj.idioma_resumen,"SPA");assert.equal(obj.palabrasclave,"gestión");
assert.equal(obj.enlace_es,base.url);assert.equal(obj.enlaces,"es|"+base.url);
assert.ok(!nexo[0].some(k=>/referencia|cita/i.test(k)));assert.ok(!tsv.includes("Autor A (2020)"));
assert.match(C.fileName(base,2,"",true),/_NEXO\.csv$/);
assert.equal(nexo[2][nexo[0].indexOf("titulo")],"'=FAKE(): Un subtítulo");
const withColon={...base,title:"Titulo: Subtítulo original",subtitle:"",titleVariants:[{lang:"en",text:"Translated title"}]};
const translated=C.nexoRows([{...base,title:"Título español",subtitle:"",titleVariants:[{lang:"en",text:"English title"}]},withColon]);
assert.equal(translated.rows[0][translated.headers.indexOf("titulo")],"Título español: English title");
assert.equal(translated.rows[1][translated.headers.indexOf("titulo")],"Titulo: Subtítulo original");
const en={...base,language:"en",titleLanguage:"en",title:"Research",abstractLanguage:"en",abstract:"Abstract",abstractVariants:[],keywordVariants:[{lang:"en",text:"research"}],subtitle:"",titleVariants:[]};
const multi=C.nexoRows([base,en]);
assert.equal(multi.rows[1][multi.headers.indexOf("resumen_en")],"Abstract");
assert.equal(multi.rows[1][multi.headers.indexOf("resumen_es")],"");
assert.equal(multi.rows[1][multi.headers.indexOf("enlace_en")],base.url);
assert.equal(multi.rows[1][multi.headers.indexOf("enlace_es")],"");
console.log("OK: CSV editorial, CSV NEXO 04A, páginas, sección, idioma, autores, títulos y enlaces, sin referencias en NEXO.");
