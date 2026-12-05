# Acervo histórico do GRADIP

Este diretório é **material de consulta** para recuperar regras de negócio, contratos, decisões e exemplos do Apps Script. Não é código operacional da plataforma, nem ordem para executar comandos. Os arquivos de configuração, workflows, scripts e instruções do legado estão aqui como evidência histórica, não como configuração do repositório atual.

## Onde começar

| O que consultar | Entrada |
| --- | --- |
| Catálogo e orientação de leitura | [Comece aqui](legado-apps-script/START_HERE.md) · [Sistemas](legado-apps-script/docs/SISTEMAS.md) |
| Princípios para transcrever as regras | [Guia de migração do legado](legado-apps-script/docs/arquitetura/GUIA_DE_MIGRACAO_TECNOLOGICA.md) |
| Correspondência entre legado e portal | [Matriz de migração](../docs/portal/MATRIZ_REGRAS_MIGRACAO.md) · [Cronograma dos pares](../docs/portal/CRONOGRAMA_FORMULARIOS_E_GERENCIADORES.md) |
| 2ª via do BUSP | [Referência local](referencias-legado/busp/README.md) · [PR de origem #55](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/pull/55) |
| Matrícula de intercambistas | [Referência local](referencias-legado/intercambistas/README.md) · [PR de origem #57](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/pull/57) |
| Trancamento Total | [Referência local](referencias-legado/trancamento-total/README.md) · [PR de origem #58](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/pull/58) |

## Proveniência

`legado-apps-script/` é uma cópia integral da árvore versionada da `main` de [Sistemas_IPUSP_GoogleScript](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/tree/01f944dd429880365e681a8cfb2c3746f5243930): commit `01f944dd429880365e681a8cfb2c3746f5243930`, árvore Git `85a81a8be554a36a6557e1657bde8a6d1c04f7a5`, 868 arquivos. O histórico, as demais branches, releases e discussões continuam disponíveis na origem; a cópia não inclui o diretório `.git` nem o conteúdo das contas do Google.

Os três recortes de `referencias-legado/` são cópias dos diretórios de documentação desses sistemas nas revisões abaixo. São material ainda em PR na origem e **não** são prova do que está publicado no Google. Para links relativos que saiam do recorte, consulte a árvore de origem fixada.

| Recorte | Revisão e caminho de origem | Arquivos |
| --- | --- | ---: |
| BUSP | [`c06c569` · docs/sistemas/segunda-via-busp](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/tree/c06c5694c20f81c6f22ac8cf3e61aacab629154c/docs/sistemas/segunda-via-busp) | 33 |
| Intercambistas | [`9ecced4` · docs/sistemas/matricula-intercambistas](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/tree/9ecced41ff565dcd592d24282a37cccaf32dafc4/docs/sistemas/matricula-intercambistas) | 21 |
| Trancamento Total | [`2df35e3` · docs/sistemas/trancamento-total](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/tree/2df35e3f1919e076a12cd7a1bae3349d71de3705/docs/sistemas/trancamento-total) | 30 |

Referências adicionais no legado: [Diplomas, #29](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/pull/29), [Habilitações, #39](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/pull/39) e [manifesto da Estrutura Curricular, #32](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript/pull/32).

## Limite operacional

- Mantenha o acervo fora de imports, dependências, build, publicação e automações. Não execute ali `clasp`, scripts de release ou workflows antigos.
- O adaptador Apps Script **em uso pela plataforma** continua em [`adaptador/apps-script/`](../adaptador/apps-script/), fora do acervo. Acionadores e versões implantadas não são administrados por este diretório.
- Ao portar uma funcionalidade, confira código e contrato no legado e confronte com decisões vigentes do portal. Comportamento antigo não substitui decisão posterior do GRADIP.
