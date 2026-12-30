// Selo do psi nos cards (pedido de 23/12/2026): quem já pode colar grau na
// Formação de Psicólogo(a), ou já colou. Azul do IPUSP no tema claro; no
// escuro, o mesmo traço em pontos de luz. O valor vem do servidor.
import {esc} from './escape.js';
const TEXTO={APTO:'Pode colar grau na Formação de Psicólogo(a)',ENCERRADO:'Já encerrou a Formação de Psicólogo(a)'};
export function seloPsi(valor){
 const texto=Object.hasOwn(TEXTO,valor??'')?TEXTO[valor]:null;if(!texto)return '';
 return `<span class="selo-psi" title="${esc(texto)}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3.5v17M5 4.5v4.2c0 4.6 2.8 6.8 7 6.8s7-2.2 7-6.8V4.5M9.4 20.5h5.2"/></svg><span class="visually-hidden">${esc(texto)}. </span></span>`;
}
