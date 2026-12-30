# Rodada 205 — O portal passa a aceitar a GRADIP Bridge (22/12/2026)

Primeira parte do piloto da extensão, autorizado pelo responsável em 22/12/2026. A extensão usa a sessão que a pessoa já abriu no Portal dos Servidores.

## O que mudou

- **Origem da extensão:** o portal da equipe, na base real, aceita pedidos da extensão com identificador fixo, em `shared/bridge.mjs`.
- **Só duas rotas, as duas de leitura:** consultar a própria conta e receber as regras curriculares ativas. Login, saída, cadastro, pedidos e todo o resto são recusados com `ORIGEM_NAO_PERMITIDA`, mesmo com sessão de mestre.
- **Regras completas:** `RC.CONTAGEM.CONSULTAR` aceita `{conferencia:true}` e devolve os conjuntos ATIVO na forma do motor do Gerenciador de Diplomas, com o tipo de cada disciplina no currículo e as versões do leitor e do motor. Sem observações internas. A contagem do aluno não mudou.

A chave privada gerada junto com o identificador foi descartada: ela só serviria para assinar pacote fora da loja. Se a Chrome Web Store der outro identificador, ele entra no mesmo arquivo.

## Verificação

`tests/banco/p4_bridge.test.mjs` cobre sessão, cabeçalho, outras origens, portal do aluno, base fora da real e operações fora da lista. `tests/banco/p4_rc.test.mjs` passa as regras devolvidas pelo motor de análise.

## Publicação

Muda os dois portais, sem migration. O adaptador Apps Script não muda. Por mexer em autenticação, pede revisão independente antes do merge (D-015).
