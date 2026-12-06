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
export function primeiroNome(nome, idioma = 'pt') {
  const parte = String(nome ?? '').trim().split(/\s+/)[0];
  return parte || (idioma === 'en' ? 'Student' : 'Aluno(a)');
}
export const par = (pt, en) => ({ pt, en });
export const junto = (item) => `${item.pt} / ${item.en}`;
// Textos da parte do aluno. A equipe não usa este catálogo.
export const TEXTOS_ALUNO = {
  carregando: par('Carregando a matrícula dos intercambistas…', 'Loading course requests…'),
  titulo: par('Inclusão e exclusão de disciplinas', 'Course Add & Drop'),
  publico: par('Para estudantes intercambistas.', 'For exchange students.'),
  janelas: par('As janelas de inclusão e de exclusão são independentes. Cada uma abre e fecha no calendário do Serviço de Graduação.', 'Inclusion and removal have separate deadlines.'),
  entrar: par('Entre para pedir disciplinas', 'Sign in to request courses'),
  entrarAjuda: par('Use a conta habilitada no GRADIP.', 'Use your enabled GRADIP account.'),
  tentar: par('Tentar de novo', 'Try again'),
  identificacao: par('Identificação', 'Student identification'),
  email: par('E-mail', 'Email'),
  nome: par('Nome completo', 'Full name'),
  numero: par('Número USP', 'USP number'),
  tipo: par('Tipo', 'Request type'),
  inclusao: par('Matrícula em disciplinas', 'Course enrollment'),
  exclusao: par('Exclusão de disciplinas', 'Course removal'),
  disciplinas: par('Disciplinas', 'Courses'),
  disciplina: par('Disciplina', 'Course'),
  turma: par('Turma', 'Class'),
  turmaMin: par('turma', 'class'),
  remover: par('Remover', 'Remove'),
  adicionar: par('Adicionar disciplina', 'Add course'),
  semMatricula: par('Nenhuma disciplina com inclusão deferida.', 'No approved course to remove.'),
  exclusaoPendente: par('Solicitação de exclusão em análise pelo Serviço de Graduação', 'Removal request under review'),
  emAnalise: par('Em análise', 'Under review'),
  jaEmAnalise: par('Já em análise', 'Already under review'),
  observacoes: par('Observações', 'Notes'),
  ajuda: par('Depois do envio, o Serviço de Graduação analisa cada disciplina e avisa o resultado neste e-mail.', 'After you submit, the office reviews each course and writes to this email.'),
  enviar: par('Enviar', 'Submit'),
  fechado: par('Fora do período', 'Outside the deadline'),
  reciboTitulo: par('Pedido registrado', 'Request received'),
  protocolo: par('Protocolo', 'Protocol'),
  reciboAjuda: par('A confirmação segue para o e-mail da sua conta.', 'The confirmation goes to your account email.'),
  novo: par('Novo pedido', 'New request'),
  codigoPlaceholder: par('Código', 'Code'),
  turmaPlaceholder: par('Turma, se houver', 'Class, if any'),
  nomePlaceholder: par('Nome como no passaporte', 'Name as in your passport'),
  numeroPlaceholder: par('Somente dígitos', 'Digits only'),
  notasPlaceholder: par('Informação extra, se houver', 'Extra information, if any'),
  indisponivel: par('O serviço conectado não está disponível neste ambiente.', 'This connected service is not available in this environment.'),
  abrir: par('Abrir formulário', 'Open form'),
  previa: par('Abrir prévia', 'Open preview'),
  reabre: par('Reabre em', 'Reopens on'),
};
export const MOTIVOS_ALUNO = {
  LIMITE_DE_DISCIPLINAS: par('Informe de 1 a 15 disciplinas.', 'Enter 1 to 15 courses.'),
  DISCIPLINA_JA_SOLICITADA: par('Essa disciplina já está em análise ou já foi incluída.', 'This course is already under review or already included.'),
  DISCIPLINA_NAO_MATRICULADA: par('Só é possível pedir a exclusão de uma disciplina com inclusão deferida e ainda vigente.', 'You can only remove a course that has a current approved inclusion.'),
  IDENTIFICACAO_INCOMPLETA: par('Informe o nome e o número USP. A conta autenticada continua sendo a titular do pedido.', 'Enter your name and USP number. The signed-in account remains the owner of the request.'),
  DISCIPLINA_INVALIDA: par('Informe o código da disciplina, com até 80 caracteres, sem fórmula.', 'Enter the course code, up to 80 characters, with no formula.'),
  DISCIPLINA_REPETIDA: par('A mesma disciplina aparece mais de uma vez no pedido.', 'The same course appears more than once in this request.'),
  TURMA_INVALIDA: par('Informe a turma com até 20 caracteres, sem fórmula.', 'Enter the class with up to 20 characters, with no formula.'),
  TEXTO_LONGO_DEMAIS: par('As observações passam de 2.000 caracteres.', 'The notes are longer than 2,000 characters.'),
  CAMPO_INVALIDO: par('Confira os campos do formulário.', 'Check the form fields.'),
  SERVICO_FECHADO: par('O período desta solicitação está fechado.', 'The deadline for this request is closed.'),
  CONTA_NAO_ADMITIDA: par('Esta conta não está habilitada para o serviço.', 'This account is not enabled for this service.'),
  CONTA_BLOQUEADA: par('Esta conta está bloqueada. Procure o Serviço de Graduação.', 'This account is blocked. Contact the Undergraduate Studies Office.'),
  DOMINIO_NAO_PERMITIDO: par('Use uma conta institucional habilitada.', 'Use an enabled institutional account.'),
  SESSAO_AUSENTE: par('Entre com sua conta para continuar.', 'Sign in to continue.'),
  SESSAO_INVALIDA: par('Sua sessão terminou. Entre novamente para continuar.', 'Your session has ended. Sign in again to continue.'),
  TOKEN_EXPIRADO: par('A autenticação expirou. Entre novamente.', 'Authentication expired. Sign in again.'),
  MODULO_NAO_HABILITADO: par('O formulário ainda não foi habilitado neste ambiente.', 'This form is not enabled in this environment yet.'),
  OPERACAO_DESCONHECIDA: par('O formulário ainda não foi disponibilizado neste ambiente.', 'This form is not available in this environment yet.'),
  TRANSPORTE: par('Não foi possível confirmar a resposta. Confira sua conexão e tente de novo.', 'The response could not be confirmed. Check your connection and try again.'),
  CADASTRO_NECESSARIO: par('Este pedido exige identificação confirmada.', 'This request requires a confirmed identity.'),
  TIPO_INATIVO: par('Este serviço não está recebendo pedidos.', 'This service is not accepting requests.'),
  PERIODO_INEXISTENTE: par('O período letivo do protocolo não está disponível.', 'The term for this protocol is not available.'),
  ESTADO_INICIAL_AUSENTE: par('O serviço não conseguiu registrar o pedido. Tente de novo mais tarde.', 'The service could not record the request. Try again later.'),
  PEDIDO_EXISTENTE: par('Este envio já foi registrado.', 'This submission was already recorded.'),
  CAMPO_DE_TEXTO_INATIVO: par('As observações não puderam ser gravadas. Tente de novo.', 'The notes could not be saved. Try again.'),
  CHAVE_EM_USO: par('Este envio já pertence a outra conta.', 'This submission already belongs to another account.'),
  CHAVE_REAPROVEITADA: par('Repita o envio para obter um protocolo novo.', 'Submit again to receive a new protocol.'),
  CONTEUDO_DIVERGENTE: par('O conteúdo deste envio mudou. Envie de novo.', 'The content of this submission changed. Submit it again.'),
  CHAVE_ENVIO_DIVERGENTE: par('Não foi possível confirmar este envio. Tente de novo.', 'This submission could not be confirmed. Try again.'),
  GENERICO: par('Não foi possível concluir. Confira os campos ou tente novamente mais tarde.', 'This could not be completed. Check the fields or try again later.'),
};
export function mensagemAluno(codigo) {
  return junto(MOTIVOS_ALUNO[codigo] ?? MOTIVOS_ALUNO.GENERICO);
}
export function textoReabertura(quando) {
  return `${TEXTOS_ALUNO.reabre.pt} ${quando} / ${TEXTOS_ALUNO.reabre.en} ${quando}`;
}
// Faixas confirmadas pelo Caio em 06/12/2026, iguais aos outros e-mails da
// Graduação: 0–11 Bom dia, 12–17 Boa tarde, 18–23 Boa noite, em São Paulo.
export function saudacao(ms) {
  const hora = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hourCycle: 'h23' }).format(new Date(ms)));
  if (hora < 12) return ['Bom dia', 'Good morning'];
  if (hora < 18) return ['Boa tarde', 'Good afternoon'];
  return ['Boa noite', 'Good evening'];
}
export function linhaDisciplina(codigo, turma, idioma = 'pt') {
  if (!turma) return codigo;
  const rotulo = idioma === 'en' ? 'class' : 'turma';
  return `${codigo} — ${rotulo} ${turma}`;
}
const frase = (n, um, varios) => (n === 1 ? um : varios);

export function partesConfirmacao({ modalidade, nome, disciplinas, quando }) {
  const [oi, hello] = saudacao(quando);
  const quem = primeiroNome(nome);
  const quemEn = primeiroNome(nome, 'en');
  const n = disciplinas.length;
  const linhas = disciplinas.map((d) => linhaDisciplina(d.codigo, d.turma)).join('\n');
  const linhasEn = disciplinas.map((d) => linhaDisciplina(d.codigo, d.turma, 'en')).join('\n');
  const inclusao = modalidade === 'INCLUSAO';
  const pt = inclusao
    ? frase(n, 'Informo que a seguinte disciplina está em análise para ser incluída na sua matrícula:', 'Informo que as seguintes disciplinas estão em análise para serem incluídas na sua matrícula:')
    : frase(n, 'Informo que a seguinte disciplina está em análise para ser excluída da sua matrícula:', 'Informo que as seguintes disciplinas estão em análise para serem excluídas da sua matrícula:');
  const en = inclusao
    ? 'This is to inform you that the following course(s) is/are under review for inclusion in your enrollment:'
    : 'This is to inform you that the following course(s) is/are under review for removal from your enrollment:';
  return {
    antes: `${oi}, ${quem}.\n\n${pt}\n${linhas}\n\nAssim que processarmos seu pedido, você receberá um aviso neste endereço de e-mail.\n\nProtocolo: `,
    meio: `\n\nAtenciosamente,\nEquipe do Serviço de Graduação\n\n------------------------------\n\n${hello}, ${quemEn}.\n\n${en}\n${linhasEn}\n\nOnce we process your request, you will receive a notification at this email address.\n\nProtocol: `,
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
  const linhasEn = itens.map((d) => linhaDisciplina(d.codigo, d.turma, 'en') + (d.motivo ? ` Reason: ${d.motivo}` : '')).join('\n');
  return { pt: `${tituloPt}\n${linhas}\n\n`, en: `${tituloEn}\n${linhasEn}\n\n` };
}
export function textoResultado({ modalidade, nome, deferidos, indeferidos, protocolo, quando }) {
  const [oi, hello] = saudacao(quando);
  const quem = primeiroNome(nome);
  const quemEn = primeiroNome(nome, 'en');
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

${hello}, ${quemEn}.

${sim.en}${nao.en}Protocol: ${protocolo}

Best regards,
Undergraduate Studies Office Team`;
}
