# Rodada 095 — D1 do envio OK; marca e bytes Drive preparados

Data: 23/11/2026. Produto fixo `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`.

Responsavel enviou conferencia D1 OK: um documento NO_DRIVE, hash/tamanho/titular corretos, uma transferencia/tentativa e conclusao, duas apresentacoes (uma abriu transferencia e outra viu concluido), uma mudanca para NO_DRIVE, admissao consumida sem perfis e zero sessoes ativas, catalogo 5/5, 14 migrations e FK zero. Nenhum segredo lido e nenhum envio repetido na conferencia. Imagem de RECEBIDOS mostra o PDF correspondente de 709 bytes, sem duplicata visivel. Dados operacionais privados omitidos do Git.

Ao cotejar os criterios originais H-51/H-52, falta comprovar diretamente a marca gradipDocumento e a unicidade por essa marca no Drive. Preparada funcao manual somente de leitura no Apps Script: lista marca e nome, compara o mesmo ID e calcula hash dos bytes guardados; exige ENVIO_DIRETO ausente e alvo homologacao. PowerShell preenche o UUID a partir do plano privado e exige fecho D1 OK. Nao implantar, nao altera Codigo/Nucleo.

Tambem registrada errata documental nao bloqueante: H-52 do roteiro diz incrementar tentativas; o codigo original conta transferencias abertas e conserva 1 na reapresentacao ja concluida. Dois eventos de uso e uma transferencia sao o comportamento real esperado, corroborado pelos ensaios e D1. Nenhuma alteracao do produto ou migration.

Validacao: 18/18 controles locais com Drive/PropertiesService simulados e SHA-256 real sobre o PDF conhecido. PowerShell inspecionado, nao executado no Linux. Nenhuma operacao remota pelo auditor.

Proximo: responsavel executar diagnosticarArquivoGmailP3 no projeto institucional de homologacao e enviar JSON; manter ENVIO_DIRETO ausente. H-51/H-52 completos aguardam marca/bytes do Drive. H-53 a H-56, revogacao da admissao, demais H/E e aceite integral do P3 pendentes.

Roteiro: [Conferencia final no Drive](../../docs/auditorias/banco-p3-20261123/CONFERIR_DRIVE_GMAIL_PROXIMO_PASSO.md).
