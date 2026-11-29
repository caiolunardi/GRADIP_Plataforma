// Datas civis do atendimento em Brasília; compartilhado entre tela e servidor.
export function validarPeriodoTrt(de = '', ate = '') {
  for (const [campo, valor] of [['recebido_de', de], ['recebido_ate', ate]]) {
    if (typeof valor !== 'string') return campo;
    if (!valor) continue;
    if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(valor)) return campo;
    const data = new Date(valor + 'T03:00:00.000Z');
    if (!Number.isFinite(data.getTime()) || data.toISOString().slice(0, 10) !== valor) return campo;
  }
  return de && ate && de > ate ? 'recebido_ate' : null;
}

export function limitesPeriodoTrt(de = '', ate = '') {
  return {
    inicio: de ? de + 'T03:00:00.000Z' : null,
    fim: ate ? new Date(new Date(ate + 'T03:00:00.000Z').getTime() + 86400000).toISOString() : null,
  };
}
