# Rodada 031 — Aceite da base e Mandato 04 do P0

**Data** · 16/11/2026  
**Estado** · Base escolhida. Revisão final da P0 aguarda a entrega documental do autor.  
**Destinatário do mandato** · Claude  
**Ponto de partida auditado** · PR [#13](https://github.com/caiolunardi/GRADIP_Plataforma/pull/13), `fb9d6077b6e125e7a6c6544e8e51586762b07a1e`

O responsável aceitou a recomendação do confronto após a revisão independente. A [D-039](../DECISOES.md#d-039--base-do-banco-escolhida-na-p0-16112026) registra a escolha da base Claude com CL-1 a CL-4 e I-1 a I-4. O ensaio independente do PR #18 fica registrado na [Rodada 030](2026-11-16-030-banco-p0-revisao-independente-confronto.md).

## 1. Corrigir a rastreabilidade CL-4

Trabalhe na branch `claude/arquitetura-banco-rodada-1` do PR #13. Confira o HEAD e registre o SHA de partida. Limite esta rodada à documentação da proposta, das decisões e do contexto.

Atualize `docs/banco/REGRAS_DE_NEGOCIO.md` com base na seção 5 de `FIDELIDADE_LEGADO.md`.

| Regra | Ajuste e evidência |
|---|---|
| `EXC-R07` | Confiança **INDICIÁRIA**. A ausência de limite foi observada no formulário do legado em `a08959c`. Cite esse recorte e registre a confirmação com o Serviço de Graduação para o P4 de Exclusão. |
| `AUD-R04` | Confiança **PARCIAL**. Delimite a equivalência aos campos de identificação estruturados em `aud_alteracoes`. Registre navegação e termos de busca na DP-10 e texto livre na DP-21 como diferenças deliberadas, com decisão anterior ao P3. |

Preserve os IDs das regras e alinhe as referências a elas que apresentem confiança ou escopo divergente. [Evidência do legado](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/FIDELIDADE_LEGADO.md#5-força-da-evidência-e-escopo-exc-r07-e-aud-r04)

## 2. Registrar as decisões do P0

- Vincule a escolha da base e o aceite humano à D-039 no contexto da rodada. Cite a revisão independente e o parecer do confronto.
- Registre os princípios adotados, a DP-01 e o estado de cada ADR conforme a D-039. Reflita os estados no índice de ADRs e nas fichas respectivas. Registre o Trancamento Total como primeiro piloto de escrita e a Grade pública antes ou em paralelo.
- Mantenha no plano os marcos abaixo. A implementação e as provas técnicas pertencem aos pacotes indicados.

| Pacote | Trabalho encaminhado |
|---|---|
| P1 | Prova local do D1 pela rota real de migrations, incluindo CL-2, e ensaio do registro de recusa e conflito. A etapa remota de D1 descartável, custo e recuperação segue o plano da P1 e a autorização específica. |
| P2 | CL-1 e I-1 para reenvios, CL-3 para UUIDs e I-3 para checksums. Incorporar ao gerador a decisão tomada em CL-2. |
| P3 | I-4 para reserva por tentativa e reconciliação da fila. Decisões DP-10 e DP-21 antes deste pacote. |
| P4 | I-2 e as validações do piloto de Trancamento Total, conforme a distribuição de testes entre P2 e P4 do parecer. |

[Plano P0](https://github.com/caiolunardi/GRADIP_Plataforma/blob/fb9d6077b6e125e7a6c6544e8e51586762b07a1e/docs/banco/PLANO_IMPLEMENTACAO.md#3-pacote-p0-auditoria-independente-e-aprovação) · [Decisões do confronto](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/PARECER.md#7-decisões-para-fechar-o-p0) · [Revisão independente](https://github.com/caiolunardi/GRADIP_Plataforma/blob/4097d233d1852800fbdc9ee9a31911afa2085392/docs/auditorias/banco-claude-p0-20261115/REVISAO_INDEPENDENTE_CONFRONTO.md)

## 3. Conferir e entregar

Rode os comandos abaixo no SHA final da entrega, com o ambiente local e os dados fictícios da ferramenta.

```sh
node --no-warnings docs/banco/ferramentas/ddl.mjs conferir
node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir
```

Os dois comandos devem sair com código 0. Use o diff em relação a `fb9d607` para demonstrar o escopo documental. Registre em `Contexto/ATUAL.md` e na próxima entrada de `Contexto/rodadas/` a classificação das duas regras, os estados das decisões, os resultados e as pendências de P1. Informe no PR #13 os SHAs de partida e final, os arquivos alterados, o ambiente e as saídas dos comandos. Entregue o PR em rascunho para a conferência independente.
