/* Prueba funcional local con revistas simuladas. Requiere playwright y Chromium. */
const {chromium}=require("playwright");
const {readFile}=require("node:fs/promises");
const assert=require("node:assert/strict");
const path=require("node:path"),os=require("node:os");
const {pathToFileURL}=require("node:url");
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:["--no-sandbox"]});
 try {
 const page=await browser.newPage({viewport:{width:1366,height:900}});
 const base="https://revista.example.org/index.php/demo",issue=base+"/issue/view/25";
 const failures=[];page.on("pageerror",e=>failures.push(e.message));
 await page.route("https://fonts.googleapis.com/**",route=>route.abort());
 await page.route("https://revista.example.org/**",async route=>{
  const u=new URL(route.request().url());let body="",contentType="text/html";
  const isIssue=u.pathname.includes("/issue/view/");
  const k=Number(u.pathname.split("/").at(-1));
  const count=k===25?15:6;
  if(isIssue){
    body='<html><head><title>Vol. 13, núm. 2</title><meta name="citation_journal_title" content="Revista simulada"></head><body><div class="obj_issue_toc"><div class="section"><h2>Editorial</h2><article class="obj_article_summary"><h3 class="title"><a href="'+base+'/article/view/1">Editorial</a></h3></article></div><div class="section"><h2>Artículos de investigación</h2>';
    for(let i=2;i<=count;i++)body+='<article class="obj_article_summary"><h3 class="title"><a href="'+base+'/article/view/'+i+'">Artículo '+i+'</a></h3><a href="'+base+'/article/view/'+i+'/99">PDF</a></article>';
    body+='</div></div></body></html>';
  } else if(u.pathname.includes("/article/view/")){
    body='<html lang="es"><head><meta name="citation_title" content="'+(k===1?"Editorial":"Investigación "+k)+'"><meta name="citation_author" content="Pérez, Ana"><meta name="citation_author" content="José Núñez"><meta name="citation_language" content="es"><meta name="citation_publication_date" content="2025-06-01"><meta name="citation_doi" content="10.1234/test.'+k+'"><meta name="citation_volume" content="13"><meta name="citation_issue" content="2"><meta name="citation_firstpage" content="1"><meta name="citation_lastpage" content="10"><meta name="citation_issn" content="2708-6992"><meta name="citation_abstract" content="Wrong English abstract"><meta name="citation_keywords" content="educación; ciencia; education"></head><body><div class="page_article"><h2 class="subtitle">Research version</h2><div class="item references"><h2 class="label">Citas</h2><div class="value"><p>Autor A (2020). Primera referencia.</p><p>Autor B (2021). Segunda referencia.</p></div></div></div></body></html>';
  } else if(u.searchParams.get("verb")==="Identify"){
    contentType="text/xml";body='<OAI-PMH xmlns="http://www.openarchives.org/OAI/2.0/"><Identify><description><identifier><sampleIdentifier>oai:revista.example.org:article/1</sampleIdentifier></identifier></description></Identify></OAI-PMH>';
  } else if(u.searchParams.get("verb")==="GetRecord"){
    const id=u.searchParams.get("identifier").split("/").at(-1);
    contentType="text/xml";body='<OAI-PMH xmlns="http://www.openarchives.org/OAI/2.0/"><GetRecord><record><metadata><oai_dc:dc xmlns:oai_dc="http://www.openarchives.org/OAI/2.0/oai_dc/" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier>'+base+'/article/view/'+id+'</dc:identifier><dc:title xml:lang="es">'+(id==="1"?"Editorial":"Investigación "+id)+'</dc:title><dc:title xml:lang="en">Research '+id+'</dc:title><dc:language>spa</dc:language><dc:description xml:lang="en">Wrong English abstract</dc:description><dc:description xml:lang="es">Resultado p &amp;lt; 0,05</dc:description><dc:subject xml:lang="es">educación</dc:subject><dc:subject xml:lang="es">ciencia</dc:subject><dc:subject xml:lang="en">education</dc:subject><dc:creator>Pérez, Ana</dc:creator></oai_dc:dc></metadata></record></GetRecord></OAI-PMH>';
  }else return route.fulfill({status:404,body:"Not found",headers:{"access-control-allow-origin":"*"}});
  return route.fulfill({status:200,contentType,body,headers:{"access-control-allow-origin":"*"}});
 });
 await page.goto(pathToFileURL(path.resolve(__dirname,"../index.html")).href);
 for(const [id,count] of [[25,15],[26,6]]){
   await page.fill("#volume-url",base+"/issue/view/"+id);await page.click("#analyze-button");
   await page.waitForFunction(n=>document.querySelector("#article-count").textContent===n+" artículos"&&!document.querySelector("#analyze-button").disabled,count);
   assert.match(await page.locator("#diagnostics").innerText(),new RegExp(count+" registros enriquecidos"));
   await page.click("#validate-button");
   assert.match(await page.locator("#diagnostics").innerText(),/0 errores y 0 avisos/);
   await page.click("#preview-button");
   const preview=await page.locator("#ris-preview").inputValue();
   assert.equal((preview.match(/^TY  - JOUR$/gm)||[]).length,count);
   assert.match(preview,/Resultado p < 0,05/);
   const downloading=page.waitForEvent("download");await page.click("#download-button");const dl=await downloading;
   const bytes=await readFile(await dl.path());const result=bytes.toString("utf8");
   assert.equal((result.match(/^ER  - $/gm)||[]).length,count);
   assert.ok(result.includes("\r\n")&&!result.replace(/\r\n/g,"").includes("\n"));
   assert.ok(dl.suggestedFilename().endsWith(count+"-registros.ris"));
   assert.match(result,/SE  - Editorial/);assert.match(result,/SE  - Artículos de investigación/);
   assert.ok(!result.includes("N1  - References:"));
   const citedDownload=page.waitForEvent("download");await page.click("#download-citations-button");
   const cited=await readFile(await (await citedDownload).path(),"utf8");
   assert.match(cited,/SE  - Editorial/);assert.match(cited,/SE  - Artículos de investigación/);
   assert.equal((cited.match(/^N1  - References:/gm)||[]).length,count);
 }
 // Selección por secciones acumulativa, referencias y CSV del subconjunto.
 assert.equal(await page.locator("#section-list .section-option").count(),2);
 await page.click("#sections-none");
 assert.equal(await page.locator("#selection-count").innerText(),"0 de 6 seleccionados");
 assert.equal(await page.locator("#download-button").isEnabled(),false);
 await page.getByRole("checkbox",{name:"Seleccionar sección Artículos de investigación",exact:true}).check();
 assert.equal(await page.locator("#selection-count").innerText(),"5 de 6 seleccionados");
 await page.click("#preview-button");
 let citationsPreview=await page.locator("#citations-preview").inputValue();
 assert.equal((citationsPreview.match(/^N1  - References:/gm)||[]).length,5);
 assert.equal((citationsPreview.match(/^Autor B/gm)||[]).length,5);
 assert.ok(!citationsPreview.includes("TI  - Editorial"));
 assert.match(citationsPreview,/UR  - https:\/\/revista.example.org/);
 const csvDownload=page.waitForEvent("download");await page.click("#download-links");
 const csv=await readFile(await (await csvDownload).path(),"utf8");
 assert.match(csv,/Referencias bibliográficas/);
 const tsvDownload=page.waitForEvent("download");await page.click("#download-tsv");
 const tsv=await readFile(await (await tsvDownload).path(),"utf8");assert.match(tsv,/^anyo\tvolumen\tnumero\torden/);assert.ok(!tsv.includes("Primera referencia."));
 const refDownload=page.waitForEvent("download");await page.click("#download-reference-zip");
 const refFile=await refDownload;const refBytes=await readFile(await refFile.path());
 assert.equal(refBytes.readUInt32LE(0),0x04034b50);assert.equal(refBytes.readUInt16LE(refBytes.length-12),5);
 assert.match(refFile.suggestedFilename(),/\.zip$/);
 const oneDownload=page.waitForEvent("download");await page.getByRole("button",{name:"Descargar referencias TXT del artículo 2",exact:true}).click();
 const one=await oneDownload;
 assert.equal(await readFile(await one.path(),"utf8"),"Autor A (2020). Primera referencia.\r\n\r\nAutor B (2021). Segunda referencia.");
 assert.match(csv,/Artículos de investigación/);assert.ok(!csv.includes('"Editorial";'));
 await page.getByRole("checkbox",{name:"Seleccionar sección Editorial",exact:true}).check();
 assert.equal(await page.locator("#selection-count").innerText(),"6 de 6 seleccionados");
 await page.getByRole("checkbox",{name:"Seleccionar artículo 2",exact:true}).uncheck();
 assert.equal(await page.getByRole("checkbox",{name:"Seleccionar sección Artículos de investigación",exact:true}).evaluate(el=>el.indeterminate),true);
 await page.click("#preview-button");
 assert.ok(!(await page.locator("#ris-preview").inputValue()).includes("N1  - References:"));
 await page.selectOption("#select-type","editorial");
 assert.equal(await page.locator("#selection-count").innerText(),"1 de 6 seleccionados");
 await page.click("#preview-button");assert.equal(((await page.locator("#ris-preview").inputValue()).match(/^TY  - JOUR$/gm)||[]).length,1);
 await page.selectOption("#select-type","research");assert.equal(await page.locator("#selection-count").innerText(),"5 de 6 seleccionados");
 await page.getByRole("button",{name:"Preparar RIS del artículo 2"}).click();
 assert.equal(await page.locator("#selection-count").innerText(),"1 de 6 seleccionados");
 await page.click("#preview-button");assert.match(await page.locator("#ris-preview").inputValue(),/LA  - SPA/);
 await page.getByRole("button",{name:"Editar",exact:true}).nth(1).click();
 await page.fill("#edit-title","Título corregido");
 await page.fill("#edit-authors","");
 await page.getByRole("button",{name:"Guardar cambios"}).click();
 assert.equal(await page.locator("#download-button").isEnabled(),false);
 assert.equal(await page.locator("#preview-button").isEnabled(),false);
 await page.getByRole("button",{name:"Editar",exact:true}).nth(1).click();
 await page.fill("#edit-authors","Pérez, Ana");
 await page.fill("#edit-doi","");
 await page.getByRole("button",{name:"Guardar cambios"}).click();
 assert.equal(await page.locator("#download-button").isEnabled(),false);
 assert.equal(await page.locator("#preview-button").isEnabled(),true);
 await page.click("#preview-button");
 assert.match(await page.locator("#ris-preview").inputValue(),/TI  - Título corregido/);
 assert.ok(!(await page.locator("#ris-preview").inputValue()).includes("DO  - "));
 await page.check("#export-consent");assert.equal(await page.locator("#download-button").isEnabled(),true);
 assert.equal(await page.locator("#download-citations-button").isEnabled(),true);
 assert.ok(!(await page.locator("#ris-preview").inputValue()).includes("N1  - "));
 await page.screenshot({path:process.env.SCREENSHOT_PATH||path.join(os.tmpdir(),"ris-stage3-desktop.png"),fullPage:true});
 await page.setViewportSize({width:390,height:844});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
 await page.screenshot({path:path.join(os.tmpdir(),"ris-stage3-mobile.png"),fullPage:true});
 assert.deepEqual(failures,[]);
 console.log("OK navegador: 15 + 6 registros simulados, OAI, descarga real UTF-8/CRLF, selección por tipo/individual, idioma, edición, bloqueo de errores, consentimiento, móvil.");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
