// Anexos dos formulários na página (DOC-R05 a DOC-R11): conferência local
// do arquivo pelo campo, resumo no envio do pedido, bilhete do anexo do
// pedido gravado e envio direto ao adaptador, com repetição do mesmo
// bilhete numa falha de transporte. "Meus documentos" é só leitura; a
// equipe vê os anexos na ficha com a prévia do Drive.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {formatoDoConteudo,prepararAnexo,lerCamposDeAnexo,resumoDosAnexos,transferirAnexo,enviarAnexosDoPedido,campoAnexo,renderDocumentos,renderAnexosDoPedido,renderVisualizador,linkDoDrive,previaDoDrive,LIMITE_BYTES} from '../../src/modules/anexos.js';

const URL_WEBAPP='https://script.google.com/macros/s/AKfycbFicticioFicticioFicticio123/exec';
const arquivo=(conteudo,name='comprovante.pdf')=>{const b=Buffer.from(conteudo);return {name,size:b.length,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};};
const PDF='%PDF-1.4\nanexo ficticio';
const DRIVE='1AbCdEfGhIjKlMnOpQrStUv';
function apiFalsa(){const chamadas=[];return {chamadas,operacao:async(codigo,dados)=>{chamadas.push({codigo,dados});return {resposta:'SUCESSO',devolvido:{bilhete:'b'.repeat(43)}};}};}
let n=0;const novoId=()=>`00000000-0000-4000-8000-${String(++n).padStart(12,'0')}`;

test('Anexos: formato pelo conteúdo; o resumo do campo leva tipo, formato, tamanho e SHA-256, nunca o nome',async()=>{
 assert.equal(formatoDoConteudo(Buffer.from(PDF)),'PDF');
 assert.equal(formatoDoConteudo(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,1])),'PNG');
 assert.equal(formatoDoConteudo(Buffer.from([0xff,0xd8,0xff,0xe0])),'JPEG');
 assert.equal(formatoDoConteudo(Buffer.from('GIF89a')),null);
 const p=await prepararAnexo(arquivo(PDF,'recibo.pdf'),'RG_OU_CIN',{novoId});
 assert.deepEqual(Object.keys(p.anexo).sort(),['formato','id','sha256','tamanho_bytes','tipo_codigo']);
 assert.deepEqual({...p.anexo,id:undefined},{id:undefined,tipo_codigo:'RG_OU_CIN',formato:'PDF',tamanho_bytes:Buffer.byteLength(PDF),sha256:createHash('sha256').update(PDF).digest('hex')});
 await assert.rejects(prepararAnexo(arquivo(''),'X'),{codigo:'ARQUIVO_VAZIO'});
 await assert.rejects(prepararAnexo({name:'x.pdf',size:LIMITE_BYTES+1,arrayBuffer:async()=>new ArrayBuffer(0)},'X'),{codigo:'ARQUIVO_GRANDE_DEMAIS'});
 await assert.rejects(prepararAnexo(arquivo('GIF89a....','x.pdf'),'X'),{codigo:'FORMATO_NAO_ACEITO'});
});

test('Anexos: campo do formulário e leitura dos campos (obrigatório, máximo, erro com o tipo)',async()=>{
 const html=campoAnexo({tipo:'RG_OU_CIN',rotulo:'RG ou CIN <frente e verso>',obrigatorio:true});
 assert.match(html,/data-anexo-tipo="RG_OU_CIN"/);assert.match(html,/required/);assert.match(html,/&lt;frente e verso&gt;/);assert.ok(!/multiple/.test(html));
 assert.match(campoAnexo({tipo:'OUTROS',rotulo:'Outros',maximo:3}),/multiple[\s\S]*até 3 arquivos/);
 const input=(tipo,files,{required=false,maximo=1}={})=>({required,files,dataset:{anexoTipo:tipo,anexoMaximo:String(maximo)}});
 const form=campos=>({querySelectorAll:()=>campos});
 const ok=await lerCamposDeAnexo(form([input('RG',[arquivo(PDF)],{required:true}),input('OUTROS',[])]),{novoId});
 assert.deepEqual(resumoDosAnexos(ok).map(a=>a.tipo_codigo),['RG']);
 await assert.rejects(lerCamposDeAnexo(form([input('RG',[],{required:true})])),{codigo:'ANEXO_OBRIGATORIO',tipo:'RG'});
 await assert.rejects(lerCamposDeAnexo(form([input('RG',[arquivo(PDF),arquivo(PDF)])])),{codigo:'ARQUIVOS_DEMAIS',tipo:'RG'});
 await assert.rejects(lerCamposDeAnexo(form([input('RG',[arquivo('GIF89a')])])),{codigo:'FORMATO_NAO_ACEITO',tipo:'RG'});
});

test('Anexos: o anexo do pedido pede o bilhete (DOC.ANEXO.LIBERAR) e vai ao Web App em text/plain, sem cookie; repete o mesmo bilhete numa falha de transporte',async()=>{
 const api=apiFalsa(),pedidos=[];
 const preparado=await prepararAnexo(arquivo(PDF),'RG',{novoId});
 const r=await transferirAnexo({api,preparado,envioUrl:URL_WEBAPP,fetchImpl:async(url,o)=>{pedidos.push({url,o});return {json:async()=>({ok:true,erro:null})};}});
 assert.deepEqual(api.chamadas,[{codigo:'DOC.ANEXO.LIBERAR',dados:{documento_id:preparado.anexo.id}}]);assert.equal(r.documento_id,preparado.anexo.id);
 assert.equal(pedidos[0].url,URL_WEBAPP);assert.equal(pedidos[0].o.credentials,'omit');assert.match(pedidos[0].o.headers['content-type'],/^text\/plain/);
 assert.deepEqual(Object.keys(JSON.parse(pedidos[0].o.body)).sort(),['bilhete','conteudo_base64']);
 assert.equal(Buffer.from(JSON.parse(pedidos[0].o.body).conteudo_base64,'base64').toString(),PDF);
 await assert.rejects(transferirAnexo({api,preparado,envioUrl:null}),{codigo:'ENVIO_DESLIGADO'});
 const corpos=[];let i=0;
 await transferirAnexo({api:apiFalsa(),preparado,envioUrl:URL_WEBAPP,esperar:async()=>{},fetchImpl:async(_u,o)=>{corpos.push(o.body);if(i++===0)throw new Error('rede');return {json:async()=>({ok:true})};}});
 assert.equal(corpos.length,2);assert.equal(corpos[0],corpos[1]);
 // Vários anexos: um que falha não interrompe os outros; cada um diz o que houve.
 const dois=[preparado,await prepararAnexo(arquivo(PDF,'b.pdf'),'OUTROS',{novoId})];let k=0;
 const res=await enviarAnexosDoPedido({api:apiFalsa(),preparados:dois,envioUrl:URL_WEBAPP,esperar:async()=>{},fetchImpl:async()=>({json:async()=>(k++===0?{ok:false,erro:'PASTA_DO_ALUNO_AMBIGUA'}:{ok:true})})});
 assert.deepEqual(res.map(x=>[x.tipo,x.ok,x.codigo]),[['RG',false,'PASTA_DO_ALUNO_AMBIGUA'],['OUTROS',true,undefined]]);
});

test('Meus documentos: só leitura, com nome, situação e pedido, sem ID do Drive nem envio avulso',()=>{
 const dados={pasta:'PRONTA',documentos:[{id:'d1',tipo:'Documento enviado pelo aluno',nome_arquivo:'RG ou CIN - Pessoa Ficticia - COL-20271-00001.pdf',formato:'PDF',tamanho_bytes:2048,estado:'NO_DRIVE',recebido_em:'2027-03-01T12:00:00.000Z',protocolo:'COL-20271-00001'}]};
 const html=renderDocumentos({dados});
 assert.match(html,/RG ou CIN - Pessoa Ficticia/);assert.match(html,/Recebido/);assert.match(html,/pedido COL-20271-00001/);
 assert.ok(!/<form|type="file"|drive\.google/.test(html));assert.match(html,/campo de anexo do formulário/);
 assert.match(renderDocumentos({dados:{...dados,pasta:'A_ESCOLHER'}}),/Procure o Serviço de Graduação/);
 assert.equal(renderDocumentos({}),'');
 assert.match(renderDocumentos({dados:{pasta:'SERA_CRIADA',documentos:[]}}),/ainda não enviou/);
 assert.match(renderDocumentos({dados:{pasta:'PRONTA',documentos:[{...dados.documentos[0],nome_arquivo:'<img src=x>'}]}}),/&lt;img/);
});

test('Equipe: anexos na ficha com Visualizar (prévia do Drive no app) e Abrir no Drive; sem ID válido, só a situação',()=>{
 assert.equal(linkDoDrive(DRIVE),`https://drive.google.com/file/d/${DRIVE}/view`);
 assert.equal(previaDoDrive(DRIVE),`https://drive.google.com/file/d/${DRIVE}/preview`);
 assert.equal(linkDoDrive('x"><script>'),null);assert.equal(previaDoDrive(null),null);
 const anexos=[{id:'a',campo:'RG ou CIN',nome_arquivo:'RG ou CIN - Pessoa - COL-1.pdf',formato:'PDF',tamanho_bytes:4096,estado:'NO_DRIVE',recebido_em:'2027-03-01T12:00:00.000Z',drive_arquivo_id:DRIVE},
  {id:'b',campo:'Certidão',nome_arquivo:'Certidão - Pessoa - COL-1.jpg',formato:'JPEG',tamanho_bytes:900,estado:'FALHA_TRANSFERENCIA',recebido_em:'2027-03-01T12:00:00.000Z',drive_arquivo_id:null}];
 const html=renderAnexosDoPedido(anexos);
 assert.match(html,/<h3 id="anexos-do-pedido-titulo">Anexos<\/h3>/);
 assert.equal((html.match(/data-anexo-visualizar/g)??[]).length,1);
 assert.match(html,new RegExp(`data-drive-id="${DRIVE}"`));assert.match(html,/target="_blank" rel="noopener noreferrer"/);
 assert.match(html,/Não chegou/);assert.equal(renderAnexosDoPedido([]),'');assert.equal(renderAnexosDoPedido(undefined),'');
 const v=renderVisualizador({nome:'RG <x>.pdf',driveId:DRIVE});
 assert.match(v,/role="dialog" aria-modal="true"/);assert.match(v,new RegExp(`<iframe title="Conteúdo de RG &lt;x&gt;\\.pdf" src="https://drive\\.google\\.com/file/d/${DRIVE}/preview"`));
 assert.match(v,/data-dialog-initial aria-label="Fechar visualização"/);assert.match(v,/class="modal-backdrop /);
 assert.equal(renderVisualizador({nome:'x',driveId:'javascript:alert(1)'}),'');
});
