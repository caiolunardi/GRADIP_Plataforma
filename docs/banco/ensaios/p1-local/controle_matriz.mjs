// Ensaio do pacote P1 (docs/banco/ensaios/P1.md, seção 10): controle de falha
// da matriz. Copia as saídas de uma execução para pastas temporárias, estraga
// uma coisa em cada cópia e roda matriz.mjs em cada uma. Mostra o código de
// saída, os itens falhos, os erros de SQL selecionados e os critérios do C9.
// A matriz só passa no controle se der 0 nas saídas intactas e 1 em todas as
// cópias estragadas, sempre com a matriz inteira impressa. Uso:
//   node controle_matriz.mjs <pasta das saídas> <pasta temporária vazia>
// Código de saída 0 se o controle passar, 1 se não.
import { spawnSync } from 'node:child_process';
import { cpSync, readFileSync, writeFileSync, rmSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [saidas, tmp] = process.argv.slice(2);
if (existsSync(tmp) && readdirSync(tmp).length) throw new Error(`pasta temporária não vazia: ${tmp}`);
mkdirSync(tmp, { recursive: true });
const MATRIZ = fileURLToPath(new URL('./matriz.mjs', import.meta.url));
const ler = (d, n) => readFileSync(join(d, n), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const gravar = (d, n, l) => writeFileSync(join(d, n), l.map((x) => JSON.stringify(x)).join('\n') + '\n');
// Muda uma linha de um .jsonl: acha pelo filtro e aplica a função.
const mudar = (n, filtro, f) => (d) => { const l = ler(d, n); const x = l.find(filtro); if (!x) throw new Error(`linha não encontrada em ${n}`); f(x); gravar(d, n, l); };
const passo = (p) => (x) => x.passo === p; const c9 = (x) => x.id === 'C9-detalhe';
const AVISO = '(node:735) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.';

const CASOS = [
  ['saídas intactas', null, 0],
  ['rota A com a aplicação falha (o controle da auditoria da rodada 035)', mudar('migracoes_cli.jsonl', passo('1-rota-A-como-esta'), (x) => { x.aplicar.status = 1; }), 1],
  ['C9 no D1 com o esquema mudado depois da receita', mudar('cenarios_rota_A.jsonl', c9, (x) => { x.d1.esquema_igual_depois = false; }), 1],
  ['C9 no SQLite sem recusa', mudar('cenarios_rota_B.jsonl', c9, (x) => { x.sqlite.erro = null; }), 1],
  ['C9 no D1 com a tabela intermediária sobrando', mudar('cenarios_rota_B.jsonl', c9, (x) => { x.d1.gh_grupos_nova = 1; }), 1],
  ['C9 no D1 com violação de chave estrangeira', mudar('cenarios_rota_A.jsonl', c9, (x) => { x.d1.foreign_key_check = 2; }), 1],
  ['0043 com o aviso do Node no lugar do erro de SQL', mudar('migracoes_cli.jsonl', passo('4-0043-falha-na-ultima-instrucao'), (x) => { x.aplicar.erro_sql = AVISO; }), 1],
  ['controle 0042-receita-comum com o "internal error" no lugar da causa', mudar('migracoes_cli.jsonl', passo('3b-0042-controles'), (x) => { const t = x.tentativas.find((y) => y.variante === '0042-receita-comum'); t.aplicar.erro_sql = t.aplicar.erro_wrangler.replace(/(FOREIGN KEY|SQLITE)\S*/g, ''); if (/FOREIGN|SQLITE/.test(t.aplicar.erro_sql)) t.aplicar.erro_sql = 'internal error; reference = <ref>'; }), 1],
  ['DN-2/DN-3 com um caso divergente entre os motores', mudar('recusa_no_lote.jsonl', (x) => x.resumo_dn2_dn3, (x) => { x.resumo_dn2_dn3.iguais_entre_sqlite_e_d1 = false; }), 1],
  ['saída da rota das migrations ausente', (d) => rmSync(join(d, 'migracoes_cli.jsonl')), 1],
];

const resultados = [];
CASOS.forEach(([nome, estragar, esperado], i) => {
  const d = join(tmp, `caso-${String(i).padStart(2, '0')}`); cpSync(saidas, d, { recursive: true });
  if (estragar) estragar(d);
  const r = spawnSync(process.execPath, [MATRIZ, d], { encoding: 'utf8' });
  const linhas = r.stdout.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const resumo = linhas.at(-1)?.resumo;
  const itens = linhas.filter((x) => x.portao);
  resultados.push({ caso: nome, codigo_de_saida: r.status, esperado, itens_impressos: itens.length, ok: resumo?.ok, falhos: resumo?.falhos,
    passou: r.status === esperado && !!resumo && (esperado === 0 ? resumo.falhos.length === 0 : resumo.falhos.length > 0) });
  if (i === 0) {
    // Nas saídas intactas: os erros de SQL que a matriz usou e os critérios do C9 por motor.
    const sel = itens.filter((x) => /0043|controle 0042|executar à mão/.test(x.criterio)).map((x) => ({ criterio: x.criterio, valor: x.valor, ok: x.ok }));
    const crit = itens.filter((x) => /^C9 pelo efeito/.test(x.criterio)).map((x) => ({ portao: x.portao, valor: x.valor, ok: x.ok }));
    resultados.at(-1).erros_sql_selecionados = sel; resultados.at(-1).criterios_c9 = crit;
  }
});
for (const x of resultados) console.log(JSON.stringify(x));
const passou = resultados.every((x) => x.passou);
console.log(JSON.stringify({ resumo_controle: { casos: resultados.length, passaram: resultados.filter((x) => x.passou).length, codigos: resultados.map((x) => x.codigo_de_saida), passou } }));
rmSync(tmp, { recursive: true, force: true });
process.exitCode = passou ? 0 : 1;
