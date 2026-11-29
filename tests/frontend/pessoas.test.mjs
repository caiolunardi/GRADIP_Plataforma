import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validarPessoa,novaPessoa,renderPessoas,podeAbrirEquipe} from '../../src/modules/pessoas.js';
test('Pessoas: dados de identificação são validados; cargo ausente na fonte pode ser completado depois',()=>{
 const d=novaPessoa(()=> 'id-ficticio');assert.ok(validarPessoa(d).length);Object.assign(d,{nome:'Nome de teste',numero_usp:'000987',email_usp:'teste@usp.br'});assert.deepEqual(validarPessoa(d),[]);
 d.vinculos.push({tipo_codigo:'DOCENTE',cargo:'',unidade_id:''});assert.deepEqual(validarPessoa(d),[]);Object.assign(d.vinculos[1],{cargo:'Professor',unidade_id:'setor'});assert.deepEqual(validarPessoa(d),[]);
 const encerrada={...d,versao:1,vinculos:[]};assert.deepEqual(validarPessoa(encerrada),[]);d.email_alternativo=d.email_usp;assert.ok(validarPessoa(d).length);d.email_alternativo='';d.drive_pasta_id='https://drive.google.com/drive/folders/x';assert.ok(validarPessoa(d).length);
});
test('Pessoas: nome, contato e texto externo não viram HTML; só mestre vê configuração de acessos',()=>{
 const s={context:{nome:'<img src=x onerror=alert(1)>',email:'contato@usp.br',confirmada:1},boot:{editar:1,mestre:0,setores:[]},lista:{total:1,pessoas:[{id:'id',nome:'<script>1</script>',email_usp:'a@usp.br',numero_usp:'001',vinculos:['ALUNO']}]},pagina:0};
 const html=renderPessoas(s);assert.ok(!html.includes('<script>'));assert.ok(!html.includes('<img'));assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('Gerenciar setores'));
 s.draft={...novaPessoa(),nome:'<img src=x>',drive_pasta_id:'javascript:alert(1)'};const f=renderPessoas(s);assert.ok(!f.includes('href="javascript:'));assert.ok(f.includes('Salvar ficha'));assert.ok(!f.includes('Acessos ao portal'));
});
test('Portal: serviço autorizado e área docente filtram navegação; aluno e conta não confirmada não abrem módulos',()=>{
 assert.equal(podeAbrirEquipe(null,'pessoas'),false);assert.equal(podeAbrirEquipe({mestre:1,confirmada:0},'pessoas'),false);
 const c={confirmada:1,mestre:0,acessos:[{modulo:'gh',perfil:'DOCENTE'}]};assert.ok(podeAbrirEquipe(c,'fluxo-grade-docente'));assert.equal(podeAbrirEquipe(c,'pessoas'),false);assert.equal(podeAbrirEquipe(c,'fluxo-grade-revisao'),false);
 assert.ok(podeAbrirEquipe({mestre:1,confirmada:1},'pessoas'));
});

test('Cliente: confirmação repetida de uma recusa não vira sucesso',async()=>{
 const {criarClienteTrt}=await import('../../src/modules/trancamento-total.js');const api=criarClienteTrt('https://fixture.invalid',{fetchImpl:async()=>Response.json({resposta:'REPETICAO',registrado:'CONFLITO',motivo:'VERSAO_SUPERADA'})});
 await assert.rejects(()=>api.operacao('PES.FICHA.SALVAR',{}),e=>e.codigo==='VERSAO_SUPERADA');
});

test('Portal real: matriz prevalece sobre perfil antigo e preserva bloqueio de conta não confirmada',()=>{
const c={portal_acl:1,confirmada:1,acessos:[{modulo:'pes',perfil:'ADMINISTRADOR'}],menus:{pessoas:0,diplomas:1}};assert.equal(podeAbrirEquipe(c,'pessoas'),false);assert.equal(podeAbrirEquipe(c,'diplomas'),true);assert.equal(podeAbrirEquipe({...c,confirmada:0},'diplomas'),false);});
