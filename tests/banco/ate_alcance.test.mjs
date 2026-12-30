// Etapa 1B, parte 4: o alcance efetivo nas telas que já existiam (ARQ 13.3;
// ESC-R01 a R10, AUD-09, AUD-10, AUD-18, REV-07; AT-10, AT-12, AT-14B).
// Todo serviço passa pelas mesmas provas: a lista, a ficha, a gravação direta
// e o arquivo. Dados sintéticos.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario1B,ok,recusa,PESSOA,SETOR,EDITA_TUDO,sql,um,P} from './apoio/ate_filas.mjs';
import {ALCANCE} from '../../worker/banco/alcance-declaracoes.mjs';

const T='TITULAR',A='SERVIDORA',B='SERVIDOR';
const ANO={recebido_de:'2020-01-01',recebido_ate:'2028-01-01'};
// De cada serviço: como listar e o que cada linha da lista mostra.
const LISTAS={
 TRT:['TRT.PEDIDOS.LISTAR',{estado:'PENDENTE'},r=>r.pedidos,r=>r.total],
 TRP:['TRP.PEDIDOS.LISTAR',{estado:'PENDENTE'},r=>r.pedidos,r=>r.total],
 EXC:['EXC.PEDIDOS.LISTAR',{estado:'PENDENTE'},r=>r.pedidos,r=>r.total],
 HAB:['HAB.PEDIDOS.LISTAR',{estado:'PENDENTE'},r=>r.pedidos,r=>r.total],
 MIX_INC:['MIX.PEDIDOS.LISTAR',{aba:'INCLUSAO'},r=>r.pedidos,r=>r.inclusao],
 MIX_EXC:['MIX.PEDIDOS.LISTAR',{aba:'EXCLUSAO'},r=>r.pedidos,r=>r.exclusao],
 BUSP:['BUSP.PEDIDOS.LISTAR',{lista:'PENDENTE_EMISSAO'},r=>r.pedidos,r=>r.total],
 COL:['COL.PEDIDOS.LISTAR',{},r=>r.pedidos,r=>r.total],
 DIP:['DIP.PROCESSOS.LISTAR',{},r=>r.processos,r=>r.total],
 'SOL.IDENTIFICACAO':['SOL.IDENTIFICACAO.FILA_CONSULTAR',{},r=>r.pendentes,r=>r.total],
};
const DA_GRADUACAO=Object.keys(LISTAS);
const listar=async(c,quem,s)=>{const [op,d,itens,total]=LISTAS[s],r=ok(await c.op(op,quem,d),s+' '+quem);return {ids:itens(r).map(x=>x.id).sort(),total:total(r),r};};
// Todo número e toda lista de uma resposta, com o caminho de cada um.
const conteudo=(x,caminho='')=>Array.isArray(x)?(x.length?[[caminho,x.length]]:[]):x&&typeof x==='object'?Object.entries(x).flatMap(([k,v])=>conteudo(v,caminho+'.'+k)):typeof x==='number'&&x!==0?[[caminho,x]]:[];

test('listas: cada um recebe só a própria fila, a chefia recebe o setor e o total acompanha, nos dez serviços da Graduação',async t=>{
 const c=await cenario1B(t);await c.comBusp();const pedidos={};
 for(const s of DA_GRADUACAO){pedidos[s]={a:await c.semear(s),b:await c.semear(s),solto:await c.semear(s)};
  ok(await c.atribuir(pedidos[s].a.id,A,T,{servico:s,origem:pedidos[s].a.origem}),s);ok(await c.atribuir(pedidos[s].b.id,B,T,{servico:s,origem:pedidos[s].b.origem}),s);}
 // Quem está na fila de identificação também é um pedido de colação, de outra fila.
 const deColacao=new Set(Object.values(pedidos['SOL.IDENTIFICACAO']).map(p=>p.id));
 for(const s of DA_GRADUACAO){const {a,b,solto}=pedidos[s],todos=[a.id,b.id,solto.id].sort();
  const dela=await listar(c,A,s);assert.deepEqual([dela.ids,dela.total],[[a.id],1],s+': a servidora');
  const dele=await listar(c,B,s);assert.deepEqual([dele.ids,dele.total],[[b.id],1],s+': o servidor');
  for(const quem of [T,'MESTRE']){const v=await listar(c,quem,s);assert.deepEqual([v.ids.filter(id=>s!=='COL'||!deColacao.has(id)),v.total],[todos,s==='COL'?6:3],s+': '+quem);}
  // Buscar pelo nome ou pelo número do pedido de outra pessoa não acha nada.
  const [op,d,itens]=LISTAS[s];
  if(['TRT','TRP','EXC','HAB','BUSP','DIP','COL'].includes(s))for(const busca of [b.nome,b.usp,solto.nome]){const r=ok(await c.op(op,A,{...d,...(['DIP','COL'].includes(s)?{busca}:{termo:busca})}));assert.deepEqual([itens(r).length,r.total],[0,0],s+' busca '+busca);}
 }
});

test('sem pedido nenhum: nenhuma lista, resumo ou contagem deixa escapar número, em toda operação de conjunto',async t=>{
 const c=await cenario1B(t);await c.comBusp();
 for(const s of [...DA_GRADUACAO,'BUSP.FINANCEIRO']){const p=await c.semear(s);const q=await c.semear(s);ok(await c.atribuir(p.id,s==='BUSP.FINANCEIRO'?'CONTADORA':B,s==='BUSP.FINANCEIRO'?'CONTADORA':T,{servico:s,origem:p.origem}),s);
  // Um aviso que falhou em cada um: a contagem de falhas também é informação.
  await c.aviso(p);await c.aviso(q);}
 for(const s of ['MIX_INC','MIX_EXC'])await c.semear(s,{estado:'CONCLUIDO'});
 await c.semear('TRT',{estado:'CONCLUIDO'});await c.semear('BUSP',{estado:'EMITIDO',caso:'ROUBO_FURTO'});
 const variantes={
  'TRT.PEDIDOS.LISTAR':[{resumo:true},{estado:'PENDENTE'},{estado:'CONCLUIDO'},{estado:'INDEFERIDO'},{estado:'PENDENTE',...ANO}],'TRP.PEDIDOS.LISTAR':[{resumo:true},{},{estado:'CONCLUIDO'}],'EXC.PEDIDOS.LISTAR':[{resumo:true},{},{estado:'CONCLUIDO'}],'HAB.PEDIDOS.LISTAR':[{resumo:true},{},{estado:'CONCLUIDO'}],
  'MIX.PEDIDOS.LISTAR':[{resumo:true},{aba:'INCLUSAO'},{aba:'EXCLUSAO'},{aba:'CONCLUIDOS'},{aba:'CONCLUIDOS',termo:'estudante'}],
  'BUSP.PEDIDOS.LISTAR':[{resumo:true},...['PENDENTE_ANALISE','AGUARDANDO_FINANCEIRO','PENDENTE_EMISSAO','AGUARDANDO_AVISO','AVISADOS','CANCELADO'].map(lista=>({lista}))],'BUSP.PAINEL.RESUMO':[{}],'BUSP.FINANCEIRO.LISTAR':[{},{aba:'processados'}],
  'COL.PEDIDOS.LISTAR':[{},{sem_processo:true},{estado:'RECEBIDO'}],'DIP.PROCESSOS.LISTAR':[{},{etapa:'DADOS_PESSOAIS'}],'DIP.RESUMO.CONSULTAR':[{}],'SOL.IDENTIFICACAO.FILA_CONSULTAR':[{},{tipo:'COL'}],
 };
 const conjunto=[...ALCANCE].filter(([,d])=>d.tipo==='CONJUNTO'&&!d.relatorio).map(([k])=>k).sort();assert.deepEqual(Object.keys(variantes).sort(),conjunto,'toda lista do catálogo passa por aqui');
 // Valores que descrevem a tela e não os pedidos.
 const DA_TELA=/^\.(editar|periodos|pagina|ensaio|configuracao|colacoes(\.\w+)?|sem_registro|servico)$/;
 for(const [op,entradas] of Object.entries(variantes))for(const d of entradas){
  const quem=op.startsWith('BUSP.FINANCEIRO')?'FINANCEIRO':A;const r=await c.op(op,quem,d);
  const vazou=conteudo(ok(r,op+JSON.stringify(d))).filter(([k])=>!DA_TELA.test(k));assert.deepEqual(vazou,[],op+JSON.stringify(d));
  const chefe=ok(await c.op(op,op.startsWith('BUSP.FINANCEIRO')?'CONTADORA':T,d),op);
  // A mesma consulta, para a chefia, traz os pedidos: a prova acima não é vazia.
  if(!JSON.stringify(d).match(/INDEFERIDO|processados|AVISADOS|"CANCELADO"|PENDENTE_ANALISE/)&&!(d.estado==='CONCLUIDO'&&!op.startsWith('TRT')))assert.ok(conteudo(chefe).filter(([k])=>!DA_TELA.test(k)).length>0,'chefia '+op+JSON.stringify(d));
 }
 // A lista de colações do gerenciador não conta pedido nem processo dos outros.
 const cols=ok(await c.op('DIP.PROCESSOS.LISTAR',A,{})).colacoes;for(const x of cols)assert.deepEqual([x.andamento,x.expedidos,x.pedidos],[0,0,0],JSON.stringify(x));
 // Conta do setor e quem só lê o serviço não recebem pedido nenhum (ESC-R07).
 for(const quem of ['SETOR'])assert.deepEqual(conteudo(ok(await c.op('TRT.PEDIDOS.LISTAR',quem,{estado:'PENDENTE'}))).filter(([k])=>!DA_TELA.test(k)),[]);
 const meu=await c.semear('TRT');ok(await c.atribuir(meu.id,A));assert.equal((await listar(c,A,'TRT')).total,1);
 ok(await c.regras({pessoa:PESSOA[A]},{'gerenciador-trancamento':1}));assert.equal((await listar(c,A,'TRT')).total,0,'passou a só ler: na consulta seguinte já não vê');
 assert.deepEqual(recusa(await c.op('TRT.PEDIDO.ABRIR',A,{id:meu.id})),['NEGADO','PEDIDO_NAO_ENCONTRADO']);
 // Relatório é da chefia; configuração do serviço também.
 for(const [op,d] of [['TRT.RELATORIO.GERAR',{}],['TRP.RELATORIO.GERAR',{}],['EXC.RELATORIO.GERAR',{}],['HAB.RELATORIO.GERAR',{}],['DIP.RELATORIO.GERAR',{}],['BUSP.CONFIGURACAO.CONSULTAR',{}],['COL.CONFIGURACAO.CONSULTAR',{}],['DIP.CONFIGURACAO.CONSULTAR',{}]]){
  assert.deepEqual(recusa(await c.op(op,B,d)),['NEGADO','EXIGE_CHEFIA'],op);assert.equal((await c.op(op,T,d)).resposta,'SUCESSO',op);assert.equal((await c.op(op,'MESTRE',d)).resposta,'SUCESSO',op);}
});

test('intercambistas: o pedido de colega com o mesmo e-mail não entra no agrupamento, na divergência de nomes nem nas disciplinas (REV-07)',async t=>{
 const c=await cenario1B(t),email='visita@exemplo.invalid';
 const a=await c.semear('MIX_INC',{email,nome:'Nome Um Fictício'}),b=await c.semear('MIX_INC',{email,nome:'Nome Dois Fictício'});
 const ca=await c.semear('MIX_INC',{email,nome:'Nome Um Fictício'}),cb=await c.semear('MIX_EXC',{email,nome:'Nome Dois Fictício'});
 ok(await c.atribuir(a.id,A,T,{servico:'MIX_INC'}));ok(await c.atribuir(ca.id,A,T,{servico:'MIX_INC'}));ok(await c.atribuir(b.id,B,T,{servico:'MIX_INC'}));ok(await c.atribuir(cb.id,B,T,{servico:'MIX_EXC'}));
 for(const [q,p] of [[A,ca],[B,cb]])ok(await c.op('MIX.DECISOES.SALVAR',q,{id:p.id,versao:1,decisoes:[{ordem:1,resultado:'DEFERIDO'}],avisar:false}));
 const doT=ok(await c.op('MIX.PEDIDOS.LISTAR',T,{aba:'INCLUSAO'}));assert.deepEqual([doT.pedidos.length,doT.pedidos[0].nomes_divergentes,doT.inclusao_alunos],[2,1,1]);
 const dela=ok(await c.op('MIX.PEDIDOS.LISTAR',A,{aba:'INCLUSAO'}));assert.deepEqual([dela.pedidos.map(p=>p.id),dela.pedidos[0].nomes_divergentes,dela.inclusao,dela.exclusao],[[a.id],0,1,0]);
 const chefe=ok(await c.op('MIX.PEDIDOS.LISTAR',T,{aba:'CONCLUIDOS'}));assert.deepEqual([chefe.alunos.length,chefe.alunos[0].quantidade,chefe.alunos[0].disciplinas.length],[1,2,2]);
 const conc=ok(await c.op('MIX.PEDIDOS.LISTAR',A,{aba:'CONCLUIDOS'}));assert.deepEqual([conc.alunos.length,conc.alunos[0].quantidade,conc.alunos[0].disciplinas.map(d=>d.modalidade)],[1,1,['INCLUSAO']]);
 const resumo=ok(await c.op('MIX.PEDIDOS.LISTAR',A,{resumo:true}));assert.deepEqual([resumo.pendentes,resumo.concluidos,resumo.total,resumo.pedidos_pendentes],[1,1,2,1]);
 // Abrir pela modalidade do pedido: quem só atende inclusão não abre a exclusão do colega.
 assert.equal((await c.op('MIX.PEDIDO.ABRIR',A,{id:a.id})).resposta,'SUCESSO');assert.deepEqual(recusa(await c.op('MIX.PEDIDO.ABRIR',A,{id:cb.id})),['NEGADO','PEDIDO_NAO_ENCONTRADO']);
});

test('acesso direto: nenhuma operação de pedido aceita o que está com outra pessoa, sem responsável ou que não existe; a resposta é a mesma',async t=>{
 const c=await cenario1B(t);await c.comBusp();const x={},doc={};
 for(const s of [...DA_GRADUACAO,'BUSP.FINANCEIRO']){x[s]=await c.semear(s);x[s+'?']=await c.semear(s);
  ok(await c.atribuir(x[s].id,s==='BUSP.FINANCEIRO'?'CONTADORA':B,s==='BUSP.FINANCEIRO'?'CONTADORA':T,{servico:s,origem:x[s].origem}),s);
  if(['BUSP','BUSP.FINANCEIRO','COL','DIP','SOL.IDENTIFICACAO'].includes(s))doc[s]=await c.arquivo(x[s]);}
 const hab=(await um(c.db,"SELECT id FROM ins_habilitacoes LIMIT 1")).id,anexo=()=>({id:c.novo(),tipo_codigo:'HISTORICO_BACH',formato:'PDF',tamanho_bytes:100,sha256:'d'.repeat(64)}),bolsa=tipo=>({id:c.novo(),tipo_codigo:tipo,formato:'PDF',tamanho_bytes:100,sha256:'e'.repeat(64)});
 const v={versao:1},porque='Motivo fictício suficiente',decisao=[{ordem:1,decisao:'INDEFERIDA',motivo:porque}],aviso={...v,modelo:'LIVRE',texto:'Texto fictício do aviso ao aluno.'};
 const trabalho={rg_numero:'RG',telefone_celular:'11999999999',email_alternativo:'x@exemplo.invalid',por_procuracao:false,procurador_nome:'',procurador_documento:'',colacao_antecipada:false,permanecera_matriculado:false};
 const {extracao}=await import('./apoio/diplomas.mjs');
 const entrada={
  'TRT.PEDIDO.ABRIR':{},'TRT.ALUNO.AVISAR':aviso,'TRT.PEDIDO.INDEFERIR':{...v,motivo:porque},'TRT.PEDIDO.CONCLUIR':v,'TRT.PEDIDO.REABRIR':v,
  'TRP.PEDIDO.ABRIR':{},'TRP.NOTA.ACRESCENTAR':{texto:'Nota'},'TRP.ALUNO.AVISAR':aviso,'TRP.ITEM.DECIDIR':{...v,decisoes:decisao},'TRP.ITEM.REABRIR':{...v,ordem:1},
  'EXC.PEDIDO.ABRIR':{},'EXC.NOTA.ACRESCENTAR':{texto:'Nota'},'EXC.ALUNO.AVISAR':aviso,'EXC.ITEM.DECIDIR':{...v,decisoes:decisao},'EXC.ITEM.REABRIR':{...v,ordem:1},
  'HAB.PEDIDO.ABRIR':{},'HAB.NOTA.ACRESCENTAR':{texto:'Nota'},'HAB.ALUNO.AVISAR':aviso,'HAB.PEDIDO.INDEFERIR':{...v,motivo:porque},'HAB.PEDIDO.CONCLUIR':v,'HAB.PEDIDO.REABRIR':v,
  'MIX.PEDIDO.ABRIR':{},'MIX.DECISOES.SALVAR':{...v,decisoes:[{ordem:1,resultado:'DEFERIDO'}]},
  'BUSP.PEDIDO.ABRIR':{},'BUSP.PEDIDO.EMITIR':{...v,avisar:false},'BUSP.PEDIDO.CANCELAR':{...v,motivo:porque},'BUSP.PEDIDO.AVISAR':{...v,reenviar:false},'BUSP.DOCUMENTO.ABRIR':{documento_id:doc.BUSP},
  'BUSP.FINANCEIRO.ABRIR':{},'BUSP.FINANCEIRO.CONFIRMAR':{...v,recibo:bolsa('BUSP_RECIBO'),recolhimento:bolsa('BUSP_RECOLHIMENTO')},'BUSP.FINANCEIRO.DOCUMENTO_ABRIR':{documento_id:doc['BUSP.FINANCEIRO']},
  'COL.PEDIDO.ABRIR':{},'COL.DOCUMENTO.ABRIR':{documento_id:doc.COL},'COL.VERSAO.ABRIR':{versao:1},
  'DIP.PROCESSO.ABRIR':{},'DIP.PROCESSO.SALVAR':{...v,dados:trabalho},'DIP.ETAPA.SALVAR':{...v,etapa:'DADOS_PESSOAIS',acao:'SALVAR',observacao:'x'},'DIP.HABILITACAO.SALVAR':{...v,habilitacao_id:hab,campo:'cumpre_requisitos',valor:'APTO',motivo:porque},'DIP.PROCESSO.CANCELAR':{...v,motivo:porque},'DIP.NOTA.ACRESCENTAR':{texto:'Nota'},
  'DIP.HISTORICO.ANALISAR':{...v,documento_id:doc.DIP,documento_versao:1,extracao:extracao(),habilitacoes:[hab]},'DIP.HISTORICO.CONFIRMAR':{...v,analises:[1],observacao:''},'DIP.DOCUMENTO.ABRIR':{documento_id:doc.DIP},'DIP.DOCUMENTO.RETOMAR':{...v,documento_id:doc.DIP},'DIP.DOCUMENTO.ENVIAR':{...v,anexo:anexo(),substitui_documento_id:null},'DIP.DOCUMENTO.DESVINCULAR':{...v,documento_id:doc.DIP,motivo:porque},'DIP.DOCUMENTO.GERAR':{...v,documento_id:c.novo(),tipo:'CERTIFICADO_CONCLUSAO',regenerar:false},'DIP.ALUNO.AVISAR':{...v,finalidade:'COLACAO',reenviar:false},
  'DIP.PEDIDO.VINCULAR':{...v,solicitacao_id:x.COL.id,versao_pedido:1,motivo:porque},'DIP.ENCAMINHAMENTO.EXECUTAR':{},
  'SOL.IDENTIFICACAO.ANEXO_ABRIR':{documento_id:doc['SOL.IDENTIFICACAO']},'SOL.IDENTIFICACAO.DECIDIR':{id:c.novo(),solicitacao_id:null,...v,decisao:'REJEITADA',motivo:porque},
 };
 const doCatalogo=[...ALCANCE].filter(([k,d])=>d.tipo==='PEDIDO'&&k!=='DIP.PROCESSO.ADICIONAR').map(([k])=>k).sort();assert.deepEqual(Object.keys(entrada).sort(),doCatalogo,'toda operação de pedido do catálogo passa por aqui');
 const antes=JSON.stringify(await sql(c.db,'SELECT id,versao,estado_codigo FROM sol_solicitacoes UNION ALL SELECT id,versao,etapa FROM (SELECT id,versao,cancelado_em AS etapa FROM dip_processos) ORDER BY 1'));
 for(const [op,d] of Object.entries(entrada)){
  const decl=ALCANCE.get(op),s=decl.servicos[0],campo=decl.localizar.campo,quem=s==='BUSP.FINANCEIRO'?'FINANCEIRO':A;
  for(const id of [x[s].id,x[s+'?'].id,c.novo()]){const r=await c.op(op,quem,{...(campo==='id'?{}:{id:c.novo()}),...d,[campo]:id});assert.deepEqual([r.resposta,r.motivo,r.resultado],['NEGADO','PEDIDO_NAO_ENCONTRADO',undefined],op+' '+JSON.stringify(r));}
  // Outro lado da segregação: quem é da Contabilidade não abre nada da Graduação, e o contrário.
  const outro=await c.op(op,s==='BUSP.FINANCEIRO'?B:'CONTADORA',{...(campo==='id'?{}:{id:c.novo()}),...d,[campo]:x[s].id});assert.equal(outro.resposta,'NEGADO',op);
  // Quem responde por ele chega ao pedido: a resposta deixa de ser a do alcance.
  if(op!=='DIP.PEDIDO.VINCULAR'){const dono=await c.preparar(op,s==='BUSP.FINANCEIRO'?'CONTADORA':B,{...(campo==='id'?{}:{id:c.novo()}),...d,[campo]:x[s].id});assert.equal(dono.plano!==undefined,true,op+' '+JSON.stringify(dono));}
 }
 assert.equal(JSON.stringify(await sql(c.db,'SELECT id,versao,estado_codigo FROM sol_solicitacoes UNION ALL SELECT id,versao,etapa FROM (SELECT id,versao,cancelado_em AS etapa FROM dip_processos) ORDER BY 1')),antes,'nenhuma recusa mudou nada');
 // A recusa fica registrada, sem o conteúdo do pedido (ESC-R10).
 const reg=await sql(c.db,"SELECT DISTINCT detalhe_json AS d FROM aud_eventos WHERE motivo_codigo='PEDIDO_NAO_ENCONTRADO'");assert.ok(reg.length>0);assert.ok(reg.every(l=>!/Fictíci|exemplo\.invalid|77\d{5}/.test(l.d??'')));
});
