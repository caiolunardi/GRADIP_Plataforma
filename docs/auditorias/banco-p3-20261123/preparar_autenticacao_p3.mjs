import {readFileSync,writeFileSync,existsSync,realpathSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {SHA,validarPlano,alterarAssinatura} from './autenticacao_p3.mjs';
const ler=p=>JSON.parse(readFileSync(p,'utf8'));
export function preparar(preparo){
 preparo=realpathSync(resolve(preparo));for(let p=preparo;;p=dirname(p)){if(existsSync(join(p,'.git')))throw Error('PREPARO_DENTRO_DE_GIT');if(p===dirname(p))break;}
 if(existsSync(join(preparo,'autenticacao-base.json')))throw Error('BASE_JA_EXISTE_CONTINUE_NO_PAINEL');
 const adm=ler(join(preparo,'envio-gmail-plano.json'));const cfg=JSON.parse(readFileSync(join(preparo,'wrangler.homologacao.jsonc'),'utf8').replace(/^\s*\/\/.*$/gm,''));if(cfg.env?.homologacao?.name!=='gradip-banco-homologacao')throw Error('ALVO_INVALIDO');
 const path=join(preparo,'autenticacao-plano.json');let p;if(existsSync(path))p=validarPlano(ler(path));else{p=validarPlano({revisao:SHA,lote:randomUUID(),email:adm.email,pessoa:adm.pessoa,admissao:adm.admissao});writeFileSync(path,JSON.stringify(p,null,2)+'\n',{flag:'wx',mode:0o600});}
 if(p.email!==adm.email||p.pessoa!==adm.pessoa||p.admissao!==adm.admissao)throw Error('PLANOS_DIVERGENTES');
 const cliente=ler(join(preparo,'segredos-worker.json')).GOOGLE_CLIENTES;if(typeof cliente!=='string'||!/^\d+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(cliente))throw Error('CLIENTE_INVALIDO');
 let js=readFileSync(new URL('./autenticacao_equipe_console_p3.js',import.meta.url),'utf8');const child=readFileSync(new URL('./isolamento_aluno_console_p3.js',import.meta.url),'utf8');
 for(const [k,v]of Object.entries({__CLIENTE_JSON__:JSON.stringify(cliente),__PLANO_JSON__:JSON.stringify(p),__ALTERAR_ASSINATURA_JS__:alterarAssinatura.toString(),__ALUNO_SCRIPT_JSON__:JSON.stringify(child)})){if(js.split(k).length!==2)throw Error('MODELO_INVALIDO');js=js.replace(k,()=>v);}
 writeFileSync(join(preparo,'autenticacao-equipe-pronto.js'),js,{mode:0o600});return {preparo_autenticacao_p3:'OK',conta:'GMAIL_TESTE',plano:'PRIVADO_PRESERVADO',operacoes_remotas:0};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){try{if(process.argv.length!==3)throw Error('ARGUMENTOS_INVALIDOS');console.log(JSON.stringify(preparar(process.argv[2])));}catch(e){console.log(JSON.stringify({preparo_autenticacao_p3:'INTERROMPIDO',motivo:['PREPARO_DENTRO_DE_GIT','BASE_JA_EXISTE_CONTINUE_NO_PAINEL','ALVO_INVALIDO','PLANOS_DIVERGENTES','CLIENTE_INVALIDO','MODELO_INVALIDO'].includes(e.message)?e.message:'ARQUIVO_OU_PLANO_INVALIDO'}));process.exitCode=2;}}
