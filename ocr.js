/* Lectura de dietas sin IA: OCR en el navegador (Tesseract.js) + reglas sencillas */
let ocrText="",ocrMsg="",ocrBusy=false,ocrFrom="",ocrTo="";

function parseDiet(txt,toItem){
  const DAY=/^(?:(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)|(?:opci[oó]n|d[ií]a)\s*(\d+))\b[\s:.\-–]*/i;
  const MEAL=/^(comida|almuerzo|cena|desayuno|merienda|media ma[ñn]ana)\b[\s:.\-–]*/i;
  const days=[];let day=null,key=null;
  for(let line of txt.split("\n")){
    line=line.replace(/^[\s|•*·\-–]+/,"").trim();if(!line)continue;
    let m=line.match(DAY);
    if(m){day={dia:m[1]?m[1][0].toUpperCase()+m[1].slice(1).toLowerCase():"Opción "+m[2]};days.push(day);key=null;line=line.slice(m[0].length)}
    m=line.match(MEAL);
    if(m){const n=m[1].toLowerCase();key=n==="cena"?"cena":(n==="comida"||n==="almuerzo")?"comida":null;line=line.slice(m[0].length)}
    if(!day||!key||!line)continue;
    (day[key]||=[]).push(line);
  }
  const meal=lines=>({plato:lines.join("\n"),ingredientes:lines.join(", ").split(/,(?!\d)|[+;]/).map(x=>toItem(x.replace(/\.$/,""))).filter(Boolean)});
  return days.filter(d=>d.comida||d.cena).map(d=>({dia:d.dia,...(d.comida&&{comida:meal(d.comida)}),...(d.cena&&{cena:meal(d.cena)})}));
}

function loadScript(url){return new Promise((resolve,reject)=>{const script=document.createElement("script");script.src=url;script.onload=resolve;script.onerror=reject;document.head.append(script)})}
async function extractText(list,progress){
  if(!window.pdfjsLib&&list.some(f=>f.type==="application/pdf"||/\.pdf$/i.test(f.name)))await loadScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js");
  if(!window.Tesseract)await loadScript("https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js");
  let worker=null,out="";
  const ocr=async img=>{
    worker||=await Tesseract.createWorker("spa");
    return (await worker.recognize(img)).data.text;
  };
  try{
    for(let n=0;n<list.length;n++){
      const f=list[n];progress(`Leyendo archivo ${n+1} de ${list.length}…`);
      if(f.type!=="application/pdf"&&!/\.pdf$/i.test(f.name)){out+=await ocr(f)+"\n";continue}
      pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
      const pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise;
      for(let i=1;i<=pdf.numPages;i++){
        const page=await pdf.getPage(i);
        let t=(await page.getTextContent()).items.map(x=>x.str+(x.hasEOL?"\n":" ")).join("");
        if(t.trim().length<30){
          const vp=page.getViewport({scale:2}),c=document.createElement("canvas");c.width=vp.width;c.height=vp.height;
          await page.render({canvasContext:c.getContext("2d"),viewport:vp}).promise;t=await ocr(c);
        }
        out+=t+"\n";
      }
    }
  }finally{if(worker)await worker.terminate()}
  return out;
}

function ocrForm(v){
  ocrFrom||=now();ocrTo||=add(now(),27);
  const input=el("input",{type:"file",accept:"image/*,application/pdf",multiple:true,onchange:()=>{files=[...files,...input.files];render()}});
  const read=el("button",{className:"pri",disabled:ocrBusy||!files.length,textContent:ocrBusy?"Leyendo…":"Leer archivos",onclick:async()=>{
    const epoch=accountEpoch;ocrBusy=true;ocrMsg="Preparando el lector…";render();
    try{const result=await extractText([...files],m=>{if(epoch===accountEpoch){ocrMsg=m;render()}});if(epoch!==accountEpoch)return;ocrText+=result;files=[];ocrMsg="Revisa el texto y corrígelo antes de guardar."}
    catch(e){if(epoch!==accountEpoch)return;ocrMsg="No se pudo leer. Comprueba la conexión o prueba con otra captura."}
    ocrBusy=false;render()}});
  const area=el("textarea",{rows:9,value:ocrText,placeholder:"Lunes\nComida: pollo con arroz\nCena: tortilla y ensalada",oninput:()=>ocrText=area.value});
  const keep=el("button",{className:"pri",textContent:"Guardar menú",onclick:()=>{
    const days=parseDiet(ocrText,l=>parse(l,[]));
    if(!days.length){ocrMsg="No encuentro días con comida o cena. Ordena el texto como en el ejemplo.";return render()}
    if(ocrTo<ocrFrom){ocrMsg="La fecha final no puede ser anterior a la inicial.";return render()}
    const id="plan-"+Date.now();S[id]={from:ocrFrom,to:ocrTo,created:Date.now(),days};save(id);
    ocrText="";ocrMsg="";tab="hoy";go(ocrFrom<=now()&&now()<=ocrTo?now():ocrFrom)}});
  v.append(el("div",{className:"card"},el("p",{textContent:"Sube fotos o un PDF, o pega el texto directamente. Revisa el menú antes de guardarlo."}),
    field("La empiezo el",ocrFrom,x=>ocrFrom=x),field("Hasta el",ocrTo,x=>ocrTo=x),input,
    el("p",{className:"mut",textContent:files.map(f=>f.name).join(", ")}),read,el("p",{textContent:ocrMsg}),area,keep));
}
