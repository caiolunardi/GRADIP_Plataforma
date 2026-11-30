// I-1 (D-039): impressão digital do conteúdo de uma alteração, HMAC-SHA-256
// do conteúdo canônico com o segredo do Worker (IMPRESSAO_CHAVE; nos testes,
// uma chave fictícia). A forma canônica não depende da ordem em que as
// chaves foram escritas: objetos com as chaves em ordem de código, listas
// na ordem dada; só texto, número finito, booleano e null. Outro valor
// (undefined, função, NaN, data) é recusado, para que a mesma intenção dê
// sempre a mesma impressão. Formato versionado: "gradip-impressao/1", a
// operação e o JSON canônico, separados por quebra de linha. Trocar o
// segredo invalida a comparação das impressões antigas (RI-15).
export const FORMATO_IMPRESSAO = 'gradip-impressao/1';

export function canonico(v) {
  if (v === null) return 'null';
  if (typeof v === 'string' || typeof v === 'boolean') return JSON.stringify(v);
  if (typeof v === 'number') { if (!Number.isFinite(v)) throw new Error('impressão: número não finito'); return JSON.stringify(v); }
  if (Array.isArray(v)) return `[${v.map(canonico).join(',')}]`;
  if (typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) {
    return `{${Object.keys(v).sort().map((k) => {
      if (v[k] === undefined) throw new Error(`impressão: campo ${k} indefinido`);
      return `${JSON.stringify(k)}:${canonico(v[k])}`;
    }).join(',')}}`;
  }
  throw new Error(`impressão: valor fora da forma canônica (${typeof v})`);
}
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
export async function impressao(chave, operacao, conteudo) {
  if (typeof chave !== 'string' || chave.length < 32) throw new Error('impressão: IMPRESSAO_CHAVE ausente ou curta (mínimo de 32 caracteres)');
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(chave), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(`${FORMATO_IMPRESSAO}\n${operacao}\n${canonico(conteudo)}`)));
}
export async function sha256Hex(bytes) { return hex(await crypto.subtle.digest('SHA-256', bytes)); }
