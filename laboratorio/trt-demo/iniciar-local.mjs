// Plano B local, sempre em loopback e em D1 temporário NOVO.
import {createServer} from 'node:http';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,join,extname,relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {novoBanco} from '../../tests/banco/apoio/d1_local.mjs';
import {sqlVinculoAdministrador} from './pessoas-admin.mjs';
import {criarDemonstracao,MARCA} from './worker.mjs';
import {RAIZ} from './construir.mjs';
import {conferirCadastro,sqlCadastro} from './cadastro-google.mjs';
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png'};

export async function iniciarLocal({saida=join(RAIZ,'dist/congregacao'),cadastro,buscarChaves,portaAluno=4288,portaEquipe=4289,dadosReais=false,prepararBanco,variaveis={},agora}={}){
  cadastro=conferirCadastro(cadastro);
  for(const p of ['aluno','equipe'])if(!existsSync(join(saida,p,'index.html')))throw new Error('Execute construir.mjs antes de iniciar.');
  const banco=await novoBanco(),servidores=[];
  try{
    if(prepararBanco)await prepararBanco(banco.db);else {
    const sql=readFileSync(join(RAIZ,'laboratorio/trt-demo/semente.sql'),'utf8').split(';').map(s=>s.trim()).filter(Boolean);
    await banco.db.batch(sql.map(s=>banco.db.prepare(s)));
    await banco.db.batch(sqlCadastro(cadastro).map(s=>banco.db.prepare(s)));
    await banco.db.batch(sqlVinculoAdministrador().map(s=>banco.db.prepare(s)));
    }
    for(const [portal,port] of [['ALUNO',portaAluno],['EQUIPE',portaEquipe]]){
      const directory=join(saida,portal.toLowerCase()),worker=criarDemonstracao({buscarChaves,...(agora?{agora}:{})});
      const assets={fetch:async request=>{
        const u=new URL(request.url),path=resolve(directory,'.'+decodeURIComponent(u.pathname));
        const trecho=relative(directory,path);
        if(trecho==='..'||trecho.startsWith('..'+sep)||isAbsolute(trecho))return new Response('Não encontrado',{status:404});
        if(extname(path)&&!existsSync(path))return new Response('Não encontrado',{status:404});
        const file=existsSync(path)&&extname(path)?path:join(directory,'index.html');
        return new Response(readFileSync(file),{headers:{'content-type':MIME[extname(file)]??'application/octet-stream'}});
      }};
      const env={BANCO:banco.db,ASSETS:assets,PORTAL_REAL:dadosReais?'1':'0',LOGIN_EMAIL_ALTERNATIVO:dadosReais?'1':'0',AMBIENTE:dadosReais?'GRADIP-PESSOAS-REAIS-20261129':MARCA,DEMO_PORTAL:portal,PESSOAS_ATIVO:'1',FORMULARIOS_ATIVO:'1',GOOGLE_CLIENTES:cadastro.google_client_id,PILOTO_CONTAS:cadastro.email,DOMINIOS_PERMITIDOS:'usp.br',IMPRESSAO_CHAVE:'impressao-exclusiva-do-laboratorio-local-20261130',...variaveis};
      const server=createServer(async(req,res)=>{
        try{
          const data=[];let bytes=0;for await(const chunk of req){bytes+=chunk.length;if(bytes>262144){res.writeHead(413);res.end();return;}data.push(chunk);}
          const r=await worker.fetch(new Request('http://'+req.headers.host+req.url,{method:req.method,headers:req.headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Buffer.concat(data)})}),env);
          res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));
        }catch{res.writeHead(500);res.end('Demonstração temporariamente indisponível.');}
      });
      servidores.push(server);await new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,'127.0.0.1',ok);});
    }
    return {db:banco.db,urls:{aluno:`http://127.0.0.1:${portaAluno}/#/aluno/trancamento-total`,equipe:`http://localhost:${portaEquipe}/#/servidor/gerenciador-trancamento`},fechar:async()=>{await Promise.all(servidores.map(s=>new Promise(r=>{s.closeAllConnections();s.close(r);})));await banco.fechar();}};
  }catch(e){await Promise.all(servidores.map(s=>new Promise(r=>s.close(r))));await banco.fechar();throw e;}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  if(!process.env.GRADIP_PILOTO_CONFIG)throw new Error('Informe GRADIP_PILOTO_CONFIG com o cadastro Google privado.');
  const c=await iniciarLocal({saida:resolve(process.argv[2]??join(RAIZ,'dist/congregacao')),cadastro:JSON.parse(readFileSync(process.env.GRADIP_PILOTO_CONFIG,'utf8'))});
  console.log('Piloto LOCAL: Google real; as origens locais devem estar autorizadas no cliente OAuth.');
  console.log(JSON.stringify(c.urls));console.log('Mantenha este terminal aberto. Ctrl+C encerra e remove somente o banco temporário desta execução.');
  let encerrando=false;const fechar=async()=>{if(encerrando)return;encerrando=true;await c.fechar();process.exit(0);};process.on('SIGINT',fechar);process.on('SIGTERM',fechar);
}
