// Prova remota do pacote P1 (docs/banco/ensaios/P1_REMOTO.md, mandato 07): controles do modo remoto com um
// Wrangler FALSO (controle/wrangler_falso.cjs), sem rede, sem conta e com identificadores fictícios. Roda o etapa.mjs
// de verdade, no modo remoto, contra respostas fictícias, e confere o código de saída de cada etapa, as chamadas que
// chegaram ao Wrangler (por exemplo: nenhuma exclusão quando o alvo não confere) e a ocultação dos identificadores
// nas saídas. Depois confere a matriz_remota.mjs com saídas faltando, vazias ou adulteradas.
// Uso: node --no-warnings controle_remoto.mjs <pasta vazia> <saídas do teste local (saidas-teste-local)>
// Imprime uma linha JSON por caso e o resumo; termina com código 1 se algum caso falhar.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [base, saidasLocais] = process.argv.slice(2);
const AQUI = dirname(fileURLToPath(import.meta.url));
const REPO = spawnSync('git', ['-C', AQUI, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' }).stdout.trim();
mkdirSync(base, { recursive: true });
if (readdirSync(base).length) throw new Error(`pasta não vazia: ${base}`);

// Identificadores fictícios (nenhum é de conta ou banco real). O UUID não começa com 00000000-, para exercitar a ocultação.
const CONTA = 'c0ffee00c0ffee00c0ffee00c0ffee00'; const OUTRA = 'ba5eba11ba5eba11ba5eba11ba5eba11';
const UUID = '7e57da7a-1111-4222-8333-444455556666'; const OUTRO_UUID = '7e57da7a-9999-4999-8999-999999999999';
const NOME = 'gradip-ensaio-p1-descartavel'; const EMAIL = 'pessoa.ficticia@exemplo.invalid';
const OUTRO_BANCO = { name: 'outro-banco-ficticio-da-conta', uuid: '7e57da7a-5555-4555-8555-555555555555' };
const CONTAS = [{ id: CONTA, name: 'Conta Ficticia do Ensaio' }];
const SEGREDOS = [CONTA, OUTRA, UUID, OUTRO_UUID, EMAIL, OUTRO_BANCO.name, OUTRO_BANCO.uuid, 'Outra Conta Ficticia'];

// Ferramentas falsas: wrangler 4.162.0 com "ensaio_falso": true, e o selo falso.
const F = join(base, 'ferramentas-falsas');
mkdirSync(join(F, 'node_modules', 'wrangler', 'bin'), { recursive: true }); mkdirSync(join(F, 'falsos'), { recursive: true });
writeFileSync(join(F, 'package.json'), '{"name":"ensaio-p1-ferramentas-falsas","private":true}\n');
writeFileSync(join(F, 'node_modules', 'wrangler', 'package.json'), JSON.stringify({ name: 'wrangler', version: '4.162.0', ensaio_falso: true, bin: { wrangler: 'bin/wrangler.js' } }) + '\n');
cpSync(join(AQUI, 'controle', 'wrangler_falso.cjs'), join(F, 'node_modules', 'wrangler', 'bin', 'wrangler.js'));
cpSync(join(AQUI, 'controle', 'selo_falso.mjs'), join(F, 'falsos', 'selo.mjs'));

const resultados = [];
const registrar = (caso, ok, detalhes) => { const r = { caso, ...detalhes, ok: ok === true }; resultados.push(r); console.log(JSON.stringify(r)); };
const lerJsonl = (f) => (existsSync(f) ? readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const arquivos = (d) => (existsSync(d) ? readdirSync(d, { recursive: true }).map((n) => join(d, String(n))).filter((f) => statSync(f).isFile()) : []);

// Um caso: prova.json e cenário fictícios, as etapas em ordem (para na primeira que não der o código esperado).
function caso(nome, { cenario = {}, prova = {}, etapas, ambiente = {} }) {
  const T = join(base, nome); const O = join(T, 'saidas'); mkdirSync(T, { recursive: true });
  const C = { registro: join(T, 'chamadas.jsonl'), estado: join(T, 'estado-falso'), contas: CONTAS, email: EMAIL, uuid_criado: UUID, bancos: [OUTRO_BANCO], lista: 'ok', ...cenario };
  writeFileSync(join(T, 'cenario.json'), JSON.stringify(C, null, 2)); writeFileSync(C.registro, '');
  const P = { modo: 'remoto', trabalho: T, saidas: O, ferramentas: F, repositorio: REPO, nome: NOME, forma: 'A', repeticoes: 2, linhas_relogio: 10, conta_esperada: CONTA, ...prova };
  writeFileSync(join(T, 'prova.json'), JSON.stringify(P, null, 2));
  const env = { ...process.env, ENSAIO_FALSO_CENARIO: join(T, 'cenario.json'), CLOUDFLARE_ACCOUNT_ID: CONTA, ...ambiente };
  delete env.CLOUDFLARE_API_TOKEN;
  const codigos = [];
  for (const [etapa, esperado] of etapas) {
    const r = spawnSync(process.execPath, ['--no-warnings', join(AQUI, 'etapa.mjs'), etapa, join(T, 'prova.json')], { env, encoding: 'utf8', timeout: 300000 });
    codigos.push({ etapa, codigo: r.status, esperado });
    if (r.status !== esperado) break;
  }
  const chamadas = lerJsonl(C.registro).map((x) => x.args.filter((a) => !a.startsWith('--config') && !/wrangler\.jsonc$/.test(a)).slice(0, 4).join(' '));
  return { T, O, codigos, chamadas, prova: JSON.parse(readFileSync(join(T, 'prova.json'), 'utf8')), codigos_ok: codigos.every((c) => c.codigo === c.esperado) && codigos.length === etapas.length };
}
const chamou = (r, re) => r.chamadas.some((c) => re.test(c));
const ultimaParada = (r, n) => lerJsonl(join(r.O, n)).find((x) => x.passo === 'parada')?.motivo ?? null;
const vazamentos = (dir) => { const achados = []; for (const f of arquivos(dir)) { const t = readFileSync(f, 'utf8'); for (const s of SEGREDOS) if (t.includes(s)) achados.push(`${f.slice(dir.length + 1)}: ${s.slice(0, 12)}…`); } return achados; };
const ALVO = { conta: CONTA, nome: NOME, id: UUID };
const COM_BANCO = [OUTRO_BANCO, { name: NOME, uuid: UUID }];

// 1. Conta e UUID corretos: preflight e criar passam; o UUID sai da saída original do create; nada vaza nas saídas.
{
  const r = caso('conta-e-uuid-corretos', { cenario: { contas: [...CONTAS, { id: OUTRA, name: 'Outra Conta Ficticia' }] }, etapas: [['preflight', 0], ['criar', 0]] });
  const v = vazamentos(r.O); const brutoCriar = arquivos(join(r.O, 'brutos')).find((f) => /-02-d1-create\.stdout\.txt$/.test(f));
  const textoCriar = brutoCriar ? readFileSync(brutoCriar, 'utf8') : '';
  const ok = r.codigos_ok && r.prova.id === UUID && r.prova.alvo?.id === UUID && r.prova.alvo?.conta === CONTA && v.length === 0 && textoCriar.includes('<id-do-banco>') && !textoCriar.includes(UUID);
  registrar('conta e UUID corretos, com outra conta visível e CLOUDFLARE_ACCOUNT_ID fixando a esperada', ok, { codigos: r.codigos, id_gravado_na_prova: r.prova.id === UUID, alvo_fixado: !!r.prova.alvo, vazamentos_nas_saidas: v, uuid_do_create_oculto_no_bruto: textoCriar.includes('<id-do-banco>') && !textoCriar.includes(UUID) });
}
// 2. Conta errada: só outra conta visível.
{
  const r = caso('conta-errada', { cenario: { contas: [{ id: OUTRA, name: 'Outra Conta Ficticia' }] }, etapas: [['preflight', 3], ['criar', 3]] });
  registrar('conta errada: preflight e criar param, nenhum create', r.codigos_ok && !chamou(r, /d1 create/), { codigos: r.codigos, motivo: ultimaParada(r, '01-preflight.jsonl'), create_chamado: chamou(r, /d1 create/) });
}
// 3. Duas contas visíveis sem CLOUDFLARE_ACCOUNT_ID.
{
  const r = caso('duas-contas-sem-fixar', { cenario: { contas: [...CONTAS, { id: OUTRA, name: 'Outra Conta Ficticia' }] }, ambiente: { CLOUDFLARE_ACCOUNT_ID: '' }, etapas: [['preflight', 3]] });
  registrar('duas contas visíveis sem CLOUDFLARE_ACCOUNT_ID: preflight para', r.codigos_ok, { codigos: r.codigos, motivo: ultimaParada(r, '01-preflight.jsonl') });
}
// 4 e 5. Consulta de identidade indisponível: whoami com falha, whoami sem JSON, d1 list sem JSON.
for (const [nome, cen] of [['whoami com falha', { whoami: 'falha' }], ['whoami sem JSON', { whoami: 'invalido' }], ['d1 list sem JSON', { lista: 'invalido' }], ['d1 list com falha', { lista: 'falha' }]]) {
  const r = caso(`identidade-${nome.replace(/\W+/g, '-')}`, { cenario: cen, etapas: [['preflight', 3], ['criar', 3]] });
  registrar(`identidade indisponível (${nome}): preflight e criar param, nenhum create`, r.codigos_ok && !chamou(r, /d1 create/), { codigos: r.codigos, motivo: ultimaParada(r, '01-preflight.jsonl') });
}
// 6. Nome coincidente com UUID diferente: nenhuma escrita, restauração ou exclusão.
{
  const r = caso('nome-igual-uuid-diferente', { cenario: { bancos: [OUTRO_BANCO, { name: NOME, uuid: OUTRO_UUID }] }, prova: { id: UUID, alvo: ALVO },
    etapas: [['migracoes', 3], ['controles', 3], ['recuperacao', 3], ['limpeza', 3]] });
  const proibidas = [/migrations apply/, /d1 execute/, /time-travel restore/, /d1 delete/];
  registrar('nome igual com UUID diferente: migracoes, controles, recuperacao e limpeza param antes de agir', r.codigos_ok && !proibidas.some((re) => chamou(r, re)), { codigos: r.codigos, motivo: ultimaParada(r, '08-limpeza.jsonl'), chamadas_de_escrita: r.chamadas.filter((c) => proibidas.some((re) => re.test(c))) });
}
// 7. d1 info com outro UUID.
{
  const r = caso('info-com-outro-uuid', { cenario: { bancos: COM_BANCO, info_uuid: OUTRO_UUID }, prova: { id: UUID, alvo: ALVO }, etapas: [['limpeza', 3]] });
  registrar('d1 info devolve outro UUID: limpeza para, nenhuma exclusão', r.codigos_ok && !chamou(r, /d1 delete/), { codigos: r.codigos, motivo: ultimaParada(r, '08-limpeza.jsonl') });
}
// 8. Retomada por -Etapas com outra conta: a prova foi criada na CONTA, esta execução aponta para OUTRA.
{
  const r = caso('retomada-com-outra-conta', { cenario: { contas: [{ id: OUTRA, name: 'Outra Conta Ficticia' }], bancos: COM_BANCO }, prova: { id: UUID, alvo: ALVO, conta_esperada: OUTRA }, ambiente: { CLOUDFLARE_ACCOUNT_ID: OUTRA }, etapas: [['limpeza', 3], ['recuperacao', 3]] });
  registrar('retomada com outra -ContaEsperada: limpeza e recuperacao param, nenhuma exclusão ou restauração', r.codigos_ok && !chamou(r, /d1 delete|time-travel restore|d1 execute/), { codigos: r.codigos, motivo: ultimaParada(r, '08-limpeza.jsonl') });
}
// 9. Retomada sem o alvo confirmado na criação (prova.json sem "alvo").
{
  const r = caso('retomada-sem-alvo', { cenario: { bancos: COM_BANCO }, prova: { id: UUID }, etapas: [['migracoes', 3], ['limpeza', 3]] });
  registrar('retomada sem o alvo fixado na criação: migracoes e limpeza param', r.codigos_ok && !chamou(r, /migrations apply|d1 delete/), { codigos: r.codigos, motivo: ultimaParada(r, '08-limpeza.jsonl') });
}
// 10. Identidade indisponível na retomada da limpeza.
{
  const r = caso('limpeza-whoami-falha', { cenario: { bancos: COM_BANCO, whoami: 'falha' }, prova: { id: UUID, alvo: ALVO }, etapas: [['limpeza', 3]] });
  registrar('limpeza com whoami indisponível: para, nenhuma exclusão', r.codigos_ok && !chamou(r, /d1 delete/), { codigos: r.codigos, motivo: ultimaParada(r, '08-limpeza.jsonl') });
}
// 11. Limpeza correta: alvo confirmado, exclusão com código 0 e nova listagem válida sem o banco.
let limpezaOk = null;
{
  const r = caso('limpeza-correta', { cenario: { bancos: COM_BANCO }, prova: { id: UUID, alvo: ALVO }, etapas: [['limpeza', 0]] });
  const l = lerJsonl(join(r.O, '08-limpeza.jsonl')).find((x) => x.passo === 'limpeza');
  const ordem = r.chamadas.map((c) => (/whoami/.test(c) ? 'whoami' : /d1 list/.test(c) ? 'list' : /d1 info/.test(c) ? 'info' : /d1 delete/.test(c) ? 'delete' : c)).join(' > ');
  limpezaOk = r;
  registrar('limpeza correta: whoami, list e info antes do delete, e list válida depois', r.codigos_ok && ordem === 'whoami > list > info > delete > list' && l?.lista_valida === true && l?.ainda_listado === false && vazamentos(r.O).length === 0, { codigos: r.codigos, ordem, lista_valida: l?.lista_valida, ainda_listado: l?.ainda_listado });
}
// 12. Limpeza com a listagem depois da exclusão inválida, e com a exclusão falha.
for (const [nome, cen] of [['listagem depois da exclusão sem JSON', { lista_depois_de_excluir: 'invalido' }], ['listagem depois da exclusão com falha', { lista_depois_de_excluir: 'falha' }], ['exclusão com falha', { excluir: 'falha' }]]) {
  const r = caso(`limpeza-${nome.replace(/\W+/g, '-')}`, { cenario: { bancos: COM_BANCO, ...cen }, prova: { id: UUID, alvo: ALVO }, etapas: [['limpeza', 3]] });
  const l = lerJsonl(join(r.O, '08-limpeza.jsonl')).find((x) => x.passo === 'limpeza');
  registrar(`limpeza com ${nome}: não passa`, r.codigos_ok, { codigos: r.codigos, motivo: ultimaParada(r, '08-limpeza.jsonl'), lista_valida: l?.lista_valida ?? null });
}
// 13. Recuperação correta: mudança de controle confirmada antes, restauração ao ponto e mudança ausente depois.
let recOk = null;
{
  const r = caso('recuperacao-correta', { cenario: { bancos: COM_BANCO }, prova: { id: UUID, alvo: ALVO }, etapas: [['recuperacao', 0]] });
  const s = lerJsonl(join(r.O, '07-recuperacao.jsonl')); const tt = s.find((x) => x.passo === 'time-travel'); const mc = s.find((x) => x.passo === 'mudanca-de-controle');
  recOk = r;
  const restaurou = r.chamadas.findIndex((c) => /time-travel restore/.test(c)); const conferiu = lerJsonl(join(r.T, 'chamadas.jsonl')).findIndex((c) => c.args[1] === 'execute' && /SELECT count\(\*\) AS n FROM ens_depois_do_ponto/.test(c.args.join(' ')));
  registrar('recuperação correta: mudança confirmada antes da restauração e ausente depois', r.codigos_ok && mc?.presente_antes_de_restaurar === true && tt?.sem_a_mudanca === true && tt?.igual_ao_ponto?.igual === true && tt?.restaurar?.restaurado_para_o_ponto === true && conferiu >= 0 && restaurou > conferiu && vazamentos(r.O).length === 0,
    { codigos: r.codigos, presente_antes: mc?.presente_antes_de_restaurar, ausente_depois: tt?.sem_a_mudanca, igual_ao_ponto: tt?.igual_ao_ponto?.igual, conferencia_antes_da_restauracao: conferiu >= 0 && restaurou > conferiu });
}
// 14. Recuperação com a mudança de controle falha: para, sem restaurar.
let recFalha = null;
{
  const r = caso('recuperacao-mudanca-falha', { cenario: { bancos: COM_BANCO, mudanca: 'falha' }, prova: { id: UUID, alvo: ALVO }, etapas: [['recuperacao', 3]] });
  recFalha = r;
  registrar('recuperação com a mudança de controle falha: para sem restaurar', r.codigos_ok && !chamou(r, /time-travel restore/), { codigos: r.codigos, motivo: ultimaParada(r, '07-recuperacao.jsonl'), restore_chamado: chamou(r, /time-travel restore/) });
}

// ---- Matriz: saídas intactas, faltando, vazias e adulteradas ----
function matriz(nome, preparar, opcionais, esperado, procurar) {
  const d = join(base, 'matriz', nome); mkdirSync(dirname(d), { recursive: true }); cpSync(saidasLocais, d, { recursive: true }); preparar(d);
  const r = spawnSync(process.execPath, [join(AQUI, 'matriz_remota.mjs'), d, opcionais], { encoding: 'utf8' });
  const linhas = r.stdout.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); const fim = linhas.at(-1)?.resumo;
  const achado = procurar ? linhas.find((x) => x.criterio && procurar(x)) : null;
  registrar(`matriz: ${nome}`, r.status === esperado && (!procurar || (achado && achado.ok === (esperado === 0))), { codigo: r.status, esperado, itens: fim?.itens, itens_ok: fim?.ok, falhos: fim?.falhos?.slice(0, 3), item_conferido: achado ? `${achado.portao}: ${achado.criterio} = ${achado.ok}` : null });
}
const trocarLinha = (arq, passo, f) => writeFileSync(arq, readFileSync(arq, 'utf8').trim().split('\n').map((l) => { const x = JSON.parse(l); return JSON.stringify(x.passo === passo ? f(x) : x); }).join('\n') + '\n');
const OPC = 'worker,limpeza';
matriz('saídas intactas', () => {}, OPC, 0);
matriz('preflight vazio', (d) => writeFileSync(join(d, '01-preflight.jsonl'), ''), OPC, 1, (x) => x.portao === 'Etapa preflight');
matriz('preflight sem o registro da conta', (d) => writeFileSync(join(d, '01-preflight.jsonl'), '{"passo":"outro"}\n'), OPC, 1, (x) => x.portao === 'Preflight' && /registro obrigatório/.test(x.criterio));
matriz('04a-cenarios ausente', (d) => rmSync(join(d, '04a-cenarios.jsonl')), OPC, 1, (x) => /04a-cenarios/.test(x.criterio));
matriz('recuperação sem o alvo confirmado', (d) => writeFileSync(join(d, '07-recuperacao.jsonl'), readFileSync(join(d, '07-recuperacao.jsonl'), 'utf8').split('\n').filter((l) => !l.includes('"alvo-confirmado"')).join('\n')), OPC, 1, (x) => x.portao === 'Alvo da prova' && /recuperacao/.test(x.criterio));
matriz('limpeza pedida e ausente', (d) => rmSync(join(d, '08-limpeza.jsonl')), OPC, 1, (x) => x.portao === 'Etapa limpeza');
matriz('alvo do modo local numa prova remota', (d) => trocarLinha(join(d, '00-preparar.jsonl'), 'versoes', (x) => ({ ...x, modo: 'remoto' })), OPC, 1, (x) => x.portao === 'Alvo da prova' && /migracoes/.test(x.criterio));
matriz('Wrangler falso nas versões', (d) => trocarLinha(join(d, '00-preparar.jsonl'), 'versoes', (x) => ({ ...x, wrangler_falso: true })), OPC, 1, (x) => x.portao === 'Preparação');
if (recOk) {
  const rec = join(recOk.O, '07-recuperacao.jsonl');
  matriz('Time Travel remoto correto (saída do caso 13)', (d) => cpSync(rec, join(d, '07-recuperacao.jsonl')), OPC, 0, (x) => /mudança de controle feita depois do ponto/.test(x.criterio));
  matriz('Time Travel remoto sem a mudança confirmada antes', (d) => { cpSync(rec, join(d, '07-recuperacao.jsonl')); trocarLinha(join(d, '07-recuperacao.jsonl'), 'time-travel', (x) => ({ ...x, mudanca_de_controle: { ...x.mudanca_de_controle, status: 1, presente_antes_de_restaurar: false } })); }, OPC, 1, (x) => /mudança de controle feita depois do ponto/.test(x.criterio));
  matriz('Time Travel remoto com a mudança ainda presente depois', (d) => { cpSync(rec, join(d, '07-recuperacao.jsonl')); trocarLinha(join(d, '07-recuperacao.jsonl'), 'time-travel', (x) => ({ ...x, sem_a_mudanca: false })); }, OPC, 1, (x) => /sem a mudança de controle/.test(x.criterio));
}
if (recFalha) matriz('Time Travel remoto com a mudança falha (saída do caso 14)', (d) => cpSync(join(recFalha.O, '07-recuperacao.jsonl'), join(d, '07-recuperacao.jsonl')), OPC, 1, (x) => x.portao === 'Etapa recuperacao');
if (limpezaOk) {
  const lp = join(limpezaOk.O, '08-limpeza.jsonl');
  matriz('limpeza remota correta (saída do caso 11)', (d) => cpSync(lp, join(d, '08-limpeza.jsonl')), OPC, 0, (x) => x.portao === 'Encerramento' && /excluído/.test(x.criterio));
  matriz('limpeza remota com listagem inválida', (d) => { cpSync(lp, join(d, '08-limpeza.jsonl')); trocarLinha(join(d, '08-limpeza.jsonl'), 'limpeza', (x) => ({ ...x, lista_valida: false, ainda_listado: null })); }, OPC, 1, (x) => x.portao === 'Encerramento' && /excluído/.test(x.criterio));
}

const falhos = resultados.filter((r) => !r.ok).map((r) => r.caso);
console.log(JSON.stringify({ resumo_controle_remoto: { casos: resultados.length, passaram: resultados.length - falhos.length, falhos } }));
process.exitCode = falhos.length ? 1 : 0;
