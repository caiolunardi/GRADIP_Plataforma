# Rodada 206 — Piloto da GRADIP Bridge (22/12/2026)

O responsável autorizou o piloto em 22/12/2026. Junto com a [arquitetura](../../extensao/ARQUITETURA.md) (rodada 202), entra a extensão 0.1.0.

## O que faz

- **Entrada pelo portal:** com o portal aberto no navegador, a extensão entra sozinha e mostra o setor do cadastro. Sem sessão, pede o login. Sair do portal ou trocar de conta apaga o que estava na tela.
- **Conferir requisitos de formação:** lê o histórico aberto no Júpiter, ou um PDF escolhido, busca as regras ativas no portal e mostra o que falta, o que está em curso, o possível concluinte e as disciplinas de cada número. Vários históricos no mesmo PDF viram guias.
- **Só leitura:** não clica nem envia nada no Júpiter. O histórico não sai do computador.
- **Licenciatura:** calculada com a regra do portal. No Gerenciador de Diplomas ela continua manual.

## Verificação

- `tests/extensao/conferencia.test.mjs` e `tests/extensao/browser.test.mjs`, com históricos, regras e sites fictícios.
- Um histórico real do Bacharelado, fora do repositório: horas de estágio e de extensão por disciplina iguais aos totais impressos.

Não testado no Júpiter real, no Chrome nem no Brave da equipe. Sem exemplo real de Licenciatura nem de histórico com disciplinas em curso.

## Publicação

Depende da rodada 205 publicada no portal. Sem migration e sem mudança no adaptador. A extensão é instalada à mão.
