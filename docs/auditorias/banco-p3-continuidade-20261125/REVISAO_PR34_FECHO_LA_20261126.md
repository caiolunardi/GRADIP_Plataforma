# Revisão PR34 — LA, gates e saldo integral

26/11/2026, America/Sao_Paulo. Revisor: ChatGPT. Revisão documental das provas publicadas pelo Grokbot; sem acesso independente ao D1, Google ou ambientes Windows/Docker do executor. Não houve nova execução do produto, operação D1/Google, merge, deploy ou restauração pelo revisor.

## Parecer

**H-23, H-24 e H-04e encerrados**, no alcance da API/D1 com identidades e sessões sintéticas próprias, com equivalência expressamente aceita nesta revisão. **H-12 parcial**, até existir prova de novo login Google real correlacionado à identidade e ao seu bloqueio.

O retorno original do lote permanece **CONFERIDA / FAIL / exit 2**, com único motivo `H-12:PARCIAL`; não foi convertido em PASS. O gate Windows nativo e o segundo gate Docker são aceitos como **53/53 locais**. A primeira tentativa Docker continua FAIL preservado.

Saldo integral vigente: **28 itens não condicionais abertos**, sendo 23 H (22 pendentes +1 parcial) e cinco E (quatro pendentes +1 parcial). Cinco pertencem ao B5 e 23 estão fora dele. P3 integral e passagem a P4 permanecem pendentes. O saldo31 do pacote do executor é o corte anterior à revisão, preservado como histórico.

## Referências fixadas e verificações

| Referência | Uso |
|---|---|
| PR34 `69298a2498d9411f5d529124b1ccb2154519950c` | Pacote de evidências revisto |
| PR33 `55c9deec094d7aa20981cd99b324e7b49a68de3d` | Base efetiva e executor LA preparado |
| `89b0c7d3f0076147b69c913ca59cdee4fcc597d5` | Correção isolada do runner Docker |
| Original `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4` | Critérios e produto de referência |
| Runtime relatado `06949b7beeba4d1d2211ad755722e541b3b74e52` | Candidato já publicado em homologação; reconfirmação relatada pelo executor |

Foram lidos os 15 arquivos alterados: 14 do pacote e o runner. Os 13 arquivos relacionados no manifesto conferem em bytes UTF-8 e SHA-256. Os dois JUnit são XML válidos, contêm os mesmos 53 nomes únicos e não têm falhas, erros ou casos pulados. Os contadores dos logs e JSON de gate concordam. Detalhes em [validação do pacote](VALIDACAO_PACOTE_PR34_20261126.json).

A ancestralidade confirma PR33 → correção do runner → pacote. O commit da correção altera somente `laboratorio/p3-externo/testes/Rodar-Testes.ps1`; o diff integral acrescenta o pacote e essa correção. O executor LA, CLI, núcleo e produto não foram alterados pelo PR34.

Os hashes publicados dos originais privados são referências fornecidas pelo executor. O revisor verificou os arquivos publicados e sua coerência, sem reconstruir ou acessar os originais privados nem conferir diretamente o serviço remoto.

## Gates e correção CRLF

Windows nativo: 53/53, exit0, Node24.18.0, duração Node109992,1258ms. Docker tentativa2: 53/53, exit0, Node24.11.1, duração Node197638,983131ms. A referência Linux da preparação usou Node24.22.3; as versões distintas ficam registradas.

O runner passa a normalizar o here-string para LF e a passar o script entre aspas para `/bin/sh -c`. Isso corrige o erro imediato `set: Illegal option -` causado pelo CRLF. A correção é aceita no laboratório, sustentada pela segunda rodada Docker; não muda o produto nem os casos para obter PASS. A tentativa1 e seu exit2 permanecem publicados como falha.

Imagem relatada: `gradip-p3-lab-ad812324:1`, ID `sha256:150469166870143eb211f7092f3ee105278f2cbb8b766363c8c8b93aca9e23af`. O executor registra rede desativada, raiz/produto/lab somente leitura, tmpfs e saída específica, sem credenciais ou socket Docker. **`base_digest:null` continua uma limitação**, sem inferir digest a partir do rótulo Ubuntu. O PASS desse gate não comprova OAuth, quotas ou cron remoto.

## Aceites por critério

| Critério | Prova conferida no pacote | Decisão e alcance |
|---|---|---|
| H-23 | Leitura dentro da unidade200; fora403 `FORA_DO_ESCOPO`; conferência de evento pelo executor e preservação externa | ENCERRADO para a guarda de escopo na API hospedada, com identidade/sessão sintéticas |
| H-24 | Setor com `ins.ADMINISTRADOR` recebe403 `CONTA_DE_SETOR`; zero alvo criado e alterações nas negativas; leitura no escopo200 e evento | ENCERRADO para DP-02 na API hospedada; não encerra H-49 |
| H-04e | Controle da sessão200; revogação200; conta/sessão bloqueadas no mesmo instante da revogação; `revogacao_atomica=1`, `bloqueio_auditado=1`; operação seguinte403 `CONTA_BLOQUEADA` | ENCERRADO para o comportamento de revogação de admissão consumida na API/D1; fixture sintética explícita |
| H-12 | Bloqueio200, duas sessões encerradas com `BLOQUEIO`, cookie anterior403 `CONTA_BLOQUEADA`; `logins_bloqueados=0` | PARCIAL: falta novo login Google real e seu evento |

A equivalência sintética é aceita para H23/H24 porque o objeto sob teste é a decisão de escopo/conta de setor, exercida pela API hospedada e pelas guardas originais com os campos institucionais da fixture. É aceita em H04e porque a revogação original foi exercida com admissão consumida e sessão aberta, incluindo seus efeitos e a negativa posterior. A concessão e o primeiro login continuam sustentados pelas provas históricas H04b/H04c; esta rodada não os refaz.

H04f exige novo login do Gmail revogado e permanece pendente. H48 exige revogação entre checagem e decisão do batch e permanece pendente; uma negativa depois da revogação não o substitui. H49 exige a terceira conta Gmail real admitida para a unidade e permanece pendente. Os cenários e resultados esperados originais não foram reescritos para acomodar o ensaio.

A identidade de H12 no LA tem sujeito fictício e não dispõe de credencial Google real. A próxima prova deve demonstrar um login de identidade real de ensaio e seu próprio bloqueio correlacionado; um login isolado em outra conta não completa a correlação da fixture. Não repetir todo o LA nem usar a conta administrativa como alvo.

## Limpeza e preservação

Uma execução LA, tentativa1, com dez operações HTTP no host. A janela registrada no jornal é 18:48:52.094–18:49:30.968Z (15:48–15:49 em Brasília); o cronômetro de processo de61531,65ms abrange uma janela maior que a do jornal. São medidas distintas, mantidas como relatadas.

Carga e limpeza auditadas, sem DELETE. Depois da limpeza, as 24 linhas de fixture continuam presentes e corretas, sem divergência, com zero identidades/perfis/sessões/admissões/recursos ativos e estado `ENCERRADA`. Erro original e de limpeza nulos. A leitura posterior usou autorização somente de leitura, sem repetir HTTP, e confirma catálogo5/5,14 migrations e FK0.

O digest agregado externo é igual no backup anterior à carga, antes dos HTTP, depois dos HTTP e depois da limpeza. Isso sustenta a preservação do conjunto de campos da consulta oficial de perfis, vínculos/bloqueios de identidades e admissões. Sessões externas e seus prazos naturais ficam fora dessa comparação; o digest não é declaração de igualdade de todo o banco.

Fontes: [resultado LA](../banco-p3-la-homologacao-20261126/resultado-la-sanitizado.json), [pós-limpeza](../banco-p3-la-homologacao-20261126/conferencia-pos-limpeza-sanitizado.json) e [relatório do executor](../banco-p3-la-homologacao-20261126/RELATORIO.md). Aceites estruturados em [fecho LA](FECHO_LA_REVISAO_20261126.json).

## Errata documental não bloqueante

`MANIFESTO_PACOTE.json.destino.base` registra `main`, e o README cita essa base pretendida. A API do GitHub e a ancestralidade demonstram a **base efetiva PR33**, ramo `audit/chatgpt-p3-la-20261126`, SHA55c9dee. O corpo do PR e o relatório já indicam a relação correta. Este parecer registra a correção sem editar os originais ou alterar seus hashes. A inconsistência não afeta os gates, execução ou fechos.

## Continuidade

- B5 continua autorizado e pendente na janela27–29/11: H35/H36/H40/H45/E3. S2–S4 continuam separados e pendentes.
- O inventário comprovou os aliases PARA/CC/CCO e relacionou as lacunas; existência de caixa não demonstra `hd`, vínculo AUTOMATICA ou conta sem cadastro. As dependências reais de login continuam explicitadas.
- E1/E2/E7/H38/H39 têm plano de coleta. Plano não encerra linha; ciclos manuais não demonstram intervalo de gatilho, e H39 mantém o prazo original.
- A conferência prevista da sessão administrativa após20:25 ainda não é prova de expiração. Não criar login substituto e não alterar o banco para forçar esse encerramento.
- H30/H32/H41 permanecem não executados, H37 fora deste encaminhamento, teto de dois e-mails esgotado. Nenhuma ampliação de autorização, novo envio, restauração ou publicação nesta revisão.

[Matriz vigente](../banco-p3-20261123/MATRIZ_P3_REMOTA.md) · [Saldo integral125](SALDO_INTEGRAL_125.json).
