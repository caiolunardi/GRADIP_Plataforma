import test from 'node:test';
import assert from 'node:assert/strict';
import {podeAbrirEquipe,renderPessoas} from '../../src/modules/pessoas.js';
import {renderNavigation,renderPage} from '../../src/pages/render.js';
import {renderSetores} from '../../src/modules/setores.js';
import {resolveRoute} from '../../src/modules/routes.js';

const nav=acesso=>renderNavigation({audience:'servidor',view:'painel-servidores',equipeAcesso:acesso});

test('Setores: o menu e a rota só abrem para o administrador',()=>{
 assert.equal(podeAbrirEquipe({confirmada:true,mestre:false,portal_acl:true,menus:{formularios:2}},'setores'),false);
 assert.equal(podeAbrirEquipe({confirmada:true,mestre:true,portal_acl:true,menus:{}},'setores'),true);
 assert.match(nav({confirmada:true,mestre:false,portal_acl:true,menus:{formularios:2}}),/href="#\/servidor\/setores"/);
 assert.equal(resolveRoute('#/servidor/setores','servidor').view,'setores');
 const bloqueado=renderPage({audience:'servidor',view:'setores',equipeAcesso:{confirmada:true,mestre:false,portal_acl:true,menus:{formularios:2}}});
 assert.match(bloqueado,/Acesso não liberado|administrador/);
});

test('Setores: a tela usa a unidade existente e a ficha edita o vínculo',()=>{
 const vazio=renderSetores({carregando:false,context:{mestre:true},lista:[],edicao:null});
 assert.match(vazio,/Nenhum setor cadastrado/);
 assert.match(vazio,/não é apagada/);
 assert.doesNotMatch(vazio,/Excluir|Apagar setor/);
 const cheio=renderSetores({carregando:false,context:{mestre:true},lista:[{id:'00000000-0000-4000-8000-0000000000aa',sigla:'FIA',nome:'Setor Fictício Alfa',tipo:'ADMINISTRATIVO',email_institucional:'setor.ficticio@usp.br',ativo:1,versao:1}],edicao:null});
 assert.match(cheio,/Setor Fictício Alfa/);
 const ficha=renderPessoas({carregando:false,context:{confirmada:true},boot:{editar:true,mestre:true,criar:1,setores:[{id:'00000000-0000-4000-8000-0000000000aa',sigla:'FIA',nome:'Setor Fictício Alfa'}]},draft:{versao:1,nome:'Pessoa Fictícia',numero_usp:'1000001',genero_gramatical:'',email_usp:'pessoa.ficticia@usp.br',email_alternativo:'',telefone:'',telefone_secundario:'',drive_pasta_id:'',vinculos:[{id:'v',tipo_codigo:'SERVIDOR',cargo:'Função fictícia',unidade_id:'00000000-0000-4000-8000-0000000000aa'}],permissoes:[]},termo:'',tipo:'',pagina:0});
 assert.match(ficha,/name="SERVIDOR.unidade_id"/);
 assert.match(ficha,/FIA — Setor Fictício Alfa/);
 assert.match(ficha,/não foi alterada nesta tela/);
 assert.doesNotMatch(ficha,/name="setor"/);
});
