// Selo FALSO, só para os controles do roteiro remoto (controle_remoto.mjs): o selo de verdade usa o binding remoto,
// que os controles não abrem. Responde como o selo.mjs, sem tocar em banco nenhum.
const [acao] = process.argv.slice(2);
console.log(JSON.stringify(acao === 'selar' ? { acao, formato: 'aud-selo/0', eventos: 1, selados_agora: 1, falso: true } : { acao, formato: 'aud-selo/0', eventos: 1, ok: true, falso: true }));
