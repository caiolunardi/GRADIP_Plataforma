// CL-3 (D-039): UUID em texto, 8-4-4-4-12, só hexadecimais minúsculos. O
// Worker confere antes de montar o batch; o CHECK do DDL confere a mesma
// forma, como última barreira (ddl/proposta, colunas id e execucao_id).
const FORMA = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const ehUuid = (v) => typeof v === 'string' && FORMA.test(v);
// O primeiro campo declarado como UUID que não está na forma, ou null.
export function primeiroUuidInvalido(valores, campos) {
  for (const c of campos) if (valores[c] !== undefined && valores[c] !== null && !ehUuid(valores[c])) return c;
  return null;
}
