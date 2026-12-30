# Rodada 035 — Auditoria da P1 local e preparação da prova remota

**Data** · 16/11/2026  
**Parecer independente** · P1 local aprovada tecnicamente. A prova remota e o aceite do pacote P1 completo seguem o plano.  
**Entrega auditada** · PR [#19](https://github.com/caiolunardi/GRADIP_Plataforma/pull/19), `e50aa5b3997189763cf2b1f539dc5dae7a4af356`  
**Commit testado pelo autor** · `f98b04c4fff3713d5de2ee36fc28c1fa25154c09`  
**Ponto de partida da arquitetura** · `743a406c311c65c085fc40d0fd51a9bc8f36ff15`

## Auditoria do Mandato 05

Conferi os hashes dos commits e das árvores Git. O delta entre o commit testado pelo autor e o entregue soma três arquivos de `Contexto/`. Reexecutei `reproduzir.sh` em checkout limpo do SHA final e conferi os 11 hashes publicados e os 11 hashes da reexecução. Ambiente Linux x64, Node 22.23.4, npm 10.9.9, Wrangler 4.162.0, Miniflare 5.20261113.0-beta e workerd 1.20261113.1, com dados fictícios e D1 local. [Relatório do autor](https://github.com/caiolunardi/GRADIP_Plataforma/blob/e50aa5b3997189763cf2b1f539dc5dae7a4af356/docs/banco/ensaios/P1.md) · [Manifesto publicado](https://github.com/caiolunardi/GRADIP_Plataforma/blob/e50aa5b3997189763cf2b1f539dc5dae7a4af356/docs/banco/ensaios/p1-local/saidas/SHA256SUMS)

| Prova | Resultado independente |
|---|---|
| Matriz reproduzida | **41 de 41 itens** satisfeitos, sendo 37 de portões locais e 4 de diferenças de comportamento do motor. |
| Migrations | Os 18 arquivos da proposta foram aplicados como estão, incluindo os 198 comentários após o terminador. A variante com comentários reposicionados também passou. |
| Controle complementar de G-D1-03 | Apliquei o mesmo DDL da rota A concatenado em **uma migration**, numa base nova. Esquema e dados de referência das 103 tabelas coincidiram com a versão de 18 migrations, descontado o registro técnico de aplicação. `integrity_check` retornou `ok` e `foreign_key_check` registrou zero violações. |
| Rollback e reconstrução | A falha tardia da migration manteve o estado anterior. A reconstrução da tabela referenciada preservou os vínculos. No C9, conferi em cada motor o erro, o esquema preservado e a ausência de violações ou de tabela intermediária. A mensagem retornada pelo D1 é diferente. |
| DN-2 e DN-3 | Os oito casos coincidiram entre SQLite e D1 local. Recusa e conflito esperados deixaram trilha dentro do batch, com o instante da decisão e preservação dos dados de negócio. A falha do próprio batch desfez também a trilha. |
| Registro de migrations | Reaplicação, introdução posterior de arquivo de numeração menor e detecção de arquivo aplicado e alterado conferiram no ensaio local. |

A comparação do autor reconheceu inicialmente **9 de 11 arquivos**. Em `migracoes_cli.jsonl` e na matriz derivada, o aviso `UNDICI-EHPA` do Node entrou nas listas de erros. Preservei as saídas originais. Em uma cópia, retirei 28 ocorrências desse aviso e as 28 linhas associadas de `--trace-warnings`, regenerei a matriz e usei o comparador do PR. A comparação passou em **11 de 11** com os erros de SQL preservados e a normalização de horários e durações do próprio comparador.

| Evidência independente | SHA-256 |
|---|---|
| Matriz produzida pela reexecução | `5c93b6fa0634bbc95571b0db76a5f4aaf25fdd980e1218ea27409bfaadab514a` |
| Saída da comparação após separar o aviso do Node | `71a7cb64756008215ff854e78a03272c8587b4534163fc97698763a1ddb410d9` |

## Ajustes para reutilizar os ensaios

- **Código de saída da matriz.** Em uma cópia das evidências, simulei falha da aplicação na rota A. A matriz marcou 40 de 41 itens e retornou código 0. O roteiro pode encerrar com sucesso no terminal mesmo com item falho. A próxima versão deve emitir a matriz completa e terminar com código diferente de zero quando houver falha.
- **Mensagens do Wrangler.** Separar avisos de runtime do erro de SQL, preservando o log bruto. As linhas derivadas devem escolher o erro de SQL que explica a falha.
- **C9 por efeito esperado.** A comparação atual checa igualdade entre os motores. Para reutilizá-la, exigir em cada motor a recusa, o esquema preservado, zero violações de chave estrangeira e a ausência da tabela intermediária. Esses critérios passaram na reexecução.

[Agregador](https://github.com/caiolunardi/GRADIP_Plataforma/blob/e50aa5b3997189763cf2b1f539dc5dae7a4af356/docs/banco/ensaios/p1-local/matriz.mjs) · [Roteiro da CLI](https://github.com/caiolunardi/GRADIP_Plataforma/blob/e50aa5b3997189763cf2b1f539dc5dae7a4af356/docs/banco/ensaios/p1-local/migracoes_cli.mjs) · [Cenários D1](https://github.com/caiolunardi/GRADIP_Plataforma/blob/e50aa5b3997189763cf2b1f539dc5dae7a4af356/docs/banco/ensaios/p1-local/cenarios_d1.mjs)

**Estado do plano.** CL-2 está respondida no caminho de migrations local. ADR-B004 e ADR-B007 permanecem **PROPOSTOS** até as provas remotas. A decisão de incorporar a recusa e o conflito no batch usa o resultado da P1 completa. [Plano P1](https://github.com/caiolunardi/GRADIP_Plataforma/blob/743a406c311c65c085fc40d0fd51a9bc8f36ff15/docs/banco/PLANO_IMPLEMENTACAO.md#4-pacote-p1-prova-técnica-do-d1)

## Mandato 06 — Preparar a prova remota da P1

**Destinatário** · Claude  
**Ponto de partida** · `e50aa5b3997189763cf2b1f539dc5dae7a4af356` do PR #19  
**Entrega** · novo PR de ensaio em rascunho com roteiro PowerShell, insumos verificáveis e matriz de evidências da prova remota.

Abra uma branch de ensaio a partir do SHA indicado. Use a branch `claude/p1-ensaio-local-d1` como base do PR para tornar o diff revisável. Leia a seção 4 do plano e as hipóteses H-P1-01 a H-P1-10. Esta rodada prepara e verifica localmente os insumos. A execução na conta institucional cabe ao responsável, conforme a D-040 e a autorização específica para a parte remota. [Plano P1](https://github.com/caiolunardi/GRADIP_Plataforma/blob/743a406c311c65c085fc40d0fd51a9bc8f36ff15/docs/banco/PLANO_IMPLEMENTACAO.md#4-pacote-p1-prova-técnica-do-d1) · [Hipóteses de D1](https://github.com/caiolunardi/GRADIP_Plataforma/blob/eef7ec788dac1b65f7ac1fd5e68c4308ab74f906/docs/banco-comparativo/D1_E_MANUTENCAO.md#8-hipóteses-a-verificar-no-p1) · [D-040](https://github.com/caiolunardi/GRADIP_Plataforma/blob/2df64aeea175ffd2c63b5960bf19f1bd0daca983/Contexto/DECISOES.md#d-040--execução-das-migrations-d1-16112026)

1. **Preparação e preflight.** Reuse a versão do Wrangler já testada. Confira o registro do G0 no contexto e identifique o banco descartável proposto, os eventuais recursos adicionais e os pontos de parada. O roteiro deve permitir ao responsável conferir a identidade da conta e o nome e ID do banco antes de aplicar, restaurar ou excluir dados do ensaio. Use dados fictícios.
2. **Provas do banco remoto.** Prepare os insumos para G-D1-01 a G-D1-03, ordem de aplicação, CL-2 e DN-2/DN-3. Exercite a rota de migrations, a falha tardia, a reconstrução referenciada, o relógio no batch e a trilha de recusas e conflitos. Separe o comportamento do binding do comportamento da CLI. Documente qual forma do DDL remoto foi aplicada e os efeitos no registro das migrations.
3. **Qualidade do roteiro.** Corrija os três pontos da revisão acima e rode o controle de falha da matriz localmente. Mostre os códigos de saída, os erros SQL selecionados e os critérios do C9. Preserve versão, SHA, log bruto e matriz do ensaio.
4. **Medições e limites.** Prepare dados e comandos para latência, `rows_read`, volume projetado e CPU, com cenários e critérios da seção 4 do plano. Distinga tempo decorrido de CPU medido dentro de um Worker. Quando a medição exigir recurso adicional, descreva a dependência e a evidência possível com o D1 descartável. Atualize os limites pela documentação oficial e registre a data. Para H-P1-08, a referência atual descreve uma chamada `db.batch()` como uma consulta para o limite por invocação, com os limites de cada instrução ainda aplicáveis. [Limites do D1](https://developers.cloudflare.com/d1/platform/limits/#limits)
5. **Recuperação e encerramento.** Prepare a prova de exportação, restauração no ponto escolhido, bookmark de desfazer, integridade, chaves estrangeiras e conferência do selo. Descreva como verificar a integridade a partir de uma cópia exportada se o binding recusar `integrity_check`, anotando o alcance de cada verificação. Separe a prova de recuperação da limpeza do recurso descartável. [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) · [Comandos Wrangler](https://developers.cloudflare.com/d1/wrangler-commands/#d1-export)
6. **Entrega.** Inclua comandos revisáveis que o responsável poderá executar no PowerShell após a auditoria, resultados esperados, tratamento de falhas e o que copiar de volta como evidência. Registre a preparação no `Contexto/`. Os testes e a conclusão remotos serão registrados depois da execução autorizada.
