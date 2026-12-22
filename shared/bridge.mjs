// GRADIP Bridge (extensão do navegador): identificador fixo e o que o portal
// aceita dela. O identificador vem da chave pública do manifest da extensão.
export const BRIDGE_ID='cjjjcnjlbelabpfcamhomidbbgckeknp';
export const BRIDGE_ORIGEM='chrome-extension://'+BRIDGE_ID;
// Só leitura. Sem login, sem saída e sem nenhuma outra operação: incluir aqui
// amplia o que a extensão alcança com a sessão da pessoa.
export const BRIDGE_ROTAS=Object.freeze(['/api/sessao/consultar','/api/operacoes/RC.CONTAGEM.CONSULTAR']);
