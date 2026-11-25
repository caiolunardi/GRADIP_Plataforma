# Próximo encaminhamento — Grokbot após revisão da rodada 121

Autorização: manter integralmente o mandato do responsável e o encaminhamento em `8ba8438`. Finalidade: homologação defensiva do próprio GRADIP. Alvo continua D1 gradip-homologacao, conta/UUID da prova privada e perfil institucional. Sem produção, restore/H37, merge ou deploy.

## Aceites que não devem ser repetidos

H11, H13 e H43 encerrados pela revisão independente. Drivers `fd1a872` (código `42959f8`) repetidos: 40/40. Candidato GRA-2-A1 `06949b7beeba4d1d2211ad755722e541b3b74e52` aprovado tecnicamente no escopo local: banco184/184 e frontend86/86. Docker do patch e publicação em homologação seguem separados e pendentes. Não repetir B1, admissão, envio ou Drive para refazer um caso encerrado.

## Trabalho a executar autonomamente

1. Corrigir a descrição do extrato B1 no PR28/29, preservando a versão anterior. Se o arquivo resultado-t1 original não contém valores privados, publicar os bytes exatos em arquivo próprio e conferir o hash informado. Não executar novamente o lote para isso.
2. Preservar as provas Docker existentes. Se puder, anexar summary/JUnit sanitizado do gate40/40 com revisão, imagem e exit; não reconstruir um log nem repetir só para trocar o formato da documentação. `base_digest:null` permanece o achado baixo já declarado.
3. Rodar o candidato GRA-2-A1 exato no Docker sem rede e preparar pacote de publicação para revisão, com hashes, diff, smoke previsto e reversão do código. Usar uma cópia do candidato, sem substituir o manifesto ou as provas históricas do original. Não publicar Worker nem alterar banco nesta etapa. A autorização anterior exclui deploy.
4. Prosseguir com os casos independentes de B4/B5. A criação da pasta isolada e dos 101 arquivos fictícios já está autorizada. Criar recursos apenas no ambiente identificado e registrar tudo no plano privado. Usar como raízes os recursos conferidos da homologação; o nome sozinho não comprova a origem.
5. Identificar o projeto Apps Script pelo editor/propriedades e os recursos reais. A ausência de .clasp.json não exige recriar o projeto. Usar a sessão autorizada disponível; se depender de login/MFA ou link não recuperável, pedir só esse acesso ou identificador. Não assumir que “o executor não faz login” torna toda tarefa Google uma ação manual do responsável.
6. Conferir as três caixas próprias/de teste já informadas pelo responsável e o valor de DESTINOS_PERMITIDOS. Atribuir PARA/CC/CCO no plano privado antes dos dois envios previstos. Não publicar endereços nem usar destinatário fora da lista. Se uma caixa não estiver confirmada ou o endereço não estiver acessível neste histórico, pedir apenas o dado faltante, não uma nova autorização de envio.
7. Identificar a planilha G7 e confirmar o acesso de edição. Criar a pasta já autorizada sem pedir outro OK; não tratar o acesso à planilha como autorização genérica para modificar dados fora das fixtures. Restaurar a célula de ensaio conforme o plano.
8. Manter H40/H45/E3 afetados pelo GRA-2-A1 como parciais enquanto o produto original estiver publicado. Não remover a guarda ou truncar diferenças para obter PASS. Não alterar a configuração dos drivers para alegar que uma revisão nova já foi homologada.
9. Corrigir a contagem: 10 é o recorte B4/B5; a matriz integral da rodada121 tem36 abertos não condicionais. Mapear os26 restantes para provas existentes, casos automatizáveis, dependências humanas e observação temporal. Propor um lote consolidado posterior para as lacunas, sem executar recuperação H37 ou novos efeitos fora do mandato vigente. Não encerrar H30/H32/H38/H41 por roteiro escrito.

## Operação e entrega

Manter os gates de alvo, backup/bookmark, autorização ligada ao arquivo efetivo do Wrangler, auditoria, journal e limpeza. Não fazer ensaio de cota por exaustão não prevista. Falhas de caso ou limpeza continuam FAIL; passos externos pendentes continuam explícitos.

Continuar tarefas independentes se faltar acesso Google. Apresentar uma única lista mínima de entradas humanas ainda indisponíveis, sem pedir permissão para ações já autorizadas. Separar PASS local, Docker, D1 remoto, navegador e Google. Entregar SHAs, links, efeito externo real e saldo integral; não anunciar P3/P4 encerrados.
