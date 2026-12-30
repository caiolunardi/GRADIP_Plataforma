// Publicação de qualquer computador: Cloudflare, Git e rede simulados.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,readdirSync,symlinkSync,realpathSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {publicar,conferirCodigo,lerVersao} from '../../scripts/publicar.mjs';
import {BANCO,WORKERS,URLS,VARS_FIXAS,marcaDoCommit,publicadoPeloComando} from '../../laboratorio/pessoas-reais/portais.mjs';
import {migrationsEsperadas} from '../../laboratorio/pessoas-reais/atualizar-formularios.mjs';
import {MARCA_REAL} from '../../laboratorio/pessoas-reais/importacao.mjs';
import {RAIZ} from '../../laboratorio/trt-demo/construir.mjs';

const uuid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const CONTA='a'.repeat(32),OUTRA='b'.repeat(32),ID=uuid(1),COMMIT='c'.repeat(40),PONTO='00000085-0000024c-00004c6d-8e61117bf38d7adb71b934ebbf891683';
const TODAS=migrationsEsperadas(RAIZ);

function mundo(t,o={}){
 const saida=mkdtempSync(join(tmpdir(),'gradip-publicar-teste-'));t.after(()=>rmSync(saida,{recursive:true,force:true}));
 const cmds=[],configs=[],logs=[];let seq=10,feitas=o.feitas??TODAS.length,consultasDeVersao=0;
 const vars=p=>({...VARS_FIXAS,DEMO_PORTAL:p,GOOGLE_CLIENTES:'1-ficticio.apps.googleusercontent.com',PILOTO_CONTAS:'pessoa.ficticia@usp.br',...(p==='EQUIPE'?{ADAPTADOR_AUDIENCIAS:'2-ficticio.apps.googleusercontent.com'}:{}),...(o.vars?.[p]??{})});
 const versao=(v,n)=>({id:uuid(n),annotations:{},resources:{bindings:[{type:'d1',name:'BANCO',id:o.bancoNoAr??ID},...Object.entries(v).map(([name,text])=>({type:'plain_text',name,text})),...(o.semSenha?[]:[{type:'secret_text',name:'IMPRESSAO_CHAVE'}])]}});
 const noAr={ALUNO:versao(vars('ALUNO'),2),EQUIPE:versao(vars('EQUIPE'),3)};
 const portal=nome=>Object.keys(WORKERS).find(p=>WORKERS[p]===nome),out=x=>JSON.stringify(x);
 const consulta=q=>{
  if(q.includes('demo_congregacao'))return [{marca:o.marca??MARCA_REAL}];
  if(q.includes('FROM pes_importacoes'))return [{ok:1}];
  if(q.includes('FROM d1_migrations'))return TODAS.slice(0,feitas).map(m=>({name:m.nome}));
  if(q.includes('FROM sis_migracoes_registro'))return TODAS.slice(0,feitas);
  if(q.includes('FROM pes_pessoas'))return [{id:'p',nome:o.mudaPessoa&&feitas===TODAS.length?'Outro nome':'Pessoa Fictícia'}];
  return [];
 };
 const wr=(a,conta)=>{
  cmds.push({a,conta});
  if(a[0]==='whoami')return out({accounts:(o.contas??[OUTRA,CONTA]).map(id=>({id}))});
  if(a[0]==='d1'&&a[1]==='list')return out(conta===CONTA?[{name:BANCO,uuid:ID}]:[]);
  if(a[0]==='d1'&&a[1]==='execute')return out([{success:true,results:consulta(a[a.indexOf('--command')+1])}]);
  if(a[0]==='d1'&&a[1]==='time-travel')return out({bookmark:PONTO});
  if(a[0]==='d1'&&a[1]==='migrations'){const pasta=JSON.parse(readFileSync(join(saida,'controle.json'),'utf8')).d1_databases[0].migrations_dir;feitas+=readdirSync(pasta).length;return '';}
  if(a[0]==='deployments'){const p=portal(a[a.indexOf('--name')+1]);if(o.concorrente&&p==='ALUNO'&&++consultasDeVersao===2)noAr.ALUNO=versao(vars('ALUNO'),99);return out([{created_on:'2026-12-01',versions:[{version_id:uuid(9),percentage:100}]},{created_on:'2026-12-02',versions:[{version_id:noAr[p].id,percentage:100}]}]);}
  if(a[0]==='versions')return out(noAr[portal(a[a.indexOf('--name')+1])]);
  if(a[0]==='deploy'){const c=JSON.parse(readFileSync(join(saida,'controle.json'),'utf8')),p=portal(c.name);configs.push(c);const v=versao({...c.vars,...(o.perdeVar?{PILOTO_CONTAS:'x'}:{})},++seq);v.annotations['workers/tag']=a[a.indexOf('--tag')+1];noAr[p]=v;return 'Deployed '+URLS[p];}
  throw new Error('COMANDO_INESPERADO '+a.join(' '));
 };
 const git=a=>a[0]==='rev-parse'?(a[1]==='HEAD'?COMMIT:o.main??COMMIT)+'\n':a[0]==='status'?(o.sujo??''):'';
 const buscar=async()=>new Response('{}',{status:401});
 const rodar=extra=>publicar({wr,git,saida,ferramentas:saida,construir:async()=>{},noAr:o.noAr??(async()=>{}),buscar,log:x=>logs.push(x),esperar:async()=>{},...extra});
 return {rodar,cmds,configs,logs,noAr,feitas:()=>feitas,deploys:()=>cmds.filter(c=>c.a[0]==='deploy')};
}
const escreveu=m=>m.cmds.some(({a})=>a[0]==='deploy'||a[1]==='migrations'||a.includes('--file'));

test('Publica os dois portais com a configuração lida da Cloudflare, sem senha local e sem cópia do banco',async t=>{
 const m=mundo(t),r=await m.rodar();
 assert.equal(r.publicacao,'OK');assert.equal(r.mudancas_no_banco,0);
 assert.deepEqual(m.configs.map(c=>c.name),[WORKERS.ALUNO,WORKERS.EQUIPE]);
 for(const c of m.configs){assert.equal(c.account_id,CONTA);assert.equal(c.d1_databases[0].database_id,ID);assert.equal(c.vars.PILOTO_CONTAS,'pessoa.ficticia@usp.br');}
 assert.equal(m.configs[0].vars.ADAPTADOR_AUDIENCIAS,undefined);assert.equal(m.configs[1].vars.ADAPTADOR_AUDIENCIAS,'2-ficticio.apps.googleusercontent.com');
 assert.equal(m.configs[0].triggers.crons.length,0);assert.equal(m.configs[1].triggers.crons.length,2);
 for(const {a} of m.cmds){assert.ok(!a.includes('--secrets-file')&&!a.includes('export')&&!a.includes('--file'));}
 assert.ok(m.deploys().every(({a})=>a.includes(marcaDoCommit(COMMIT))&&marcaDoCommit(COMMIT).length<=25));
 assert.ok(publicadoPeloComando(m.noAr.ALUNO)&&!publicadoPeloComando({annotations:{'workers/tag':'pessoas-reais-20261129'}}));
 assert.ok(!m.logs.join().includes('pessoa.ficticia'));
});
test('Dois computadores: a segunda publicação parte da versão que a primeira deixou no ar',async t=>{
 const m=mundo(t),a=await m.rodar(),b=await m.rodar();
 assert.deepEqual(b.versoes_anteriores,a.versoes);assert.equal(m.deploys().length,4);
});
test('Mudança no banco: ponto de retorno antes, depois a mudança, depois os portais',async t=>{
 const m=mundo(t,{feitas:TODAS.length-1}),r=await m.rodar();
 assert.equal(r.mudancas_no_banco,1);assert.equal(r.ponto_de_retorno,PONTO);assert.equal(m.feitas(),TODAS.length);
 const i=f=>m.cmds.findIndex(({a})=>f(a));
 assert.ok(i(a=>a[1]==='time-travel')<i(a=>a[1]==='migrations')&&i(a=>a[1]==='migrations')<i(a=>a[0]==='deploy'));
 assert.ok(!m.cmds.some(({a})=>a.includes('export')));
});
test('Mudança no banco que altera cadastro para antes de publicar',async t=>{
 const m=mundo(t,{feitas:TODAS.length-1,mudaPessoa:true});
 await assert.rejects(m.rodar(),/CADASTROS_OU_CALENDARIO_DIVERGENTES/);assert.equal(m.deploys().length,0);assert.ok(m.logs.join().includes(PONTO));
});
test('Conferência não escreve nada e mostra o que falta no banco',async t=>{
 let montou=false;const m=mundo(t,{feitas:TODAS.length-1}),r=await m.rodar({soConferir:true,construir:async()=>{montou=true;}});
 assert.equal(montou,true,'a conferência também monta os portais');
 assert.deepEqual(r.mudancas_no_banco,[TODAS.at(-1).nome]);assert.equal(escreveu(m),false);
});
test('Clone numa unidade criada por atalho usa o endereço verdadeiro da pasta',t=>{
 const dir=mkdtempSync(join(tmpdir(),'gradip-atalho-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const atalho=join(dir,'D');symlinkSync(RAIZ,atalho,'junction');
 // As opções fazem o Node manter o atalho, como faz com o subst do Windows.
 const modulo=pathToFileURL(join(atalho,'laboratorio/trt-demo/construir.mjs')).href;
 const r=spawnSync(process.execPath,['--no-warnings','--preserve-symlinks','--preserve-symlinks-main','--input-type=module','-e',`import {RAIZ} from ${JSON.stringify(modulo)};console.log(import.meta.resolve(${JSON.stringify(modulo)}));console.log(RAIZ);`],{encoding:'utf8',cwd:atalho});
 const [endereco,raiz]=r.stdout.trim().split(/\r?\n/);
 assert.equal(endereco,modulo,r.stderr);assert.equal(raiz,realpathSync.native(RAIZ));
});
for(const [nome,o,motivo] of [
 ['código diferente do main',{main:'d'.repeat(40)},/CODIGO_DIFERENTE_DO_MAIN/],
 ['arquivo local não enviado',{sujo:' M src/main.js\n'},/ALTERACOES_LOCAIS_NAO_ENVIADAS/],
 ['conta sem o banco do portal',{contas:[OUTRA]},/CONTA_SEM_O_BANCO_DO_PORTAL/],
 ['banco fora do uso real',{marca:'OUTRA'},/BANCO_NAO_ESTA_EM_USO_REAL/],
 ['portal no ar ligado a outro banco',{bancoNoAr:uuid(7)},/PORTAL_NO_AR_NAO_USA_O_BANCO_REAL/],
 ['portal no ar sem senhas',{semSenha:true},/PORTAL_NO_AR_SEM_SENHAS/],
 ['portais com login Google diferente',{vars:{ALUNO:{GOOGLE_CLIENTES:'9-outro.apps.googleusercontent.com'}}},/CONFIGURACAO_DOS_PORTAIS_DIVERGENTE/],
 ['outra publicação ao mesmo tempo',{concorrente:true},/OUTRA_PUBLICACAO_EM_ANDAMENTO/],
])test('Recusa antes de escrever: '+nome,async t=>{const m=mundo(t,o);await assert.rejects(m.rodar(),motivo);assert.equal(escreveu(m),false);});
test('Para no primeiro portal se a configuração mudar na publicação',async t=>{
 const m=mundo(t,{perdeVar:true});await assert.rejects(m.rodar(),/CONFIGURACAO_MUDOU_NA_PUBLICACAO/);assert.equal(m.deploys().length,1);
});
test('Espera a nova versão responder e desiste depois de quatro tentativas',async t=>{
 let n=0;assert.equal((await mundo(t,{noAr:async()=>{if(++n<3)throw new Error('AINDA_NAO');}}).rodar()).publicacao,'OK');
 await assert.rejects(mundo(t,{noAr:async()=>{throw new Error('FORA_DO_AR');}}).rodar(),/FORA_DO_AR/);
});
test('Arquivo novo fora do Git nas pastas do portal é recusado; versão ilegível também',()=>{
 const git=a=>a[0]==='rev-parse'?COMMIT:a.includes('--untracked-files=all')?'?? migrations/9999.sql\n':'';
 assert.throws(()=>conferirCodigo(git),/ARQUIVOS_LOCAIS_NAO_ENVIADOS/);
 assert.throws(()=>lerVersao({id:ID},ID,ID),/VERSAO_NO_AR_ILEGIVEL/);
});
test('"wrangler deploy" direto não alcança os portais reais',()=>{
 const texto=readFileSync(join(RAIZ,'wrangler.jsonc'),'utf8');
 for(const nome of Object.values(WORKERS))assert.ok(!texto.includes(nome));
 assert.ok(!readdirSync(RAIZ).includes('PUBLIQUE-COM-publicar.ps1'));
 assert.ok(!/wrangler deploy/.test(readFileSync(join(RAIZ,'package.json'),'utf8')));
});
