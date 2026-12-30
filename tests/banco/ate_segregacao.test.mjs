// Chamados, etapa 1A: segregação entre a Graduação e a Contabilidade na 2ª
// via do BUSP (AT-08, N-03, CAR-R01, CAR-R11), nos dois sentidos, direto no
// servidor. Decisão do responsável (27/12/2026): o mestre pode ocupar chefia;
// o papel de mestre não conta como Painel Financeiro.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cenario1A,SETOR,PESSOA,EDITA_TUDO,ENV_DESLIGADA,em,sql,um,INICIO} from './apoio/ate.mjs';
import {relogio} from './apoio/cenario.mjs';
import {criarServico} from '../../worker/banco/servico.mjs';
const ok=(r,m)=>assert.equal(r.resposta,'SUCESSO',(m??'')+' '+JSON.stringify(r));
const nao=(r,motivo,m)=>assert.deepEqual([r.resposta,r.motivo],['CONFLITO',motivo],(m??'')+' '+JSON.stringify(r));
// O cadastro aceita um vínculo ativo de cada tipo: o segundo entra como docente.
const vinculo=(c,p,u)=>c.db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,origem,registrado_em) VALUES(?1,?2,'DOCENTE',?3,'EQUIPE',?4)").bind(c.novo(),p,u,INICIO).run();
const FIN={'painel-financeiro':1},GRADU={'gerenciador-busp':2};

test('AT-08: quem tem o Painel Financeiro não vira chefia nem substituta da Graduação (regra pessoal, herança e bloqueio)',async t=>{
 const c=await cenario1A(t);
 // Regra pessoal, mesmo só de leitura.
 await c.regras({pessoa:PESSOA.SERVIDORA},{...EDITA_TUDO,'gerenciador-busp':0,...FIN});
 nao((await c.chefia('SERVIDORA')).r,'FUNCOES_INCOMPATIVEIS','chefia com regra pessoal');
 const {id,r}=await c.chefia();ok(r);
 await c.regras({pessoa:PESSOA.SERVIDORA},{...Object.fromEntries(Object.entries(EDITA_TUDO).filter(([k])=>k!=='gerenciador-busp')),...FIN});
 nao((await c.substituir(id,'SERVIDORA',em(1),em(2))).r,'FUNCOES_INCOMPATIVEIS','substituição com regra pessoal');
 // Herança: vínculo também no setor da Contabilidade.
 await vinculo(c,PESSOA.SERVIDOR,SETOR.CONT);
 nao((await c.substituir(id,'SERVIDOR',em(1),em(2))).r,'FUNCOES_INCOMPATIVEIS','herda o Painel Financeiro');
 nao((await c.substituir(id,'SERVIDOR',em(1),em(2),'MESTRE')).r,'FUNCOES_INCOMPATIVEIS','nem pelo mestre');
 // A regra pessoal vem antes da herança: 0 no Painel Financeiro tira a herança.
 ok(await c.regras({pessoa:PESSOA.SERVIDOR},{...EDITA_TUDO,'painel-financeiro':0}));
 ok((await c.substituir(id,'SERVIDOR',em(1),em(2))).r,'o bloqueio pessoal vence a herança');
});

test('AT-08, inverso: quem tem o menu do BUSP da Graduação não vira chefia nem substituta da Contabilidade',async t=>{
 const c=await cenario1A(t);const {id,r}=await c.chefia('CONTADORA',SETOR.CONT);ok(r);
 await vinculo(c,PESSOA.SERVIDORA,SETOR.CONT);
 nao((await c.substituir(id,'SERVIDORA',em(1),em(2),'CONTADORA',SETOR.CONT)).r,'FUNCOES_INCOMPATIVEIS','herda da Graduação');
 ok(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ENCERRAR',id,versao:1}));
 nao((await c.chefia('SERVIDORA',SETOR.CONT)).r,'FUNCOES_INCOMPATIVEIS');
 // Contabilidade reconhecida também pelo serviço: sem regra nenhuma no setor,
 // atender a etapa financeira já põe o setor desse lado.
 ok(await c.op('ATE.SERVICO.SETOR','MESTRE',{id:c.novo(),servico:'BUSP.FINANCEIRO',unidade_id:SETOR.SEC,versao:0}));
 await c.regras({pessoa:PESSOA.DOCENTE},GRADU);
 nao((await c.chefia('DOCENTE',SETOR.SEC)).r,'FUNCOES_INCOMPATIVEIS','setor da etapa financeira');
});

test('AT-08: os dois cargos no mesmo período são recusados; em períodos que não se tocam, aceitos',async t=>{
 const c=await cenario1A(t);await vinculo(c,PESSOA.TITULAR,SETOR.CONT);
 // Sem menu nenhum: só os cargos contam. Os serviços e a regra do setor é que dão o lado.
 ok(await c.regras({pessoa:PESSOA.TITULAR},{'gerenciador-busp':0,'painel-financeiro':0}));
 ok((await c.chefia('TITULAR',SETOR.GRAD,{fim:em(10)})).r);
 nao((await c.chefia('TITULAR',SETOR.CONT,{inicio:em(9),fim:em(20)})).r,'FUNCOES_INCOMPATIVEIS','um dia em comum');
 const depois=await c.chefia('TITULAR',SETOR.CONT,{inicio:em(10),fim:em(20)});ok(depois.r,'começa quando a outra acaba');
 // Antecipar a segunda para dentro da primeira também é recusado.
 nao(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ALTERAR',id:depois.id,versao:1,nome_exibido:'Chefia fictícia',inicio:em(5),fim:em(20)}),'FUNCOES_INCOMPATIVEIS');
});

test('AT-08 em ACE.PORTAL.CONFIGURAR: o menu exclusivo do outro lado não vai para quem ocupa ou vai ocupar cargo, por pessoa ou por setor',async t=>{
 const c=await cenario1A(t);const {id}=await c.chefia();ok((await c.substituir(id,'SUBST',em(3),em(5))).r);
 const antes=await sql(c.db,'SELECT id,regras_json,versao FROM ace_portal_acessos ORDER BY id');
 nao(await c.regras({pessoa:PESSOA.TITULAR},FIN),'CARGO_DO_OUTRO_LADO','titular em exercício');
 nao(await c.regras({pessoa:PESSOA.SUBST},FIN),'CARGO_DO_OUTRO_LADO','substituição que ainda vai começar');
 // Pelo setor: a titular passa a ter vínculo num setor que receberia o menu.
 await vinculo(c,PESSOA.TITULAR,SETOR.SEC);
 nao(await c.regras({setor:SETOR.SEC},FIN),'CARGO_DO_OUTRO_LADO','herança por outro setor');
 // E o próprio setor da Graduação não recebe o menu financeiro.
 nao(await c.regras({setor:SETOR.GRAD},{...EDITA_TUDO,'gerenciador-busp':0,...FIN}),'CARGO_DO_OUTRO_LADO');
 assert.deepEqual(await sql(c.db,'SELECT id,regras_json,versao FROM ace_portal_acessos ORDER BY id'),antes,'nenhuma regra mudou');
 // Quem não tem cargo não é afetado, e a titular aceita regra que não cruza.
 ok(await c.regras({pessoa:PESSOA.SERVIDORA},FIN));ok(await c.regras({pessoa:PESSOA.TITULAR},{pessoas:2,'painel-financeiro':0}));
 ok(await c.regras({setor:SETOR.SEC},FIN),'com o bloqueio pessoal, a herança não chega à titular');
 // A trava antiga continua: os dois menus juntos na mesma pessoa.
 nao(await c.regras({pessoa:PESSOA.SERVIDOR},{...GRADU,...FIN}),'PERFIL_JA_VIGENTE');
 // Acabou o cargo, acabou a trava.
 await relogio(c.db,em(5));assert.equal((await um(c.db,"SELECT count(*) AS n FROM ate_chefias WHERE encerrada_em IS NOT NULL")).n,0);ok(await c.regras({pessoa:PESSOA.SUBST},FIN));
});

test('AT-08 em paralelo: conceder a chefia e dar o menu ao mesmo tempo, nunca os dois',async t=>{
 const c=await cenario1A(t);
 for(const [i,p] of ['TITULAR','SERVIDORA','SERVIDOR','SUBST'].entries()){
  const alvo={pessoa:PESSOA[p]},r=await Promise.all(i%2?[c.regras(alvo,{'gerenciador-busp':0,...FIN}),c.chefia(p).then(x=>x.r)]:[c.chefia(p).then(x=>x.r),c.regras(alvo,{'gerenciador-busp':0,...FIN})]);
  assert.deepEqual(r.map(x=>x.resposta).sort(),['CONFLITO','SUCESSO'],JSON.stringify(r));
  const ch=await um(c.db,"SELECT id,versao FROM ate_chefias WHERE encerrada_em IS NULL");if(ch)ok(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ENCERRAR',id:ch.id,versao:ch.versao}));
 }
});

test('O lado do setor também muda pela troca do serviço: recusa o setor nos dois lados e o que tornaria uma chefia incompatível',async t=>{
 const c=await cenario1A(t);const troca=(servico,unidade_id,versao=0)=>c.op('ATE.SERVICO.SETOR','MESTRE',{id:c.novo(),servico,unidade_id,versao});
 nao(await troca('BUSP.FINANCEIRO',SETOR.GRAD),'FUNCOES_INCOMPATIVEIS','etapa financeira na Graduação');
 nao(await troca('BUSP',SETOR.CONT),'FUNCOES_INCOMPATIVEIS','BUSP da Graduação na Contabilidade');
 await c.regras({pessoa:PESSOA.DOCENTE},GRADU);ok((await c.chefia('DOCENTE',SETOR.SEC)).r);
 nao(await troca('BUSP.FINANCEIRO',SETOR.SEC),'CHEFIA_INCOMPATIVEL');
 ok(await troca('BUSP.FINANCEIRO',SETOR.CONT));
});

test('Quem ganha o outro lado por outro caminho perde o exercício do cargo até resolver, e o mestre vê o aviso',async t=>{
 const c=await cenario1A(t);ok((await c.chefia()).r);
 const config=()=>c.op('ATE.CONFIG.CONSULTAR','TITULAR',{unidade_id:SETOR.GRAD});ok(await config());
 await vinculo(c,PESSOA.TITULAR,SETOR.CONT);// O vínculo novo traz o Painel Financeiro por herança.
 const r=await config();assert.deepEqual([r.resposta,r.motivo],['NEGADO','SEM_CARGO_NO_SETOR']);
 const m=(await c.op('ATE.CARGOS.CONSULTAR','MESTRE',{})).resultado;assert.equal(m.chefias[0].incompativel,1);assert.equal(m.setores.find(s=>s.id===SETOR.GRAD).com_chefia,0);
 assert.equal((await c.op('ATE.CARGOS.MEUS','TITULAR',{})).resultado.cargos[0].exerce,0);
});

test('Decisão de 27/12/2026: o mestre pode chefiar a Graduação; com regra ou cargo da Contabilidade, não',async t=>{
 const c=await cenario1A(t);const {id,r}=await c.chefia('MESTRE');ok(r);
 const cfg=(await c.op('ATE.CONFIG.CONSULTAR','MESTRE',{unidade_id:SETOR.GRAD})).resultado;assert.equal(cfg.papel,'TITULAR','no próprio setor, age como chefia');
 assert.equal((await c.op('ATE.CONFIG.CONSULTAR','MESTRE',{unidade_id:SETOR.CONT})).resultado.papel,'MESTRE');
 await vinculo(c,PESSOA.MESTRE,SETOR.CONT);
 nao((await c.chefia('MESTRE',SETOR.CONT)).r,'FUNCOES_INCOMPATIVEIS','a mesma pessoa nos dois lados');
 ok(await c.op('ATE.CHEFIA.GRAVAR','MESTRE',{acao:'ENCERRAR',id,versao:1}));nao((await c.chefia('MESTRE')).r,'FUNCOES_INCOMPATIVEIS','a herança do setor da Contabilidade conta');
});

test('Incorporação de cadastro: o cargo passa para quem fica; dois cargos que se chocam impedem a incorporação',async t=>{
 const c=await cenario1A(t);const {id}=await c.chefia();
 const incorporar=async(sai,fica)=>{const v=async p=>(await um(c.db,'SELECT versao FROM pes_pessoas WHERE id=?1',p)).versao;return c.op('PES.PESSOA.INCORPORAR','MESTRE',{id:sai,fica_id:fica,versao:await v(sai),versao_fica:await v(fica)});};
 // O cadastro não junta duas pessoas com vínculo ativo do mesmo tipo: um dos
 // dois é encerrado antes, como a equipe faz.
 const semVinculo=p=>c.db.prepare("UPDATE pes_vinculos SET encerrado_em='2027-02-15',motivo_encerramento='Cadastro repetido (fictício)' WHERE pessoa_id=?1").bind(p).run();
 ok((await c.substituir(id,'SUBST',em(1),em(2))).r);await semVinculo(PESSOA.SUBST);
 nao(await incorporar(PESSOA.SUBST,PESSOA.TITULAR),'CARGO_DUPLICADO','titular e substituta da mesma chefia');
 await semVinculo(PESSOA.SERVIDORA);
 ok(await incorporar(PESSOA.TITULAR,PESSOA.SERVIDORA));
 assert.equal((await um(c.db,'SELECT pessoa_id FROM ate_chefias WHERE id=?1',id)).pessoa_id,PESSOA.SERVIDORA);
 const h=await um(c.db,"SELECT papel,pessoa_id,anterior_json,novo_json FROM ate_historico WHERE acao='INCORPOROU'");
 assert.deepEqual([h.papel,h.pessoa_id,JSON.parse(h.anterior_json).pessoa,JSON.parse(h.novo_json).pessoa],['MESTRE',PESSOA.SERVIDORA,PESSOA.TITULAR,PESSOA.SERVIDORA]);
 assert.deepEqual(await sql(c.db,'PRAGMA foreign_key_check'),[]);
 await c.regras({pessoa:PESSOA.CONTADORA},FIN);await semVinculo(PESSOA.CONTADORA);
 nao(await incorporar(PESSOA.SERVIDORA,PESSOA.CONTADORA),'FUNCOES_INCOMPATIVEIS','a que fica é da Contabilidade');
});

test('Com a chave desligada, ACE.PORTAL.CONFIGURAR decide como antes, mesmo com cargos guardados',async t=>{
 const c=await cenario1A(t);ok((await c.chefia()).r);
 const antigo=criarServico({env:ENV_DESLIGADA,db:c.db,agora:()=>em(0)});
 const r=await antigo.alterar('ACE.PORTAL.CONFIGURAR',{identidade:c.conta.MESTRE,execucao_id:c.novo(),dados:{id:PESSOA.TITULAR,tipo:'PESSOA',regras:FIN,versao:0,config_nova_id:c.novo()}});ok(r);
 assert.equal((await um(c.db,'SELECT count(*) AS n FROM ate_chefias')).n,1,'o registro fica guardado');
});
