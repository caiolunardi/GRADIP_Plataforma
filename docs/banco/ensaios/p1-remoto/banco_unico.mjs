// Prova remota do pacote P1 (docs/banco/ensaios/P1_REMOTO.md): foto e volta
// à foto do banco único, pelo binding (p1-local/d1_sincrono.mjs). Usada em
// volta do relógio (relogio.mjs carrega dados fictícios e não os tira) e no
// fim da etapa do binding, para que a etapa dos controles parta do estado das
// migrations, sem dados. Uso:
//   node --no-warnings banco_unico.mjs foto|restaurar <arquivo da foto> <ferramentas> <wrangler.jsonc> <pasta de estado v3 | remoto>
// Com "remoto", ENSAIO_D1_REMOTO=1 tem de estar no ambiente. Imprime uma linha JSON.
import { readFileSync, writeFileSync } from 'node:fs';
import { abrirPonte, BancoD1Unico, retratoUnico, reiniciar, custoDoBancoUnico, contarMarcas } from '../p1-local/d1_sincrono.mjs';

const [acao, arquivo, ferramentas, configuracao, estado] = process.argv.slice(2);
const ponte = abrirPonte({ ferramentas, configuracao, maxAbertos: 1 });
try {
  const db = new BancoD1Unico(ponte, 'unico', estado === 'remoto' ? null : estado);
  if (acao === 'foto') {
    const foto = retratoUnico(db); writeFileSync(arquivo, JSON.stringify(foto));
    console.log(JSON.stringify({ acao, objetos: foto.objetos.length, tabelas: Object.keys(foto.linhas).length, linhas: Object.values(foto.linhas).reduce((n, l) => n + l.length, 0), marcas: contarMarcas(foto), custo: { ...custoDoBancoUnico } }));
  } else if (acao === 'restaurar') {
    const foto = JSON.parse(readFileSync(arquivo, 'utf8')); const antes = retratoUnico(db);
    reiniciar(db, foto);
    console.log(JSON.stringify({ acao, marcas_antes: contarMarcas(antes), tabelas_mudadas_antes: Object.keys(foto.linhas).filter((t) => JSON.stringify(antes.linhas[t]) !== JSON.stringify(foto.linhas[t])),
      objetos_a_mais_antes: antes.objetos.length - foto.objetos.length, igual_a_foto: true, custo: { ...custoDoBancoUnico } }));
  } else throw new Error(`ação desconhecida: ${acao}`);
} finally { await ponte.encerrar(); }
