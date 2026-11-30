import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderPessoas} from '../../src/modules/pessoas.js';
import {etiquetasConferencia} from '../../src/ui/pessoas-conferencia.js';

test('Conferência: abrir sob demanda, distinguir opcionais e preservar consulta sem edição',()=>{
 const s={context:{confirmada:1},boot:{mestre:0,editar:0,setores:[]},pagina:0,lista:{total:1,pessoas:[{id:'ficticio',nome:'Pessoa fictícia',vinculos:['SERVIDOR'],conferencias:['CARGO_SETOR_AUSENTE','EMAIL_ALTERNATIVO_AUSENTE']}]}};
 const fechado=renderPessoas(s);assert.ok(fechado.includes('Conferir cadastros'));assert.ok(!fechado.includes('Conta Google a confirmar'));
 s.conferenciaAberta=true;s.pendencia='CARGO_SETOR_AUSENTE';const aberto=renderPessoas(s);assert.ok(aberto.includes('Conferência do cadastro'));assert.ok(aberto.includes('Informações complementares'));assert.ok(aberto.includes('são opcionais'));assert.ok(aberto.includes('Sem e-mail alternativo (opcional)'));assert.ok(!aberto.includes('CONTA_CONFIRMAR'));assert.ok(!aberto.includes('Nova pessoa'));
 s.boot.mestre=1;assert.ok(renderPessoas(s).includes('Conta Google a confirmar'));
});

test('Conferência: rótulos aceitam só códigos conhecidos, sem renderizar conteúdo injetado',()=>{
 const html=etiquetasConferencia(['<img src=x onerror=alert(1)>','PASTA_ESCOLHER']);assert.ok(!html.includes('<img'));assert.ok(html.includes('Pasta principal a escolher'));assert.ok(etiquetasConferencia([]).includes('Sem pendências identificadas'));
});
