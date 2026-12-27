# CHAMADOS-REV-02. Matriz das correções

Data: 27/12/2026. Para conferência independente pelo Dot.
Base: parecer `CHAMADOS-REV-02`, aceito pelo responsável em 25/12/2026, às 20h48, com a opção A, as seis recomendações e duas ressalvas.

**Situação de todas as linhas:** corrigido no texto ou na maquete. Nada foi implementado. "ARQ" é a [arquitetura](CHAMADOS-ARQ-01_ARQUITETURA_DEFINITIVA_REVISADA.md). "CRO" é o [cronograma](CHAMADOS-AUD-01_CRONOGRAMA_DEFINITIVO.md). Os casos `M-` estão no [relatório de testes](CHAMADOS-REV-02_TESTES_MAQUETE.md), e os `AT-` serão feitos na etapa indicada.

## 1. Os 20 achados

### Altos

| Achado | O que mudou | Onde | Como se confere |
| --- | --- | --- | --- |
| REV-01. Limpeza só por idade | Só se apaga a marca `ENVIADA` que o banco confirma, com o mesmo identificador e mais de 35 dias. Marca em curso, incerta ou desconhecida nunca se apaga. Sem espaço, nenhuma tarefa é pega. Falha na segunda marca informa sucesso, o que corrige o envio triplo. O alerta de 70% saiu | ARQ 7.3 (AVI-R07), 15.1 item 1; CRO Frente A | `AT-14A` na Frente A |
| REV-02. Cancelamento de aviso no ponto errado | O aviso é cancelado na mesma gravação da transferência, com `cancelarTarefas`. A segunda conferência fica no lote que reserva. `reservadas()` não cancela nada | ARQ 7.3 (AVI-R11), 13.3 | `AT-14B` na 1B |
| REV-03. Alias como condição da Frente A | O remetente saiu da Frente A e virou a Frente C, que não trava a etapa 2. Rota A é a de hoje. Rota B usa `noReply`. Alias só se a USP autorizar | ARQ 7.3 (AVI-R01), 15.1 item 2, 18, N-06; CRO Frentes A e C | `AT-05A` na A e na C, `AT-05B` na C, `AT-05C` opcional |
| REV-04. Núcleo `cha_*` incompleto | Entraram `cha_eventos`, `cha_pastas` e as reações a tarefa concluída e a cadastro incorporado. `doc.mjs` passou para "Adaptar". A tabela quebrada foi refeita | ARQ 8.3, 13.2, 16.1, 16.2, 18; CRO etapa 2 | `AT-26` na etapa 2 |

### Médios

| Achado | O que mudou | Onde | Como se confere |
| --- | --- | --- | --- |
| REV-05. Texto perdido e resposta retida misturada | Texto, arquivo, natureza, aviso e ação retida ficam juntos, por pedido, aba e pessoa. Todo preenchimento passa pela mesma gravação. "Descartar" apaga o que está guardado | Maquete; ARQ 10.2 | `M-01` a `M-11`; `AT-03` e `U-11` no produto |
| REV-06. "Tentar de novo" sem diplomas | `ATE.NOTIFICACAO.REENVIAR` alcança formulários, chamados e diplomas, cada um pela sua ligação | ARQ 13.3, 13.4, 15.1 | `AT-06` |
| REV-07. Vazamento em intercambistas | O alcance vale também na subconsulta de disciplinas e nos totais das abas | ARQ 13.3 | `AT-19`, que confere itens e não só contagens |
| REV-08. Resumo diário cedo demais | Foi para a etapa 2, com operação e teste próprios. Continua desligado de início | ARQ 7.3, 12.2, 13.4, N-07; CRO etapa 2 | `AT-22` |
| REV-09. Testes fora da etapa | `AT-04`, `AT-05` e `AT-14` foram divididos. `AT-12`, `AT-16`, `AT-18` e `AT-21` entraram nas etapas que faltavam | ARQ 17.13, 18.2; CRO | Cruzamento por programa: as três listas dizem o mesmo, em todas as etapas |
| REV-10. Travas sem nome | Trava de usuário para o ciclo, trava de script para o arquivo, e a de script, por pouco tempo, para a pasta. Os arquivos continuam entrando um por vez | ARQ 15.1 item 3 | `AT-04A` na Frente A |
| REV-11. Peculiaridade do setor | Saiu do texto e da tela. O calendário é um só, e a chefia só consulta | Maquete `CHE-8.3`; ARQ 2.2, 12.1, 12.2, N-05 | `M-19`; `AT-15` |
| REV-12. Limites contra a D-51 | Passar de 10 envios por hora ou de 200 MB por dia pede uma verificação e não recusa | ARQ 5.3 (CMP-R08 e CMP-R09), 14.2, 19.3; CRO etapa 2 | `AT-23` |
| REV-13. Volta atrás depois da etapa 2 | Desligar só impede chamado novo. Os abertos continuam visíveis e respondíveis, e a chave da 1B não desliga com chamado aberto | ARQ 18.4, P-07, G-28; CRO, volta atrás | `AT-24` |
| REV-14. Conferência gov.br já marcada | Os itens nascem desmarcados, só aparecem no gov.br e liberam o registro quando os três estão marcados. O servidor recusa conferência incompleta | Maquete `SRV-11.2`; ARQ 9.5, 13.4 | `M-16`, `M-17`; `AT-25` |

### Baixos

| Achado | O que mudou | Onde | Como se confere |
| --- | --- | --- | --- |
| REV-15. Transferir a quem daria o parecer | O parecer fica `CANCELADO` e a espera termina, seja quem for que transfira. "Desfazer" devolve os dois | Maquete; ARQ 4.4, 4.5, TRA-R06, TRA-R07 | `M-14`, `M-15`; `AT-17` |
| REV-16. Telas e capturas | Saíram os códigos internos e a frase sobre etapas. A mensagem nova aparece na `SRV-10.1`. Ctrl+Enter funciona no computador | Maquete e 7 capturas; ARQ 10.2, 10.3 | `M-12`, `M-13`, `M-18`, `M-20` |
| REV-17. Lista do AUD-20 | Entraram os arquivos que faltavam, com os caminhos conferidos no código | ARQ 7.3 (AVI-R02) | Leitura do código em `af0fcd6` |
| REV-18. Exclusividade do Financeiro | Regra nova, conferida nos dois sentidos, em quem grava chefia e em quem dá acesso | ARQ 2.5 (CAR-R11), 13.4 | `AT-08` |
| REV-19. Sessão externa | "Externo" é a identidade sem cadastro. Conta `@gmail.com` entra sem `hd`; conta de organização continua exigindo | ARQ 9.3 | `AT-11` |
| REV-20. Divergências entre documentos | Na etapa 5, só a D-22 trava. O link do relatório foi corrigido. O `AT-20` conta as chaves na hora do ensaio | ARQ 9.4, 17.13, 19; CRO etapas 5 e 6; relatório | Conferência de links e referências por programa |

## 2. As duas ressalvas do responsável

**O noreply não impede a Frente A nem compromete os contratos de e-mail.**

- O remetente tem frente, PR e publicação próprios. O motivo é técnico: a opção `noReply` pede uma permissão a mais da conta, e o gatilho só volta a rodar depois que ela é dada.
- **Envio:** a chamada de hoje não muda e continua sendo o padrão.
- **Identificação:** a proteção contra repetição usa o número da mensagem no portal, e não o do Gmail. Vale igual nas duas rotas.
- **Resposta:** mensagem com endereço de resposta sai sempre pela rota de hoje.
- Se a rota noreply não se provar, a etapa 2 começa com o remetente atual.

**Os limites protegem sem impedir pedido legítimo.**

- Não há teto de mensagens, arquivos ou volume por chamado.
- Ao passar do ritmo, a pessoa faz a verificação e envia na hora, com o texto e os arquivos preservados. Se a verificação estiver fora do ar, espera no máximo dez minutos.
- Os números são ajustáveis pelo uso medido.

## 3. As seis decisões aceitas

| Nº | Decisão | Onde ficou |
| --- | --- | --- |
| 1 | `noReply` do Apps Script; alias só se a USP autorizar | ARQ AVI-R01, 15.1, N-06 |
| 2 | Resumo diário na etapa 2 | ARQ N-07; CRO etapa 2 |
| 3 | Peculiaridade local fora da primeira entrega | ARQ N-05, 12.2 |
| 4 | Limites pedem verificação, sem recusar | ARQ CMP-R09, D-51 |
| 5 | CPF fora do e-mail do BUSP, antes, em PR próprio, com o endereço de resposta | ARQ 15.1 Frente B, N-02; CRO Frente B |
| 6 | D-58 e N-01 a N-07 confirmadas, com as mudanças acima | ARQ 19.1 |

## 4. Escolhas feitas na correção, para conferir

O parecer deixava estas em aberto. Nenhuma muda a arquitetura aprovada.

1. **Frente C separada.** O parecer pedia só tirar o alias da Frente A.
2. **"Usar na resposta" e "Respostas prontas" entram depois do texto já escrito**, em vez de substituí-lo.
3. **Os arquivos continuam entrando um por vez no adaptador.** Separar a trava do e-mail resolve o conflito relatado, e o envio em paralelo traria de volta o risco de pasta duplicada.
4. **Aviso "envio parado há mais de 30 minutos" na Central, a partir da 1B.** Hoje não há tela que mostre a fila parada.
5. **Calendário do mestre sem captura própria.** É a tabela da `CHE-8.3` com os campos para incluir e retirar.
6. **Quatro defeitos de tela achados nos testes**, além dos 20, corrigidos junto: seção 3 do relatório de testes.

## 5. Conferências feitas

- Cada teste `AT-` está na mesma etapa na ARQ 17.13, na ARQ 18.2 e no cronograma.
- Seções, regras, testes, decisões, telas, tabelas e links internos conferidos por programa, sem referência perdida.
- As 316 imagens citadas nos dois índices existem. São 14 refeitas e 302 iguais às do pacote anterior, byte a byte.
- Os arquivos originais recebidos não foram alterados. `SHA256SUMS.txt` traz as somas do pacote e as dos originais, conferidas no fim.
- As somas valem para o conteúdo do ZIP. A pasta do projeto acrescenta uma etiqueta de origem a cada PNG solto, e a soma dele muda. A imagem é a mesma: os dados das 326 imagens foram comparados.
- Não houve código, commit, push, PR, merge, deploy ou atualização do Apps Script.

## 6. O que continua aberto

- **Implementação e teste real de tudo**, em especial D1 com 100 itens, envio pelo Google, travas do Apps Script e uso por servidores.
- **`noreply@usp.br` pelo portal** não está provado. O que há é um bom sinal, de formulários antigos do Serviço.
- **BUSP:** o endereço de resposta recusado para aluno com e-mail fora da USP foi achado por leitura do código. Falta conferir em uso.
- **Decisões de etapas futuras:** D-27, que ajuda a dimensionar a 1A; D-56, na 4; D-22, na 5; D-09, na 7.
- **O parecer original da AUD-01** (`CHAMADOS-AUD-01_PARECER_INDEPENDENTE.md`) não estava na pasta nem no pacote.
