// Avaliação do atendimento nos chamados (Chamados, etapa 2; CHAMADOS-ARQ-02).
// SA-02 a SA-10, SA-14 a SA-17.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cenarioCha,ok,recusa,um,sql,PESSOA,SETOR} from './apoio/cha.mjs';
import {EDITA_TUDO,P} from './apoio/ate_filas.mjs';

const CHA={servico:'CHA.OUTRO',origem:'CHA'};
const nota=(c,pedido,extra={},exec)=>c.aluno('ATE.AVALIACAO.ENVIAR',{id:c.novo(),origem:'CHA',pedido,ciclo:1,nota:4,comentario:null,pergunta:1,...extra},exec);
async function preparar(t){const c=await cenarioCha(t);for(const k of ['SERVIDORA','SERVIDOR'])ok(await c.regras({pessoa:PESSOA[k]},{...EDITA_TUDO,'gerenciador-chamados':2}),k);return c;}
const concluido=async(c,quem='SERVIDORA')=>{const id=await c.novoChamado();ok(await c.atribuir(id,quem,'TITULAR',CHA));ok(await c.responder(id,'CONCLUIR',quem));return id;};

test('SA-02 a SA-06: uma nota por conclusão, até trinta dias, só de quem pediu',async t=>{
 const c=await preparar(t),aberto=await c.novoChamado();
 assert.deepEqual(recusa(await nota(c,aberto)),['CONFLITO','PEDIDO_REABERTO']);
 const id=await concluido(c);
 for(const ruim of [{nota:0},{nota:6},{nota:4.5},{comentario:'x'.repeat(1001)},{ciclo:0}])assert.equal((await nota(c,id,ruim)).motivo,'CAMPO_INVALIDO',JSON.stringify(ruim).slice(0,40));
 assert.equal((await c.op('ATE.AVALIACAO.ENVIAR','SERVIDORA',{id:c.novo(),origem:'CHA',pedido:id,ciclo:1,nota:5,comentario:null,pergunta:1})).resposta,'NEGADO');
 const r=ok(await nota(c,id,{nota:2,comentario:'  Demorou.  '}));assert.deepEqual([r.nota,r.comentario,r.agora],[2,'Demorou.',1]);
 // Outra aba: vale a primeira.
 const s=ok(await nota(c,id,{nota:5}));assert.deepEqual([s.nota,s.agora],[2,0]);assert.equal((await um(c.db,'SELECT count(*) AS n FROM ate_avaliacoes')).n,1);
 const m=await c.meu(id);assert.equal(m.pode.avaliar,0);assert.equal(m.avaliacao.feita.nota,2);
 // Reaberto e concluído de novo, há outro convite.
 ok(await c.aluno('CHA.PEDIDO.RESPONDER',{id,texto:'Faltou.',anexos:[],espera:'REABERTURA'}));ok(await c.responder(id,'CONCLUIR','SERVIDORA'));
 assert.deepEqual(recusa(await nota(c,id,{ciclo:3})),['CONFLITO','PEDIDO_REABERTO']);ok(await nota(c,id,{ciclo:2,nota:5}));
 const velho=await concluido(c);await c.andar(31);assert.equal((await c.meu(velho)).pode.avaliar,0);assert.deepEqual(recusa(await nota(c,velho)),['CONFLITO','AVALIACAO_INDISPONIVEL']);
});

test('SA-07 a SA-09: a nota não aparece para quem atende, só na lista da chefia, sem nome nem protocolo',async t=>{
 const c=await preparar(t),id=await concluido(c);ok(await nota(c,id,{nota:1,comentario:'Comentário fictício.'}));
 for(const q of ['SERVIDORA','TITULAR'])assert.ok(!JSON.stringify(ok(await c.ver(id,q))).includes('Comentário fictício'),q);
 const l=ok(await c.op('ATE.AVALIACAO.LISTAR','TITULAR',{setor:SETOR.GRAD}));assert.equal(l.total,1);assert.deepEqual(Object.keys(l.avaliacoes[0]).sort(),['comentario','desfecho','mes','nota','servico']);
 assert.ok(!JSON.stringify(l).includes('CHA-20271'));assert.equal(l.convites,1);assert.deepEqual(l.por_nota,{1:1});
 assert.equal((await c.op('ATE.AVALIACAO.LISTAR','SERVIDORA',{setor:SETOR.GRAD})).resposta==='SUCESSO',false);
 assert.equal(ok(await c.op('ATE.AVALIACAO.EXPORTAR','TITULAR',{setor:SETOR.GRAD,responsavel:PESSOA.SERVIDORA})).avaliacoes.length,1);
 assert.equal(ok(await c.op('ATE.AVALIACAO.LISTAR','TITULAR',{setor:SETOR.GRAD,responsavel:PESSOA.SERVIDOR})).total,0);
});

test('SA-10: o resumo do servidor muda de cinco em cinco e não traz comentário',async t=>{
 const c=await preparar(t),resumo=async q=>ok(await c.op('ATE.AVALIACAO.RESUMIR',q,{}));
 for(let i=0;i<4;i++)ok(await nota(c,await concluido(c),{nota:5}));
 assert.deepEqual(await resumo('SERVIDORA'),{minimo:5,respostas:0,por_nota:{}});
 await c.andar(0,1);ok(await nota(c,await concluido(c),{nota:1,comentario:'Segredo fictício.'}));await c.andar(0,1);ok(await nota(c,await concluido(c),{nota:3}));
 assert.deepEqual(await resumo('SERVIDORA'),{minimo:5,respostas:5,por_nota:{1:1,5:4}});assert.deepEqual(await resumo('SERVIDOR'),{minimo:5,respostas:0,por_nota:{}});
});

test('SA-14 a SA-17: duplicado não avalia, cancelado avalia, assunto restrito fica fora da lista',async t=>{
 const c=await preparar(t),a=await c.novoChamado(),b=await c.novoChamado();
 ok(await c.op('CHA.CHAMADO.ENCERRAR','TITULAR',{id:a,...(await c.visto(a)),desfecho:'DUPLICADO',principal_id:b}));assert.deepEqual(recusa(await nota(c,a)),['CONFLITO','AVALIACAO_INDISPONIVEL']);
 ok(await c.aluno('CHA.PEDIDO.CANCELAR',{id:b,vista:1}));ok(await nota(c,b,{nota:3}));
 ok(await c.op('CHA.ASSUNTO.GRAVAR','TITULAR',{unidade_id:SETOR.GRAD,codigo:null,versao:0,nome:'Delicado',orientacao:null,publico:'CADASTRO',restrito:true,ativo:true,formularios:[],pessoas:[PESSOA.SERVIDORA]}));
 const d=await c.novoChamado({assunto:'CHA.DELICADO'});ok(await c.responder(d,'CONCLUIR'));ok(await nota(c,d,{nota:1}));
 const l=ok(await c.op('ATE.AVALIACAO.LISTAR','TITULAR',{setor:SETOR.GRAD}));assert.deepEqual(l.avaliacoes.map(x=>x.nota),[3]);
 // Quem atendeu um pedido registrado para si mesmo não se avalia: não há como registrar (S-18).
 assert.equal((await sql(c.db,'SELECT nota FROM ate_avaliacoes')).length,2);
});
