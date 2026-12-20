// Leitura manual de todos os casos. Salvar no editor, nao implantar.
function diagnosticarFormatosGmailP3(){
 var docs=__DOCUMENTOS_JSON__;
 var resumo={conferencia_drive_formatos_p3:'INTERROMPIDA',somente_leitura:true,envio_direto:'NAO_CONFERIDO',identificadores_privados:'OMITIDOS',casos:[]};
 function parar(c){var e=new Error(c);e.codigoSeguro=c;throw e;}
 try{
  var uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
  if(!Array.isArray(docs)||docs.length!==8||docs.some(function(d){return !uuid.test(d.documento)||!/^[0-9a-f]{64}$/.test(d.sha256)||!/^GRADIP - (?:Formatos P3 - [A-Z0-9_]+|Ensaio Gmail P3) - [0-9a-f]{8}\.(?:pdf|png|jpg)$/.test(d.nome);}))parar('PLANO_DRIVE_INVALIDO');
  var props=PropertiesService.getScriptProperties();
  if(props.getProperty('AMBIENTE')!=='homologacao'||props.getProperty('CLIENTE')!=='ADAPTADOR_WORKSPACE'||String(props.getProperty('WORKER_URL')||'').replace(/\/+$/,'')!=='https://gradip-banco-homologacao.gradip-usp.workers.dev')parar('PROJETO_NAO_CONFERE_COM_HOMOLOGACAO');
  if(props.getProperty('ENVIO_DIRETO')!==null)parar('REMOVA_ENVIO_DIRETO_E_SALVE');resumo.envio_direto='PROPRIEDADE_AUSENTE';
  var pasta=props.getProperty('PASTA_RECEBIDOS_ID');if(typeof pasta!=='string'||!/^[A-Za-z0-9_-]{10,200}$/.test(pasta))parar('PASTA_RECEBIDOS_INVALIDA');
  var base="'"+pasta+"' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'";
  function listar(q,campos,n){return Drive.Files.list({q:q,fields:campos+',nextPageToken',pageSize:n||2,supportsAllDrives:true,includeItemsFromAllDrives:true});}
  var gerais=listar(base,'files(id)',7),ids=[];
  resumo.arquivos_totais_recebidos=(gerais.files||[]).length;resumo.mais_arquivos_recebidos=!!gerais.nextPageToken;
  if(resumo.arquivos_totais_recebidos!==6||gerais.nextPageToken)parar('QUANTIDADE_DE_ARQUIVOS_DIVERGENTE');
  for(var i=0;i<docs.length;i++){
   var d=docs[i],r={caso:d.caso,resultado:'PENDENTE'};resumo.casos.push(r);
   var marca=listar(base+" and appProperties has { key='gradipDocumento' and value='"+d.documento+"' }",'files(id,name,size,appProperties)');
   var nome=listar(base+" and name='"+d.nome+"'",'files(id)');
   r.arquivos_com_marca=(marca.files||[]).length;r.arquivos_com_nome=(nome.files||[]).length;
   if(marca.nextPageToken||nome.nextPageToken)parar('ARQUIVOS_DUPLICADOS');
   if(!d.aceito){if(r.arquivos_com_marca!==0||r.arquivos_com_nome!==0)parar('ARQUIVO_RECUSADO_PRESENTE');r.sem_arquivo_recusado=true;r.resultado='OK';continue;}
   if(r.arquivos_com_marca!==1||r.arquivos_com_nome!==1)parar('ARQUIVO_AUSENTE_OU_DUPLICADO');
   var f=marca.files[0];if(f.id!==nome.files[0].id||f.name!==d.nome||!f.appProperties||f.appProperties.gradipDocumento!==d.documento||Number(f.size)!==d.tamanho_bytes)parar('METADADOS_DIVERGENTES');
   if(ids.indexOf(f.id)>=0||!(gerais.files||[]).some(function(g){return g.id===f.id;}))parar('ARQUIVOS_DIVERGENTES');ids.push(f.id);
   var bytes=DriveApp.getFileById(f.id).getBlob().getBytes(),sig={PDF:[37,80,68,70,45],PNG:[137,80,78,71,13,10,26,10],JPEG:[255,216,255]}[d.formato];
   r.tamanho_bytes=bytes.length;r.assinatura_confere=!!sig&&sig.every(function(b,j){return (bytes[j]&255)===b;});
   var sha=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,bytes).map(function(b){return ('0'+(b&255).toString(16)).slice(-2);}).join('');
   r.sha256_confere=sha===d.sha256;
   if(bytes.length!==d.tamanho_bytes||!r.assinatura_confere||!r.sha256_confere)parar('CONTEUDO_DIVERGENTE');
   r.resultado='OK';bytes=null;
  }
  if(ids.length!==6)parar('COBERTURA_DIVERGENTE');
  resumo.arquivos_novos_conferidos=5;resumo.positivo_anterior_preservado=true;resumo.sem_arquivos_recusados=true;resumo.conferencia_drive_formatos_p3='OK';
 }catch(e){resumo.motivo=e&&e.codigoSeguro||'LEITURA_GOOGLE_NAO_CONFIRMADA';}
 console.log(JSON.stringify(resumo));return resumo;
}
