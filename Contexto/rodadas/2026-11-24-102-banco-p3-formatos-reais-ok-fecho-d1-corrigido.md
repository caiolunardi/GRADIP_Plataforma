# Rodada 102 — Bateria real OK; consulta D1 corrigida

Data: 24/11/2026. Produto fixo 5c8376cb7e91fdb9c7008b9771c09eafba9c30a4. Homologacao/D-040. Responsavel executou os sete casos e apresentou JSON final apos desligamento. A leitura do fecho parou em WRANGLER_FALHOU_FECHO, apos guardas/conta/catalogo/FK; nenhum codigo Drive foi copiado.

## Prova real recebida

Todos os casos OK: PNG, JPEG, HTML com nome PDF recusado FORMATO_NAO_ACEITO, PDFs 1/5/9,9 MiB aceitos, excesso 10,1 MiB recusado na guarda original da pagina e no Web App ARQUIVO_GRANDE_DEMAIS. Sete tamanhos/hash coincidem com manifesto publico. Login MANUAL, identidade Google validada pelo Worker, sessao encerrada e fechamento ENVIO_DESLIGADO HTTP 200. Resumo recebido antes do desligamento tambem foi informado; o JSON final conserva os resultados dos casos.

Tempos observados de transporte por caso (uma execucao, nao benchmark): PNG 5.436 ms; JPEG 5.455; HTML 1.129; PDF 1 MiB 7.853; 5 MiB 33.187; 9,9 MiB 25.984; excesso 4.715. Nenhum bilhete emitido para excesso. [JSON final do navegador](../../docs/auditorias/banco-p3-20261123/FORMATOS_NAVEGADOR_RESPONSAVEL_OK.json).

H-46/E-4 permanecem parciais: faltam fechos D1/Drive. Nao reenviar arquivos, gerar planos, fazer login ou reabrir ENVIO_DIRETO para obter essas provas.

## Erro no roteiro de conferencia e correcao

A consulta da rodada 101 juntava sete SELECTs por UNION ALL. O [limite oficial D1](https://developers.cloudflare.com/d1/platform/limits/) admite cinco termos por consulta composta (verificado em 24/11/2026). SQLite local usa limite diferente; o ensaio anterior nao reproduzia essa restricao. O SQL anterior e incompativel com D1. O stderr privado da execucao original nao foi solicitado nem recebido; o resumo remoto e preservado sem inventar sua mensagem interna.

Reproducao com SQLite real configurado SQLITE_LIMIT_COMPOUND_SELECT = 5: a consulta antiga falha too many terms in compound SELECT; as sete novas consultas executam sem escrita no mesmo esquema. [Reproducao](../../docs/auditorias/banco-p3-20261123/REPRODUCAO_LIMITE_D1_FORMATOS.json), script Python repetivel apos o ensaio integrado Node.

Helper agora fornece sete SELECTs separados; runner os executa automaticamente pelo mesmo comando e agrega os sete resultados sem relaxar nenhum campo esperado. Cada SELECT ate 4.014 bytes, sem UNION. Parada por caso em erro, sem continuar ou aprovar linhas incompletas. Acrescentada classificacao segura de erro de limite/processo, sem imprimir stdout/stderr, SQL ou IDs privados.

23/23 controles do runner: mesmos alvos/fontes/14 migrations/catalogo/FK e somente leitura, sete consultas sem UNION, falha no quarto caso para sequencia, erros classificados sem texto privado. Ensaio API/Nucleo/Codigo originais/SQLite real novamente OK para sete casos e 140 adulteracoes de campos recusadas; Google simulado. Preparo/navegador/Drive nao mudaram e suas provas locais anteriores foram reutilizadas. PowerShell somente com texto de orientacao atualizado; nao executado no Linux.

## Retomada unica

Atualizar somente formatos_p3.mjs, conferir_formatos_gmail_p3.mjs e formatos_gmail_p3.ps1 no preparo privado; executar exclusivamente -Conferir com ENVIO_DIRETO ausente. Com D1 OK, leitura Drive ja preparada sera copiada; executar diagnosticarFormatosGmailP3 no editor institucional, sem implantar. Enviar somente os dois novos JSONs. Navegador ja registrado.

Matriz sem novas aprovacoes integrais: 6 H encerrados, 6 parciais, 42 pendentes; E inalterados. H-51 a H-56 permanecem encerrados. Nenhuma operacao remota pelo auditor, alteracao no produto/migrations, deploy/merge ou mudanca de parametros.
