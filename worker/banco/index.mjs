// Ponto de entrada do Worker do banco (pacote P2). Neste pacote o Worker
// só tem a camada de dados (servico.mjs, unidade.mjs e os módulos): a API
// HTTP, o login e as sessões são do pacote P3 (ACE-R01). Toda rota responde
// 404 com API_FORA_DO_P2, para que a configuração publicada não exponha
// nenhum caminho de escrita nem de identidade antes do login.
export { criarServico } from './servico.mjs';

export default {
  async fetch() {
    return new Response(JSON.stringify({ erro: 'API_FORA_DO_P2' }), { status: 404, headers: { 'content-type': 'application/json; charset=utf-8' } });
  },
};
