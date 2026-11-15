// Falha do renderizador local: não incluir detalhes técnicos ou payloads de dados.
export const renderFailureMarkup = '<section class="notice notice-warning" role="alert" aria-live="assertive">'+
 '<h2>Não foi possível exibir esta prévia</h2>'+
 '<p>Ocorreu um problema de apresentação. Nenhum pedido foi enviado ou registrado.</p>'+
 '<button class="btn btn-outline" type="button" data-action="retry-render">Tentar novamente</button>'+
 '</section>';

/**
 * @param {() => string} render
 * @param {() => void} onError - auditoria sanitizada; nunca recebe conteúdo do erro
 * @returns {{html:string,ok:boolean}}
 */
export function renderSafely(render, onError=()=>{}) {
 try {
  const html = render();
  if (typeof html !== "string") throw new TypeError("Renderizador deve devolver string HTML");
  return {html, ok:true};
 } catch {
  onError();
  return {html:renderFailureMarkup, ok:false};
 }
}
