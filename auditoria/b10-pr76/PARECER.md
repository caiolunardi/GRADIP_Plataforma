# Parecer — auditoria independente da B10 / PR #76

Auditoria do commit fixado `b66f3c2a8079a8254aea3876e75efc03f3171661`, árvore `6724f96a670bab97be172d07c6f12ba163795032`, pai único `672f3a49b7f409614647a52a75a7a51b4fbc79ce`. O legado de confronto é `caiolunardi/Sistemas_IPUSP_GoogleScript` no commit `01f944dd429880365e681a8cfb2c3746f5243930`, árvore `85a81a8be554a36a6557e1657bde8a6d1c04f7a5`, lido em checkout local. Nenhum banco compartilhado, publicação, e-mail ou serviço Google real foi usado.

## Estado dos pull requests no início e no encerramento

Conferidos na API do GitHub antes da leitura e de novo ao encerrar.

| PR | Situação | Head | Base |
| --- | --- | --- | --- |
| [#76](https://github.com/caiolunardi/GRADIP_Plataforma/pull/76) | aberto, não mesclado | `b66f3c2a8079a8254aea3876e75efc03f3171661` | `feat/b7-colacao-diplomas-20261203` em `672f3a49b7f409614647a52a75a7a51b4fbc79ce` |
| [#73](https://github.com/caiolunardi/GRADIP_Plataforma/pull/73) | aberto, não mesclado | `672f3a49b7f409614647a52a75a7a51b4fbc79ce` | `main` em `4a566b511ac8517d7b2ee39e1e206ab2ab45a93c` |

O head do #76 não se moveu durante a auditoria. Não há revisão posterior para descrever à parte. A branch da implementação, a B7 e a main não foram alteradas.

## Conclusão

O núcleo da importação — prévia sem escrita, assinatura, batch único, revisão paginada, identidade, oferta efetiva, preparação dos seis grupos e a migration 0064 — se comportou como o contrato descreve nos cenários exercitados. Isso não torna o commit apto a seguir.

Há dois defeitos de código que mudam ou impedem dado acadêmico em telas que viajam juntas neste commit. Há ainda uma prova de paridade que não reproduz o comando documentado, embora os 14 cenários, confrontados diretamente com o legado fixado, tenham dado o mesmo resultado.

1. O commit fixado não está apto à integração.
2. Não está apto à publicação no portal da equipe, nem como base da conferência do responsável sobre o banco real.
3. Sim. Os achados B10-AUD-001 e B10-AUD-002 precisam ser corrigidos antes do uso real. B10-AUD-003 precisa ser corrigido para a prova de proveniência valer; sozinho, não altera o dado acadêmico.
4. Continuam dependendo de homologação real: um CSV e um PDF reais do Júpiter no navegador da equipe, em especial no Windows; a expansão e o backup no banco publicado, feitos pelo operador; a migração das planilhas e dos ajustes operacionais antigos. A fixação de fonte no teste de OCR não elimina a variação do produto.
5. Não. Várias contagens locais se confirmaram. A comparação documentada com o legado não: o comando sai com erro antes das 14 comparações.
6. Sim. A ficha do catálogo continua no intervalo de 0 a 99 e na carga horária calculada pelos créditos, enquanto a Estrutura aceita até 9.999 e uma carga horária própria. Isso não está nas decisões do responsável. Está só como limitação escrita pelo executor.
7. Ficou de fora o que está na seção final deste parecer.

## Achados

### B10-AUD-001 — O catálogo substitui a carga horária da Estrutura e recusa crédito que a Estrutura gravou

Classificação: **Importante**. Não impede a importação nem a integração técnica do esquema, mas impede o uso real das duas fichas ao mesmo tempo: a equipe pode alterar a carga horária efetiva sem perceber, ou ficar sem conseguir corrigir o nome.

Arquivos:

- `worker/banco/modulos/ec.mjs`, montagem de `EC.DISCIPLINA.SALVAR`, linha 142
- `shared/disciplinas.mjs`, `validarFicha`, linhas 18 e 31–32
- `src/modules/disciplinas.js`, `renderFicha`, linhas 96–106

Esperado: ficha, catálogo, filtros e preparação usam os mesmos valores efetivos. A carga horária informada pela equipe permanece até uma edição explícita desse campo. Um valor aceito na Estrutura não deixa a disciplina ineditável no catálogo.

Observado, com disciplina fictícia vinda do CSV (4 créditos-aula, 0 de trabalho, 60 h na origem):

- A Estrutura gravou carga horária 47. A linha de origem continuou com 60. A consulta do catálogo devolveu 47.
- Salvar só o nome pelo catálogo manteve 47.
- Mudar os créditos-aula de 4 para 3 pelo catálogo gravou carga horária 45, a conta da fórmula. A origem continuou 60.
- A Estrutura aceitou 100 créditos-aula. O catálogo recusou em seguida qualquer gravação que reenviasse esse crédito, inclusive uma troca de nome, com motivo de crédito inválido. O nome não mudou.
- A tela do catálogo não mostra a carga horária gravada. Ela recalcula 15 h por crédito-aula e 30 h por crédito-trabalho e apresenta esse número.

Impacto: quem edita pelo menu Catálogo de disciplinas altera a carga horária que a Estrutura, a visão efetiva e a preparação passam a usar. Quem precisa corrigir nome ou código de uma disciplina com mais de 99 créditos não consegue fazê-lo por esse menu. A origem do Júpiter não é apagada, mas o valor efetivo muda.

Condição: disciplina de origem Júpiter, com ajuste de carga horária, editada por uma conta que tenha o menu do catálogo. O segundo caso exige crédito acima de 99, aceito só pela Estrutura.

Evidência: `auditoria/b10-pr76/testes/auditoria-independente.test.mjs`, caso do catálogo. A suíte do executor não cobre a troca de crédito em cima de uma carga horária própria, nem crédito acima de 99.

Natureza: interação nova da B10 com a regra antiga da ficha mínima. Não é regressão do intervalo 0–99 isolado; é divergência de contrato entre as duas fichas da mesma disciplina, sem decisão do responsável. `Contexto/DECISOES.md` não separa essas regras. `docs/estrutura/VALIDACAO.md` apenas registra a diferença como limite.

Correção: ao salvar pelo catálogo uma disciplina de origem Júpiter, não gravar carga horária calculada se a pessoa não editou esse campo. Mostrar a carga horária efetiva. Aceitar, na consulta e na gravação do catálogo, o crédito já gravado pela Estrutura, ou tirar do catálogo a edição desses números e dizer na tela que a alteração é feita na Estrutura.

Teste que impede o retorno: gravar carga horária própria, mudar só o crédito no catálogo e exigir que a carga horária anterior permaneça; gravar crédito acima de 99 na Estrutura e exigir que uma alteração de nome no catálogo não seja recusada por causa desse crédito.

### B10-AUD-002 — Curso atendido na ficha da Estrutura cancela a gravação inteira

Classificação: **Importante**. A gravação volta atrás por completo, então não há escrita parcial. O defeito é a tela oferecer um campo que o banco recusa, com falha opaca, levando junto nome e observação que a pessoa acabou de informar.

Arquivos:

- `src/modules/estrutura.js`, formulário e envio, campos locais incluídos para toda ficha
- `shared/estrutura/ficha.mjs`, `validarEdicao`, que aceita o texto
- `worker/banco/modulos/ec/estrutura.mjs`, escrita dos campos locais, linha 65
- `migrations/0055_ec_disciplinas_completas.sql`, linha 23: o curso atendido só pode existir quando o universo é o de disciplina do IP para outras unidades

Esperado: o campo só aparece onde a restrição permite, ou o servidor recusa só esse campo com mensagem de formulário, antes de uma falha de banco. Os outros campos informados na mesma ação não se perdem sem explicação.

Observado: preencher curso atendido numa disciplina da estrutura do IP devolveu resposta de falha. Nome, observação e versão ficaram como antes. O mesmo texto, numa disciplina cadastrada para outros cursos, foi gravado.

Impacto: a equipe preenche um campo visível da ficha, a operação inteira não entra, e a mensagem não aponta o campo. Observação para a grade e nome digitados na mesma ação também não entram.

Condição: disciplina cujo universo não é o de outros cursos, com o campo de curso atendido preenchido. Campo vazio grava nulo e passa.

Evidência: o mesmo arquivo de teste, caso do curso atendido. A suíte do executor não envia esse campo numa disciplina da estrutura.

Natureza: defeito novo da tela B10 contra uma restrição já publicada na migration 0055. Não é decisão de produto: o contrato da B10 lista curso atendido entre os campos próprios da ficha, e a tela o mostra para todas.

Correção: na ficha de disciplina que não é para outros cursos, não enviar esse campo. No servidor, recusar o valor com motivo de campo quando o universo não permite, em vez de deixar a restrição do banco derrubar o batch.

Teste que impede o retorno: o caso acima deve passar a gravar os outros campos, ou a recusar com motivo de campo e sem alterar a versão. O cadastro para outros cursos deve continuar aceitando o texto.

### B10-AUD-003 — A proveniência não confere com o commit fixado do legado, e o comando de comparação não roda

Classificação: **Importante** para a prova publicada. Não é defeito do algoritmo nos 14 cenários: com a trava de hash retirada só nesta auditoria, os 14 resultados foram idênticos aos do código em `01f944dd`. Não bloqueia o funcionamento. Bloqueia usar o arquivo de proveniência como cadeia de custódia.

Arquivos:

- `docs/estrutura/PROVENIENCIA.json`, objeto `fontes`
- `scripts/comparar-legado-b10.mjs`, conferência de hash antes de comparar

Esperado: o SHA-256 registrado é o dos arquivos naquele commit, e `node scripts/comparar-legado-b10.mjs` com esse checkout termina nas 14 comparações.

Observado: os 12 arquivos listados, lidos do commit `01f944dd` sem conversão de fim de linha, têm outro SHA-256. O comando documentado encerra no primeiro arquivo, com código de saída 1, e não chega às comparações. Exemplo de divergência, sem tratar o hash como segredo de sistema: `LeitorComum.html` no commit fixado não é o valor gravado na proveniência. O mesmo ocorre com CSV, PDF, importação, preparação, esquema, utilidades, configuração, envio da grade e as duas fixtures.

A comparação comportamental, feita em seguida sobre os arquivos reais desse commit, deu 14 resultados idênticos nos cenários do script: CSV, PDF com geometria, validação, plano e prévia de carga, reimportação e complemento, e três listas de unidade. Os adaptadores continuam sendo hash canônico, data e índice de códigos. Isso não homologa PDF real nem o código de envio da grade, que o script não executa.

Natureza: erro de evidência desta entrega. As fontes usadas na comparação dinâmica são as do commit pedido; o manifesto aponta outros hashes.

Correção: gravar o SHA-256 dos blobs desse commit e fazer o comando terminar com as 14 comparações sem alteração local do script.

Teste que impede o retorno: o próprio `comparar-legado-b10.mjs`, apontando para um checkout desse commit, deve sair com código 0.

## O que foi comprovado e não é defeito

Estes pontos foram exercitados com dado fictício e bateram com o contrato. Não são achados.

- Prévia não grava. Aplicar de novo a mesma execução não duplica. Conteúdo diferente na mesma execução é recusado. Mudança da base entre a preparação e a execução recusa o plano. A suíte do executor também cobre revogação de permissão nesse intervalo.
- Recibo de revisão: a página entregue fica com validade de seis horas em relação ao instante gravado. A suíte do executor cobre conta diferente, página faltante e recibo vencido. Entregar a página não prova que uma pessoa leu o PDF; o mecanismo exige o recibo e a confirmação explícita enviada pelo cliente. É o que o contrato descreve, não uma garantia de leitura humana.
- Zero de carga horária permanece zero na visão efetiva. Notação que perdeu dígitos, com ponto ou com vírgula, é recusada. Campo numérico vazio na carga horária do CSV vira erro, não zero.
- Habilitação ausente do arquivo seguinte conserva oferta, tipo e período. Observação interna e seleção sobrevivem à reimportação. A preparação não inclui a observação interna e separa PSA, PSC, PSE, PST, interdepartamentais pelo prefixo 470 e as demais. Disciplina para outros cursos não recebe tipo de Psicologia.
- Conta de setor com perfil de administrador não importa. Leitor não importa nem abre a preparação. Menu só do catálogo não importa; menu só da Estrutura não abre o catálogo. Aluno não entra na Estrutura, coberto pela suíte do executor.
- A importação confirmada não criou tarefa de e-mail nem solicitação.
- Migration 0064 aplicada sobre banco já povoado, com disciplina, oferta, alias, observação e seleção fictícios: preservou as linhas, marcou como origem Júpiter só quem tinha oferta, deixou o cadastro manual como estava, criou a visão e, aplicada de novo, não duplicou o registro. Nenhuma migration anterior foi editada no diff contra a base B7.
- Modelo de OCR e a fonte da fixture têm os SHA-256 declarados. As versões travadas no lockfile são Tesseract 7.0.0, núcleo 7.0.0 e PDF.js 6.5.438. O leitor aponta worker, núcleo e idioma para recursos da própria origem. Não executei o OCR no navegador nesta auditoria.

Também não são defeitos da B10: áreas de secretarias e docentes, permissões novas por departamento, Drive por setor, envio às secretarias e encerramento do semestre. Continuam fora, conforme a decisão de 04/12/2026.

## Respostas diretas

1. Não está apto à integração.
2. Não está apto à publicação para a conferência do responsável no portal real.
3. Sim. B10-AUD-001 e B10-AUD-002.
4. Relatório real do Júpiter, OCR no navegador da equipe, backup e expansão no banco publicado, e a carga das planilhas operacionais antigas.
5. Não integralmente. O comando de paridade documentado falha. As contagens locais reexecutadas, listadas em `ALEGACOES_REVALIDADAS.md`, confirmaram-se.
6. Sim. A divisão de regra de crédito e de carga horária entre catálogo e Estrutura não tem decisão do responsável.
7. Banco completo de 371 testes, suíte do operador, builds dos portais, jornadas Chromium e corrida HTTP entre dois clientes. A intercalação controlada entre preparar e executar foi coberta pela suíte do executor e pelo desenho do batch; não substitui dois clientes simultâneos. PDF e CSV reais não foram usados.
