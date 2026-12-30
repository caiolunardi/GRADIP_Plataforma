# Rodada124 — LA agrupado e preparação das dependências

## Pedido e resultado

O responsável autorizou avançar no trabalho independente da espera do B5: preparar bloqueio/permissões em Docker, organizar autenticação por contas e preparar medições. Entregue um executor LA integrado ao CLI existente, testes locais sobre a API/SQL originais, inventário de dependências e um [mandato executável para o Grokbot](MANDATO_LA_GROKBOT_20261126.md).

**Nenhum critério remoto foi fechado nesta preparação.** O saldo aceito da rodada123 continua em 31 itens não condicionais abertos: 26 H + 5 E; cinco são o recorte B5. LA cobre quatro desses itens, com H-12 necessariamente parcial no host. P3 integral e passagem a P4 continuam pendentes.

## Revisões e mudanças

| Referência | Papel |
|---|---|
| `7ead9e74c96450ca6c0c723cad62886845f9c7e2` / PR #31 | Base documental e saldo vigente, após fecho H31 |
| `fd1a872df0932017103ec79a2cb865e209d473aa` / PR #25 | Baseline dos executores; código em `42959f8`; gates Wrangler e validação por lote já revistos |
| `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4` | Produto original usado diretamente nos testes e manifesto de fontes |
| `06949b7beeba4d1d2211ad755722e541b3b74e52` / PR #27 | Runtime relatado de homologação; não executado nem publicado por esta preparação |

A base PR31 ainda carregava os executores antigos. Este PR traz os arquivos mais recentes do PR25, além do LA; o manifesto lista os blobs reaproveitados sem modificação. Não há alteração em `worker/`, `adaptador/`, `migrations/`, testes do produto ou configuração publicada.

Arquivos principais:

- [Executor LA](../../banco/historico/laboratorio-p3-externo/lotes/la.mjs), [manual](../../banco/historico/laboratorio-p3-externo/lotes/LA.md) e [testes](../../banco/historico/laboratorio-p3-externo/testes/la.test.mjs).
- CLI e validador incluem o nome `LA`; configuração sem autorização explícita continua recusada. B1/B4/B5 mantêm seus critérios e guardas.
- [Contas e medições](CONTAS_E_MEDICOES_20261126.md): mapa por alias e agrupamentos de login; coletas E1/E2/E7/H38/H39; restrições e dependências reais preservadas.

## Prova local

Suíte completa dos executores: **53/53**, composta pelos 40 testes anteriores e 13 novos. O [extrato de validação](LA_GATE_LOCAL_20261126.json) fixa hashes dos arquivos, ferramenta, Node, duração, contagem/exit e digest do log. O log aprovado é sanitizado; planos/backups/dados dos cenários locais não são publicados.

Os testes novos usam o Worker/API original e o D1 local do Miniflare, não uma simulação das respostas de autorização. Conferem bloqueio, escopo, revogação no mesmo instante, auditoria e preservação dos terceiros do cenário. O login adicional de H12 passa pelo verificador original com RSA/JWKS gerados no teste, sem chamada ao Google; continua marcado como local.

Os testes negativos exercitam falta de autorização, ausência de prova de novo login, falha HTTP com limpeza, carga parcial, colisão antes/depois do último diagnóstico, propriedade alterada, marcador de outro plano, modo consulta sem escrita/HTTP, retomada de carga incompleta e plano privado alterado. Uma recusa não é convertida em PASS do critério: o teste de laboratório passa quando o executor recusa corretamente.

Durante o desenvolvimento houve tentativas locais falhas, preservadas no ambiente de trabalho. Elas revelaram o relógio controlado anterior à carga nativa, uma expectativa errada sobre o código do evento de login recusado e uma tentativa do teste de alterar uma trilha que é append-only. Foram corrigidos o apoio/teste e a conferência do executor: o evento real é `ACE.ACESSO.NEGAR` com `detalhe_json.operacao=ACE.SESSAO.INICIAR`; o teste de marcador divergente o insere desde o início. Não se removeu trigger nem se alterou produto. A suíte final passou após essas correções.

O produto de referência permanece na revisão original com tracked files limpos. **Docker e Windows nativo desta versão ainda são passos do Grokbot**; esta execução foi Linux nativo. Não há alegação de isolamento Docker nesta máquina. A imagem existente e o lançador sem rede são reaproveitados, sem dependência nova.

## Alcance do LA no host

| Caso | Evidência prevista | Status máximo do executor |
|---|---|---|
| H12 | Bloqueio pela API, duas sessões fechadas, cookie antigo negado | PARCIAL: novo login Google real não ocorre |
| H23 | Leitura dentro da unidade e negativa fora dela, com evento | PROPOSTA_DE_FECHO, equivalência sintética explícita |
| H24 | Conta de setor com perfil indevido não escreve e mantém leitura | PROPOSTA_DE_FECHO, equivalência sintética explícita |
| H04e | Revogação de admissão consumida sintética, bloqueio/saída no mesmo instante e negativa posterior | PROPOSTA_DE_FECHO do comportamento de revogação; sem concessão/primeiro acesso/login Google novo |

No host, H12 parcial mantém resultado geral FAIL/exit 2 mesmo quando os três demais casos e a limpeza passam. O gate de testes não foi enfraquecido e o número de casos não foi reduzido para produzir PASS. As propostas dependem da revisão das evidências reais; não são fechos automáticos.

## Efeitos e próximos passos

Nesta preparação: somente filesystem de laboratório, testes locais fictícios e publicação de branch/PR. Zero operação D1 remoto, Google, e-mail, Apps Script, deploy, merge ou restauração. O executor preparado prevê carga/manutenção e dez operações API reais apenas no D1 de homologação conferido, com backup/bookmark/jornal privados e limpeza dirigida; os efeitos previstos estão documentados no manual.

O Grokbot deve concluir o gate sem rede e uma rodada LA, preservando a pendência H12, preparar o inventário privado sem exigir novamente os dados já disponíveis e aproveitar B5/login para as medições ainda faltantes. Não deve repetir H31/S1/t3 ou e-mails. H30/H32/H41/H37 continuam fora deste encaminhamento. A prova pendente de expiração da sessão administrativa segue separada.
