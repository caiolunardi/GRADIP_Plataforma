import {esc} from './escape.js';

// Vínculo da pessoa, independente do portal ou do perfil de acesso.
const vinculos=new Map([
 ['ALUNO',{codigo:'ALUNO',nome:'Aluno'}],['ALUNA',{codigo:'ALUNO',nome:'Aluna'}],
 ['SERVIDOR',{codigo:'SERVIDOR',nome:'Servidor'}],['SERVIDORA',{codigo:'SERVIDOR',nome:'Servidora'}],
 ['DOCENTE',{codigo:'DOCENTE',nome:'Docente'}]
]);
const identificar=tipo=>vinculos.get(String(tipo??'').trim().toLocaleUpperCase('pt-BR'));
export const codigoVinculo=tipo=>identificar(tipo)?.codigo??null;
export function etiquetaVinculo(tipo){
 const v=identificar(tipo);
 return `<span class="vinculo-tag" data-vinculo-tipo="${v?.codigo??'OUTRO'}">${esc(v?.nome??tipo??'Vínculo não informado')}</span>`;
}
