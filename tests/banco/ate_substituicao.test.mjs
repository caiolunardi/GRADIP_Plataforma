// Chamados, etapa 1A: quando a substituição da chefia vale de fato (CAR-R04,
// CAR-R05, CAR-R07; correções CHAMADOS-COR-1A01, achados 01 e 02). Datas de
// março de 2027 em Brasília, com início inclusivo e fim exclusivo. O esperado
// vem da arquitetura; nada é lido do código avaliado.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario1A,SETOR,PESSOA,EDITA_TUDO,em,sql,um,ENV_1A,INICIO} from './apoio/ate.mjs';
import {relogio} from './apoio/cenario.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';
const ok=(r,m)=>{assert.equal(r.resposta,'SUCESSO',(m??'')+' '+JSON.stringify(r));return r.resultado;};
const nao=(r,resposta,motivo,m)=>assert.deepEqual([r.resposta,r.motivo],[resposta,motivo],(m??'')+' '+JSON.stringify(r));
const G=SETOR.GRAD;
// Meia-noite de um dia de março em Brasília; ms desloca o instante.
const dia=(n,ms=0)=>new Date(Date.parse(`2027-03-${String(n).padStart(2,'0')}T03:00:00.000Z`)+ms).toISOString();

// Titular de 02 a 21/03 e substituta de 03 a 05/03, pelas operações de verdade.
async function programar(t,{titular=[2,21],substituta=[3,5]}={}){
 const c=await cenario1A(t);let agora=em(0);
 // O relógio do Worker acompanha o do banco, salvo quando o teste separa os dois.
 c.servico=criarServico({env:ENV_1A,db:c.db,agora:()=>agora});
 c.andar=async quando=>{agora=quando;await relogio(c.db,quando);};
 const ch=await c.chefia('TITULAR',G,{inicio:dia(titular[0]),fim:dia(titular[1])});ok(ch.r,'titular');c.titular=ch.id;
 const s=await c.substituir(c.titular,'SUBST',dia(substituta[0]),dia(substituta[1]),'MESTRE');ok(s.r,'substituta');c.sub=s.id;
 const versao=async servico=>(await um(c.db,'SELECT versao FROM ate_destinos WHERE unidade_id=?1 AND servico_codigo=?2 AND fim_em IS NULL',G,servico))?.versao??0;
 c.itens=async(...servicos)=>Promise.all(servicos.map(async servico=>({id:c.novo(),servico,modo:'PESSOA',pessoa_id:PESSOA.SERVIDORA,versao:await versao(servico)})));
 c.gravar=async(quem,...servicos)=>c.op('ATE.DESTINO.GRAVAR',quem,{unidade_id:G,itens:await c.itens(...(servicos.length?servicos:['TRT']))});
 c.prepararDestino=async(quem,...servicos)=>c.servico.preparar('ATE.DESTINO.GRAVAR',{identidade:c.conta[quem],execucao_id:c.novo(),dados:{unidade_id:G,itens:await c.itens(...(servicos.length?servicos:['TRT']))}});
 c.mudar=(id,x)=>c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ALTERAR',id,versao:1,nome_exibido:'Chefia fictícia',fim:dia(21),...x});
 c.gravados=async()=>(await um(c.db,'SELECT count(*) AS n FROM ate_destinos')).n;
 c.meu=async quem=>ok(await c.op('ATE.CARGOS.MEUS',quem,{})).cargos[0];
 c.config=async(quem='MESTRE')=>ok(await c.op('ATE.CONFIG.CONSULTAR',quem,{unidade_id:G}));
 c.linha=async(quem='MESTRE')=>(await c.config(quem)).chefias.find(x=>x.papel==='SUBSTITUTA');
 return c;
}
const retrato=async db=>({chefias:await sql(db,'SELECT * FROM ate_chefias ORDER BY id'),historico:await sql(db,'SELECT * FROM ate_historico ORDER BY id'),trilha:await sql(db,'SELECT id FROM aud_alteracoes ORDER BY id'),sucessos:await sql(db,"SELECT seq FROM aud_eventos WHERE resultado='SUCESSO' AND operacao_codigo='ATE.CHEFIA.GRAVAR'")});
// O bloqueio dado pelo mestre, sem o login novo que c.regras faz em seguida.
const bloquear=async(c,pessoa,regras)=>ok(await c.op('ACE.PORTAL.CONFIGURAR','MESTRE',{id:PESSOA[pessoa],tipo:'PESSOA',regras,versao:(await um(c.db,'SELECT versao FROM ace_portal_acessos WHERE pessoa_id=?1',PESSOA[pessoa]))?.versao??0,config_nova_id:c.novo()}),'bloqueio');

// ---- AUD-1A01-01: a substituição fica dentro do período da chefia ----
test('COR-01: adiar a chefia para depois de uma substituição, no todo ou em parte, é recusado inteiro; o período original continua valendo',async t=>{
 const c=await programar(t);const antes=await retrato(c.db);
 for(const [caso,inicio] of [['depois da substituição inteira',dia(7)],['no meio da substituição',dia(4)],['um milésimo depois do início dela',dia(3,1)]]){
  nao(await c.mudar(c.titular,{inicio}),'CONFLITO','SUBSTITUICAO_ANTES_DA_CHEFIA',caso);
  assert.deepEqual(await retrato(c.db),antes,caso+': datas, versões, histórico e trilha iguais');
 }
 await c.andar(dia(4));ok(await c.gravar('TITULAR'),'a titular vale no período original');ok(await c.gravar('SUBST'),'e a substituta também');
});
test('COR-01: adiamento compatível, antecipação e só o nome continuam funcionando; o mestre ajusta a substituição e depois adia',async t=>{
 const c=await programar(t);
 ok(await c.mudar(c.titular,{inicio:dia(3)}),'até o dia em que a substituição começa');
 ok(await c.mudar(c.titular,{versao:2,inicio:dia(2)}),'de volta');
 ok(await c.mudar(c.titular,{versao:3,nome_exibido:'Outro nome fictício',inicio:null}),'sem mexer no início');
 nao(await c.mudar(c.titular,{versao:4,inicio:dia(7)}),'CONFLITO','SUBSTITUICAO_ANTES_DA_CHEFIA');
 ok(await c.op('ATE.CHEFIA.SUBSTITUIR','MESTRE',{acao:'ALTERAR',id:c.sub,versao:1,unidade_id:G,inicio:dia(8),fim:dia(10)}),'primeiro a substituição');
 ok(await c.mudar(c.titular,{versao:4,inicio:dia(7)}),'depois a chefia');
 // A substituição encerrada não segura mais nada.
 ok(await c.op('ATE.CHEFIA.SUBSTITUIR','MESTRE',{acao:'ENCERRAR',id:c.sub,versao:2,unidade_id:G}));ok(await c.mudar(c.titular,{versao:5,inicio:dia(9)}));
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
});
test('COR-01: o encurtamento pelo fim continua cortando a substituição, junto ou não com um adiamento compatível',async t=>{
 const c=await programar(t,{substituta:[8,15]});
 ok(await c.mudar(c.titular,{inicio:dia(7),fim:dia(10)}));
 assert.deepEqual(await um(c.db,'SELECT inicio_em,fim_em,versao FROM ate_chefias WHERE id=?1',c.sub),{inicio_em:dia(8),fim_em:dia(10),versao:2});
});
test('COR-01: com datas que já estavam erradas no banco, quem substitui só configura enquanto a chefia substituída vale',async t=>{
 const c=await programar(t,{substituta:[3,12]});
 // Só para montar o defeito: uma escrita que nenhuma operação faz.
 await c.db.prepare('UPDATE ate_chefias SET inicio_em=?1,fim_em=?2 WHERE id=?3').bind(dia(7),dia(10),c.titular).run();
 for(const [quando,vale,caso] of [[dia(4),false,'antes da chefia'],[dia(7,-1),false,'um milésimo antes'],[dia(7),true,'no início'],[dia(10,-1),true,'no último milésimo'],[dia(10),false,'no fim, que não conta'],[dia(11),false,'depois do fim da chefia, ainda no período gravado na substituição']]){
  await c.andar(quando);const antes=await c.gravados();const r=await c.gravar('SUBST','TRT','HAB');
  if(vale){ok(r,caso);assert.equal(await c.gravados(),antes+2,caso);}else{nao(r,'NEGADO','SEM_CARGO_NO_SETOR',caso);assert.equal(await c.gravados(),antes,caso);}
  // A consulta, o aviso à própria pessoa e o que a administração vê dizem o mesmo.
  assert.equal((await c.op('ATE.CONFIG.CONSULTAR','SUBST',{unidade_id:G})).resposta,vale?'SUCESSO':'NEGADO',caso);
  assert.equal((await c.meu('SUBST')).exerce,vale?1:0,caso+': o que a tela da pessoa recebe');
  const l=await c.linha();assert.deepEqual([l.situacao,l.impedimento],['EM_EXERCICIO',vale?null:'CHEFIA_FORA_DO_PERIODO'],caso+': o que a administração vê');
 }
});
test('COR-01: a substituição precisa apontar para uma chefia titular do mesmo setor',async t=>{
 const c=await programar(t);await c.andar(dia(4));ok(await c.gravar('SUBST'));
 const outra=await c.chefia('DOCENTE',SETOR.SEC);ok(outra.r);
 const apontar=para=>c.db.prepare('UPDATE ate_chefias SET titular_chefia_id=?1 WHERE id=?2').bind(para,c.sub).run();
 for(const [para,caso] of [[outra.id,'chefia de outro setor'],[c.sub,'a própria substituição']]){await apontar(para);nao(await c.gravar('SUBST'),'NEGADO','SEM_CARGO_NO_SETOR',caso);}
 await apontar(c.titular);ok(await c.gravar('SUBST'),'de volta à chefia certa');
});
test('COR-01: o afastamento coberto da titular não tira a titularidade, nem a vez de quem substitui',async t=>{
 const c=await programar(t);
 ok(await c.op('ATE.AFASTAMENTO.GRAVAR','MESTRE',{acao:'REGISTRAR',id:c.novo(),versao:0,unidade_id:G,pessoa_id:PESSOA.TITULAR,inicio:dia(3),fim:dia(5),cobertura_pessoa_id:null}),'coberto pela substituição');
 for(const quando of [dia(3),dia(5,-1)]){await c.andar(quando);ok(await c.gravar('SUBST'),quando);ok(await c.gravar('TITULAR'),quando);}
 await c.andar(dia(5));nao(await c.gravar('SUBST'),'NEGADO','SEM_CARGO_NO_SETOR');ok(await c.gravar('TITULAR'));
});
test('COR-01: gravação preparada antes da mudança de vigência é decidida pelo relógio e pelo estado do banco',async t=>{
 const c=await programar(t);await c.andar(dia(4));
 // O estado muda entre a preparação e a gravação: o mestre encerra a chefia.
 let p=await c.prepararDestino('SUBST');assert.ok(p.plano,JSON.stringify(p));
 ok(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ENCERRAR',id:c.titular,versao:1}));nao(await c.servico.executar(p.plano),'NEGADO','SEM_CARGO_NO_SETOR','chefia encerrada');
 assert.equal(await c.gravados(),0);
 // Só o relógio do banco anda: a chefia acaba antes da substituição (dado errado montado à mão).
 const d=await programar(t);await d.db.prepare('UPDATE ate_chefias SET fim_em=?1 WHERE id=?2').bind(dia(4),d.titular).run();
 await d.andar(dia(4,-1));p=await d.prepararDestino('SUBST');assert.ok(p.plano,JSON.stringify(p));
 await relogio(d.db,dia(4));nao(await d.servico.executar(p.plano),'NEGADO','SEM_CARGO_NO_SETOR','a chefia acabou no banco');assert.equal(await d.gravados(),0);
 // E o contrário: a preparação válida, sem mudança, grava.
 await d.andar(dia(4,-1));p=await d.prepararDestino('SUBST');ok(await d.servico.executar(p.plano));
});

// ---- AUD-1A01-02: o bloqueio dado depois da indicação ----
const BLOQUEIO={'gerenciador-trancamento':0};
test('COR-02: bloqueio pessoal dado antes do início ou durante a substituição tira o exercício, com sessão nova, na consulta e na gravação, em lote ou não',async t=>{
 for(const [caso,bloqueioEm] of [['antes do início',dia(2)],['durante',dia(4)]]){
  const c=await programar(t);await c.andar(bloqueioEm);
  if(caso==='durante')ok(await c.gravar('SUBST','EXC'),'antes do bloqueio configura');
  const antes=await c.gravados(),indicacao=await um(c.db,'SELECT * FROM ate_chefias WHERE id=?1',c.sub),historico=await sql(c.db,'SELECT * FROM ate_historico ORDER BY id');
  await bloquear(c,'SUBST',{...EDITA_TUDO,...BLOQUEIO});await c.andar(dia(4));
  // Sem login novo, a sessão já terminou; com login novo, falta o exercício do cargo.
  const fechada=await c.prepararDestino('SUBST');assert.equal(fechada.resposta,'NEGADO',caso);
  await c.reabrir();
  nao(await c.op('ATE.CONFIG.CONSULTAR','SUBST',{unidade_id:G}),'NEGADO','SEM_CARGO_NO_SETOR',caso+': consulta');
  // No serviço bloqueado, em outro serviço do setor e nos dois juntos.
  for(const lote of [['TRT'],['HAB'],['HAB','TRT']])nao(await c.gravar('SUBST',...lote),'NEGADO','SEM_CARGO_NO_SETOR',caso+': '+lote);
  for(const [op,itens] of [['ATE.PRAZO.GRAVAR',[{id:c.novo(),servico:'HAB',modo:'PROPRIO',dias:5,versao:0}]],['ATE.PARAMETRO.GRAVAR',[{id:c.novo(),parametro:'PRAZO_SETOR',valor:9,versao:0}]]])nao(await c.op(op,'SUBST',{unidade_id:G,itens}),'NEGADO','SEM_CARGO_NO_SETOR',caso+': '+op);
  nao(await c.op('ATE.AFASTAMENTO.GRAVAR','SUBST',{acao:'REGISTRAR',id:c.novo(),versao:0,unidade_id:G,pessoa_id:PESSOA.SERVIDORA,inicio:null,fim:dia(6)}),'NEGADO','SEM_CARGO_NO_SETOR',caso+': afastamento');
  assert.equal(await c.gravados(),antes,caso+': nada foi gravado');
  assert.ok((await um(c.db,"SELECT count(*) AS n FROM aud_eventos WHERE operacao_codigo='ACE.ACESSO.NEGAR' AND motivo_codigo='SEM_CARGO_NO_SETOR'")).n>=7,'cada recusa fica na auditoria');
  // A indicação e o histórico continuam lá, e o aviso chega à chefia e ao mestre.
  assert.deepEqual(await um(c.db,'SELECT * FROM ate_chefias WHERE id=?1',c.sub),indicacao);assert.deepEqual(await sql(c.db,'SELECT * FROM ate_historico ORDER BY id'),historico);
  for(const quem of ['MESTRE','TITULAR'])assert.equal((await c.linha(quem)).impedimento,'BLOQUEIO_PESSOAL',quem);
  assert.equal(ok(await c.op('ATE.CARGOS.CONSULTAR','MESTRE',{})).chefias.find(x=>x.id===c.sub).impedimento,'BLOQUEIO_PESSOAL');
  assert.deepEqual([(await c.meu('SUBST')).exerce,(await c.meu('SUBST')).impedimento],[0,'BLOQUEIO_PESSOAL']);
  ok(await c.gravar('TITULAR'),caso+': a titular continua');
 }
});
test('COR-02: o aviso não diz qual serviço está bloqueado nem mostra as regras da pessoa',async t=>{
 const c=await programar(t);await bloquear(c,'SUBST',{...EDITA_TUDO,...BLOQUEIO});await c.andar(dia(4));
 const linha=JSON.stringify(await c.linha('TITULAR'));assert.ok(linha.includes('BLOQUEIO_PESSOAL'));assert.ok(!/gerenciador|TRT|regras/.test(linha),linha);
});
test('COR-02: gravação preparada antes do bloqueio e concluída depois é recusada; sessão encerrada e exercício inválido são recusas diferentes',async t=>{
 const c=await programar(t);await c.andar(dia(4));
 const p=await c.prepararDestino('SUBST','TRT','HAB'),q=await c.prepararDestino('SUBST','TRT','HAB');assert.ok(p.plano&&q.plano);
 await bloquear(c,'SUBST',{...EDITA_TUDO,...BLOQUEIO});
 const semLogin=await c.servico.executar(p.plano);nao(semLogin,'NEGADO','SEM_CARGO_NO_SETOR');assert.deepEqual(semLogin.falsas,['cargo_em_exercicio','sessao_aberta'],'as duas condições falham');
 await c.reabrir();const comLogin=await c.servico.executar(q.plano);nao(comLogin,'NEGADO','SEM_CARGO_NO_SETOR');assert.deepEqual(comLogin.falsas,['cargo_em_exercicio'],'depois do login, só o exercício');
 assert.equal(await c.gravados(),0);
 // Mudança que não bloqueia serviço do setor também encerra a sessão, e só ela: depois do login, volta a gravar.
 const d=await programar(t);await d.andar(dia(4));const r=await d.prepararDestino('SUBST');
 await bloquear(d,'SUBST',{...EDITA_TUDO,setores:0});const so=await d.servico.executar(r.plano);nao(so,'NEGADO','SESSAO_INVALIDA');assert.deepEqual(so.falsas,['sessao_aberta']);
 await d.reabrir();ok(await d.gravar('SUBST'));
});
test('COR-02 em paralelo: bloquear e gravar ao mesmo tempo, nunca uma gravação depois do bloqueio confirmado',async t=>{
 const c=await programar(t);await c.andar(dia(4));
 for(let i=0;i<4;i++){
  const b=()=>bloquear(c,'SUBST',{...EDITA_TUDO,...BLOQUEIO}),g=()=>c.gravar('SUBST');
  const [x]=i%2?(await Promise.all([b(),g()])).reverse():await Promise.all([g(),b()]);
  if(x.resposta==='SUCESSO'){
   const eventos=await sql(c.db,"SELECT operacao_codigo AS o FROM aud_eventos WHERE resultado='SUCESSO' AND operacao_codigo IN ('ACE.PORTAL.CONFIGURAR','ATE.DESTINO.GRAVAR') ORDER BY seq DESC LIMIT 2");
   assert.deepEqual(eventos.map(e=>e.o),['ACE.PORTAL.CONFIGURAR','ATE.DESTINO.GRAVAR'],'se gravou, foi antes do bloqueio');
  }else nao(x,'NEGADO','SEM_CARGO_NO_SETOR');
  await c.reabrir();nao(await c.gravar('SUBST'),'NEGADO','SEM_CARGO_NO_SETOR');
  await bloquear(c,'SUBST',EDITA_TUDO);await c.reabrir();
 }
});
test('COR-02, controles: bloqueio em serviço de outro setor não atinge; tirar o bloqueio devolve o exercício sem nova indicação',async t=>{
 const c=await programar(t);ok(await c.op('ATE.SERVICO.SETOR','MESTRE',{id:c.novo(),servico:'TRT',unidade_id:SETOR.SEC,versao:0}));await c.andar(dia(4));
 ok(await c.regras({pessoa:PESSOA.SUBST},{...EDITA_TUDO,...BLOQUEIO}));
 ok(await c.gravar('SUBST','HAB'),'TRT é de outro setor agora');assert.equal((await c.linha()).impedimento,null);
 // O serviço volta para o setor e o bloqueio passa a contar; sem o bloqueio, vale de novo.
 ok(await c.op('ATE.SERVICO.SETOR','MESTRE',{id:c.novo(),servico:'TRT',unidade_id:G,versao:1}));nao(await c.gravar('SUBST','HAB'),'NEGADO','SEM_CARGO_NO_SETOR');
 ok(await c.regras({pessoa:PESSOA.SUBST},EDITA_TUDO));ok(await c.gravar('SUBST','HAB','TRT'),'recomposta');
 assert.deepEqual(await um(c.db,'SELECT versao,encerrada_em FROM ate_chefias WHERE id=?1',c.sub),{versao:1,encerrada_em:null},'a indicação é a mesma');
});
test('COR-02, controles: herança do setor não contorna o bloqueio; quem tem direito próprio não o perde',async t=>{
 const c=await programar(t);await c.andar(dia(4));
 ok(await c.regras({pessoa:PESSOA.SUBST},BLOQUEIO));// Só o bloqueio: o resto vem do setor, que dá edição em tudo.
 nao(await c.gravar('SUBST','HAB'),'NEGADO','SEM_CARGO_NO_SETOR');
 // Titular com bloqueio continua chefe: o cargo é dela, não uma cobertura.
 ok(await c.regras({pessoa:PESSOA.TITULAR},{...EDITA_TUDO,...BLOQUEIO}));ok(await c.gravar('TITULAR','HAB'));
 // A substituta bloqueada que também chefia outro setor continua nele.
 await c.db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,origem,registrado_em) VALUES(?1,?2,'DOCENTE',?3,'EQUIPE',?4)").bind(c.novo(),PESSOA.SUBST,SETOR.SEC,INICIO).run();
 ok((await c.chefia('SUBST',SETOR.SEC)).r);ok(await c.op('ATE.CONFIG.CONSULTAR','SUBST',{unidade_id:SETOR.SEC}));nao(await c.op('ATE.CONFIG.CONSULTAR','SUBST',{unidade_id:G}),'NEGADO','SEM_CARGO_NO_SETOR');
 // O mestre que substitui e tem bloqueio continua mestre, sem agir como chefia.
 const d=await programar(t);ok(await d.op('ATE.CHEFIA.SUBSTITUIR','MESTRE',{acao:'ENCERRAR',id:d.sub,versao:1,unidade_id:G}));ok((await d.substituir(d.titular,'MESTRE',dia(3),dia(5),'MESTRE')).r);await d.andar(dia(4));
 assert.equal((await d.config()).papel,'SUBSTITUTA');
 // O portal não aceita regra pessoal para o mestre; uma antiga, de antes de ser mestre, só tira a cobertura.
 nao(await d.regras({pessoa:PESSOA.MESTRE},BLOQUEIO),'CONFLITO','MESTRE_PROTEGIDO');
 await d.db.prepare('INSERT INTO ace_portal_acessos(id,pessoa_id,regras_json,atualizada_em,atualizada_por_pessoa_id) VALUES(?1,?2,?3,?4,?2)').bind(d.novo(),PESSOA.MESTRE,JSON.stringify(BLOQUEIO),INICIO).run();assert.equal((await d.config()).papel,'MESTRE');
});
test('COR-02: substituta bloqueada não serve de cobertura para um afastamento novo da chefia; com outra pessoa, serve',async t=>{
 const c=await programar(t);ok(await c.regras({pessoa:PESSOA.SUBST},{...EDITA_TUDO,...BLOQUEIO}));
 const afastar=()=>c.op('ATE.AFASTAMENTO.GRAVAR','MESTRE',{acao:'REGISTRAR',id:c.novo(),versao:0,unidade_id:G,pessoa_id:PESSOA.TITULAR,inicio:dia(3),fim:dia(5),cobertura_pessoa_id:null});
 nao(await afastar(),'CONFLITO','AFASTAMENTO_EXIGE_SUBSTITUICAO');
 ok(await c.op('ATE.CHEFIA.SUBSTITUIR','MESTRE',{acao:'ENCERRAR',id:c.sub,versao:1,unidade_id:G}));ok((await c.substituir(c.titular,'SERVIDORA',dia(3),dia(5),'MESTRE')).r);ok(await afastar());
});
test('COR-02: a segregação da 2ª via do BUSP e a proibição de delegar continuam nos dois sentidos',async t=>{
 const c=await programar(t);await c.andar(dia(4));
 nao(await c.regras({pessoa:PESSOA.SUBST},{'painel-financeiro':1}),'CONFLITO','CARGO_DO_OUTRO_LADO','Financeiro para quem substitui na Graduação');
 nao((await c.substituir(c.titular,'SERVIDORA',dia(6),dia(7),'SUBST')).r,'NEGADO','SUBSTITUTA_NAO_DELEGA');
 // Contabilidade: a substituta de lá não recebe o menu da Graduação, e bloqueio no Painel Financeiro tira o exercício.
 ok(await c.op('ATE.SERVICO.SETOR','MESTRE',{id:c.novo(),servico:'BUSP.FINANCEIRO',unidade_id:SETOR.CONT,versao:0}));
 const ct=await c.chefia('CONTADORA',SETOR.CONT);ok(ct.r);ok(await c.regras({pessoa:PESSOA.FINANCEIRO},{'painel-financeiro':2}));ok((await c.substituir(ct.id,'FINANCEIRO',null,dia(8),'CONTADORA',SETOR.CONT)).r);
 const consultar=()=>c.op('ATE.CONFIG.CONSULTAR','FINANCEIRO',{unidade_id:SETOR.CONT});ok(await consultar());
 nao(await c.regras({pessoa:PESSOA.FINANCEIRO},{'gerenciador-busp':2}),'CONFLITO','CARGO_DO_OUTRO_LADO');
 ok(await c.regras({pessoa:PESSOA.FINANCEIRO},{'painel-financeiro':0}));nao(await consultar(),'NEGADO','SEM_CARGO_NO_SETOR');
});
test('COR-02: na observação, a substituta bloqueada conta como servidora, e a resposta de hoje aos pedidos não muda',async t=>{
 const c=await programar(t);await c.andar(dia(4));
 const listar=async quem=>{await c.db.prepare('DELETE FROM ate_observacoes').run();const r=await c.op('HAB.PEDIDOS.LISTAR',quem,{pagina:0});return [r.resposta,...(await sql(c.db,"SELECT decisao,motivo,papel FROM ate_observacoes WHERE operacao_codigo='HAB.PEDIDOS.LISTAR'")).map(x=>Object.values(x).join(' '))];};
 assert.deepEqual(await listar('SUBST'),['SUCESSO','PERMITIRIA CHEFIA SUBSTITUTA']);
 ok(await c.regras({pessoa:PESSOA.SUBST},{...EDITA_TUDO,...BLOQUEIO}));
 assert.deepEqual(await listar('SUBST'),['SUCESSO','FILTRARIA SO_A_PROPRIA_FILA SERVIDOR'],'a lista de hoje continua abrindo; a regra nova mostraria só a própria fila');
 const negada=await c.op('TRT.PEDIDOS.LISTAR','SUBST',{pagina:0});nao(negada,'NEGADO',negada.motivo);assert.ok(['ACESSO_NAO_LIBERADO','PERFIL_SEM_OPERACAO'].includes(negada.motivo),'o serviço bloqueado já é recusado hoje');
 assert.deepEqual((await sql(c.db,"SELECT decisao,papel FROM ate_observacoes WHERE operacao_codigo='TRT.PEDIDOS.LISTAR'")).map(x=>Object.values(x)),[['JA_NEGADO','SERVIDOR']]);
});
