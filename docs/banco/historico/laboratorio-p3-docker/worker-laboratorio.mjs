// Somente laboratório OFFLINE. Nunca implantar este arquivo.
// O empacotador resolve @produto para o checkout imutável, conferido pelo executor.
import { criarApi } from '@produto/worker/banco/api.mjs';
import { criarVerificador } from '@produto/worker/banco/google.mjs';
import { rodarAgendada } from '@produto/worker/banco/rotinas.mjs';
import { sessaoPeloToken } from '@produto/worker/banco/modulos/ace.mjs';
import { tokenDoCookie, resumoDoToken } from '@produto/worker/banco/sessao.mjs';
import { identidadeDaSessao } from '@produto/worker/banco/identidade.mjs';

let api;
const planos = new Map();
const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json' } });

export default {
  async fetch(request, env) {
    // AMBIENTE/IDENTIDADE_DE_TESTE não são habilitados. As entradas normais
    // passam pelo verificador RS256 original com JWKS gerado neste ensaio.
    api ??= criarApi({ env, verificador: criarVerificador({ buscar: async (url) => {
      if (url !== 'https://www.googleapis.com/oauth2/v3/certs') throw new Error('URL_JWKS_INESPERADA');
      return json(JSON.parse(env.LAB_JWKS));
    } }) });
    const path = new URL(request.url).pathname;
    if (!path.startsWith('/__lab/')) return api.fetch(request);
    if (request.headers.get('x-lab-nonce') !== env.LAB_NONCE) return json({ erro: 'LAB_PROIBIDO' }, 403);
    const b = await request.json();
    if (path === '/__lab/rotina') return json(await rodarAgendada(api.servico, env.BANCO, b.cron));
    // Barreira determinística C12: mantém o plano ORIGINAL na memória do
    // Worker. O driver faz a revogação pela API normal antes de executá-lo.
    if (path === '/__lab/preparar') {
      const t = tokenDoCookie(b.cookie);
      const s = t && await sessaoPeloToken(env.BANCO, await resumoDoToken(t));
      if (!s) return json({ erro: 'SEM_SESSAO' }, 401);
      const r = await api.servico.preparar(b.codigo, { execucao_id: b.execucao_id, dados: b.dados, identidade: identidadeDaSessao({ conta: s.conta, sessao: s.sessao, portal: s.portal }) });
      if (!r.plano) return json(r);
      const id = crypto.randomUUID(); planos.set(id, r.plano);
      return json({ preparado: true, id });
    }
    if (path === '/__lab/executar') {
      const plano = planos.get(b.id); planos.delete(b.id);
      if (!plano) return json({ erro: 'PLANO_AUSENTE' }, 404);
      return json(await api.servico.executar(plano));
    }
    return json({ erro: 'LAB_ROTA_AUSENTE' }, 404);
  },
};
