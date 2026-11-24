# Rodada 103 — H-46/E-4 encerrados por navegador, D1 e Drive

Data: 24/11/2026. Produto fixo `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`. Homologacao/D-040, execucoes remotas pelo responsavel. Esta rodada registra resultados recebidos, sem repetir testes.

## Evidencias

- [Navegador](../../docs/auditorias/banco-p3-20261123/FORMATOS_NAVEGADOR_RESPONSAVEL_OK.json), ja registrado: sete casos OK, guarda original, envios/redirecionamento/JSON, recusas HTML/excesso, tamanhos/hash, tempos, login/logout e ENVIO_DESLIGADO.
- [D1](../../docs/auditorias/banco-p3-20261123/FECHO_FORMATOS_D1_RESPONSAVEL_OK.json): sete casos conferidos apos correcao de UNION para SELECTs separados; cinco documentos NO_DRIVE com plano/hash/tamanho/unicidade, uma emissao/uso/transferencia/conclusao cada e hash conferido; catalogo 5/5, 14 migrations/FK zero, sessoes/perfis zero.
- HTML com nome PDF: documento AGUARDANDO_TRANSFERENCIA sem Drive, zero tentativas/usos/conclusoes, transferencia nunca iniciada. Estado esperado antes da limpeza diaria; recusa ocorreu antes de abrir transferencia. Nao exige outro teste de prazo para fechar H-46/E-4.
- Excesso: zero documentos/bilhetes/emissoes/usos/transferencias/conclusoes, arquivo ausente.
- [Drive](../../docs/auditorias/banco-p3-20261123/DRIVE_FORMATOS_RESPONSAVEL_OK.json): seis arquivos totais, cinco novos mais positivo anterior. Positivos unicos por marca/nome com bytes/assinatura/hash corretos; HTML e excesso ausentes por marca/nome. ENVIO_DIRETO ausente.
- [Fecho agregado](../../docs/auditorias/banco-p3-20261123/FECHO_H46_E4.json) resolve os PENDENTE originais das provas anteriores sem alterar esses JSONs.

## Alcance e proximo passo

H-46 e E-4 ENCERRADOS. Pontos medidos de tamanho: PDFs 1/5/9,9 MiB aceitos e 10,1 MiB recusado; valores exatos conforme manifesto. Tempos registrados sao de uma execucao, sem garantia de latencia ou busca exaustiva do maximo do transporte.

Matriz: 7 H encerrados (um com errata H-52), 5 parciais e 42 pendentes; E-4 encerrado, cinco E pendentes e E-6 condicional nao acionado. Proximo preparar H-42/H-43 juntos, com efeitos sinteticos, plano privado e fecho consolidado; manter envio desligado ate ensaio controlado. Nao repetir formatos/tamanhos ou provas encerradas.

## Validacao desta consolidacao

Correspondencia dos sete casos/tamanhos com navegador anterior e dos cinco positivos/duas recusas com D1/Drive. JSONs validos, contagens H/E recalculadas e historico de contexto preservado. Nenhum teste novo necessario para a alteracao documental; controles locais anteriores permanecem distintos das provas remotas recebidas.

Nenhuma operacao remota pelo auditor, alteracao de codigo executavel/produto/migrations, nova implantacao, merge, parametro ou aceite integral P3.
