// Menu dos servidores reorganizado (pedido do responsável em 10/12/2026).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderNavigation,cardsDaGrade,renderPage} from '../../src/pages/render.js';
import {perfisDemo,perfilDoModulo,itemDoMenu,byId} from '../../src/modules/catalog.js';
import {podeAbrirEquipe} from '../../src/modules/pessoas.js';
import {SECOES_PORTAL,MENUS_PORTAL} from '../../shared/portal-acessos.mjs';

const nav=view=>renderNavigation({view,audience:'servidor'});
const rotulos=html=>[...html.matchAll(/<a class="nav-item[^"]*"[^>]*>.*?<span>([^<]*)<\/span><\/a>/g)].map(m=>m[1]);

test('Menu: quatro seções, oito gerenciadores sem "Gerenc.", Financeiro só com o Painel BUSP',()=>{
 const html=nav('pessoas');
 assert.deepEqual([...html.matchAll(/class="nav-section-label">([^<]*)</g)].map(m=>m[1]),['Atendimento e solicitações','Financeiro','Planejamento acadêmico','Configurações']);
 assert.deepEqual(rotulos(html),['Trancamento total','Trancamento parcial','Exclusão de disciplinas','Matrícula de intercambistas','Habilitações','Colação e diplomas','2ª via do BUSP','Outros assuntos','Painel BUSP','Estrutura curricular','Regras curriculares','Grade horária','Comunidade IPUSP','Formulários e períodos','Setores','Auditoria']);
 assert.doesNotMatch(html,/Gerenc\.|Catálogo|Conferência|Contabilidade|Notificações|Servidores|Grade colaborativa|Formação e conclusão|Painel e auditoria/);
});

test('Menu: subsistemas da grade acendem "Grade horária"; central e página de acesso continuam rotas do portal',()=>{
 for(const id of ['fluxo-grade','fluxo-grade-docente','fluxo-grade-consolidacao','grade']){
  assert.equal(itemDoMenu('servidor',id),'grade-horaria');
  assert.match(nav(id),/class="nav-item active" href="#\/servidor\/grade-horaria" aria-current="page"/,id);
  assert.equal(perfilDoModulo(id),'servidor');
 }
 for(const id of ['central-notificacoes','painel-servidores','grade-horaria'])assert.equal(perfilDoModulo(id),'servidor',id);
 for(const id of ['disciplinas','area-contabilidade','fluxo-grade-revisao'])assert.equal(byId[id],undefined,id);
});

test('Permissões: só subsistemas, todos os do menu cobertos; a seção não é chave',()=>{
 assert.deepEqual(SECOES_PORTAL.map(s=>s.nome),['Atendimento e solicitações','Financeiro','Planejamento acadêmico','Configurações']);
 const doMenu=perfisDemo.servidor.menus.flatMap(g=>g.ids).filter(id=>id!=='grade-horaria');
 for(const id of doMenu)assert.ok(MENUS_PORTAL.some(m=>m.id===id),id);
 for(const id of ['fluxo-grade-docente','fluxo-grade','fluxo-grade-consolidacao','grade'])assert.ok(MENUS_PORTAL.some(m=>m.id===id),id);
 assert.ok(MENUS_PORTAL.every(m=>!m.id.startsWith('secao:')));
});

test('Grade horária: a secretaria vê só o card do Departamento; o administrador vê os quatro; sem nenhum, a página some',()=>{
 const secretaria={portal_acl:true,confirmada:true,menus:{'fluxo-grade':2}};
 assert.deepEqual(cardsDaGrade(secretaria,true),['fluxo-grade']);
 assert.ok(podeAbrirEquipe(secretaria,'grade-horaria'));assert.equal(podeAbrirEquipe(secretaria,'fluxo-grade-docente'),false);
 assert.deepEqual(cardsDaGrade({portal_acl:true,confirmada:true,mestre:true},true),['fluxo-grade-docente','fluxo-grade','fluxo-grade-consolidacao','grade']);
 const nada={portal_acl:true,confirmada:true,menus:{pessoas:2}};
 assert.deepEqual(cardsDaGrade(nada,true),[]);assert.equal(podeAbrirEquipe(nada,'grade-horaria'),false);
 const html=renderPage({view:'grade-horaria',audience:'servidor'});
 for(const t of ['Docentes','Departamento','Serviço de Graduação','Alunos'])assert.match(html,new RegExp('<strong>'+t+'</strong>'));
 assert.match(renderPage({view:'fluxo-grade',audience:'servidor'}),/Voltar à Grade horária/);
});
