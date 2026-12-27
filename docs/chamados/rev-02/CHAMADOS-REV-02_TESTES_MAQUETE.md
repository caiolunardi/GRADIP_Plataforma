# CHAMADOS-REV-02. Testes da maquete corrigida

Data: 27/12/2026. Navegador: Chromium sem janela, por Playwright, sem acesso à rede. Só dados fictícios.

## 1. Resultado

O mesmo roteiro foi rodado em três versões da maquete, nos temas claro e escuro. São 25 casos e 52 execuções por versão. O computador usa 1366×768. O caso M-21 repete em 390×844, e o M-22 roda só em 390×844.

| Versão | Arquivo | Passaram |
| --- | --- | --- |
| Corrigida (REV-02) | `central-navegavel.html` deste pacote | **52 de 52** |
| Revisada (AUD-01), a que recebeu o parecer | `revisao-aud-01/central-navegavel.html` | 14 de 52 |
| Primeira, anterior à AUD-01 | `definitiva/central-navegavel.html`, de 25/12 | 22 de 52 |

SHA-256 da maquete corrigida: `be778847b0055c7b64be024748b9d455014163d55ca787a7f543062d7db6e12d`
SHA-256 da revisada: `bed1ac2515c0976a1026516a7dcc0d380a56607749d437695437d4435ae2c123`

## 2. Casos

| Caso | O que confere | Achado | Na versão revisada | Na corrigida |
| --- | --- | --- | --- | --- |
| M-01 | "Descartar" apaga o rascunho, e ele não volta ao reabrir o pedido | REV-05 | O texto descartado volta | Passou (2 de 2) |
| M-02 | Resposta retida em um pedido não aparece em outro, e o outro mostra a mensagem dele antes de enviar | REV-05 | O aviso do primeiro pedido aparece no segundo | Passou (2 de 2) |
| M-03 | "Enviar mesmo assim" retém de novo se outra mensagem chegar depois do aviso | REV-05 | Envia sem mostrar a segunda mensagem | Passou (2 de 2) |
| M-04 | "Usar na resposta" preenche, não apaga o que estava escrito e continua ao trocar de aba e de pedido | REV-05 | O campo fica sem o parecer | Passou (2 de 2) |
| M-05 | Resposta pronta continua depois de anexar e de retirar o arquivo | REV-05 | O texto some ao anexar | Passou (2 de 2) |
| M-06 | Resposta pronta continua depois de abrir "Nova previsão", fechando ou salvando | REV-05 | O texto some ao fechar a janela | Passou (2 de 2) |
| M-07 | Resposta pronta continua quando a resposta fica retida | REV-05 | O texto retido fica vazio | Passou (2 de 2) |
| M-08 | Resposta pronta não apaga o que estava escrito e continua ao trocar de pedido | REV-05 | A resposta pronta apaga o que estava escrito | Passou (2 de 2) |
| M-09 | Arquivo e natureza ficam no pedido deles, e arquivo novo nasce protegido | REV-05 | O arquivo se perde ao trocar de pedido | Passou (2 de 2) |
| M-10 | Resposta, nota, parecer e resposta do parecerista não se misturam | AUD-02 | Passou | Passou (2 de 2) |
| M-11 | O rascunho é de quem escreve: outra pessoa não vê o texto | REV-05 | A chefia vê o rascunho da servidora | Passou (2 de 2) |
| M-12 | Ctrl+Enter com a conversa ao lado da fila faz só a ação da aba ativa, e não envia resposta retida | REV-16 | O atalho não faz nada | Passou (2 de 2) |
| M-13 | Ctrl+Enter do parecerista faz só a ação da aba ativa | REV-16 | O atalho não faz nada | Passou (2 de 2) |
| M-14 | Servidor transfere a quem daria o parecer: ele é cancelado, e "Desfazer" devolve tudo | REV-15 | O parecer não volta | Passou (2 de 2) |
| M-15 | Chefia transfere a quem daria o parecer, e "Desfazer" devolve tudo | REV-15 | O parecer não volta | Passou (2 de 2) |
| M-16 | Conferência gov.br começa desmarcada e só registra com os três itens | REV-14 | Os três itens nascem marcados | Passou (2 de 2) |
| M-17 | Balcão e procuração não mostram os itens, e voltar ao gov.br trava de novo | REV-14 | Os itens aparecem no balcão | Passou (2 de 2) |
| M-18 | Na resposta retida, a mensagem nova está à vista na conversa, com a marca "Complemento" | REV-16 | Passou | Passou (2 de 2) |
| M-19 | A chefia só consulta o calendário: não há campo nem botão para mudar | REV-11 | Há campos e botão de peculiaridade | Passou (2 de 2) |
| M-20 | Nenhuma tela mostra código interno nem etapa do projeto | REV-16 | Código interno em quatro telas e um aviso, e etapa do projeto na entrada do externo | Passou (2 de 2) |
| M-21 | Todas as telas abrem sem erro e sem rolagem lateral | regressão | Passou | Passou (4 de 4) |
| M-22 | No celular, a conversa abre em janela, guarda o rascunho ao fechar e Ctrl+Enter envia | regressão | Passou | Passou (2 de 2) |
| M-23 | Pedido que mudou de mãos: nada é enviado e o texto fica para copiar | regressão | Passou | Passou (2 de 2) |
| M-24 | Transferir com recado, retomar de outra área e código colado continuam funcionando | regressão | Passou | Passou (2 de 2) |
| M-25 | O número da Central no menu da chefia aparece inteiro | complementar | O número aparece cortado | Passou (2 de 2) |

Os casos que já passavam na versão revisada estão aqui como regressão.

## 3. Defeitos achados nesta rodada, além do parecer

O roteiro mostrou quatro defeitos que o parecer não listava. Foram corrigidos junto, porque são do mesmo assunto ou só de tela.

- **M-03.** Uma segunda mensagem, chegada depois do aviso, era ignorada por "Enviar mesmo assim".
- **M-08.** "Respostas prontas" apagava o que já estava escrito. Agora entra depois do texto. "Usar na resposta" faz o mesmo.
- **M-11.** Ao trocar de pessoa na maquete, o rascunho de uma aparecia para a outra.
- **M-25.** O número da Central, no menu da chefia, aparecia cortado com a fonte Inter.

## 4. Telas que mudaram

`telas-que-mudaram.mjs` compara a versão revisada com a corrigida, elemento por elemento: texto, posição, tamanho, cor e estado. Resultado, no tema claro:

- Computador, 45 telas comparadas: mudaram as telas de `CHE-9.4`, `CHE-8.3`, `CHE-8.4`, `MES-1.1` e a de entrada do externo, `EXT-1.3`.
- Celular, 41 telas comparadas: as mesmas cinco.
- Mudaram também, por ação dentro da tela, `SRV-10.1` e `SRV-11.2`.

A comparação ignora a faixa do topo, que passou a dizer "Maquete corrigida (REV-02)", e o item do menu com o número da chefia (M-25). Por isso só essas sete telas foram refeitas, em claro e escuro. As outras 302 imagens são as do pacote anterior, sem alteração de arquivo, e ainda mostram a faixa antiga.

## 5. Imagens de antes e depois

Pasta `TESTES/antes-e-depois/`, no tema claro: `M-01`, `M-02`, `M-04`, `M-05` e `M-16`, com a mesma sequência de cliques nas duas versões.

## 6. Como repetir

Na pasta `TESTES`, com Node 22 e Playwright instalado:

```
node maquete.test.mjs corrigida=../central-navegavel.html
node maquete.test.mjs revisada=<pasta>/revisao-aud-01/central-navegavel.html corrigida=../central-navegavel.html --json resultado.json
node telas-que-mudaram.mjs <revisada.html> ../central-navegavel.html
```

Se o Playwright estiver em outra pasta, aponte `PLAYWRIGHT_DE` para o `package.json` dela. Se o navegador estiver em outro lugar, use `CHROMIUM`. O resultado de cada execução está em `TESTES/resultados/`.

## 7. O que estes testes não provam

- A maquete não é o produto. Nada disto foi implementado, e o banco, o Google e o adaptador de e-mail não foram tocados.
- A chegada de uma mensagem nova, a mudança de responsável e a chegada do parecer são simuladas por função da própria maquete, porque não há servidor.
- Leitor de tela, toque em aparelho real e uso por servidores continuam por fazer (`AT-18`, `AT-21`).
- O texto, o comportamento e a posição foram conferidos por programa. A aparência das 14 imagens refeitas e das 10 de antes e depois foi conferida a olho.
