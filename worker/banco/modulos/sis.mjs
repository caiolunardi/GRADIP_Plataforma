// Módulo sis (Sistema). Registro de módulos e de migrations: só muda por
// migration (MIGRACOES.md, seção 3). A marca da unidade de trabalho
// (sis_execucoes_em_curso) é escrita só por unidade.mjs.
import { todas } from '../d1.mjs';

export const MODULO = 'sis';
export const operacoes = [];

export async function modulosRegistrados(db) {
  return (await todas(db, 'SELECT codigo, camada, estado, versao_contrato FROM sis_modulos ORDER BY codigo')).linhas;
}
export async function migracoesRegistradas(db) {
  return (await todas(db, 'SELECT nome, modulo_codigo, natureza, checksum_sha256 FROM sis_migracoes_registro ORDER BY nome')).linhas;
}
// Marca que sobrou fora de um batch indica batch interrompido sem desfazer
// (alerta do portão G-D1-01).
export async function marcasSobrando(db) {
  return (await todas(db, 'SELECT execucao_id, operacao_codigo FROM sis_execucoes_em_curso')).linhas;
}
