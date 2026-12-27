# CHAMADOS-AUD-01 — Cronograma Definitivo Atualizado

> **Espelha a seção 18 de [CHAMADOS-ARQ-01_ARQUITETURA_DEFINITIVA_REVISADA.md](CHAMADOS-ARQ-01_ARQUITETURA_DEFINITIVA_REVISADA.md).** Corrigido em 27/12/2026 depois do parecer `CHAMADOS-REV-02`, aceito em 25/12/2026.
> **Regra de governança:** cada etapa é um PR próprio com autorização própria. **Nenhuma etapa está autorizada por este documento.** Merge, publicação e migração remota dependem exclusivamente do responsável pelo projeto.

## Grafo de dependências

```mermaid
flowchart LR
  A[Frente A. Limpeza e travas do adaptador] --> E2
  A --> C[Frente C. Remetente noreply]
  C -.->|não trava| E2
  B[Frente B. E-mail do BUSP]
  E0[0. Aceite final] --> E1A[1A. Cargos, config e alcance em observação]
  E1A --> E1B[1B. Filas, painel, históricos e recusa valendo]
  E1B --> E2[2. Outros assuntos - núcleo cha]
  E2 --> EB[2B. Pareceres]
  EB --> F((Entrega definitiva))
  E2 --> E3[3. Documentos]
  E2 --> E4[4. Prazo nos formulários]
  E3 --> E5[5. Externos com Google]
  E5 --> E6[6. Externos sem Google]
  E6 --> F
  E4 --> E7[7. Rotina e relatórios]
  E7 -.-> E8[8. Hermes - outro mandato]
```

## Etapas, entregas, dependências e critérios objetivos de aceite

| Etapa | Escopo / Entrega | Migration | Apps Script | Depende de | Decisões / Insumos que travam | Critérios objetivos de aceite |
| --- | --- | :-: | :-: | --- | --- | --- |
| **Frente A. Limpeza e travas do adaptador** | Limpeza diária das marcas `gradip_msg_*` que o banco confirma, com mais de 35 dias; trava de espaço (sem lugar para a marca, nenhuma tarefa é pega); correção da segunda marca; travas separadas para ciclo, arquivo e pasta. O envio de hoje, `createDraft(...).send().getId()`, não muda. O remetente fica de fora (`REV-01`, `REV-03`, `REV-10`) | não | sim, depois do Worker | Autorização para implementar | Nenhuma. Não depende da USP nem do remetente | `F-11`, `AT-04A`, `AT-05A`, `AT-14A`; volta atrás ensaiada; homologação com conta de teste |
| **Frente B. E-mail do BUSP** | CPF fora do e-mail à Contabilidade (`N-02`) e endereço de resposta corrigido para aluno com e-mail fora da USP | não | não | Autorização para implementar | Contabilidade consultando o Painel Financeiro | `AT-07`; testes atuais do BUSP verdes |
| **Frente C. Remetente noreply** | Rota B do envio, com a opção `noReply`, desligada por chave (`N-06`). Alias só se a USP autorizar | não | sim | Frente A em produção | A conta do Serviço autorizar uma permissão nova. **Não trava a etapa 2** | `AT-05A` de novo, `AT-05B`; `AT-05C` opcional |
| **0. Aceite** | Pacote corrigido guardado em `docs/chamados/`, por PR | não | não | Conferência independente deste pacote | Aceite final do responsável. `D-58` e `N-01` a `N-07` já confirmadas em 25/12/2026, com as mudanças do parecer | Aprovação expressa do responsável; nenhuma contradição documental aberta |
| **1A — Observação** | Tela "Cargos" (preservando `busp_menus_exclusivos`, `N-03`), substituições, setor de cada serviço (`MIX_INC`, `MIX_EXC`, `SOL.IDENTIFICACAO`), autorizações, distribuição, afastamentos (com lista ativa) e inventário completo das 148 ops `PERFIL`. Regra de alcance rodando **só em observação** | sim | não | Etapa 0 e portal estável | `D-27` (recomendado p/ dimensionar) | `G-01`–`G-04`, `G-19`, `G-20`, `K-01`, `K-04`–`K-07`, `P-02`, `AT-08`, `AT-12` (catálogo completo, 189+ operações); **1 semana em observação** sem recusa inesperada |
| **1B — Filas e recusa** | "Minha fila", painel da chefia (com cobertura, celular sem corte de texto), transferir (recado persistido), devolver, lote JSON/`json_each` (100 UUIDs), "Pedidos anteriores" (filtros/paginação/`HIS-R09`), alcance `ate` em `doc-leitura.mjs`, `mix.mjs` (antes de `GROUP BY`, na subconsulta de disciplinas e nos totais), `dip-consultas.mjs`, `DIP.PROCESSO.ADICIONAR` (`N-04`), `DIP.PEDIDO.VINCULAR` duplo, cancelamento de aviso no lote da transferência (`AVI-R11`), aviso de envio parado e "Com a equipe desde" | sim | não | Etapa 1A + **chefia em exercício em todo setor que recebe pedidos** | Preenchimento das chefias na tela (não é mudança de código) | `J-01`, `J-02`, `J-04`, `J-09`–`J-12`, `J-14`, `J-15`; `P-01`–`P-08`; `C-01`–`C-04`, `C-08`, `C-09`, `C-14`–`C-18`; `G-05`–`G-28`; `H-01`–`H-18`; `K-02`, `K-08`, `K-10`; `S-16`, `S-21`, `S-22`; `F-05`, `F-06`; `U-01`–`U-08`, `U-11`; **`AT-09` (100 UUIDs em D1 real)**, `AT-10` (transferência), `AT-12` (vínculo e processo novo), `AT-14B` (fila de teste), `AT-19`, `AT-21`; revisão de segurança independente; **1 semana sem pedido perdido** |
| **2. Outros assuntos (núcleo `cha`)** | Núcleo próprio: `cha_chamados`, `cha_sequencias_protocolo`, `cha_mensagens`, `cha_notas_internas`, `cha_notificacoes`, `cha_eventos`, `cha_pastas`, `cha_mensagem_documentos`, `cha_internos_documentos`, com as duas reações (**zero reconstrução de `sol_solicitacoes`**, `N-01`, `REV-04`); rascunho e resposta retida por pedido e aba (`AUD-02`, `REV-05`); `ATE.NOTIFICACAO.REENVIAR` em formulários, chamados e diplomas (`AUD-04`, `REV-06`); calendário de dias úteis, só do mestre (`N-05`); resumo diário opcional (`N-07`, `REV-08`); textos e remetente em toda a lista da AVI-R02, em português e inglês; endereços por UUID; controle de ritmo com verificação, sem recusa (`REV-12`); chave própria que só abre ou fecha chamados novos (`REV-13`); acessibilidade de `Anexar`, `Retomar`, `SRV-10.1`, `SOL-1.1`, `SOL-2.1` e `SOL-5.4` | sim | não, se a Frente C já estiver no ar | Etapa 1B + **Frente A em produção** | Nenhuma. A Frente C é desejável, e não condição | `J-05`, `J-06`, `J-12`, `J-13`, `J-15`; `E-01`–`E-05`; `C-05`–`C-07`, `C-10`–`C-13`, `C-17`; `K-02`, `K-03`, `K-09`; `T-01`–`T-06`, `T-08`–`T-15`, `T-17`, `T-19`; `G-05`–`G-11` com chamados; `S-03`, `S-04`, `S-07`, `S-13`–`S-15`, `S-17`–`S-19`, `S-22`, `S-23`; `F-01`–`F-04`, `F-07`–`F-10`; `U-01`–`U-06`, `U-11`; **`AT-01`–`AT-03`, `AT-06`, `AT-13`, `AT-14B`, `AT-15`, `AT-16` (mesmo pedido), `AT-18` (`Anexar`), `AT-21`–`AT-24`, `AT-26`**; 1 pedido de teste real ponta a ponta |
| **2B — Pareceres** | "Pedir parecer" (aviso de não-pausa, conversa desmarcada em restrito, cancelamento na transferência a quem daria o parecer, com "Desfazer"), rascunho isolado no parecerista (`AUD-02`), cadastro de pareceristas, tela "Pareceres", resposta direta autorizada e lembrete único | sim | não previsto | Etapa 2 + ao menos 1 parecerista cadastrado | Cadastro de pareceristas na tela | `J-07`, `J-08`, `J-12`; `E-06`–`E-29`; `T-16`; `G-24`; `S-01` (perfil novo); `U-10`, `U-11`; **`AT-03` (parecerista), `AT-17`**; revisão de segurança das permissões; teste com parecerista real |
| **3 — Documentos** | Anexo da equipe protegido por padrão, confirmação ao trocar `Pessoal → Comum`, entrega pelo portal a quem tem cadastro, arquivo interno e anexo modelo nas respostas prontas | sim | a confirmar | Etapa 2 | — | `J-03`; `S-05`, `S-07`, `S-20`, `S-21`; regressão de anexos de todos os formulários; teste da confirmação `Pessoal → Comum` |
| **4 — Prazo nos formulários** | Data prometida, atraso e cobrança nos formulários; textos de prazo lidos da configuração (eliminando `"10 dias úteis"` fixo) | sim | não | Etapa 2 | `D-56` | `T-01`–`T-06`, `T-08`–`T-15`, `T-18` em cada formulário; `K-11`; paridade texto × data |
| **5 — Externos (Google)** | Entrada externa com Google (`hd` exigido só de conta de organização), sessão 120 min para identidade sem cadastro, `criada_em <= 30 min`, revogação em `DOC.LEITURA.USAR`, allowlist das **27+4 ops** `CONTA_INSTITUCIONAL`, Turnstile para todo externo, teto diário geral de anexos de externos, link `validar.iti.gov.br` com três itens conferidos também no servidor (`REV-14`) e `doc_tipo` de requerimento assinado | sim | não | Etapa 3 + ao menos 1 pessoa autorizada a conferir identidade | **Só `D-22`** (plano pago da Cloudflare). `D-15`, `D-16` e `D-21` têm saída se não houver resposta: balcão, procuração só no balcão e nada é apagado (`REV-20`) | `S-01`, `S-02`, `S-06`, `S-08`–`S-10`; `U-09`; **`AT-10` (revogação), `AT-11`, `AT-16` (conta externa), `AT-25`**; roteiro aceito; revisão de segurança separada |
| **6 — Externos (código por e-mail)** | Coluna `prioridade` em `int_tarefas`, OTP em `<input>` único (`one-time-code`), reconstrução de `ace_identidades`, a única reconstrução de tabela do projeto, com todas as chaves que apontarem para ela na hora (8 hoje, mais com `cha_chamados`), ensaiada em D1 real com volta testada; contagem única para endereços `@gmail.com` com pontos ou `+`. **Entrega definitiva** | sim (delicada) | a confirmar | Etapa 5 + **2 semanas sem incidente** (`D-26`) | Cota efetiva Workspace medida | `S-11`, `S-12`; **`AT-04B`, `AT-16` (endereços `@gmail.com`), `AT-18` (código), `AT-20`**; `J-05` feita por externo |
| **7 — Rotina e relatórios** | Lembrete e encerramento por silêncio (se ligado) e relatórios agregados por tipo/assunto (sem números por pessoa) | sim | não | Etapa 4 + 2 meses de dados | `D-09` | `T-07`; 1 semana só em simulação |
| **8 — Hermes / Ariadne / HKE** | Fora deste projeto | — | — | Decisão institucional | Mandato próprio | — |

## Estratégia de migração e reversão (zero interrupção acadêmica)

1. **Etapas 1A a 5:** apenas migrations de expansão (sem reconstrução de `sol_solicitacoes`, preservando integralmente as 14 FKs e os 7 formulários acadêmicos). Cada entrega entra atrás de chave de configuração desligada.
2. **Virada 1B:** exigir chefia em exercício em todo setor; fazer cópia do D1 e contagem por formulário; ligar a chave (todos os abertos entram em "Sem responsável", nada automático); a chefia atribui com prévia (`CHE-9.2`); conferir a soma das filas (`G-27`). Volta: desligar a chave restaura o comportamento anterior, com as atribuições guardadas, **enquanto não houver chamado aberto**.
3. **Depois da etapa 2 (`REV-13`):** desligar a chave da etapa 2 só impede chamados novos. Os abertos continuam visíveis e respondíveis, com prazo e avisos. A chave da 1B não desliga enquanto houver chamado aberto.
4. **Adaptador (Frentes A e C):** o Worker é publicado antes do Apps Script. A volta é publicar a versão anterior do Apps Script. Antes de restaurar o D1, desligar o gatilho.
5. **Etapa 6 (única reconstrução: `ace_identidades`):** exige janela combinada, cópia do D1 verificada, ensaio completo em cópia com recarga ordenada (`DP-25`), `PRAGMA foreign_key_check` = 0 e roteiro de volta testado antes de produção. A lista de chaves é refeita no ensaio.
6. **Etapas 2B, 3 e 4** podem correr em paralelo ou trocar de ordem após a Etapa 2. **A Etapa 7 não segura a entrega definitiva.**
