// Fontes de palavras do legado 01f944dd, com carregamento local das bibliotecas.
export function criarFontePdf(pdfjs,criarWorker){
 const ESCALA_OCR=300/72;
  function interrompido(sinal) {
    if (sinal && sinal.cancelado) {
      var e = new Error('Leitura cancelada.');
      e.cancelado = true;
      throw e;
    }
  }
  function textoDaPagina(pagina) {
    var vp = pagina.getViewport({ scale: 1 });
    return pagina.getTextContent().then(function (tc) {
      var tokens = [];
      tc.items.forEach(function (item) {
        if (!item.str || !item.str.trim()) return;
        var tx = pdfjs.Util.transform(vp.transform, item.transform);
        var altura = Math.hypot(tx[2], tx[3]) || 8;
        tokens.push({ texto: item.str, x0: tx[4], x1: tx[4] + item.width, y0: tx[5] - altura, y1: tx[5], conf: 100 });
      });
      return { largura: vp.width, altura: vp.height, tokens: tokens };
    });
  }
  function palavrasDoTsv(tsv, escala) {
    var linhas = String(tsv || '').split('\n');
    var tokens = [];
    linhas.forEach(function (l, i) {
      var c = l.split('\t');
      if (c.length < 12 || c[0] !== '5') return; // nível 5 = palavra
      var texto = c[11];
      if (!texto || !texto.trim()) return;
      var x = +c[6], y = +c[7], w = +c[8], h = +c[9];
      tokens.push({ texto: texto, x0: x / escala, x1: (x + w) / escala, y0: y / escala, y1: (y + h) / escala, conf: +c[10] });
    });
    return tokens;
  }
  function ocrDaPagina(pdf, num, worker, sinal) {
    var canvas;
    return pdf.getPage(num).then(function (pagina) {
      var vp = pagina.getViewport({ scale: ESCALA_OCR });
      canvas = document.createElement('canvas');
      canvas.width = Math.ceil(vp.width);
      canvas.height = Math.ceil(vp.height);
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      return pagina.render({ canvasContext: ctx, viewport: vp }).promise.then(function () { return vp; });
    }).then(function (vp) {
      interrompido(sinal);
      return worker.recognize(canvas, { tessedit_pageseg_mode: '6' }, { tsv: true }).then(function (r) {
        var tokens = palavrasDoTsv(r.data.tsv, ESCALA_OCR);
        var pag = { numero: num, largura: vp.width / ESCALA_OCR, altura: vp.height / ESCALA_OCR, tokens: tokens, tokensNumericos: null };
        var regiao = regiaoNumerica(tokens, ESCALA_OCR, canvas);
        if (!regiao) return pag;
        interrompido(sinal);
        return worker.recognize(canvas, { tessedit_pageseg_mode: '6', tessedit_char_whitelist: '0123456789', rectangle: regiao }, { tsv: true }).then(function (r2) {
          pag.tokensNumericos = palavrasDoTsv(r2.data.tsv, ESCALA_OCR);
          return pag;
        });
      });
    }).then(function (pag) {
      if (canvas) { canvas.width = 0; canvas.height = 0; }
      return pag;
    });
  }
  function regiaoNumerica(tokens, escala, canvas) {
    var aula = null, trab = null;
    tokens.forEach(function (t) {
      var r = String(t.texto).toLowerCase();
      if (!aula && r === 'aula') aula = t;
      if (!trab && /^trab\.?$/.test(r)) trab = t;
    });
    if (!aula || !trab || Math.abs(aula.y0 - trab.y0) > 4) return null;
    var cAula = (aula.x0 + aula.x1) / 2, cTrab = (trab.x0 + trab.x1) / 2;
    var passo = cTrab - cAula;
    if (!(passo > 5)) return null;
    var esquerda = Math.max(0, Math.round((cAula - passo * 0.5) * escala));
    return { left: esquerda, top: 0, width: canvas.width - esquerda, height: canvas.height };
  }
 return async function ler(bytes,{sinal={},aoProgredir=()=>{}}={}){
  const tarefa=pdfjs.getDocument({data:new Uint8Array(bytes),isEvalSupported:false});let worker;
  try{
   const pdf=await tarefa.promise,paginas=[];
   if(pdf.numPages>300)throw new Error('O relatório excede 300 páginas. Divida-o por habilitação.');
   for(let n=1;n<=pdf.numPages;n++){interrompido(sinal);aoProgredir('Lendo a página '+n+' de '+pdf.numPages+'…');paginas.push({...await textoDaPagina(await pdf.getPage(n)),numero:n});}
   if(paginas.filter(p=>p.tokens.reduce((n,t)=>n+t.texto.replace(/\s/g,'').length,0)>=40).length/paginas.length>=0.5)return {paginas,modo:'texto'};
   aoProgredir('Preparando o OCR local em português…');worker=await criarWorker();const ocr=[];
   for(let n=1;n<=pdf.numPages;n++){interrompido(sinal);aoProgredir('OCR: página '+n+' de '+pdf.numPages+'…');ocr.push(await ocrDaPagina(pdf,n,worker,sinal));}
   return {paginas:ocr,modo:'ocr'};
  }finally{if(worker)await worker.terminate();await tarefa.destroy();}
 };
}
