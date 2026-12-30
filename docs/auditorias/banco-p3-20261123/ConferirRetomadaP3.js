// Somente leitura, editor institucional. Codigo gerado com IDs privados.
function conferirRetomadaDriveP3(){
 var docs=__DOCS_JSON__,r={conferencia_drive_retomada_p3:'INTERROMPIDA',somente_leitura:true,envio_direto:'NAO_CONFERIDO',identificadores_privados:'OMITIDOS',casos:[]};
 function parar(c){var e=new Error(c);e.codigoSeguro=c;throw e;}
 try{
  if(!Array.isArray(docs)||docs.length!==2||docs.some(function(d,i){return d.codigo!==['H42','H43'][i]||!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(d.documento)||d.nome!=='GRADIP - Recuperacao '+d.codigo+' - '+d.documento.slice(0,8)+'.png';}))parar('PLANO_DRIVE_INVALIDO');
  var props=PropertiesService.getScriptProperties();
  if(props.getProperty('AMBIENTE')!=='homologacao'||props.getProperty('CLIENTE')!=='ADAPTADOR_WORKSPACE'||String(props.getProperty('WORKER_URL')||'').replace(/\/+$/,'')!=='https://gradip-banco-homologacao.gradip-usp.workers.dev')parar('ALVO_DIVERGENTE');
  if(props.getProperty('ENVIO_DIRETO')!==null)parar('REMOVA_ENVIO_DIRETO');r.envio_direto='PROPRIEDADE_AUSENTE';
  var pasta=props.getProperty('PASTA_RECEBIDOS_ID');if(typeof pasta!=='string'||!/^[A-Za-z0-9_-]{10,200}$/.test(pasta))parar('PASTA_INVALIDA');
  var base="'"+pasta+"' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'";
  function lista(q,fields){return Drive.Files.list({q:q,fields:fields+',nextPageToken',pageSize:2,supportsAllDrives:true,includeItemsFromAllDrives:true});}
  for(var i=0;i<docs.length;i++){
   var d=docs[i],a=lista(base+" and appProperties has { key='gradipDocumento' and value='"+d.documento+"' }",'files(id,name,size,appProperties)'),n=lista(base+" and name='"+d.nome+"'",'files(id)');
   var c={caso:d.codigo,arquivos_com_marca:(a.files||[]).length,arquivos_com_nome:(n.files||[]).length,resultado:'PENDENTE'};r.casos.push(c);
   if(a.nextPageToken||n.nextPageToken)parar('DUPLICIDADE');
   if(i===1){if(c.arquivos_com_marca!==0||c.arquivos_com_nome!==0)parar('H43_ARQUIVO_INESPERADO');c.sem_arquivo=true;c.resultado='OK';continue;}
   if(c.arquivos_com_marca!==1||c.arquivos_com_nome!==1)parar('H42_ARQUIVO_AUSENTE_OU_DUPLICADO');
   var f=a.files[0];if(f.id!==n.files[0].id||f.name!==d.nome||Number(f.size)!==79||!f.appProperties||f.appProperties.gradipDocumento!==d.documento)parar('METADADOS_DIVERGENTES');
   var bytes=DriveApp.getFileById(f.id).getBlob().getBytes(),sha=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,bytes).map(function(b){return ('0'+(b&255).toString(16)).slice(-2);}).join('');
   c.tamanho_bytes=bytes.length;c.assinatura_png=[137,80,78,71,13,10,26,10].every(function(b,j){return (bytes[j]&255)===b;});c.sha256_confere=sha==='eb55a9be5f0aff1b89ad7272100e03c37f65d34b795321dadc4727fd6068b2db';
   if(bytes.length!==79||!c.assinatura_png||!c.sha256_confere)parar('CONTEUDO_DIVERGENTE');c.resultado='OK';
  }
  r.conferencia_drive_retomada_p3='OK';
 }catch(e){r.motivo=e&&e.codigoSeguro||'LEITURA_GOOGLE_NAO_CONFIRMADA';}
 console.log(JSON.stringify(r));return r;
}
