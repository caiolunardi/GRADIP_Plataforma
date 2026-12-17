import test from 'node:test';
import assert from 'node:assert/strict';
import {podeAbrirEquipe,renderPessoas} from '../../src/modules/pessoas.js';
import {renderNavigation,renderPage} from '../../src/pages/render.js';
import {renderSetores,nivelSetores} from '../../src/modules/setores.js';
import {MENUS_PORTAL} from '../../shared/portal-acessos.mjs';
import {resolveRoute} from '../../src/modules/routes.js';

const nav=acesso=>renderNavigation({audience:'servidor',view:'painel-servidores',equipeAcesso:acesso});

test('Setores: o menu abre para o mestre e para quem recebeu o menu Setores',()=>{
 assert.equal(podeAbrirEquipe({confirmada:true,mestre:false,portal_acl:true,menus:{formularios:2}},'setores'),false);
 assert.equal(podeAbrirEquipe({confirmada:true,mestre:true,portal_acl:true,menus:{}},'setores'),true);
 assert.equal(podeAbrirEquipe({confirmada:true,mestre:false,portal_acl:true,menus:{setores:1}},'setores'),true);
 assert.equal(podeAbrirEquipe({confirmada:false,mestre:false,portal_acl:true,menus:{setores:2}},'setores'),false);
 assert.equal(podeAbrirEquipe({confirmada:true,mestre:false,portal_acl:false},'setores'),false);
 assert.equal(podeAbrirEquipe({confirmada:true,mestre:true,portal_acl:false},'setores'),true);
 assert.ok(MENUS_PORTAL.some(m=>m.id==='setores'&&m.secao==='configuracoes'&&m.modulo==='ins'));
 assert.match(nav({confirmada:true,mestre:false,portal_acl:true,menus:{formularios:2}}),/href="#\/servidor\/setores"/);
 assert.equal(resolveRoute('#/servidor/setores','servidor').view,'setores');
 assert.equal(nivelSetores({confirmada:true,mestre:true,portal_acl:true}),2);
 assert.equal(nivelSetores({confirmada:true,portal_acl:true,menus:{setores:1}}),1);
 assert.equal(nivelSetores({confirmada:true,portal_acl:true,menus:{formularios:2}}),0);
 const bloqueado=renderSetores({carregando:false,context:{confirmada:true,mestre:false,portal_acl:true,menus:{formularios:2}},lista:[]});
 assert.match(bloqueado,/Acesso não liberado/);
});

const FIA={id:'00000000-0000-4000-8000-0000000000aa',sigla:'FIA',nome:'Setor Fictício Alfa',tipo:'ADMINISTRATIVO',localizacao:'Bloco Fictício, sala 1',telefone:'(11) 3091-0000',email_institucional:'setor.ficticio@usp.br',ativo:1,versao:1,pessoas:0,em_uso:0};

test('Setores: cadastro com localização, telefone e e-mail; excluir só sem uso; consulta sem botões',()=>{
 const vazio=renderSetores({carregando:false,context:{confirmada:true,mestre:true,portal_acl:true},lista:[],edicao:null});
 assert.match(vazio,/Nenhum setor cadastrado/);
 // Revisão de UX (17/12/2026): o cadastro abre em janela sobreposta pelo botão "Novo setor".
 assert.match(vazio,/data-setores="novo"/);assert.doesNotMatch(vazio,/setor-cadastro/);
 const novo=renderSetores({carregando:false,context:{confirmada:true,mestre:true,portal_acl:true},lista:[],edicao:null,novo:true});
 for(const n of ['nome','sigla','tipo','localizacao','telefone','email_institucional','ativo'])assert.match(novo,new RegExp(`name="${n}"`));
 assert.match(novo,/role="dialog"/);assert.match(novo,/form="setor-cadastro"/);
 assert.match(vazio,/Só você vê este gerenciador/);
 const cheio=renderSetores({carregando:false,context:{confirmada:true,mestre:true,portal_acl:true},lista:[FIA,{...FIA,id:'00000000-0000-4000-8000-0000000000bb',sigla:'FIB',em_uso:1,pessoas:3}],edicao:null});
 assert.match(cheio,/Setor Fictício Alfa/);assert.match(cheio,/Bloco Fictício, sala 1/);assert.match(cheio,/\(11\) 3091-0000/);
 assert.match(cheio,/<span class="visually-hidden">Editar <\/span><span class="setor-sigla">FIB<\/span>/);
 // Excluir fica na janela de edição, só para setor sem uso.
 const editaFia=renderSetores({carregando:false,context:{confirmada:true,mestre:true,portal_acl:true},lista:[FIA],edicao:FIA});
 assert.match(editaFia,/aria-label="Excluir FIA"/);
 const editaFib=renderSetores({carregando:false,context:{confirmada:true,mestre:true,portal_acl:true},lista:[FIA],edicao:{...FIA,sigla:'FIB',em_uso:1}});
 assert.doesNotMatch(editaFib,/aria-label="Excluir FIB"/);
 const leitura=renderSetores({carregando:false,context:{confirmada:true,mestre:false,portal_acl:true,menus:{setores:1}},lista:[FIA]});
 assert.match(leitura,/Setor Fictício Alfa/);
 assert.doesNotMatch(leitura,/setor-cadastro|data-setores=|Só você vê/);
 const xss=renderSetores({carregando:false,context:{confirmada:true,mestre:true,portal_acl:true},lista:[{...FIA,localizacao:'<img src=x onerror=alert(1)>'}]});
 assert.ok(!xss.includes('<img'));
});

test('Setores: a ficha de Pessoas usa o setor no vínculo e aponta para o gerenciador',()=>{
 const ficha=renderPessoas({carregando:false,context:{confirmada:true},boot:{editar:true,mestre:true,criar:1,setores:[{id:'00000000-0000-4000-8000-0000000000aa',sigla:'FIA',nome:'Setor Fictício Alfa'}]},draft:{versao:1,nome:'Pessoa Fictícia',numero_usp:'1000001',genero_gramatical:'',email_usp:'pessoa.ficticia@usp.br',email_alternativo:'',telefone:'',telefone_secundario:'',drive_pasta_id:'',vinculos:[{id:'v',tipo_codigo:'SERVIDOR',cargo:'Função fictícia',unidade_id:'00000000-0000-4000-8000-0000000000aa'}],permissoes:[]},termo:'',tipo:'',pagina:0});
 assert.match(ficha,/name="SERVIDOR.unidade_id"/);
 assert.match(ficha,/FIA — Setor Fictício Alfa/);
 assert.match(ficha,/não foi alterada nesta tela/);
 assert.doesNotMatch(ficha,/name="setor"/);
 const lista=renderPessoas({carregando:false,context:{confirmada:true},boot:{editar:true,mestre:true,criar:1,portal_acl:1,setores:[{id:'00000000-0000-4000-8000-0000000000aa',sigla:'FIA',nome:'Setor Fictício Alfa'}]},lista:{total:0,pessoas:[]},termo:'',tipo:'',pagina:0});
 assert.match(lista,/Acessos dos setores e departamentos/);
 assert.match(lista,/href="#\/servidor\/setores"/);
 assert.doesNotMatch(lista,/id="setor-form"/);
});
