// Medições locais do pacote P2 (DP-16): linhas lidas e escritas por
// operação do núcleo, no D1 local, com os dados fictícios dos testes.
// Origem de cada número: o meta.rows_read e o meta.rows_written que o
// binding D1 do Wrangler local (miniflare/workerd) devolve por instrução,
// somados no batch da unidade de trabalho (worker/banco/d1.mjs, custoDe);
// a checagem prévia e a releitura do resultado ficam de fora, e são
// medidas à parte quando a operação as tem. O D1 remoto pode contar
// diferente (índices, planos): a medição de homologação é outra (P2.md).
// A CPU por rotina pesada não é medida aqui: só no Worker de homologação.
// Uso: node --no-warnings medicoes.mjs > medicoes.jsonl
import { cenario, uuid, P, A, PEDIDO, enviar, concluir } from '../../../../tests/banco/apoio/cenario.mjs';
import { versaoWrangler } from '../../../../tests/banco/apoio/d1_local.mjs';

const emitir = (o) => console.log(JSON.stringify(o));
const pdf = Buffer.from('%PDF-1.4\nficticio').toString('base64');
emitir({ origem: 'D1 local do Wrangler (getPlatformProxy), meta.rows_read e meta.rows_written somados no batch', wrangler: versaoWrangler(), node: process.version });
const c = await cenario();
try {
  const medir = async (nome, f) => { const r = await f(); emitir({ operacao: nome, resposta: r.resposta, motivo: r.motivo ?? null, etapa: r.antesDoBatch ? 'antes_do_batch (batch só do evento)' : 'batch da unidade de trabalho', ...(r.custo ?? {}) }); return r; };
  await medir('TST.PEDIDO.ENVIAR (recebimento com protocolo, texto, subtipo, recibo)', () => enviar(c, c.quem.aluno, uuid(700)));
  await medir('TST.PEDIDO.ENVIAR repetido (mesma chave de envio)', () => enviar(c, c.quem.aluno, uuid(701)));
  await medir('TST.PEDIDO.CONCLUIR (mudança de estado)', () => concluir(c, uuid(702)));
  await medir('TST.PEDIDO.CONCLUIR com versão superada (CONFLITO no batch)', () => concluir(c, uuid(703)));
  await medir('TST.PEDIDO.CONCLUIR repetido (mesma execução)', () => concluir(c, uuid(702)));
  await medir('SOL.RECIBO.REENVIAR cedo (CONFLITO)', () => c.servico.alterar('SOL.RECIBO.REENVIAR', { identidade: c.quem.aluno, execucao_id: uuid(704), dados: { solicitacao_id: PEDIDO } }));
  await medir('PES.PESSOA.SALVAR (criação)', () => c.servico.alterar('PES.PESSOA.SALVAR', { identidade: c.quem.equipe, execucao_id: uuid(705), dados: { id: uuid(720), nome: 'Pessoa Ficticia Medida' } }));
  await medir('PES.EMAIL.SALVAR (troca do principal)', () => c.servico.alterar('PES.EMAIL.SALVAR', { identidade: c.quem.equipe, execucao_id: uuid(706), dados: { pessoa_id: P.ALUNO, endereco: 'medida@exemplo.invalid', tipo: 'OUTRO' } }));
  await medir('DOC.ARQUIVO.RECEBER (um PDF)', () => c.servico.alterar('DOC.ARQUIVO.RECEBER', { identidade: c.quem.aluno, execucao_id: uuid(707), dados: { arquivos: [{ id: uuid(721), tipo_codigo: 'RG', nome_arquivo: 'rg.pdf', conteudo_base64: pdf }] } }));
  await medir('PES.PESSOA.INCORPORAR (com as reações de ace, doc e sol)', () => c.servico.alterar('PES.PESSOA.INCORPORAR', { identidade: c.quem.equipe, execucao_id: uuid(708), dados: { id: P.DUP, fica_id: P.OUTRA, versao: 1, versao_fica: 1 } }));
  await medir('ACE.ATRIBUICAO.REVOGAR (com encerramento das sessões)', () => c.servico.alterar('ACE.ATRIBUICAO.REVOGAR', { identidade: c.quem.gestor, execucao_id: uuid(709), dados: { id: A.TST, versao: 1, motivo: 'Medição fictícia' } }));
  await medir('TST.PEDIDO.CONCLUIR depois da revogação (NEGADO)', async () => {
    const pl = await c.servico.preparar('TST.PEDIDO.CONCLUIR', { identidade: c.quem.equipe, execucao_id: uuid(710), dados: { id: PEDIDO, versao: 2 } }, { forcar: { atribuicao: A.TST } });
    return pl.plano ? c.servico.executar(pl.plano) : pl;
  });
} finally { await c.fechar(); }
