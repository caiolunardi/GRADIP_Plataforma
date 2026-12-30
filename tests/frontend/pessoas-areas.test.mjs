import {test} from 'node:test';
import assert from 'node:assert/strict';
import {menusDaFicha,gruposDaFicha,alternarPermissao,alternarGrupo,moverArea,renderPermissoesFicha,renderGerenciarAreas,mensagemPessoas} from '../../src/modules/pessoas-areas.js';
import {lerMenusDaConta} from '../../src/ui/menus-com-chave.js';
import {dadosDaFicha,novaPessoa} from '../../src/modules/pessoas.js';
const areas=[{id:'a',nome:'Atendimento',versao:1,menus:['gerenciador-trancamento','diplomas']},{id:'b',nome:'Grade',versao:1,menus:['fluxo-grade','diplomas']}];

test('Áreas: cada menu aparece uma vez, o resto em "Sem área"; sem áreas, um grupo só',()=>{
 const g=gruposDaFicha(areas);assert.deepEqual(g.map(x=>x.nome),['Atendimento','Grade','Sem área']);assert.deepEqual(g[1].menus,['fluxo-grade'],'o menu repetido fica na primeira área');
 assert.equal(g.flatMap(x=>x.menus).length,menusDaFicha().length);assert.equal(menusDaFicha().length,19);
 assert.deepEqual(gruposDaFicha(null).map(x=>x.nome),['Permissões']);
 assert.ok(!menusDaFicha().some(m=>['painel-servidores','auditoria'].includes(m.id)));
});

test('Áreas: menu com chave só aparece ligado, e a permissão gravada não se perde na ficha',()=>{
 const com=[{id:'a',nome:'Atendimento',versao:1,menus:['gerenciador-trancamento','gerenciador-chamados']}],h=()=>renderPermissoesFicha({areas:com,marcadas:['gerenciador-chamados']});
 assert.doesNotMatch(h(),/Outros assuntos|gerenciador-chamados/);assert.match(h(),/0 de 19 permissões/);assert.doesNotMatch(renderGerenciarAreas({areas:com}),/gerenciador-chamados|Outros assuntos/);assert.match(renderGerenciarAreas({areas:com}),/· 1 permissão</);
 assert.deepEqual(alternarPermissao(['gerenciador-chamados'],'pessoas'),['gerenciador-chamados','pessoas']);
 lerMenusDaConta({menus:{'gerenciador-chamados':2}});assert.match(h(),/1 de 20 permissões/);assert.match(h(),/aria-pressed="true" data-pes="perm" data-perm="gerenciador-chamados"[\s\S]*Outros assuntos/);lerMenusDaConta(null);assert.equal(menusDaFicha().length,19);
});

test('Áreas: pílula e "marcar todas" mexem só no grupo',()=>{
 assert.deepEqual(alternarPermissao(['x'],'y'),['x','y']);assert.deepEqual(alternarPermissao(['x','y'],'x'),['y']);
 assert.deepEqual(alternarGrupo(['pessoas'],areas,'a'),['pessoas','gerenciador-trancamento','diplomas']);
 assert.deepEqual(alternarGrupo(['pessoas','gerenciador-trancamento','diplomas'],areas,'a'),['pessoas']);
 assert.deepEqual(moverArea(areas,'b',-1),['b','a']);assert.equal(moverArea(areas,'a',-1),null);
});

test('Áreas: a ficha mostra resumo, contagem por área e pílulas com aria-pressed; nada de caixinha "perm"',()=>{
 const h=renderPermissoesFicha({areas,marcadas:['fluxo-grade'],gerenciar:true});
 assert.match(h,/1 de 19 permissões/);assert.match(h,/<h4 id="perm-area-1">Grade<\/h4><span class="perm-cont">1 de 1<\/span>/);assert.match(h,/aria-pressed="true" data-pes="perm" data-perm="fluxo-grade"/);
 assert.match(h,/Desmarcar todas em Grade/);assert.match(h,/data-pes="gerenciar-areas"/);assert.doesNotMatch(h,/name="perm"/);
 assert.doesNotMatch(renderPermissoesFicha({areas,marcadas:[]}),/gerenciar-areas/);
 const ed=renderGerenciarAreas({areas,edicao:{id:'b',versao:1,nome:'Grade',menus:['fluxo-grade']}});
 assert.match(ed,/Editar área/);assert.match(ed,/em Atendimento/);assert.match(ed,/Sem área/);assert.match(ed,/aria-label="Subir Atendimento" disabled/);
});

test('Ficha: envia só os campos aceitos pelo servidor (o "perm" das caixinhas derrubava o cadastro)',()=>{
 const d={...novaPessoa(),perm:'fluxo-grade',permissoes:['fluxo-grade'],mestre:false,pastas_importadas:[],emails_cadastrados:[]};
 assert.deepEqual(Object.keys(dadosDaFicha(d)).sort(),['drive_pasta_id','email_alternativo','email_usp','genero_gramatical','id','nome','numero_usp','pasta_nova_id','telefone','telefone_secundario','versao','vinculos']);
});

test('Mensagens: códigos do cadastro traduzidos e código visível no genérico',()=>{
 assert.match(mensagemPessoas({codigo:'CAMPO_INVALIDO',message:'x'}),/Algum campo da ficha/);
 assert.equal(mensagemPessoas({codigo:'NOVO_CODIGO',message:'Não foi possível concluir. Confira os campos ou tente novamente mais tarde.'}),'Não foi possível concluir. Confira os campos ou tente novamente mais tarde. (código NOVO_CODIGO)');
 assert.equal(mensagemPessoas({codigo:'NUMERO_USP_EM_USO',message:'Este número USP já está cadastrado.'}),'Este número USP já está cadastrado.');
});
