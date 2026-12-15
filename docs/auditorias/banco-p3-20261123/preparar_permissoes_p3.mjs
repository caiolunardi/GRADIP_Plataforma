// Preparo local privado: nenhum envio, token ou cookie e persistido.
import {readFileSync,writeFileSync,existsSync,realpathSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {SHA,novoPlano,validarPlano,baseValida} from './permissoes_p3.mjs';
const ler=p=>JSON.parse(readFileSync(p,'utf8'));
export function preparar(preparo,administrador=false){
 preparo=realpathSync(resolve(preparo));for(let p=preparo;;p=dirname(p)){if(existsSync(join(p,'.git')))throw Error('PREPARO_DENTRO_DE_GIT');if(p===dirname(p))break;}
 const adm=ler(join(preparo,'envio-gmail-plano.json')),admin=ler(join(preparo,'admissao-inicial-plano.json'));
 const fecho=ler(join(preparo,'conferencia-formatos-gmail.json'));
 if(fecho.conferencia_formatos_gmail_p3!=='OK'||fecho.revisao!==SHA||fecho.banco!=='gradip-homologacao'||fecho.somente_leitura!==true)throw Error('FECHO_FORMATOS_NAO_CONFIRMADO');
 const conf=JSON.parse(readFileSync(join(preparo,'wrangler.homologacao.jsonc'),'utf8').replace(/^\s*\/\/.*$/gm,''));
 if(conf.env?.homologacao?.name!=='gradip-banco-homologacao')throw Error('ALVO_INVALIDO');
 const path=join(preparo,'permissoes-plano.json');let p;
 if(existsSync(path))p=validarPlano(ler(path));else{p=novoPlano(adm,admin);writeFileSync(path,JSON.stringify(p,null,2)+'\n',{flag:'wx',mode:0o600});}
 if(p.email!==adm.email||p.pessoa!==adm.pessoa||p.admissao!==adm.admissao||p.admin_email!==admin.email||p.admin_pessoa!==admin.ids.pessoa)throw Error('PLANOS_DIVERGENTES');
 const basePath=join(preparo,'permissoes-base.json');
 if(administrador){const b=ler(basePath);if(b.revisao!==SHA||b.plano_sha256!==createHash('sha256').update(readFileSync(path)).digest('hex')||!baseValida(b.retrato))throw Error('BASE_NAO_CONFIRMADA');}
 else if(existsSync(basePath))throw Error('ENSAIO_JA_PREPARADO_CONTINUE_NO_PAINEL');
 // Le apenas o ID de cliente publico; outros valores nao sao copiados ao painel.
 const cliente=ler(join(preparo,'segredos-worker.json')).GOOGLE_CLIENTES;
 if(typeof cliente!=='string'||!/^\d+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(cliente))throw Error('CLIENTE_INVALIDO');
 let js=readFileSync(new URL('./permissoes_console_p3.js',import.meta.url),'utf8');
 for(const [k,v]of Object.entries({__CLIENTE_JSON__:JSON.stringify(cliente),__PLANO_JSON__:JSON.stringify(p),__ADMIN_JSON__:JSON.stringify(administrador)})){if(js.split(k).length!==2)throw Error('MODELO_INVALIDO');js=js.replace(k,()=>v);}
 writeFileSync(join(preparo,administrador?'permissoes-admin-pronto.js':'permissoes-teste-pronto.js'),js,{mode:0o600});
 return {preparo_permissoes_p3:'OK',painel:administrador?'ADMINISTRADOR':'GMAIL_TESTE',plano:'PRIVADO_PRESERVADO',operacoes_remotas:0};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{if(process.argv.length>4||!['--teste','--administrador'].includes(process.argv[3]))throw Error('ARGUMENTOS_INVALIDOS');console.log(JSON.stringify(preparar(process.argv[2],process.argv[3]==='--administrador')));}catch(e){const seguro=['PREPARO_DENTRO_DE_GIT','FECHO_FORMATOS_NAO_CONFIRMADO','ALVO_INVALIDO','PLANOS_DIVERGENTES','BASE_NAO_CONFIRMADA','ENSAIO_JA_PREPARADO_CONTINUE_NO_PAINEL','CLIENTE_INVALIDO','MODELO_INVALIDO'];console.log(JSON.stringify({preparo_permissoes_p3:'INTERROMPIDO',motivo:seguro.includes(e.message)?e.message:'ARQUIVO_OU_PLANO_INVALIDO',orientacao:'Preserve o plano e os paineis. Nao gere outro plano nem repita a bateria.'}));process.exitCode=2;}
}
