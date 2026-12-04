import {test} from 'node:test';
import assert from 'node:assert/strict';
import {novoRascunhoCol,renderColacao,habilitacoesSelecionadasColacao} from '../../src/modules/colacao.js';
import {periodoColacao,rotuloColacao,dadosDoPeriodoColacao} from '../../shared/colacao-recebimento.mjs';
import {rascunhoRecebimentoColacao,selecionarPeriodoRecebimentoColacao,dadosRecebimentoColacao,previaRecebimentoColacao} from '../../src/modules/colacao-recebimento.js';
import {renderFormularios} from '../../src/modules/formularios.js';
import {renderConfigDiplomas} from '../../src/ui/diplomas.js';
const config={periodo:'20262',versao:3,editar_recebimento:1,recebimento:{versao:4,ativo:1,janelas:[{id:'00000000-0000-4000-8000-000000000001',periodo:'20262',versao:2,abre_em:'2026-12-01T12:00:00.000Z',fecha_em:'2027-01-21T02:59:59.999Z'}]},historico:[]};
const estado=d=>({context:{periodo:'20262',aberto:1,pode_enviar:1,reutilizaveis:[]},draft:d,preparados:[],reutilizados:[]});

test('COL: semestre é acadêmico e o ano é calculado sem alterar a versão recebida',()=>{
 assert.equal(periodoColacao('2026/2'),'20262');assert.equal(periodoColacao(' 20262 '),'20262');assert.equal(periodoColacao('2026/3'),null);assert.equal(rotuloColacao('20262'),'2026/2');
 const d={habilitacoes:[{codigo:'0100',situacao:'CONCLUIDA',ano:2025},{codigo:'0200',situacao:'PENDENTE',ano:2027}]},r=dadosDoPeriodoColacao(d,'20262');assert.equal(r.habilitacoes[0].ano,2026);assert.equal(r.habilitacoes[1].ano,null);assert.equal(d.habilitacoes[0].ano,2025);
});
test('COL: concluídas e pendentes se excluem e a conclusão recebe o ano da colação',()=>{
 assert.deepEqual(habilitacoesSelecionadasColacao(['0000','0100'],['0200'],'20262'),[{codigo:'0000',situacao:'CONCLUIDA',ano:2026},{codigo:'0100',situacao:'CONCLUIDA',ano:2026},{codigo:'0200',situacao:'PENDENTE',ano:null}]);assert.throws(()=>habilitacoesSelecionadasColacao(['0100'],['0100'],'20262'),/mesmo tempo/);
});
test('COL: formulário inicial exige respostas explícitas e não pede ano de conclusão ao aluno',()=>{
 const d=novoRascunhoCol();for(const k of ['por_procuracao','colacao_antecipada','permanecera_matriculado'])assert.equal(d[k],null);const h=renderColacao(estado(d));assert.match(h,/Curso concluído/);assert.match(h,/No próximo semestre você permanecerá matriculado no IPUSP/);assert.equal((h.match(/name="concluidas"/g)||[]).length,3);assert.equal((h.match(/type="radio"/g)||[]).length,6);assert.doesNotMatch(h,/type="radio"[^>]*checked/);assert.doesNotMatch(h,/name="(?:ano-|hab-)/);assert.doesNotMatch(h,/Ano de conclusão/);
});
test('COL: dados retornados como 0 e 1 restauram as respostas sem perder a exclusão dos cursos',()=>{
 const d={...novoRascunhoCol(),por_procuracao:0,colacao_antecipada:0,permanecera_matriculado:1,habilitacoes:[{codigo:'0100',situacao:'CONCLUIDA',ano:2026},{codigo:'0200',situacao:'PENDENTE',ano:null}]},h=renderColacao(estado(d));assert.match(h,/name="permanecera_matriculado" value="SIM" checked/);assert.match(h,/name="por_procuracao" value="NAO" checked/);assert.match(h,/data-col-pendente hidden><input type="checkbox" name="pendentes" value="0100"\s+disabled/);assert.match(h,/name="pendentes" value="0200" checked/);
});
test('COL: editor único guarda dezembro a janeiro junto com semestre e versões independentes',()=>{
 const d=rascunhoRecebimentoColacao(config);assert.equal(d.periodo,'2026/2');assert.equal(d.encerramento,'2027-01-20T23:59');const p=dadosRecebimentoColacao(d);assert.equal(p.periodo,'20262');assert.equal(p.versao,3);assert.equal(p.recebimento.versao,4);assert.equal(p.recebimento.janela.versao,2);assert.equal(p.recebimento.janela.encerramento,d.encerramento);assert.throws(()=>dadosRecebimentoColacao({...d,periodo:'2026/3'}));assert.throws(()=>dadosRecebimentoColacao({...d,abertura:''}));
 const context={editar:1,agora:'2027-01-01T12:00:00.000Z',formularios:[{codigo:'COL',ensaio:1}]},h=renderFormularios({context,colacao:config,draft:d});assert.equal((h.match(/name="abertura"/g)||[]).length,1);assert.equal((h.match(/name="encerramento"/g)||[]).length,1);assert.match(h,/Recebimento aberto neste momento/);assert.doesNotMatch(h,/formulario-semestre|name="regime"/);assert.match(h,/2026\/2/);
});
test('COL: trocar referência carrega a janela correspondente e mantém o histórico no contexto original',()=>{
 const d=rascunhoRecebimentoColacao(config),novo=selecionarPeriodoRecebimentoColacao({...d,periodo:'2027/1'},config);assert.equal(novo.janela_versao,0);assert.equal(novo.abertura,'');assert.notEqual(novo.janela_id,d.janela_id);const antigo=selecionarPeriodoRecebimentoColacao({...novo,periodo:'2026/2'},config);assert.equal(antigo.janela_id,d.janela_id);assert.equal(antigo.abertura,d.abertura);assert.equal(config.recebimento.janelas.length,1);assert.match(previaRecebimentoColacao(d,'2027-02-01T12:00:00.000Z'),/terminou/);assert.match(previaRecebimentoColacao({...d,ativo:false},'2027-01-01T12:00:00.000Z'),/desativado/);
});
test('COL: configuração sem permissão fica somente leitura e Diplomas aponta para o único editor de recebimento',()=>{
 const context={editar:1,agora:'2027-01-01T12:00:00.000Z',formularios:[{codigo:'COL',ensaio:1}]},h=renderFormularios({context,colacao:{...config,editar_recebimento:0},draft:rascunhoRecebimentoColacao(config),incerto:true});assert.doesNotMatch(h,/type="submit"/);assert.match(h,/Confirmar a mesma gravação/);assert.match(h,/disabled/);
 const dip=renderConfigDiplomas({config:{editar:1,configuracao:{},periodos:[],signatario:null}});assert.match(dip,/#\/servidor\/formularios/);assert.doesNotMatch(dip,/data-dip-form="referencia"|Salvar referência/);assert.match(dip,/Salvar configurações/);
});

test('COL: formulário oferece só RG e certidão, e-mail em leitura e descrição de divergência como no legado',()=>{
 const s=estado({...novoRascunhoCol(),divergencia_apontada:'Nome <b>declarado</b>'});s.context.email='conta@exemplo.invalid';const h=renderColacao(s);assert.equal((h.match(/data-col-tipo=/g)||[]).length,2);assert.match(h,/data-col-tipo="RG"/);assert.match(h,/data-col-tipo="CERTIDAO"/);assert.doesNotMatch(h,/HISTORICO_|Histórico completo|PDFs completos/);assert.match(h,/name="email_acesso"[^>]*readonly/);assert.match(h,/value="conta@exemplo.invalid"/);assert.match(h,/name="divergencia_apontada" maxlength="1000"/);assert.match(h,/name="observacoes" maxlength="2000"/);assert.ok(h.includes('Nome &lt;b&gt;declarado&lt;/b&gt;'));assert.doesNotMatch(h,/name="divergencia"/);
});
test('COL: resposta antiga em cache não cria campo de reuso ou retomada para histórico',()=>{
 const d=novoRascunhoCol(),a={id:'historico-antigo',tipo_codigo:'HISTORICO_BACH',campo:'Histórico completo',nome_arquivo:'nao-oferecer.pdf',estado:'AGUARDANDO_TRANSFERENCIA'},s=estado(d);s.context.pedido={protocolo:'FICTICIO',periodo:'20262',anexos:[a]};s.context.reutilizaveis=[{documento_id:a.id,...a}];const h=renderColacao(s);assert.doesNotMatch(h,/historico-antigo|nao-oferecer.pdf|Histórico completo|data-col-retomar/);
});
