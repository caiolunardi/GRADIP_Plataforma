/** O badge acompanha o período que o usuário vê, sem prometer fonte viva. */
export function sourceLabel(state) {
 const grade=["grade","grade-aluno"].includes(state?.view);
 if(grade&&state.grade?.publicada)return "Grade publicada";
 if(grade&&state.grade?.carga)return "Grade horária";
 return grade&&state.grade?.ref==="2027/1"
  ?"Prévia 2027/1 — não oficial"
  :"Dados fictícios";
}
