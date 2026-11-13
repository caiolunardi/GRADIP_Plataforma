/** O badge acompanha o período que o usuário vê, sem prometer fonte viva. */
export function sourceLabel(state) {
 return ["grade","grade-aluno"].includes(state?.view)&&state.grade?.ref==="2027/1"
  ?"Prévia 2027/1 — não oficial"
  :"Dados fictícios";
}
