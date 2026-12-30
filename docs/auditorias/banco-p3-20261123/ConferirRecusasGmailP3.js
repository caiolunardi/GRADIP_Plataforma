// Leitura manual no Apps Script de HOMOLOGACAO. Nao implantar esta funcao.
// UUID do documento substituido no PC; nao publicar o codigo gerado.
function diagnosticarRecusasGmailP3() {
 var documento=__POSITIVO_JSON__;
 var recusa=__RECUSA_JSON__;
 var resumo={conferencia_drive_recusas_p3:'INTERROMPIDA',somente_leitura:true,envio_direto:'NAO_CONFERIDO',arquivo:'PDF_SINTETICO',identificadores_privados:'OMITIDOS'};
 function parar(codigo){var e=new Error(codigo);e.codigoSeguro=codigo;throw e;}
 try {
  if(typeof documento!=='string'||!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(documento))parar('DOCUMENTO_INVALIDO');
  if(typeof recusa!=='string'||!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(recusa)||recusa===documento)parar('DOCUMENTO_DE_RECUSA_INVALIDO');
  var props=PropertiesService.getScriptProperties();
  if(props.getProperty('AMBIENTE')!=='homologacao'||props.getProperty('CLIENTE')!=='ADAPTADOR_WORKSPACE'||String(props.getProperty('WORKER_URL')||'').replace(/\/+$/,'')!=='https://gradip-banco-homologacao.gradip-usp.workers.dev')parar('PROJETO_NAO_CONFERE_COM_HOMOLOGACAO');
  if(props.getProperty('ENVIO_DIRETO')!==null)parar('REMOVA_ENVIO_DIRETO_E_SALVE');
  resumo.envio_direto='PROPRIEDADE_AUSENTE';
  var pasta=props.getProperty('PASTA_RECEBIDOS_ID');
  if(typeof pasta!=='string'||!/^[A-Za-z0-9_-]{10,200}$/.test(pasta))parar('PASTA_RECEBIDOS_INVALIDA');
  var nome='GRADIP - Ensaio Gmail P3 - '+documento.slice(0,8)+'.pdf';
  var base="'"+pasta+"' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'";
  var gerais=Drive.Files.list({q:base,fields:'files(id),nextPageToken',pageSize:2,supportsAllDrives:true,includeItemsFromAllDrives:true});
  resumo.arquivos_totais_recebidos=(gerais.files||[]).length;resumo.mais_arquivos_recebidos=!!gerais.nextPageToken;
  if(resumo.arquivos_totais_recebidos!==1||gerais.nextPageToken)parar('QUANTIDADE_DE_ARQUIVOS_ALTERADA');
  var r=Drive.Files.list({q:base+" and appProperties has { key='gradipDocumento' and value='"+recusa+"' }",fields:'files(id),nextPageToken',pageSize:2,supportsAllDrives:true,includeItemsFromAllDrives:true});
  resumo.h55_arquivos_com_marca=(r.files||[]).length;resumo.h55_mais_arquivos_com_marca=!!r.nextPageToken;
  if(resumo.h55_arquivos_com_marca!==0||r.nextPageToken)parar('ARQUIVO_DE_RECUSA_INESPERADO');
  var nomeRecusa='GRADIP - Ensaio Recusa Gmail P3 - '+recusa.slice(0,8)+'.pdf';
  var rn=Drive.Files.list({q:base+" and name='"+nomeRecusa+"'",fields:'files(id),nextPageToken',pageSize:2,supportsAllDrives:true,includeItemsFromAllDrives:true});
  resumo.h55_arquivos_com_nome=(rn.files||[]).length;resumo.h55_mais_arquivos_com_nome=!!rn.nextPageToken;
  if(resumo.h55_arquivos_com_nome!==0||rn.nextPageToken)parar('NOME_DE_RECUSA_INESPERADO');
  var campos='files(id,name,size,appProperties),nextPageToken';
  var a=Drive.Files.list({q:base+" and appProperties has { key='gradipDocumento' and value='"+documento+"' }",fields:campos,pageSize:2,supportsAllDrives:true,includeItemsFromAllDrives:true});
  var encontrados=a.files||[];
  resumo.arquivos_com_marca=encontrados.length;resumo.mais_arquivos_com_marca=!!a.nextPageToken;
  if(encontrados.length!==1||a.nextPageToken)parar('MARCA_AUSENTE_OU_DUPLICADA');
  var f=encontrados[0];
  resumo.marca_gradipDocumento_confere=!!f.appProperties&&f.appProperties.gradipDocumento===documento;
  resumo.nome_confere=f.name===nome;
  resumo.tamanho_metadata_confere=Number(f.size)===709;
  if(!resumo.marca_gradipDocumento_confere||!resumo.nome_confere||!resumo.tamanho_metadata_confere)parar('METADADOS_DIVERGENTES');
  var n=Drive.Files.list({q:base+" and name='"+nome+"'",fields:'files(id),nextPageToken',pageSize:2,supportsAllDrives:true,includeItemsFromAllDrives:true});
  resumo.arquivos_com_mesmo_nome=(n.files||[]).length;resumo.mais_arquivos_com_mesmo_nome=!!n.nextPageToken;
  if(resumo.arquivos_com_mesmo_nome!==1||n.nextPageToken||n.files[0].id!==f.id)parar('NOME_AUSENTE_OU_DUPLICADO');
  if(gerais.files[0].id!==f.id)parar('ARQUIVO_UNICO_NAO_E_O_POSITIVO');
  resumo.arquivo_valido_preservado=true;resumo.sem_arquivo_recusado=true;
  var bytes=DriveApp.getFileById(f.id).getBlob().getBytes();
  resumo.tamanho_bytes=bytes.length;
  resumo.assinatura_pdf=bytes.length>=5&&[37,80,68,70,45].every(function(b,i){return (bytes[i]&255)===b;});
  var hash=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,bytes).map(function(b){return ('0'+(b&255).toString(16)).slice(-2);}).join('');
  resumo.sha256_confere=hash==='068ba101abc11eb168bead895b5b6d93b8766dc389281f2485b5c79dbc814118';
  if(bytes.length!==709||!resumo.assinatura_pdf||!resumo.sha256_confere)parar('CONTEUDO_DO_DRIVE_DIVERGENTE');
  resumo.conferencia_drive_recusas_p3='OK';
 }catch(e){resumo.motivo=e&&e.codigoSeguro||'LEITURA_GOOGLE_NAO_CONFIRMADA';}
 console.log(JSON.stringify(resumo));
 return resumo;
}
