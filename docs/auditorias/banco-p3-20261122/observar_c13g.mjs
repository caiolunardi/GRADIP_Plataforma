// Observador externo: preserva a condicao C13g e acrescenta leituras do relogio SQLite.
import {readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {SourceTextModule,SyntheticModule} from 'node:vm';
const repo=resolve(process.argv[2]),path=join(repo,'docs/banco/ferramentas/ddl.mjs');
let s=readFileSync(path,'utf8');
const antes="const antes = new Date().toISOString(); const x = executar(db, concluirPedido(uuid(211), 1)); const depois = new Date().toISOString();";
if(!s.includes(antes))throw Error('C13g do fonte desconhecido.');
s=s.replace(antes,"const bancoAntes = db.prepare(\"SELECT strftime('%Y-%m-%dT%H:%M:%fZ','now') AS t\").get().t; "+antes+" const bancoDepois = db.prepare(\"SELECT strftime('%Y-%m-%dT%H:%M:%fZ','now') AS t\").get().t;");
const onde='const d = datasGravadas(db); const instante = x.decisao.instante;';
if(!s.includes(onde))throw Error('Medicao do fonte desconhecida.');
s=s.replace(onde,onde+" console.log(JSON.stringify({observador_c13g:true,antes,instante,depois,bancoAntes,bancoDepois,delta_antes_ms:Date.parse(instante)-Date.parse(antes),delta_depois_ms:Date.parse(depois)-Date.parse(instante),entre_datas_js:antes<=instante&&instante<=depois,entre_datas_banco:bancoAntes<=instante&&instante<=bancoDepois,resposta:x.decisao.resposta,datas_gravadas_iguais:d.estado_alterado_em===instante&&d.linha_do_tempo===instante&&d.sucessos===instante,marcas:db.prepare('SELECT count(*) AS n FROM sis_execucoes_em_curso').get().n}));");
process.argv=[process.execPath,path,'conferir'];
const mod=new SourceTextModule(s,{identifier:pathToFileURL(path).href,initializeImportMeta(meta){meta.url=pathToFileURL(path).href;},importModuleDynamically:spec=>import(spec)});
await mod.link(async spec=>{const ns=await import(spec);const names=Object.keys(ns);return new SyntheticModule(names,function(){for(const k of names)this.setExport(k,ns[k]);});});
await mod.evaluate();
