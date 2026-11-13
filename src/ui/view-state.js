/**
 * Estado efêmero exclusivo da prévia. Não é repositório de dados institucionais,
 * nem sessão, identidade, autorização ou persistência de negócio.
 *
 * @typedef {{view:string, audience:string|null, fixedAudience:string|null,
 * tab:string,modal:null|object,navMode:string,rows:number,
 * grade:object,workflow:object,audit:object}} PreviewUiState
 */
export function makePreviewUiState({ fixedAudience=null, navMode="sidebar", grade, workflow, audit }) {
 return {
  view:"inicio", audience:null, fixedAudience,
  tab:"", modal:null, navMode:navMode === "tabs" ? "tabs" : "sidebar", rows:0,
  grade, workflow, audit
 };
}
