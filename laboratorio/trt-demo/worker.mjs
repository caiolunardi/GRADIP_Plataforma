// Piloto BETA: Google real; dados acadêmicos de teste em banco separado.
import {criarApi} from '../../worker/banco/api.mjs';
import {criarVerificador,lista} from '../../worker/banco/google.mjs';
import {emailUsp,colaborador,pessoaDoEmailAtual} from '../../worker/banco/pessoas-regras.mjs';
import {tokenDoCookie,resumoDoToken} from '../../worker/banco/sessao.mjs';
import {catalogoPublico} from '../../worker/banco/ins-formularios.mjs';
import {regrasPublicas} from '../../worker/banco/modulos/rc.mjs';
import {gradesPublicadas} from '../../worker/banco/modulos/gh.mjs';
import {emEnsaio} from '../../worker/banco/trt-modo.mjs';
import {ensaios} from '../../worker/banco/modulos/ins.mjs';
import {modoHab} from '../../worker/banco/hab-modo.mjs';
import {modoExc} from '../../worker/banco/exc-modo.mjs';
import {modoCol} from '../../worker/banco/col-modo.mjs';
import {modoTrp} from '../../worker/banco/trp-modo.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';
import {chamados1aLigada} from '../../worker/banco/ate-regras.mjs';
import {chamados1bLigada} from '../../worker/banco/modulos/ate/alcance.mjs';
import {ALCANCE} from '../../worker/banco/alcance-declaracoes.mjs';
import {BRIDGE_ORIGEM,BRIDGE_QUADRO,BRIDGE_ROTAS} from '../../shared/bridge.mjs';
import {CRON_DIARIO,expirarSessoes,selar,encerrarBilhetes,expurgarNavegacao,ancorar,reconciliar,devolverSemAcesso} from '../../worker/banco/rotinas.mjs';
export const MARCA='GRADIP-CONGREGACAO-20261130-ISOLADO';
export const MARCA_REAL='GRADIP-PESSOAS-REAIS-20261129';
export const ENCERRA_EM='2026-12-02T03:00:00.000Z';
export const PESSOA_TESTE='00000000-0000-4000-8000-000000090003';
// Chamados, etapa 2, do lado de quem pede. A chave fica no banco: desligada, a
// operação existe e responde que os chamados estão fechados. Quem já se formou
// entra pela mesma porta da colação e também pode pedir (assunto próprio).
const CHAMADOS_ALUNO=['CHA.FORMULARIO.CONSULTAR','CHA.PEDIDO.ENVIAR','CHA.PEDIDO.CONSULTAR','CHA.PEDIDO.RESPONDER','CHA.PEDIDO.COMPLEMENTAR','CHA.PEDIDO.COBRAR','CHA.PEDIDO.CANCELAR','ATE.AVALIACAO.ENVIAR'];
const COL_ALUNO=new Set([...CHAMADOS_ALUNO,'COL.FORMULARIO.ABRIR','COL.PEDIDO.ENVIAR','COL.PEDIDO.CORRIGIR','DOC.ANEXO.LIBERAR','DOC.DOCUMENTOS.CONSULTAR','DOC.DOCUMENTO.ABRIR']);
const OPS=new Set(['COL.FORMULARIO.ABRIR','COL.PEDIDO.ENVIAR','COL.PEDIDO.CORRIGIR','TRT.FORMULARIO.CONSULTAR','TRT.PEDIDO.ENVIAR','TRT.PEDIDOS.LISTAR','TRT.PEDIDO.ABRIR','TRT.PEDIDO.CONCLUIR','TRT.PEDIDO.REABRIR','TRT.RELATORIO.GERAR','TRT.ALUNO.AVISAR','TRT.PEDIDO.INDEFERIR',
 // B2: Abertura de Habilitações, com o mesmo login e a mesma política do TT.
 'HAB.FORMULARIO.CONSULTAR','HAB.PEDIDO.ENVIAR','HAB.PEDIDOS.LISTAR','HAB.PEDIDO.ABRIR','HAB.RELATORIO.GERAR','HAB.PEDIDO.CONCLUIR','HAB.PEDIDO.REABRIR','HAB.PEDIDO.INDEFERIR','HAB.NOTA.ACRESCENTAR','HAB.ALUNO.AVISAR',
 // B3: consulta restrita do catálogo de disciplinas, para os formulários.
 'EC.CATALOGO.CONSULTAR',
 // B6: contagem de créditos do aluno (só leitura das regras ativas).
 'RC.CONTAGEM.CONSULTAR',
 // B4: Exclusão de disciplinas, com o mesmo login e a mesma política.
 'EXC.FORMULARIO.CONSULTAR','EXC.PEDIDO.ENVIAR','EXC.PEDIDOS.LISTAR','EXC.PEDIDO.ABRIR','EXC.RELATORIO.GERAR','EXC.ITEM.DECIDIR','EXC.ITEM.REABRIR','EXC.NOTA.ACRESCENTAR','EXC.ALUNO.AVISAR',
 'TRP.FORMULARIO.CONSULTAR','TRP.PEDIDO.ENVIAR','TRP.PEDIDOS.LISTAR','TRP.PEDIDO.ABRIR','TRP.RELATORIO.GERAR','TRP.ITEM.DECIDIR','TRP.ITEM.REABRIR','TRP.NOTA.ACRESCENTAR','TRP.ALUNO.AVISAR',
 // Anexos (DOC-R05 a R11): o aluno consulta os próprios documentos e pede o
 // bilhete de cada anexo do pedido que enviou (só pelo campo do formulário);
 // o arquivo vai da página ao adaptador. O envio avulso não entra.
 // O aluno também abre no portal o anexo que mandou (bilhete de leitura;
 // o adaptador lê no Drive, 08/12/2026).
 'DOC.DOCUMENTOS.CONSULTAR','DOC.ANEXO.LIBERAR','DOC.DOCUMENTO.ABRIR','DOC.ANEXO.TROCAR',
 'BUSP.FORMULARIO.CONSULTAR','BUSP.PEDIDO.ENVIAR','BUSP.ALUNO.CANCELAR',
 // Matrícula dos intercambistas (B9): formulário do aluno.
 'MIX.FORMULARIO.CONSULTAR','MIX.PEDIDO.ENVIAR',...CHAMADOS_ALUNO]);
// Envio direto aberto: base real, portal do aluno com o endereço do Web App
// do adaptador (ENVIO_DIRETO_URL). A pasta dos alunos entra junto, pelo
// operador; sem ela o banco não manda o arquivo para pasta de aluno nenhuma.
const envioAberto=(env,real)=>real&&/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]{20,120}\/exec$/.test(env.ENVIO_DIRETO_URL??'');
// Grade horária (B11): só no portal da equipe; a autorização por pessoa e
// por turma/departamento fica nas operações (escopo e pré-condições).
const PESSOAS_OPS=new Set(['EC.ESTRUTURA.CONSULTAR','EC.ESTRUTURA.SALVAR','EC.IMPORTACAO.PREVIA','EC.IMPORTACAO.REVISAO','EC.IMPORTACAO.APLICAR','EC.LISTA_UNIDADE.PREVIA','EC.LISTA_UNIDADE.INCLUIR','EC.DISCIPLINAS.MARCAR','EC.DISCIPLINA.TROCAR_CODIGO','EC.PREPARACAO.PREVIA','EC.CONFIGURACAO.SALVAR','PES.PORTAL.CONSULTAR','PES.GERENCIADOR.CONSULTAR','PES.PESSOAS.LISTAR','PES.PESSOAS.EXPORTAR','EC.DISCIPLINAS.CONSULTAR','EC.DISCIPLINA.SALVAR','RC.CONJUNTOS.CONSULTAR','RC.CONJUNTO.SALVAR','RC.CONJUNTO.COPIAR','RC.CONJUNTO.ATIVAR','RC.CONJUNTO.INATIVAR','PES.FICHA.ABRIR','PES.FICHA.SALVAR','ACE.PERFIS.CONSULTAR','ACE.PERFIL.SALVAR','ACE.IDENTIDADE.VINCULAR','INS.SETOR.SALVAR','INS.SETORES.CONSULTAR','INS.SETORES.SALVAR','INS.SETORES.EXCLUIR','MIX.PEDIDOS.LISTAR','MIX.PEDIDO.ABRIR','MIX.DECISOES.SALVAR','ACE.PORTAL.CONSULTAR','ACE.PORTAL.CONFIGURAR','ACE.AREAS.CONSULTAR','ACE.AREA.SALVAR','ACE.AREA.EXCLUIR','ACE.AREAS.ORDENAR','BUSP.PEDIDOS.LISTAR','BUSP.PEDIDO.ABRIR','BUSP.PEDIDO.EMITIR','BUSP.PEDIDO.CANCELAR','BUSP.PEDIDO.AVISAR','BUSP.PAINEL.RESUMO','BUSP.CONFIGURACAO.CONSULTAR','BUSP.CONFIGURACAO.SALVAR','BUSP.FINANCEIRO.LISTAR','BUSP.FINANCEIRO.ABRIR','BUSP.FINANCEIRO.CONFIRMAR','BUSP.DOCUMENTO.ABRIR','BUSP.FINANCEIRO.DOCUMENTO_ABRIR','GH.DOCENTE.CONSULTAR','GH.PARTICIPACAO.SALVAR','GH.FICHA.SALVAR','GH.DEPARTAMENTO.CONSULTAR','GH.CONFERENCIA.SALVAR','GH.MINISTRANTE.SALVAR','GH.ENTREGA.ENVIAR','GH.GRADUACAO.CONSULTAR','GH.CICLO.CRIAR','GH.CICLO.LIBERAR','GH.TURMA.SALVAR','GH.TURMA.INCLUIR','GH.TURMA.FECHAR','GH.TURMA.REABRIR','GH.GRADE.CARREGAR','GH.GRADE.PUBLICAR','GH.GRADE.RETIRAR']);
// Chamados, etapa 1A: cargos, destinos e observação do alcance. Só no portal
// da equipe e só com a chave CHAMADOS_1A=observacao. Sem ela, estes códigos
// respondem como qualquer operação que o portal não conhece.
const CHAMADOS_1A_OPS=new Set(['ATE.CARGOS.CONSULTAR','ATE.CARGOS.MEUS','ATE.CHEFIA.GRAVAR','ATE.CHEFIA.SUBSTITUIR','ATE.SERVICO.SETOR','ATE.AUTORIZACAO.GRAVAR','ATE.PARECERISTA.GRAVAR','ATE.CONFIG.CONSULTAR','ATE.DESTINO.GRAVAR','ATE.PRAZO.GRAVAR','ATE.PARAMETRO.GRAVAR','ATE.AFASTAMENTO.GRAVAR','ATE.OBSERVACAO.CONSULTAR']);
// Etapa 1B: filas e responsáveis, só com CHAMADOS_1B=ligada além da chave da 1A.
// A lista sai da declaração de alcance: operação nova das filas entra sozinha.
const CHAMADOS_1B_OPS=new Set([...ALCANCE].filter(([,d])=>d.tipo==='FILAS').map(([codigo])=>codigo));
// Etapa 2: o que a chefia e o mestre configuram dos chamados. Também só com as filas.
const CHAMADOS_2_OPS=new Set(['CHA.ENTRADA.CONSULTAR','CHA.ENTRADA.GRAVAR','CHA.CONFIG.CONSULTAR','CHA.ASSUNTO.GRAVAR','CHA.PRONTA.GRAVAR','ATE.AVISO.GRAVAR','INS.DIAS.CONSULTAR','INS.DIAS.GRAVAR']);
const FORMULARIOS_OPS=new Set(['INS.CADASTROS.CONSULTAR','INS.SERVICO.SALVAR']);
const erro=(erro,status)=>Response.json({erro},{status,headers:{'cache-control':'no-store'}});
// S-03, S-04 e SEG-006 (auditoria de 02/12): toda resposta do portal, inclusive
// o fallback da demonstração encerrada e a API, sai com estes cabeçalhos. O
// script de fora é só o login do Google (GIS); o envio de anexos vai ao Web
// App do adaptador (script.google.com, que redireciona para
// script.googleusercontent.com); a prévia do anexo é um iframe do Drive, e o
// progresso no curso, um quadro da GRADIP Bridge na ficha do aluno. O OCR
// (tesseract) e o PDF.js rodam em workers da própria origem e compilam
// WebAssembly ('wasm-unsafe-eval'). Estilos inline ficam permitidos: as telas
// usam style="" e o GIS injeta estilo.
export const CSP=["default-src 'self'","script-src 'self' 'wasm-unsafe-eval' https://accounts.google.com/gsi/client","style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style","img-src 'self' data: blob:","font-src 'self' data:","connect-src 'self' https://accounts.google.com/gsi/ https://script.google.com https://script.googleusercontent.com","frame-src https://accounts.google.com/gsi/ https://drive.google.com blob: "+BRIDGE_QUADRO,"worker-src 'self' blob:","object-src 'none'","base-uri 'self'","form-action 'self'","frame-ancestors 'none'"].join('; ');
export const CABECALHOS_DE_SEGURANCA={'content-security-policy':CSP,'x-content-type-options':'nosniff','x-frame-options':'DENY','referrer-policy':'strict-origin-when-cross-origin','cross-origin-opener-policy':'same-origin-allow-popups','permissions-policy':'camera=(), microphone=(), geolocation=(), payment=(), usb=()'};
export function comCabecalhosDeSeguranca(r){
 const headers=new Headers(r.headers);
 for(const [k,v] of Object.entries(CABECALHOS_DE_SEGURANCA))headers.set(k,v);
 return new Response(r.body,{status:r.status,statusText:r.statusText,headers});
}
const ambienteDaApi=(env,u)=>({...env,MODULOS_HABILITADOS:'sis,ins,pes,ace,int,aud,doc,sol,trt,hab,ec,exc,trp,rc,col,dip,busp,mix,gh,cha'+(chamados1aLigada(env)||env.DEMO_PORTAL==='ALUNO'?',ate':''),CONTAS_GMAIL:'RECUSADAS',ORIGENS:u?u.origin+'='+env.DEMO_PORTAL:'',SESSAO_EQUIPE_MINUTOS:'480',SESSAO_ALUNO_MINUTOS:'720',SESSAO_ULTIMO_USO_MINUTOS:'5'});
// SEG-001 (auditoria de 02/12): as rotinas do banco no portal publicado. Só o
// Worker da equipe da base real roda (os dois portais usam o mesmo banco), e
// só com a marca do banco confirmada (o operador troca a marca durante a
// importação). Frequente: encerra as sessões vencidas e sela os eventos
// novos. Diária: encerra os anexos que não chegaram no prazo e apaga a
// navegação vencida. Âncora e reconciliação criam tarefas para o adaptador
// (planilha das âncoras, conferência do Drive) e só entram com
// ROTINAS_INTEGRACAO=1, depois de o adaptador estar configurado para elas.
// Desde 08/12/2026 a conferência do Drive entra sozinha com ENVIO_DIRETO=1.
// E-7 (auditoria de 07/12): no plano Free cada execução agendada tem 10 ms de
// CPU. Medido no container, uma rodada de 50 selos custa mais de três vezes
// um login, e a rotina antiga fazia até 20 rodadas: a fila sem selo
// acumulada desde a abertura só andaria por execuções interrompidas. Cada
// execução agora faz pouco: primeiro encerra as sessões vencidas, depois sela
// um lote de 10 eventos, que custa o mesmo que um login (2.880 eventos por
// dia, em 288 execuções). A diária só sela com as rotinas de integração.
export const SELO_DO_PORTAL={rodadas:1,lote:10};
export async function rotinasDoPortal(cron,env,agora=()=>new Date().toISOString()){
 if(env.PORTAL_REAL!=='1'||env.DEMO_PORTAL!=='EQUIPE'||env.AMBIENTE!==MARCA_REAL||!env.BANCO||typeof env.IMPRESSAO_CHAVE!=='string'||env.IMPRESSAO_CHAVE.length<32)return {rotina:'IGNORADA',motivo:'PORTAL_SEM_ROTINAS'};
 let marca;try{marca=await env.BANCO.prepare('SELECT marca FROM demo_congregacao WHERE id=1').first();}catch{}
 if(marca?.marca!==MARCA_REAL)return {rotina:'IGNORADA',motivo:'BANCO_DO_PILOTO_NAO_CONFIRMADO'};
 const servico=criarServico({env:ambienteDaApi(env,null),db:env.BANCO,agora});
 if(cron!==CRON_DIARIO)return {rotina:'FREQUENTE',resultados:[...(await expirarSessoes(servico,env.BANCO)),...(await selar(servico,env.BANCO,SELO_DO_PORTAL.rodadas,SELO_DO_PORTAL.lote))]};
 const resultados=[...(await encerrarBilhetes(servico)),...(await expurgarNavegacao(servico)),...(await devolverSemAcesso(servico,env.BANCO))];
 if(env.ROTINAS_INTEGRACAO==='1')resultados.push(...(await selar(servico,env.BANCO,SELO_DO_PORTAL.rodadas,SELO_DO_PORTAL.lote)),...(await ancorar(servico,env.BANCO)),...(await reconciliar(servico)));
 // Rodada diária de conferência do Drive (decisão do Caio, 08/12/2026): entra
 // com os anexos abertos (ENVIO_DIRETO=1, o adaptador já tem o Drive), sem
 // esperar as âncoras; uma página de até 100 itens por dia, em rodízio. O que
 // não for achado fica INDISPONIVEL; nada é apagado.
 else if(env.ENVIO_DIRETO==='1')resultados.push(...(await reconciliar(servico)));
 return {rotina:'DIARIA',resultados};
}
export function criarDemonstracao({agora=()=>new Date().toISOString(),buscarChaves}={}){
 const google=criarVerificador({...(buscarChaves?{buscar:buscarChaves}:{}),agora:()=>Date.parse(agora())});
 return {async fetch(request,env){return comCabecalhosDeSeguranca(await atender(request,env));},
  // Só o código e a resposta de cada rotina vão para o log; nada de pessoa.
  async scheduled(controller,env,ctx){ctx.waitUntil(rotinasDoPortal(controller.cron,env,agora).then(r=>console.log(JSON.stringify({cron:controller.cron,...r}))).catch(()=>console.error(JSON.stringify({cron:controller.cron,rotina:'FALHA'}))));}};
 async function atender(request,env){
  const real=env.PORTAL_REAL==='1',marcaEsperada=real?MARCA_REAL:MARCA;
  const u=new URL(request.url),origem=request.headers.get('origin'),pessoas=env.PESSOAS_ATIVO==='1',equipe=pessoas&&env.DEMO_PORTAL==='EQUIPE';
  if(!u.pathname.startsWith('/api/')&&!u.pathname.startsWith('/__demo/')){
   if(!['GET','HEAD'].includes(request.method))return erro('METODO_NAO_PERMITIDO',405);
   if(!real&&agora()>=ENCERRA_EM&&!equipe&&!u.pathname.startsWith('/__beta_fallback/')&&(!/\.[a-z0-9]+$/i.test(u.pathname)||u.pathname.endsWith('.html')))return env.ASSETS.fetch(new Request(new URL('/__beta_fallback/index.html',u),{method:request.method,headers:request.headers}));
   return env.ASSETS.fetch(request);
  }
  if(env.AMBIENTE!==marcaEsperada||!['ALUNO','EQUIPE'].includes(env.DEMO_PORTAL)||!env.BANCO||!env.GOOGLE_CLIENTES||!env.PILOTO_CONTAS||!env.DOMINIOS_PERMITIDOS||typeof env.IMPRESSAO_CHAVE!=='string'||env.IMPRESSAO_CHAVE.length<32)return erro('CONFIGURACAO_INVALIDA',503);
  if(!real&&agora()>=ENCERRA_EM&&!equipe)return erro('DEMONSTRACAO_ENCERRADA',410);
  // GRADIP Bridge: usa a sessão que a pessoa já abriu no portal da equipe, só
  // nas rotas de leitura da lista e só na base real.
  const bridge=real&&env.DEMO_PORTAL==='EQUIPE'&&origem===BRIDGE_ORIGEM&&request.method==='POST'&&BRIDGE_ROTAS.includes(u.pathname);
  if(origem&&origem!==u.origin&&!bridge)return erro('ORIGEM_NAO_PERMITIDA',403);
  let marca;try{marca=await env.BANCO.prepare('SELECT marca FROM demo_congregacao WHERE id=1').first();}catch{}
  if(marca?.marca!==marcaEsperada)return erro('BANCO_DO_PILOTO_NAO_CONFIRMADO',503);
  if(u.pathname==='/api/catalogo/formularios'&&env.FORMULARIOS_ATIVO==='1'&&env.DEMO_PORTAL==='ALUNO'){
   if(request.method!=='GET')return erro('METODO_NAO_PERMITIDO',405);
   if(u.search)return erro('PEDIDO_INVALIDO',400);
   try{return Response.json(await catalogoPublico(env.BANCO,agora(),{ensaio:emEnsaio(env),ensaios:ensaios(env)}),{headers:{'cache-control':'no-store'}});}catch{return erro('CATALOGO_INDISPONIVEL',503);}
  }
  // Contagem de créditos (RC-R13) e grade publicada (GH-R15), sem login: só leitura.
  const publico=u.pathname==='/api/catalogo/grade'?gradesPublicadas:u.pathname==='/api/catalogo/regras'&&env.DEMO_PORTAL==='ALUNO'?regrasPublicas:null;
  if(publico){
   if(request.method!=='GET')return erro('METODO_NAO_PERMITIDO',405);
   if(u.search)return erro('PEDIDO_INVALIDO',400);
   try{return Response.json(await publico(env.BANCO),{headers:{'cache-control':'no-store'}});}catch{return erro('CATALOGO_INDISPONIVEL',503);}
  }
  // B1: o adaptador Apps Script de produção (só e-mail) busca e conclui as
  // tarefas da fila. Só na base real e com ADAPTADOR_AUDIENCIAS configurado;
  // sem cookie, autenticado pelo token de identidade da conta de execução
  // (público do adaptador, nunca o dos portais) e conferido no banco contra
  // int_clientes.conta_execucao. O envio direto (bilhetes) fica fechado.
  // Anexos: o mesmo adaptador apresenta o bilhete e conclui o envio direto,
  // só no Worker da equipe com ENVIO_DIRETO=1 (posto pelo operador junto com
  // a pasta dos alunos).
  const leitura=u.pathname==='/api/adaptador/documentos/ler'||u.pathname==='/api/adaptador/documentos/ausente';
  const bilhetes=u.pathname==='/api/adaptador/bilhetes/usar'||u.pathname==='/api/adaptador/bilhetes/concluir';
  if(u.pathname==='/api/adaptador/reservar'||u.pathname==='/api/adaptador/concluir'||u.pathname==='/api/adaptador/marcas/conferir'||bilhetes||leitura){
   if(!real||request.method!=='POST'||!env.ADAPTADOR_AUDIENCIAS||env.DEMO_PORTAL!=='EQUIPE'||((bilhetes||leitura)&&env.ENVIO_DIRETO!=='1'))return erro('ROTA_INDISPONIVEL',404);
   return criarApi({env:ambienteDaApi(env,u),verificador:google,agora}).fetch(request);
  }
  if(u.pathname==='/__demo/contexto')return Response.json({portal:env.DEMO_PORTAL,autenticacao:'GOOGLE_REAL',cadastro:real?'PESSOAS_REAIS':'DADOS_ACADEMICOS_DE_TESTE',encerramento_trancamento:real?null:ENCERRA_EM,trancamento:real?(emEnsaio(env)?'ENSAIO_EXCLUSIVO_DO_MESTRE':'LIBERADO'):'PILOTO',habilitacoes:real?(modoHab(env)==='ENSAIO'?'ENSAIO_EXCLUSIVO_DO_MESTRE':'LIBERADO'):'PILOTO',exclusao:real?(modoExc(env)==='ENSAIO'?'ENSAIO_EXCLUSIVO_DO_MESTRE':'LIBERADO'):'PILOTO',trancamento_parcial:real?(modoTrp(env)==='ENSAIO'?'ENSAIO_EXCLUSIVO_DO_MESTRE':'LIBERADO'):'PILOTO',colacao:real?(modoCol(env)==='ENSAIO'?'ENSAIO_EXCLUSIVO_DO_MESTRE':'LIBERADO'):'PILOTO',busp:real?(ensaios(env).busp?'ENSAIO_EXCLUSIVO_DO_MESTRE':'LIBERADO'):'PILOTO',intercambio:real?(ensaios(env).mix?'ENSAIO_EXCLUSIVO_DO_MESTRE':'LIBERADO'):'PILOTO',pessoas:pessoas?'ATIVO':'INATIVO',...(equipe&&chamados1aLigada(env)?{chamados_1a:'OBSERVACAO'}:{}),...(equipe&&chamados1bLigada(env)?{chamados_1b:'LIGADA'}:{}),anexos:envioAberto(env,real)?'ATIVO':'INATIVO',...(envioAberto(env,real)?{envio_url:env.ENVIO_DIRETO_URL}:{})},{headers:{'cache-control':'no-store'}});
  const login=u.pathname==='/api/sessao'&&request.method==='POST';
  const op=u.pathname.startsWith('/api/operacoes/')?u.pathname.slice('/api/operacoes/'.length):null;
  if(!login&&!(u.pathname==='/api/sessao/consultar'&&request.method==='POST')&&!(u.pathname==='/api/sessao'&&request.method==='DELETE')&&!(request.method==='POST'&&(OPS.has(op)||(equipe&&(PESSOAS_OPS.has(op)||/^(DIP\.|COL\.(DOCUMENTO\.ABRIR|PEDIDOS\.LISTAR|VERSAO\.ABRIR|PEDIDO\.ABRIR|CONFIGURACAO\.)|SOL\.IDENTIFICACAO\.)/.test(op??'')||(env.FORMULARIOS_ATIVO==='1'&&FORMULARIOS_OPS.has(op))||(chamados1aLigada(env)&&CHAMADOS_1A_OPS.has(op))||(chamados1bLigada(env)&&(CHAMADOS_1B_OPS.has(op)||CHAMADOS_2_OPS.has(op))))))))return erro('OPERACAO_FORA_DO_PILOTO',404);
  if(OPS.has(op)&&!real&&agora()>=ENCERRA_EM)return erro('DEMONSTRACAO_ENCERRADA',410);
  if((op==='DOC.ANEXO.LIBERAR'||op==='DOC.DOCUMENTO.ABRIR'||op==='DOC.ANEXO.TROCAR')&&!envioAberto(env,real))return erro('OPERACAO_FORA_DO_PILOTO',404);
  const permitidas=lista(env.PILOTO_CONTAS),alternativo=real&&env.LOGIN_EMAIL_ALTERNATIVO==='1';
  const apta=async(email)=>{
   if(!pessoas)return null;
   const aluno="EXISTS(SELECT 1 FROM pes_vinculos WHERE pessoa_id=p.id AND tipo_codigo='ALUNO' AND encerrado_em IS NULL)";
   const cond=equipe?colaborador('p.id'):real?("(EXISTS(SELECT 1 FROM ace_mestres WHERE pessoa_id=p.id)"+(alternativo?" OR "+aluno:"")+")"):"EXISTS(SELECT 1 FROM pes_vinculos WHERE pessoa_id=p.id AND tipo_codigo='ALUNO' AND encerrado_em IS NULL)";
   const p=await env.BANCO.prepare(`SELECT p.id AS pessoa_id,NULL AS unidade_id FROM pes_pessoas AS p WHERE p.incorporada_por_id IS NULL AND p.arquivada_em IS NULL AND ${alternativo?'p.id='+pessoaDoEmailAtual('?1'):'('+emailUsp('p.id')+')=?1'} AND ${cond}`).bind(email).first();
   if(p)return p;
   if(real&&!equipe&&env.COL_LIBERADO==='1'&&email.endsWith('@usp.br')){
    // B7 é a única entrada sem vínculo de aluno ativo, mas só para quem está
    // no cadastro (decisão do Caio, 07/12/2026): e-mail fora do cadastro
    // recebe ALUNO_NAO_CADASTRADO, como nos outros formulários. Contas de
    // setor continuam próprias da equipe; o formulário nunca cria cadastro.
    const setor=await env.BANCO.prepare('SELECT 1 FROM ins_contatos_setor WHERE email=?1').bind(email).first();if(setor)return null;
    const pessoa=await env.BANCO.prepare(`SELECT p.id FROM pes_pessoas p WHERE p.id=${pessoaDoEmailAtual('?1')} AND p.incorporada_por_id IS NULL AND p.arquivada_em IS NULL`).bind(email).first();
    return pessoa?{pessoa_id:pessoa.id,unidade_id:null,col_only:true}:null;
   }
   if(!real||!equipe)return null;
   return env.BANCO.prepare('SELECT NULL AS pessoa_id,u.id AS unidade_id FROM ins_contatos_setor AS c JOIN ins_unidades AS u ON u.id=c.unidade_id WHERE c.email=?1 AND u.encerrada_em IS NULL').bind(email).first();
  };
  if(!login&&!(u.pathname==='/api/sessao'&&request.method==='DELETE')){
   const token=tokenDoCookie(request.headers.get('cookie'));if(!token)return erro('SESSAO_AUSENTE',401);
   const i=await env.BANCO.prepare('SELECT i.email_login,i.pessoa_id,i.unidade_id,i.vinculacao FROM ace_sessoes AS s JOIN ace_identidades AS i ON i.id=s.identidade_id WHERE s.token_hash=?1').bind(await resumoDoToken(token)).first();
   if(!i)return erro('SESSAO_INVALIDA',401);
   if(pessoas){const a=await apta(i.email_login.toLowerCase());const pendente=i.vinculacao==='PENDENTE'&&i.pessoa_id===null&&i.unidade_id===null;
    if(!a||(!pendente&&a.pessoa_id!==i.pessoa_id)||(a.unidade_id??null)!==(i.unidade_id??null))return erro('CONTA_NAO_ADMITIDA',403);
    if((a.col_only||pendente)&&op&&!COL_ALUNO.has(op)){
     // Acompanhamento continua limitado aos pedidos da própria conta.
     let acompanhamento=false;if(op==='TRT.FORMULARIO.CONSULTAR')try{acompanhamento=(await request.clone().json()).dados?.acompanhamento===true;}catch{}
     if(!acompanhamento)return erro('ACESSO_RESTRITO_A_COLACAO',403);
    }
   }
   else if(i.pessoa_id!==PESSOA_TESTE||!permitidas.has(i.email_login.toLowerCase()))return erro('SESSAO_INVALIDA',401);
  }
  const verificador={verificar:async(token,opcoes)=>{
   const v=await google.verificar(token,opcoes);if(!v.ok)return v;
   if(!pessoas&&!permitidas.has(v.email))return {ok:false,motivo:'CONTA_NAO_ADMITIDA'};
   const esperada=pessoas?await apta(v.email):{pessoa_id:PESSOA_TESTE,unidade_id:null};
   // Portal do aluno: estar na base de alunos é pré-requisito (decisão de 30/11/2026).
   if(esperada?.col_only&&(!v.dominio||v.dominio!=='usp.br'))return {ok:false,motivo:'CONTA_NAO_ADMITIDA'};
   if(!esperada)return {ok:false,motivo:pessoas&&!equipe?'ALUNO_NAO_CADASTRADO':'CONTA_NAO_ADMITIDA'};
   if(esperada.pessoa_id){const p=await env.BANCO.prepare('SELECT pessoa_id FROM pes_emails WHERE endereco=?1').bind(v.email).first();if(p?.pessoa_id!==esperada.pessoa_id)return {ok:false,motivo:'CONTA_NAO_ADMITIDA'};}
   const i=await env.BANCO.prepare("SELECT sujeito,pessoa_id,unidade_id,email_login,bloqueada_em,vinculacao FROM ace_identidades WHERE provedor='GOOGLE' AND (sujeito=?1 OR email_login=?2)").bind(v.sujeito,v.email).all();
   if(i.results.some(x=>x.sujeito!==v.sujeito||(x.pessoa_id!==esperada.pessoa_id&&!(x.vinculacao==='PENDENTE'&&x.pessoa_id===null&&x.unidade_id===null))||(x.unidade_id??null)!==(esperada.unidade_id??null)||x.email_login!==v.email||x.bloqueada_em!==null))return {ok:false,motivo:'CONTA_NAO_ADMITIDA'};
   // O primeiro login cria a identidade pelo núcleo, com vínculo AUTOMATICA.
   // A confirmação MANUAL para a equipe é uma etapa explícita do operador.
   return v;
  }};
  const ambiente=ambienteDaApi(env,u);
  if(bridge)ambiente.ORIGENS+=','+BRIDGE_ORIGEM+'='+env.DEMO_PORTAL;
  return criarApi({env:{...ambiente,ADAPTADOR_AUDIENCIAS:''},verificador,agora}).fetch(request);
 }
}
export default criarDemonstracao();
