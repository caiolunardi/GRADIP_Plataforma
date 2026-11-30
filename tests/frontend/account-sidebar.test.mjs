import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderConta,iniciais} from '../../src/ui/account.js';
import {renderPage,renderShell} from '../../src/pages/render.js';
import {makePreviewUiState} from '../../src/ui/view-state.js';
import {gradeDefaults} from '../../src/modules/grade-preview.js';
import {makeGradeFlowState} from '../../src/modules/grade-workflow-preview.js';
test('Navegação: ignora a preferência antiga em abas e conserva etapas de Diplomas',()=>{
 const s=makePreviewUiState({navMode:'tabs',grade:gradeDefaults(false),workflow:makeGradeFlowState()});Object.assign(s,{view:'diplomas',audience:'servidor',tab:'dados'});const html=renderShell(s,renderPage(s));
 assert.equal(s.navMode,'sidebar');assert.ok(!html.includes('toggle-layout'));assert.ok(html.includes('data-nav-mode="sidebar"'));assert.ok(html.includes('role="tablist"'));assert.ok(html.includes('Histórico Escolar'));assert.ok(html.includes('Emissão de Diploma'));
});
test('Conta: dados apenas para leitura, identificação escapada e aparência na área pessoal',()=>{
 const c={nome:'<img src=x>',email:'fixture@example.invalid',numero_usp:'001',portal:'EQUIPE',confirmada:1,mestre:1,vinculos:[],acessos:[]};const a=renderConta({conta:c});assert.ok(!a.includes('<img'));assert.ok(a.includes('&lt;img'));assert.ok(a.includes('theme-control'));assert.ok(a.includes('Sair da conta'));
 const d=renderConta({conta:c,painel:'identificacao'});assert.ok(!d.includes('<input'));assert.ok(!d.includes('Salvar'));assert.ok(d.includes('001'));assert.equal(iniciais('Caio Lunardi'),'CL');
});
