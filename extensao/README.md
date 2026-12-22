# Extensão GRADIP no Júpiter

Extensão para Chrome e Brave que apoia a equipe da Graduação no JúpiterWeb e faz a ponte com o Portal dos Servidores.

**Situação em 22/12/2026: arquitetura em definição. Não há código, instalação nem publicação.** O piloto começa depois de fechada a arquitetura.

| Documento | Conteúdo |
|---|---|
| [ARQUITETURA.md](ARQUITETURA.md) | As três entradas, as peças, o caminho até o histórico, a sessão do Júpiter, a bridge e os limites |
| [DECISOES.md](DECISOES.md) | O que o responsável decidiu, o que está proposto e o que falta responder |

A visão geral, registrada em 28/11/2026, continua no [roadmap do portal](../docs/portal/ROADMAP.md#extensão-chrome--ponte-júpiter--gradip). Em 22/12/2026 o responsável mudou o primeiro recorte: começa pelo **histórico escolar**, e a importação de cadastro vem depois.

## Regras desta pasta

- Nunca versionar histórico, print, número USP, cookie ou endereço com dados de uma pessoa real. Testes usam dados fictícios.
- O leitor e o motor do histórico moram em `shared/historico/`. A extensão reaproveita; não mantém cópia própria.
- Durante a arquitetura, a documentação fica na branch `claude/extensao-jupiter-20261222`. O PR abre quando a arquitetura for aprovada, e o piloto terá branch e PR próprios.
