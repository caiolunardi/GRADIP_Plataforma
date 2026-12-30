# Banco GRADIP — revisão independente do confronto P0

**Data** · 16/11/2026  
**Objeto auditado** · PR [#18](https://github.com/caiolunardi/GRADIP_Plataforma/pull/18), `eef7ec788dac1b65f7ac1fd5e68c4308ab74f906`  
**Parecer** · Favorável à escolha da base Claude `fb9d607`, com CL-1 a CL-4 e I-1 a I-4 nos prazos do plano. O encerramento da P0 aguarda o aceite do responsável e a atualização de rastreabilidade CL-4.

## 1. O que foi reproduzido

Reexecutei os três roteiros de casos comuns e os três roteiros de extensão de Ofícios do PR #18. Usei os arquivos dos candidatos com o SHA de blob conferido e o SQL original de cada proposta. O `prepare.py` do GPT gerou o plano de SQL com código 0. A biblioteca derivada do Claude foi recriada pelo procedimento do autor e conferida pelo SHA-256 `c21b72ffda97a70c61afadc839671cbd0fe1e773352f33cb62f8053108ce4586`.

Os seis comandos terminaram com código 0. Os 58 pares de caso e veredito coincidiram com a evidência publicada. Também conferi 19 hashes do manifesto, incluindo os roteiros, os dois SQLs de Ofícios e os logs usados na comparação. O ambiente foi Windows, Node v24.18.0 com SQLite 3.53.1 para Claude e GPT e Python 3.12.0 com SQLite 3.42.0 para Grok. Os dados eram fictícios e os bancos dos roteiros, temporários. [Roteiros](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/evidencias/roteiros) · [Logs do PR #18](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/evidencias/logs) · [Manifesto de hashes](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/evidencias/SHA256SUMS)

| Proposta | Casos comuns | Casos fora do esperado | Extensão de Ofícios |
|---|---:|---|---|
| Claude `fb9d607` | 13/14 | CC-C2. Chave reaproveitada com conteúdo diferente retorna repetição ou erro genérico. | 5/5. Tabelas e vínculos do módulo mais registros nos catálogos e uso da fila comum. Objetos do núcleo preservados. |
| Grok `1e6297b` | 12/14 | CC-A2 e CC-A3. A escrita é aceita após vencer a atribuição ou a sessão nos cenários da comparação. | 5/5. Objetos do núcleo preservados no ensaio e uso da fila comum. O vínculo do ofício ao arquivo foi direto. |
| GPT `c0b6e15` | 12/14 | CC-A3. A escrita é aceita após expirar a sessão. CC-D1-carga. As datas originais ficam no pedido, mas os eventos recebem a data da carga. | 5/6 vereditos conformes. CC-E1a recria `current_grant`. O teste CC-E1f confirma a restrição da fila comum. O ensaio precisou de fila própria. |

## 2. Por que escolher o Claude

O Claude cumpre o critério de autorização vigente no instante de decisão capturado no banco, dentro da unidade de trabalho. Recomendo formalizá-lo em DN-1 para atribuição e sessão. O bloqueio do Grok por expiração da atribuição independe da decisão específica sobre sessão. BQ-2 e BQ-3 dependem de DN-1. São resultados de serviços de referência e dados fictícios. B-01 e B-02 do Claude já haviam sido encerrados em revisão independente, com 51 verificações. [Bloqueantes do confronto](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/PARECER.md#3-bloqueantes-demonstrados) · [Reauditoria anterior](https://github.com/caiolunardi/GRADIP_Plataforma/blob/a6e369af07920bdac0a0bdb8c8e1c6241f57107e/docs/auditorias/banco-claude-p0-20261115/REAUDITORIA_MANDATO_02.md)

A extensibilidade do Claude se confirma onde importa para o portal. O módulo pode registrar operações e tipos de tarefa nos catálogos e ligar suas tabelas a pessoa, unidade e documento. O Grok também preservou o núcleo neste ensaio. Se um módulo futuro precisar do vínculo genérico `doc_vinculo` do Grok, a lista fechada de entidades exigirá mudança nesse objeto. O GPT admite tabelas novas, mas a extensão de capacidades e a reutilização da fila comum têm o custo observado. A recomendação usa o conjunto de guardas e contratos reaproveitáveis. Os totais de tabelas e a contagem dos testes têm peso descritivo. [Prova de Ofícios](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/EXTENSAO_OFICIOS.md)

## 3. Correções e contribuições

| Item | Decisão técnica | Etapa |
|---|---|---|
| CL-4 | Marcar `EXC-R07` como **INDICIÁRIA** e `AUD-R04` como **PARCIAL**, limitada aos campos de identificação estruturados em `aud_alteracoes`. Registrar DP-10 para navegação e busca e DP-21 para texto livre. | Antes do aceite da P0 |
| CL-2 e I-3 | Provar o DDL na rota real de migrations. O problema com 198 comentários após o terminador foi visto no `prepare()` do ensaio Miniflare. Validar a rota do Wrangler e o registro de versão e SHA-256 de cada migration. Usar a mesma convenção de bytes e fins de linha na geração e na verificação. | Ensaiar no P1 e incorporar às migrations do P2 |
| CL-1 e I-1 | Distinguir repetição exata de conflito de conteúdo. Definir conteúdo canônico e versão da chave se o mecanismo usar HMAC. Cobrir os dois identificadores, repetição sequencial e concorrente e ausência de nova escrita. | P2 |
| CL-3 | Corrigir a validação de formato de UUID e testar entradas malformadas. | P2 |
| I-2 | Incorporar validações de envio do Trancamento Total e verificação de duplicidade na unidade de trabalho, conforme as regras acadêmicas aprovadas. | P2 e P4 |
| I-4 | Incorporar reserva com identificador por tentativa, validade medida no banco e reconciliação de resultado externo incerto. Reusar a fila extensível do Claude. | P3 |

Em CL-1, a resposta de sucesso da execução anterior aparece para outro conteúdo com a mesma chave de execução. A reexecução confirmou que a contagem de pedidos e eventos permaneceu igual. O comparativo aponta I-1 como correção, embora a observação de CC-C2 no log cite I-2. [Achados e incorporações](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/PARECER.md#4-a-proposta-do-claude-no-mesmo-nível-de-prova) · [Rastreabilidade do legado](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/FIDELIDADE_LEGADO.md#5-força-da-evidência-e-escopo-exc-r07-e-aud-r04)

## 4. Recomendações para as decisões da seção 7

- **DN-0 e DN-1.** Escolher `fb9d607` e exigir vigência da autorização no instante de decisão do banco. Condicionar o fechamento documental da P0 a CL-4.
- **DP-01 e ADRs.** Usar conferência de migrations na integração contínua a partir do P2, quando elas entrarem. Aprovar B001, B002, B003 condicionado a CL-3, B005, B006 condicionado a I-4, B008, B009 e B010. Manter B004 e B007 propostos até as provas pertinentes do P1.
- **DN-2 e DN-3.** Ensaiar o registro de recusa esperada e de conflito de versão dentro do batch, com as mesmas pré-condições que classificam cada desfecho. Validar trilha e ausência de alteração do negócio. Se a trilha precisar de segundo batch, a decisão deve considerar a janela em que o evento pode se perder.
- **DN-4.** Adiar a adoção do gerador de proteções estruturais I-5 até medir seu efeito na reconstrução de tabelas. É uma escolha de implementação do P2.
- **DN-5 e P4.** Resolver DP-10 e DP-21 antes do P3, com a instituição. Usar Trancamento Total como primeiro piloto de escrita e Grade pública antes ou em paralelo.

[Decisões do confronto](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/PARECER.md#7-decisões-para-fechar-o-p0)

## 5. Limite da recomendação

A reexecução desta rodada cobre os casos comparáveis e o ensaio de extensão em SQLite. Os ensaios Miniflare do autor são evidência local documentada. D1 remoto, aplicação e reconstrução por migrations, custo e recuperação continuam como provas do P1. As leituras registradas no cenário local envolvem unidades de trabalho com composições diferentes e servem para orientar a medição, com escopo de escrita equivalente. [Plano de provas em D1](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/D1_E_MANUTENCAO.md)
