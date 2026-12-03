// Identidade da requisição (ACE-R01). A página nunca diz quem é: a
// identidade é emitida por este módulo, só depois de o Worker conferir de
// onde ela vem, e o serviço só aceita a que foi emitida aqui.
//   sessao      cookie conferido no banco (api.mjs, resolverSessao), pacote P3;
//   entrada     token do Google conferido no Worker, para abrir a sessão
//               (ACE.SESSAO.INICIAR), pacote P3;
//   adaptador   token de identidade da conta de execução do adaptador,
//               conferido no Worker (INTEGRACOES_GOOGLE.md, seção 2), pacote P3;
//   rotina      rotina agendada do próprio Worker (scheduled), pacote P3;
//   teste-local identidade injetada, só com AMBIENTE = "teste-local" e
//               IDENTIDADE_DE_TESTE = "permitida", duas variáveis que só os
//               testes põem; nenhum ambiente da configuração publicada
//               (wrangler.banco.jsonc) as tem, e um teste confere isso.
// Um teste de arquitetura confere que só api.mjs emite as identidades de
// sessão, de entrada e do adaptador, só rotinas.mjs a de rotina e só
// servico.mjs a de reação confirmada depois do batch (DP-19).
const emitidas = new WeakSet();
const emitir = (id) => { const v = Object.freeze(id); emitidas.add(v); return v; };

export function injecaoPermitida(env) {
  return env?.AMBIENTE === 'teste-local' && env?.IDENTIDADE_DE_TESTE === 'permitida';
}
export function identidadeDeTeste(env, { conta, sessao }) {
  if (!injecaoPermitida(env)) throw new Error('IDENTIDADE_INDISPONIVEL: a identidade vem do login (pacote P3); a injeção é só do teste local');
  return emitir({ conta, sessao, origem: 'teste-local' });
}
// Sessão aberta, achada pelo resumo do token do cookie (checagem prévia com
// a hora do Worker; a guarda de cada escrita confere de novo no banco).
export const identidadeDaSessao = ({ conta, sessao, portal }) => emitir({ conta, sessao, portal, origem: 'sessao' });
// Token do Google conferido: o sujeito e o e-mail verificado; conta é a
// identidade já existente para o sujeito, ou null no primeiro login; rota é a
// da política de entrada (WORKSPACE, GMAIL ou CADASTRO, google.mjs), decidida no Worker.
const ROTAS = new Set(['WORKSPACE', 'GMAIL', 'CADASTRO']);
export const identidadeDeEntrada = ({ sujeito, email, dominio, rota, portal, conta }) => {
  if (!ROTAS.has(rota)) throw new Error('identidade de entrada sem rota conhecida');
  return emitir({ sujeito, email, dominio, rota, portal, conta: conta ?? null, sessao: null, origem: 'entrada' });
};
// Adaptador: o cliente e a conta de execução do token (a guarda confere no
// banco que é a conta registrada do cliente ativo).
export const identidadeDoAdaptador = ({ cliente, contaExecucao }) => emitir({ cliente, contaExecucao, conta: null, sessao: null, origem: 'adaptador' });
export const identidadeDeRotina = () => emitir({ conta: null, sessao: null, origem: 'rotina' });
// Emitida só pelo serviço depois de comprovar o evento de sucesso que
// publicou o fato. Não há rota de API para obter esta identidade.
export const identidadeDeReacao = ({causa,origemOperacao,entidade}) => emitir({conta:null,sessao:null,origem:'reacao',causa,origemOperacao,entidade});

// Só vale a identidade emitida por este módulo; a injetada, só no ambiente que a permite.
export const identidadeValida = (env, identidade) => !!identidade && emitidas.has(identidade) && (identidade.origem !== 'teste-local' || injecaoPermitida(env));
