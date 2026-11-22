// Controle do mandato 13 (P3-M12-N-01), só para a infraestrutura de teste:
// carregado com `node --import`, adianta (ou atrasa, com valor negativo) o
// relógio do JavaScript em GRADIP_ADIANTAR_MS milissegundos, sem tocar no
// relógio do SQLite. Uma conferência que compare o instante do banco com a
// hora do JavaScript falha com ele; a do C13g, que lê o próprio relógio do
// banco antes e depois do batch, não depende da diferença. Reproduz de forma
// determinística a diferença de 1 a 2 ms observada no Windows pelo auditor.
const d = Number(process.env.GRADIP_ADIANTAR_MS ?? 50);
if (!Number.isFinite(d)) throw new Error('GRADIP_ADIANTAR_MS precisa ser um número');
const Real = Date;
class Adiantado extends Real {
  constructor(...a) { if (a.length) super(...a); else super(Real.now() + d); }
  static now() { return Real.now() + d; }
}
globalThis.Date = Adiantado;
