# H-04d, H-20 e H-21 encerrados — rodada109

O diagnostico D1 apresentado pelo responsavel confirma a sequencia inicial correta. Retirada a hipotese anterior de que o responsavel teria revogado antes da primeira leitura. A divergencia era da interpretacao do painel e do lookup da conferencia: a chave original com_leitura continha SUCESSO, enquanto a nova leitura apos outro login foi NEGADO em evento que referenciava a chave original.

| Seq | Prova real |
|---:|---|
| 77–79 | Login ALUNO; leitura e escrita sem perfil recusadas. |
| 82 | Administrador concede pes.LEITOR. |
| 83 | PES.PESSOA.ABRIR SUCESSO, perfil LEITOR, MESMA sessao do inicio. |
| 84 | Escrita com leitor NEGADO/PERFIL_SEM_OPERACAO, evento ACE.ACESSO.NEGAR. |
| 85 | Revogacao SUCESSO; sessao original encerrada REVOGACAO no exato instante deste evento. |
| 87–90 | Novo login ALUNO depois da revogacao e leituras/escrita NEGADO, com eventos que referenciam pedidos originais. |
| 92 | Nova sessao encerrada SAIDA. A sessao administrativa tambem consta encerrada SAIDA. |

[Diagnostico recebido](DIAGNOSTICO_PERMISSOES_RESPONSAVEL_OK.json) · [Fecho e criterios](FECHO_H04D_H20_H21.json).

## Criterios originais e alcance

- H-04d: sem perfil nao le/grava; pes.LEITOR permite ler e continua negando escrita. Provas78/79/82/83/84.
- H-20: HTTP403/NEGADO/PERFIL_SEM_OPERACAO no navegador e ACE.ACESSO.NEGAR no D1. Provas78/79/84/88/89/90.
- H-21: revogar encerra sessao; novo login continua NEGADO e gera evento. Provas85/87/88/90 e estado das sessoes.

A receita auxiliar previa outros UUIDs para cookie antigo e novo login. A execucao real comprovou o criterio H21 em novo login de verdade, com recusas referenciadas a execucoes anteriores. Reaproveitar essas provas nao muda o criterio original nem reescreve o retorno do fecho estrito como OK. Nao ha prova adicional de navegacao401 com cookie antigo e isso nao e contado; tampouco fecha replay apos logout(H10), outros casos L2, C12 ou H43.

Estado final: zero perfis e sessoes ativas no teste, alvos de escrita inexistentes, admissao vinculada preservada, tres perfis administrativos intactos, catalogo5/5,14 migrations,FKzero. Nenhum segredo lido. A subpasta de retomada foi apenas preparada e parou antes de liberar base/painel; suas operacoes planejadas nao devem ser executadas agora. Preservar arquivos privados e evidencias.

## Correcao do historico e proximo passo

O auditor pediu uma retomada que o diagnostico demonstrou desnecessaria para estes tres criterios. Os paineis/retornos anteriores INTERROMPIDO e DIVERGENTE continuam no historico, contextualizados pela cronologia completa. Encerramento por analise das evidencias reais do responsavel, nao por nova bateria ou pelo resultado local.

Matriz:11 H encerrados(10 ENCERRADO +1 ENCERRADO_COM_ERRATA),5 parciais,38 pendentes; E4 encerrado,cinco E pendentes,E6 condicional. L2 ainda tem outros criterios. H43 continua aguardando rotina diaria independente; apenas leitura posterior, sem repetir carga/envio/Apps Script/Drive.

Nenhuma nova operacao remota do auditor, mudanca de produto/migration, merge ou deploy. Proximo trabalho sao os demais criterios L2, em bloco definido a partir das lacunas; nao executar novamente esta receita.
