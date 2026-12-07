// Matrícula dos intercambistas (B9) no portal publicado: o worker do portal
// só repassa ao banco as operações das listas do piloto. Sem MIX nelas, o
// formulário e o gerenciador respondiam 404 antes da guarda. Dados fictícios.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker,{MARCA_REAL} from '../../laboratorio/trt-demo/worker.mjs';

const pedir=(codigo,env)=>worker.fetch(new Request('https://portal.exemplo.invalid/api/operacoes/'+codigo,{method:'POST',headers:{origin:'https://portal.exemplo.invalid','content-type':'application/json','x-gradip-requisicao':'1'},body:'{}'}),env);

test('B9: operações MIX passam do piloto e chegam à verificação de sessão nos dois portais',async()=>{
 const env={PORTAL_REAL:'1',AMBIENTE:MARCA_REAL,DEMO_PORTAL:'ALUNO',PESSOAS_ATIVO:'1',GOOGLE_CLIENTES:'cliente-ficticio.invalid',PILOTO_CONTAS:'aluno@exemplo.invalid',DOMINIOS_PERMITIDOS:'exemplo.invalid',IMPRESSAO_CHAVE:'chave-totalmente-ficticia-com-mais-de-32-caracteres',BANCO:{prepare:()=>({first:async()=>({marca:MARCA_REAL})})}};
 for(const codigo of ['MIX.FORMULARIO.CONSULTAR','MIX.PEDIDO.ENVIAR']){
  const r=await pedir(codigo,env);assert.equal(r.status,401,codigo);assert.equal((await r.json()).erro,'SESSAO_AUSENTE',codigo);
 }
 for(const codigo of ['MIX.PEDIDOS.LISTAR','MIX.PEDIDO.ABRIR','MIX.DECISOES.SALVAR']){
  const r=await pedir(codigo,{...env,DEMO_PORTAL:'EQUIPE'});assert.equal(r.status,401,codigo);assert.equal((await r.json()).erro,'SESSAO_AUSENTE',codigo);
 }
 // Operação da equipe continua fora do portal do aluno.
 const r=await pedir('MIX.DECISOES.SALVAR',env);assert.equal(r.status,404);
});
