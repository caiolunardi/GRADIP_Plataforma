// Identidade da requisição (ACE-R01). O login é do pacote P3: no P2 não
// existe caminho de identidade fora do teste local. A identidade injetada
// só é aceita quando o Worker roda com AMBIENTE = "teste-local" e
// IDENTIDADE_DE_TESTE = "permitida", duas variáveis que só os testes põem;
// nenhum ambiente da configuração publicada (wrangler.banco.jsonc) as tem,
// e um teste confere isso.
const emitidas = new WeakSet();

export function injecaoPermitida(env) {
  return env?.AMBIENTE === 'teste-local' && env?.IDENTIDADE_DE_TESTE === 'permitida';
}
export function identidadeDeTeste(env, { conta, sessao }) {
  if (!injecaoPermitida(env)) throw new Error('IDENTIDADE_INDISPONIVEL: a identidade vem do login (pacote P3); a injeção é só do teste local');
  const id = Object.freeze({ conta, sessao, origem: 'teste-local' });
  emitidas.add(id);
  return id;
}
// Só vale a identidade emitida por este módulo, no ambiente que a permite.
export const identidadeValida = (env, identidade) => !!identidade && emitidas.has(identidade) && injecaoPermitida(env);
