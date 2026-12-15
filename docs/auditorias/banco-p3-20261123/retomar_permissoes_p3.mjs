// Retomada privada sem apagar/sobrescrever plano, base ou provas anteriores.
import {readFileSync,writeFileSync,existsSync,realpathSync,mkdirSync,cpSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID,createHash} from 'node:crypto';
import {SHA,validarPlano,baseValida} from './permissoes_p3.mjs';
export function selecionar(preparo){
 const raiz=realpathSync(resolve(preparo)),ponteiro=join(raiz,'permissoes-tentativa-atual.json');
 if(!existsSync(ponteiro))return raiz;
 const v=JSON.parse(readFileSync(ponteiro,'utf8'));
 if(v.revisao!==SHA||!/^permissoes-retomada-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v.pasta))throw Error('PONTEIRO_INVALIDO');
 const alvo=realpathSync(join(raiz,v.pasta));if(dirname(alvo)!==raiz)throw Error('PONTEIRO_FORA_DO_PREPARO');return alvo;
}
export function retomar(preparo){
 const raiz=realpathSync(resolve(preparo));for(let p=raiz;;p=dirname(p)){if(existsSync(join(p,'.git')))throw Error('PREPARO_DENTRO_DE_GIT');if(p===dirname(p))break;}
 if(selecionar(raiz)!==raiz)throw Error('RETOMADA_JA_PREPARADA');
 const antigo=validarPlano(JSON.parse(readFileSync(join(raiz,'permissoes-plano.json'),'utf8'))),base=JSON.parse(readFileSync(join(raiz,'permissoes-base.json'),'utf8'));
 if(base.revisao!==SHA||!baseValida(base.retrato)||base.plano_sha256!==createHash('sha256').update(readFileSync(join(raiz,'permissoes-plano.json'))).digest('hex'))throw Error('BASE_ANTERIOR_INVALIDA');
 const pasta='permissoes-retomada-'+randomUUID(),alvo=join(raiz,pasta);mkdirSync(alvo,{mode:0o700});
 for(const n of ['envio-gmail-plano.json','admissao-inicial-plano.json','conferencia-formatos-gmail.json','wrangler.homologacao.jsonc','preparo.json'])writeFileSync(join(alvo,n),readFileSync(join(raiz,n)),{flag:'wx',mode:0o600});
 // Nenhum segredo de Worker e copiado. O novo preparo recebe so o cliente publico.
 const cliente=JSON.parse(readFileSync(join(raiz,'segredos-worker.json'),'utf8')).GOOGLE_CLIENTES;
 if(typeof cliente!=='string'||!/^\d+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(cliente))throw Error('CLIENTE_INVALIDO');
 writeFileSync(join(alvo,'segredos-worker.json'),JSON.stringify({GOOGLE_CLIENTES:cliente}),{flag:'wx',mode:0o600});
 writeFileSync(join(alvo,'permissoes-origem-plano.json'),JSON.stringify(antigo,null,2)+'\n',{flag:'wx',mode:0o600});
 cpSync(join(raiz,'codigo'),join(alvo,'codigo'),{recursive:true,errorOnExist:true,force:false});
 writeFileSync(join(raiz,'permissoes-tentativa-atual.json'),JSON.stringify({revisao:SHA,pasta},null,2)+'\n',{flag:'wx',mode:0o600});
 return alvo;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{if(!['--selecionar','--retomar'].includes(process.argv[3])||process.argv.length!==4)throw Error('ARGUMENTOS_INVALIDOS');console.log(process.argv[3]==='--retomar'?retomar(process.argv[2]):selecionar(process.argv[2]));}
 catch(e){console.log(JSON.stringify({retomada_permissoes_p3:'INTERROMPIDA',motivo:['RETOMADA_JA_PREPARADA','PONTEIRO_INVALIDO','PONTEIRO_FORA_DO_PREPARO','BASE_ANTERIOR_INVALIDA','PREPARO_DENTRO_DE_GIT','CLIENTE_INVALIDO'].includes(e.message)?e.message:'PREPARO_PRIVADO_INVALIDO',orientacao:'Preserve os arquivos e envie somente o resumo; nao gere outro plano.'}));process.exitCode=2;}
}
