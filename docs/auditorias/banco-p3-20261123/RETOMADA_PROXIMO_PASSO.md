# H-42/H-43 — Recuperacao e abandono em uma bateria

**Atualizacao rodada 105: H-42 encerrado; H-43 passou recusa e ausencia de arquivo, aguardando apenas rotina diaria. Nao repetir carga, ensaio ou Drive. Usar somente a leitura D1 da secao 5 depois da rotina. [Fecho parcial](FECHO_H42_H43_PARCIAL.json). Preparos abaixo sao referencia historica.**

Rodada 104, 24/11/2026. Produto fixo `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`. Homologacao/D-040: o responsavel aplica a carga e executa o Apps Script. Nenhum deploy, migration, parametro, relogio remoto ou gatilho e alterado. ENVIO_DIRETO permanece ausente durante todo o bloco.

## Alcance e desenho

O login/emissao por sessao/transporte do Web App ja foram comprovados nos H-51 a H-56 e H-46/E-4. Este bloco testa os pontos de interrupcao no servidor, com Nucleo/fachada/Worker originais, Google real e a conta institucional de execucao. A perda da resposta da criacao Drive e injetada de modo deterministico no editor, em vez de depender de fechar a aba no milissegundo certo; o protocolo de reserva, exclusao, retomada e conclusao e o original. Nao e prova de um gesto de UI literal e nao reconta as provas de OAuth ou de transporte ja aprovadas.

O preparo gera duas capacidades **sinteticas de teste**, especificas de dois novos documentos e de um PNG ficticio de 79 bytes. Nao captura bilhetes de usuarios nem pede token/chave OAuth. Plano/codigo gerados contem essas capacidades temporarias e ficam somente no preparo privado e no editor institucional; nunca enviar esse codigo ou plano ao chat/Git. SQL e banco guardam somente SHA-256 dos bilhetes. A carga e registrada como AUD.MANUTENCAO.REGISTRAR, sem fingir DOC.BILHETE.EMITIR por sessao. Cada bilhete vence em dez minutos reais a partir da carga; nunca reaplicar para renovar prazo.

| Caso | Interrupcao controlada | Prova esperada |
|---|---|---|
| H-42 | Criacao real no Drive termina; wrapper descarta a resposta antes de Nucleo conseguir concluir no Worker | Segunda chamada imediata TRANSFERENCIA_EM_CURSO; depois da reserva real de 120 s, retomada conclui com o mesmo arquivo, nenhuma nova criacao; repeticao ja_concluido |
| H-43 | USAR real abre transferencia; wrapper descarta a resposta antes de acesso ao Drive | Transferencia iniciada, nenhum arquivo/conclusao; depois do prazo, BILHETE_VENCIDO; rotina diaria marca FALHA_TRANSFERENCIA e registra TRANSFERENCIA_NAO_CONCLUIDA |

Criacao esperada no Google: **um unico PNG novo**, o recuperado H-42. Documentos/bilhetes D1: dois. Pessoa ficticia ja admitida e arquivos anteriores preservados; nenhum perfil ou admissao novo.

## 1. Preparo e carga sem correr o prazo durante a configuracao

Copiar de commit fixo fixture_retomada_p3.mjs, semear_retomada_p3.mjs, preparar_retomada_p3.mjs, retomada_p3.ps1, EnsaioRetomadaP3.js, ConferirRetomadaP3.js, conferir_preflight.mjs e FONTES_ADMISSAO.json para o preparo privado existente.

Executar retomada_p3.ps1 sem flags. O preparo exige conferencia-formatos-gmail.json OK, pessoa/planos anteriores correspondentes, IDs distintos e pacote fora de Git. Cria retomada-plano.json uma unica vez, preservando se existir. Nao le segredos OAuth ou Google; copia codigo privado do ensaio.

No mesmo Apps Script institucional de homologacao, com ENVIO_DIRETO ausente, criar arquivo **Script EnsaioRetomadaP3**, colar e salvar. **Ainda nao executar.** Voltar ao PowerShell e pressionar Enter no ponto de espera. Isso apenas coordena a prontidao do editor; o teste/carga ja foram autorizados pelo responsavel.

O comando confere fontes/codigo fixo, conta institucional, D1/UUID, 14 migrations/catalogo/checksums/FK, publicaçao/diagnostico anteriores; salva bookmark/backup privado e hash do backup, reconfirma alvo/estado, aplica somente os dois documentos/bilhetes e auditoria. Nao modifica registros anteriores. Confirma carga, remove SQL privado e exige pelo menos sete minutos ainda disponiveis para iniciar a funcao. Resposta perdida ou carga parcial nao gera outro plano nem reaplica: preservar arquivos e enviar resumo.

Somente se semeadura_retomada_p3 OK, executar **agora diagnosticarRetomadaP3** pelo editor. O prazo de dez minutos comeca na carga, por isso o editor fica pronto antes dela. Nao executar -Aplicar de novo depois; esse modo e apenas uma alternativa explicita de carga/retomada do mesmo plano.

## 2. Primeira execucao, cerca de dois minutos

A funcao confere alvo institucional e ENVIO_DIRETO ausente, toma a trava do script e salva um pequeno ponto de parada proprio em Script Properties (GRADIP_H42_H43_<UUID>, sem token/capacidade no valor). Nao cria gatilhos nem altera as propriedades de configuracao.

H-42: Nucleo abre a transferencia, fachada original cria o PNG no Drive e wrapper descarta sua resposta. Nova chamada imediata confirma exclusao. H-43: USAR abre outra transferencia, wrapper interrompe antes de qualquer criacao. A funcao aguarda a reserva real do H-42 em pequenos intervalos, retoma o mesmo arquivo, conclui e verifica ja_concluido em uma nova apresentacao. A reserva declarada pelo Worker precisa ser exatamente 120 s; configuracao diferente interrompe sem trocar parametros.

JSON final esperado: H42 OK, retomada_mesmo_arquivo true, novas_criacoes_na_retomada 0, repeticao_ja_concluido true, H43 TRANSFERENCIA_INICIADA_SEM_CONCLUSAO e verificar_prazo_apos (UTC). O log intermediario AGUARDANDO_RESERVA_REAL e so progresso.

Se interromper, preservar plano/estado e enviar somente JSON; nao reiniciar, apagar o ponto de parada ou gerar outros bilhetes. Falha real de Google/rede nao e tratada como a falha controlada do ensaio.

## 3. Mesma funcao depois do prazo, sem novo preparo

Esperar ate verificar_prazo_apos, onze minutos desde o inicio da primeira execucao. Pode realizar outras tarefas durante o intervalo. Executar **diagnosticarRetomadaP3 de novo**, pelo mesmo editor.

Antes do horario, retorna o resumo salvo sem chamar Worker. Depois, apresenta apenas H-43 e exige BILHETE_VENCIDO. Uma resposta inesperada de bilhete ainda valido interrompe antes de acesso ao Drive; nunca recupera automaticamente o caso que deve ficar abandonado. Com a recusa confirmada, salva RECUSA_PRAZO_OK e execucoes adicionais devolvem a prova ja salva, sem novos usos.

JSON esperado: retomada_p3 H42_OK_H43_RECUSA_OK; H42 OK; H43 RECUSA_PRAZO_OK_ROTINA_DIARIA_PENDENTE. Esse JSON inclui tambem as provas da primeira execucao; nao e necessario enviar cada log intermediario.

## 4. Fecho D1/Drive pelo mesmo preparo

Executar retomada_p3.ps1 **-Conferir**. Esse modo faz somente leituras: guardas de conta/alvo/fontes/14 migrations e dois SELECTs pequenos separados, sem UNION. Nao exporta, carrega, gera capacidades nem acessa Google.

H-42 exige duas tentativas de transferencia, quatro apresentacoes (uma exclusao, duas aberturas e uma repeticao concluida), uma conclusao/hash e uma mudanca NO_DRIVE. H-43 exige uma tentativa, nenhuma conclusao, uma recusa vencida e ausencia de Drive. Pode devolver AGUARDANDO_ROTINA_DIARIA antes do cron ou OK depois de FALHA_TRANSFERENCIA e divergencia ligada a reconciliacao da rotina. Divergencia para o fluxo, sem aprovar parcialmente um erro.

Com H42 OK e H43 em estado esperado, copia a leitura Drive. Criar **Script ConferirRetomadaP3**, colar/salvar e executar **conferirRetomadaDriveP3** no editor, sem implantar. Confere unicidade por marca/nome, bytes/assinatura/hash do H-42 e nenhum arquivo H-43. Nao rele os arquivos dos ensaios ja encerrados.

Enviar juntos tres JSONs: ultimo diagnosticarRetomadaP3 (com a recusa vencida), PowerShell -Conferir e conferirRetomadaDriveP3. A carga OK nao precisa ser enviada separadamente se o fluxo chegou ao fecho; em erro, enviar o resumo que interrompeu.

## 5. Rotina diaria em paralelo

H-42 pode ser encerrado com suas provas completas. H-43 depende da rotina diaria original; nao antecipar, disparar por atalho ou alterar datas para passar. Enquanto isso, preparar os proximos lotes. Depois de uma rotina posterior ao vencimento, repetir **so D1**, sem Apps Script/Drive/envio:

```powershell
& {
  $p = Join-Path $env:LOCALAPPDATA 'GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c'
  node --no-warnings (Join-Path $p 'semear_retomada_p3.mjs') $p (Join-Path $env:LOCALAPPDATA 'GRADIP\P2-homologacao') --conferir
}
```

Reutilizar o fecho Drive se nenhuma alteracao exigir repeti-lo. H-43 so fecha com estado, alteracao auditada e divergencia TRANSFERENCIA_NAO_CONCLUIDA concordantes. Capacidade sintetica vencida nao autoriza novas chamadas; plano/backup privados preservados como prova. O ponto de parada de Script Properties e os arquivos auxiliares podem ser removidos depois do fecho, sem apagar os dados/evidencias de negocio.

## Validacao e limites

42 controles locais: 19 carga/backup/retomada/guardas; 10 fluxo editor e controles de Drive com Nucleo/Codigo originais e servicos/tempo simulados; 8 preparo privado; 5 fecho somente leitura. Integrado API/Nucleo/rotinas originais, SQLite real/Google simulado, exclusao, perda apos criacao, mesmo arquivo, repeticao e abandono; 46 adulteracoes de campos recusadas, SELECT sem escrita e FK zero. Relogio do banco so controlado na fixture local; nenhum relogio remoto modificado.

PowerShell inspecionado, nao executado no Linux. Nenhuma operacao remota pelo auditor. H-42/H-43 reais e aceite integral P3 continuam pendentes ate resultados do responsavel; nao alterar as aprovacoes H-46/E-4 e H-51 a H-56.
