// Ensaio do pacote P1 (docs/banco/ensaios/P1.md e P1_REMOTO.md): separa, na
// saída de erro do Wrangler, os avisos do ambiente de execução (Node.js e
// proxy) das mensagens do próprio comando, e escolhe o erro de SQL que
// explica a falha. O texto bruto não passa por aqui: quem chama grava o
// stderr inteiro à parte (pasta brutos/). Usado por migracoes_cli.mjs e
// pelos condutores da prova remota (p1-remoto/).

// Avisos do processo Node.js, como "(node:735) [UNDICI-EHPA] Warning: ...",
// a dica "(Use `node --trace-warnings ...`)" e, com --trace-warnings, a pilha
// que vem logo depois; e o aviso do Wrangler sobre variáveis de proxy.
const AVISO_NODE = /^\(node:\d+\) /;
const DICA_TRACE = /^\(Use `node --trace-warnings/;
const PILHA = /^at\s/;
const AVISO_PROXY = /Proxy environment variables detected/;

// Sinais de erro de SQL ou do motor, do mais ao menos específico.
const CAUSA_WORKERD = /dbErrorMessage\(err, db\) = (.+)$/;
const SQL = /SQLITE_[A-Z_]+|constraint failed|no such (table|column|index|function)|syntax error|did not contain a statement|No SQL statements|not authorized|D1_ERROR|BEGIN TRANSACTION or SAVEPOINT|too many SQL variables|statement too long/;
const ERRO_WRANGLER = /^✘ \[ERROR\] /;

export function separar(stderr) {
  const linhas = String(stderr).split('\n').map((l) => l.trim()).filter(Boolean);
  const avisos = []; const mensagens = []; let dentroDeAviso = false;
  for (const l of linhas) {
    if (AVISO_NODE.test(l)) { avisos.push(l); dentroDeAviso = true; continue; }
    if (DICA_TRACE.test(l) || AVISO_PROXY.test(l) || (dentroDeAviso && PILHA.test(l))) { avisos.push(l); continue; }
    dentroDeAviso = false; mensagens.push(l);
  }
  const codigos = [...new Set(avisos.map((l) => l.match(/^\(node:\d+\) \[([A-Z0-9_-]+)\]/)?.[1] || (AVISO_PROXY.test(l) ? 'PROXY' : null)).filter(Boolean))];
  return { mensagens, avisos_runtime: { linhas: avisos.length, codigos } };
}

// O erro de SQL que explica a falha: a causa que o workerd relata, se houver
// (a mensagem do Wrangler pode ser só "internal error"); senão a linha
// "✘ [ERROR]" com sinal de SQL; senão qualquer linha com sinal de SQL; senão
// a primeira "✘ [ERROR]". Devolve também a linha "✘ [ERROR]" como veio.
export function erroSql(mensagens) {
  const wr = mensagens.find((l) => ERRO_WRANGLER.test(l))?.replace(ERRO_WRANGLER, '') ?? null;
  const causa = mensagens.map((l) => l.match(CAUSA_WORKERD)?.[1]).find(Boolean);
  const comSql = mensagens.filter((l) => ERRO_WRANGLER.test(l) && SQL.test(l)).map((l) => l.replace(ERRO_WRANGLER, ''));
  const qualquer = mensagens.filter((l) => SQL.test(l) && !PILHA.test(l) && !/^stack: /.test(l));
  const escolhido = causa ?? comSql[0] ?? qualquer[0] ?? wr;
  return { erro_sql: escolhido, erro_wrangler: wr, origem: causa ? 'workerd' : comSql.length ? 'wrangler' : qualquer.length ? 'outra linha' : wr ? 'wrangler sem sinal de SQL' : null };
}
