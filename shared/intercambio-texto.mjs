// Textos e limpeza da Matrícula dos Intercambistas. O e-mail do legado é
// bilíngue; a tela antiga era só em português (F12 — corrigido na migração).
export const LIMITE_DISCIPLINAS = 15;
export const LIMITE_DISCIPLINA = 80;
export const LIMITE_TURMA = 20;
export const LIMITE_OBSERVACOES = 2000;
export const LIMITE_MOTIVO = 500;
export const RESPONDER_PARA = 'gradip@usp.br';

export function limparLivre(valor, max) {
  const texto = String(valor ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().replace(/\s+/g, ' ');
  if (!texto || texto.length > max || /^[=+\-@]/.test(texto)) return null;
  return texto;
}
export function chaveDisciplina(texto) {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}
export function primeiroNome(nome) {
  const parte = String(nome ?? '').trim().split(/\s+/)[0];
  return parte || 'Aluno(a)';
}
// TODO-CAIO: o legado só diz que a saudação usa a hora de São Paulo.
// As faixas 5–11, 12–17 e o restante não estão no contrato.
export function saudacao(ms) {
  const hora = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hourCycle: 'h23' }).format(new Date(ms)));
  if (hora >= 5 && hora < 12) return ['Bom dia', 'Good morning'];
  if (hora >= 12 && hora < 18) return ['Boa tarde', 'Good afternoon'];
  return ['Boa noite', 'Good evening'];
}
export function linhaDisciplina(codigo, turma) {
  return turma ? `${codigo} — turma ${turma}` : codigo;
}
const frase = (n, um, varios) => (n === 1 ? um : varios);

export function partesConfirmacao({ modalidade, nome, disciplinas, quando }) {
  const [oi, hello] = saudacao(quando);
  const quem = primeiroNome(nome);
  const n = disciplinas.length;
  const linhas = disciplinas.map((d) => linhaDisciplina(d.codigo, d.turma)).join('\n');
  const inclusao = modalidade === 'INCLUSAO';
  const pt = inclusao
    ? frase(n, 'Informo que a seguinte disciplina está em análise para ser incluída na sua matrícula:', 'Informo que as seguintes disciplinas estão em análise para serem incluídas na sua matrícula:')
    : frase(n, 'Informo que a seguinte disciplina está em análise para ser excluída da sua matrícula:', 'Informo que as seguintes disciplinas estão em análise para serem excluídas da sua matrícula:');
  const en = inclusao
    ? 'This is to inform you that the following course(s) is/are under review for inclusion in your enrollment:'
    : 'This is to inform you that the following course(s) is/are under review for removal from your enrollment:';
  return {
    antes: `${oi}, ${quem}.\n\n${pt}\n${linhas}\n\nAssim que processarmos seu pedido, você receberá um aviso neste endereço de e-mail.\n\nProtocolo: `,
    meio: `\n\nAtenciosamente,\nEquipe do Serviço de Graduação\n\n------------------------------\n\n${hello}, ${quem}.\n\n${en}\n${linhas}\n\nOnce we process your request, you will receive a notification at this email address.\n\nProtocol: `,
    depois: `\n\nBest regards,\nUndergraduate Studies Office Team`,
  };
}
export function assuntoConfirmacao(modalidade) {
  return modalidade === 'INCLUSAO'
    ? 'Solicitação de Inclusão de Disciplinas / Course Inclusion Request'
    : 'Solicitação de Exclusão de Disciplinas / Course Removal Request';
}
export function assuntoResultado(modalidade) {
  return modalidade === 'INCLUSAO'
    ? 'Atualização sobre sua Matrícula / Update on Your Enrollment'
    : 'Atualização sobre sua Exclusão de Disciplinas / Update on Your Course Removal';
}
function bloco(itens, tituloPt, tituloEn) {
  if (!itens.length) return { pt: '', en: '' };
  const linhas = itens.map((d) => linhaDisciplina(d.codigo, d.turma) + (d.motivo ? ` Motivo: ${d.motivo}` : '')).join('\n');
  const linhasEn = itens.map((d) => linhaDisciplina(d.codigo, d.turma) + (d.motivo ? ` Reason: ${d.motivo}` : '')).join('\n');
  return { pt: `${tituloPt}\n${linhas}\n\n`, en: `${tituloEn}\n${linhasEn}\n\n` };
}
export function textoResultado({ modalidade, nome, deferidos, indeferidos, protocolo, quando }) {
  const [oi, hello] = saudacao(quando);
  const quem = primeiroNome(nome);
  const inclusao = modalidade === 'INCLUSAO';
  const sim = bloco(deferidos,
    frase(deferidos.length, inclusao ? 'A seguinte disciplina foi incluída na sua matrícula:' : 'A seguinte disciplina foi excluída da sua matrícula:', inclusao ? 'As seguintes disciplinas foram incluídas na sua matrícula:' : 'As seguintes disciplinas foram excluídas da sua matrícula:'),
    frase(deferidos.length, inclusao ? 'The following course has been added to your enrollment:' : 'The following course has been removed from your enrollment:', inclusao ? 'The following courses have been added to your enrollment:' : 'The following courses have been removed from your enrollment:'));
  const nao = bloco(indeferidos,
    frase(indeferidos.length, inclusao ? 'A seguinte disciplina não foi incluída na sua matrícula:' : 'A seguinte disciplina não foi excluída da sua matrícula:', inclusao ? 'As seguintes disciplinas não foram incluídas na sua matrícula:' : 'As seguintes disciplinas não foram excluídas da sua matrícula:'),
    frase(indeferidos.length, inclusao ? 'The following course has not been added to your enrollment:' : 'The following course has not been removed from your enrollment:', inclusao ? 'The following courses have not been added to your enrollment:' : 'The following courses have not been removed from your enrollment:'));
  return `${oi}, ${quem}.

${sim.pt}${nao.pt}Protocolo: ${protocolo}

Atenciosamente,
Equipe do Serviço de Graduação

------------------------------

${hello}, ${quem}.

${sim.en}${nao.en}Protocol: ${protocolo}

Best regards,
Undergraduate Studies Office Team`;
}
