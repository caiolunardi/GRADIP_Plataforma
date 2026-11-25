export function falhar(motivo, detalhe) { const e = new Error(motivo); e.motivo = motivo; if (detalhe !== undefined) e.detalhe = detalhe; throw e; }
export const motivoDe = (e) => e?.motivo ?? 'ERRO_NAO_CLASSIFICADO';
