# Revisão pós-t26u — B4, publicação GRA-2-A1 e continuidade B5

Data: 26/11/2026 (America/Sao_Paulo). Rodada 122. Revisor: ChatGPT.

## Parecer

**H33, H34, H44 e H47 encerrados no alcance declarado abaixo. H31 permanece parcial. A fixture B4 está encerrada operacionalmente no D1; isso não é PASS integral do B4 nem do P3.** O saldo integral passa de 36 para 32 itens não condicionais abertos. O candidato GRA-2-A1 está publicado na homologação segundo a prova do executor, mas a homologação funcional da correção continua pendente.

## Fontes, autorização e método

Revisado integralmente o anexo primário `relatorio-final-pos-t26u-20261126.md`, 25480 bytes, SHA-256 `cea70b2d955744eb6bf9a1f28858aa3ba676dfd44b49e743035d1f8d0c760b73`. O original contém referências privadas e **não foi publicado**. Este parecer é uma síntese independente; omite caminhos, identificadores operacionais, endereços, cabeçalhos e tokens. A fonte protegida permanece com o responsável.

Confrontados: matriz rodada121 (`436c5d6`), driver B4 `42959f8`, publicação do candidato no PR27 (`68e120eab6dd33dd8c0b98de98ccf89d7db7bb3e`), E7 em `c84ce22` e errata B1 em `cf4196d`. Artefatos privados citados pelo executor não foram relidos pelo revisor. Os aceites adotam a prova remota/Google atestada e detalhada no relatório do executor, em conjunto com os critérios e o código examinados; não alegam inspeção independente das caixas ou do D1.

O anexo relata autorização t26u para os itens 1–7 e decisões posteriores t31u/t33u: encerrar a fixture e manter H30/H32/H41 não executados, sem terceiro e-mail nem inserção de tarefa para H41. Essas restrições permanecem. Nenhuma operação D1/Google ou novo teste foi executado pelo revisor; somente leitura de fontes e registro documental no GitHub. O código executável não mudou desde a revisão anterior; não se repetiram as baterias já aprovadas.

## Fechos por critério

| Critério | Decisão | Fundamentação |
|---|---|---|
| H33 | ENCERRADO | 409 REENVIO_NAO_CONFIRMADO (seq149); caixa PARA conferida; só depois 200 SUCESSO com confirmação (seq151); ciclo conclui e uma mensagem H33 é recebida; teto global B4 2/2 |
| H34 | ENCERRADO | Destino fora da allowlist recusa DESTINO_NAO_PERMITIDO, sem mensagem enviada nem ID; o plano original coloca o sentinela no papel CCO |
| H44 | ENCERRADO | PARA/CC visíveis, CCO ausente da cópia PARA e presente na própria caixa; mesmo Message-ID atestado; CCO fora da lista recusado no H34 |
| H47 | ENCERRADO | Campo ausente e campos vazios geram CAMPOS_AUSENTES; cópias com estado COPIA e três marcadores intactos, sem PRONTO, observadas no próprio projeto |
| H31 | PARCIAL | Quatro tipos B4 mais a pasta histórica cobrem cinco dos sete; retorno D1 e efeito de âncora/conferência ainda carecem de confronto formal |
| H30/H32/H41 | PENDENTES, NÃO EXECUTADOS | Restrições e decisão relatada do responsável preservadas; roteiro ou adiamento não fecha critério |

H33 começa de um estado ENVIO_INCERTO **sintético** da fixture: não houve um primeiro envio real dessa mensagem que depois se perdeu. O segundo envio **total do B4** foi o único envio real de H33. O aceite cobre decisão/guarda/reenvio, não o cenário de conclusão perdida H32. H47 também não prova a interrupção e retomada exigidas em H41.

A cópia CCO encontrada na lixeira comprova entrega pelos cabeçalhos relatados; não determina quem a excluiu. Preservar a causa como desconhecida. A autoria dos gestos de navegador é do executor; o responsável fez os logins SSO USP, conforme a correção do relatório. Não atribuir todos os passos manuais ao responsável.

## FAIL do driver e limpeza

Preservados `CONFERIDA/FAIL` e exit2. O driver tem teto de parcial para evidência externa e inclui roteiros não executados. A revisão por critério pode reconhecer uma prova externa sem editar o resultado do binário; não autoriza rotular a rodada inteira como PASS ou remover verificações para forçar o resultado.

A limpeza relatada tem evento156, oito estados preservados, zero tarefas abertas e zero canceladas. Como não havia pendências, a limpeza registra o encerramento sem alteração de negócio. Não apaga os arquivos de teste do Drive nem prova logout. A sessão administrativa de ensaio ainda não tem encerramento comprovado no anexo; o conteúdo exato de t3 também ficou sem leitura. Resolver ambos por coleta/encerramento dirigido, sem executar B4 ou mandar e-mail novamente.

## H31: completar com provas existentes

Aceitos: DRIVE.PASTA.CRIAR (histórico), DRIVE.ARQUIVO.ENVIAR, DRIVE.ARQUIVO.MOVER, DOCS.DOCUMENTO.GERAR e GMAIL.MENSAGEM.ENVIAR (B4).

O ciclo anterior ao B4 teria consumido três AUD.ANCORA.EXPORTAR e três DRIVE.CONFERENCIA.EXECUTAR; as três linhas novas G7 são um efeito real relatado. Ler essas tarefas, tentativas e retornos já existentes e associá-los às linhas/seq/hashes da G7 e às divergências de conferência. Não exigir outra execução para apenas reconstruir esse vínculo. Se os dois tipos forem comprovados, propor o fecho integral H31 por complemento de prova; até então manter parcial. Três linhas de âncoras diferentes não provam a repetição da mesma âncora de H35.

## GRA-2-A1: publicado, ainda não integralmente homologado

A revisão `06949b7` é a versão de código relatada no Worker após o deploy. `5c8376c` continua sendo referência histórica dos critérios e do produto original; não é a versão efetiva alegada para os testes B4 de hoje. A comparação Git de `06949b7` até `68e120eab6dd33dd8c0b98de98ccf89d7db7bb3e` só adiciona documentos/provas, sem alteração de runtime.

Publicação conferida documentalmente: uma versão nova, conta/UUID confrontados à prova privada, 14 bindings, cinco segredos, crons e esquema preservados, catálogo5/5, 14 migrations e FK0. S0 PASS; S5 coberto local/Docker conforme o plano. Não se alegou leitura direta do hash do código servido: o vínculo vem do artefato de origem, da versão e da tag.

S1 tem efeito de consumo de fila relatado, mas não confronto formal de resultado_json e divergências. S2–S4 não foram executados; a limpeza S6 sem fixture no momento da publicação não quita a limpeza posterior dos ensaios. Não declarar o defeito funcionalmente homologado só por deploy/S0. O motivo “falta publicar o candidato” ficou superado; agora falta demonstrar o comportamento remoto.

Respeitar a sequência relatada de terminar a execução limpa do B5 antes de mover os itens do smoke S2. Distinguir encerramento dessa execução limpa de aceite final dos critérios afetados, que depende das provas necessárias. Um bloqueio do driver fixado no produto original deve permanecer visível; não remover a guarda nem declarar o binário original como teste da nova revisão sem registrar a mudança do ambiente.

## Demais ressalvas e saldo

504 e erro10001 foram observados com recuperação posterior. Atribuir o10001 à mesma instabilidade é hipótese do executor, não causa demonstrada pelo relatório. Não há prova de que o produto ou o token expirado causaram o incidente.

E7 passa a PARCIAL pelas duas medidas já publicadas de25/11, na versão original, da rotina de cinco minutos: CPU2/1ms, sem exceções. Não são medições do candidato publicado em26/11. Faltam a diária e a verificação RS256 no login, com identificação da revisão efetiva. Não decidir Free/Paid por esses dois pontos isolados. O hash do original B1 foi reproduzido pelo revisor:2222 bytes, `4ee9c801eed7c2ba664a3d3bf0e94cf042d48bd8c271a6fcdd1f8adb8b6b0729`; a ressalva de extrato da rodada121 está resolvida.

| Grupo | Encerrados | Pendentes | Parciais | Condicional não acionado | Abertos não condicionais |
|---|---:|---:|---:|---:|---:|
| H (54) | 27, incluindo uma errata | 26 | 1 | 0 | 27 |
| E (7) | 1 | 4 | 1 | 1 | 5 |
| Total | 28 | 30 | 2 | 1 | **32** |

O recorte B4/B5 tem seis itens abertos: H31 e cinco do B5. Os demais26 permanecem fora do recorte. A contagem é de critérios, não de rodadas manuais. P3 integral/P4 continuam pendentes. [Matriz](../banco-p3-20261123/MATRIZ_P3_REMOTA.md) e [encaminhamento](PROXIMO_ENCAMINHAMENTO_B5_20261126.md).
