// Selo do card "Intercambistas / Exchange Students" (legado:
// calcularStatusComposto_ em sistemas/painel-solicitacoes/src/Codigo.gs).
// As duas janelas são independentes. O texto em português reproduz os quatro
// casos do legado. O inglês acompanha o cartão e os e-mails, que já eram
// bilíngues; a função antiga do selo só montava o português.
// Falha fechada: janela ausente, ilegível ou fora do prazo não conta como
// aberta (o legado abria — defeito F4, não reproduzido).
const SUFIXO = ' de disciplinas';

export function seloComposto({ inclusao = false, exclusao = false, reabre = null } = {}) {
  const abertas = [];
  if (inclusao) abertas.push('inclusão');
  if (exclusao) abertas.push('exclusão');
  let statusTexto;
  let statusTextoEn;
  if (abertas.length === 2) {
    statusTexto = `Aberto para inclusão e exclusão${SUFIXO}`;
    statusTextoEn = 'Open for course inclusion and removal';
  } else if (abertas.length === 1) {
    statusTexto = `Aberto somente para ${abertas[0]}${SUFIXO}`;
    statusTextoEn = inclusao ? 'Open only for course inclusion' : 'Open only for course removal';
  } else {
    statusTexto = `Fechado para inclusão e exclusão${SUFIXO}`;
    statusTextoEn = 'Closed for course inclusion and removal';
  }
  return {
    aberto: abertas.length > 0,
    statusTexto,
    statusTextoEn,
    reabre: abertas.length === 0 ? reabre : null,
  };
}
