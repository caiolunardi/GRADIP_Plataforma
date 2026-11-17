// Ponto de entrada do Worker do banco (pacote P3, mandato 09; D-045). A API
// HTTP (api.mjs) emite as identidades depois de conferir de onde vêm (login
// Google, cookie de sessão, token do adaptador); as rotinas agendadas
// (rotinas.mjs) selam a auditoria, ancoram o selo, reconciliam a fila e
// apagam a navegação vencida. A camada de dados é a do P2 (servico.mjs,
// unidade.mjs e os módulos).
import { criarApi } from './api.mjs';
import { criarServico } from './servico.mjs';
import { rodarAgendada } from './rotinas.mjs';

export { criarServico };

export default {
  async fetch(request, env) {
    return criarApi({ env }).fetch(request);
  },
  async scheduled(controller, env, ctx) {
    const servico = criarServico({ env, db: env.BANCO });
    ctx.waitUntil(rodarAgendada(servico, env.BANCO, controller.cron).then((r) => {
      // Só o código e a resposta de cada rotina; nada de dado pessoal.
      console.log(JSON.stringify({ rotina: controller.cron, resultados: r }));
    }));
  },
};
