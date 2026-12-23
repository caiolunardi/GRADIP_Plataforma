/** O badge acompanha o período que o usuário vê, sem prometer fonte viva. */
export function sourceLabel(state) {
 const grade=["grade","grade-aluno"].includes(state?.view);
 if(grade&&state.grade?.publicada)return "Grade publicada";
 return grade&&state.grade?.ref==="2027/1"
  ?"Prévia 2027/1 — não oficial"
  :"Dados fictícios";
}
