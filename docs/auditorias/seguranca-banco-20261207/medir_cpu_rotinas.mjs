// Medição local da CPU das rotinas agendadas do portal (E-7). Não é teste da
// suíte e não fala com a Cloudflare: usa o D1 local do Wrangler, como os
// testes do banco. A CPU do Node inclui a ponte até o D1 local, por isso os
// números só valem comparados entre si (uma rodada de selos contra um login).
//   node docs/auditorias/seguranca-banco-20261207/medir_cpu_rotinas.mjs
import { cenarioP3, entrar, ORIGEM_ALUNO, ENV_P3 } from '../../../tests/banco/apoio/p3.mjs';
import { uuid, AGORA } from '../../../tests/banco/apoio/cenario.mjs';
import { selar } from '../../../worker/banco/rotinas.mjs';
import { criarServico } from '../../../worker/banco/servico.mjs';

const c = await cenarioP3();
const detalhe = JSON.stringify({ campos: ['nome', 'numero_usp', 'ingresso_ano'], de: 'PENDENTE', para: 'EM_ANALISE', observacao: 'x'.repeat(200) });
for (let i = 0; i < 1500; i += 50) {
  const st = [];
  for (let j = i; j < i + 50; j++) st.push(c.db.prepare("INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, canal, entidade_tabela, entidade_id, detalhe_json) VALUES (?1, ?2, 'ACE.SESSOES.EXPIRAR', 'SUCESSO', 'ROTINA_AGENDADA', 'sol_solicitacoes', ?3, ?4)").bind(uuid(700000 + j), AGORA, uuid(800000 + j), detalhe));
  await c.db.batch(st);
}
const servico = criarServico({ env: ENV_P3, db: c.db, agora: () => AGORA });
const cpu = async (fn) => { const u0 = process.cpuUsage(); await fn(); const u = process.cpuUsage(u0); return Math.round((u.user + u.system) / 1000); };
const mediana = async (rotulo, fn) => { const xs = []; for (let k = 0; k < 5; k++) xs.push(await cpu(fn)); xs.sort((a, b) => a - b); console.log(JSON.stringify({ rotulo, mediana_ms: xs[2], execucoes_ms: xs })); };
await mediana('login (uma requisição)', () => entrar(c, { sub: 'sub-ficticio-1', email: 'um@exemplo.invalid' }, { origem: ORIGEM_ALUNO }));
for (const lote of [1, 5, 10, 20, 50]) await mediana(`selo: uma rodada de ${lote}`, () => selar(servico, c.db, 1, lote));
await c.fechar();
