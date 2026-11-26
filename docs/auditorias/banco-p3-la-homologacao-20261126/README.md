# Pacote sanitizado — lote LA (homologação, 26/11/2026)

Documentação somente. Nenhum código de produto, migration, merge ou deploy neste pacote, além da correção de laboratório já commitada em `laboratorio/p3-externo/testes/Rodar-Testes.ps1`.

Ramo: `audit/p3-la-evidencias-20261126`
Pasta: `docs/auditorias/banco-p3-la-homologacao-20261126/`
Base pretendida: ramo padrão `main`

Estes arquivos não contêm caminhos operacionais, SQL de carga/limpeza, backups, IDs completos de contas ou Google, e-mails, sujeitos, UUIDs privados, cabeçalhos nem tokens. Os sha256 dos originais privados servem de proveniência. Os originais permanecem fora do Git.

O retorno real do driver no host é `CONFERIDA` / `FAIL` (exit 2) com `limpeza CONFIRMADA` e único motivo `H-12:PARCIAL`. Isso permanece FAIL. H-23, H-24 e H-04e saem como `PROPOSTA_DE_FECHO` sintéticas, a aceitar na revisão. O gate local (Windows nativo e Docker) é 53/53 e é prova local, não remota.

O saldo permanece em 31 itens não condicionais abertos. Este pacote não declara P3 integral nem passagem a P4.

## Arquivos

Ver `MANIFESTO_PACOTE.json` e o relatório em `RELATORIO.md`.
