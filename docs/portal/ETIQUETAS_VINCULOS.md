# Etiquetas de vínculo

| Vínculo | Cor | Tokens do tema GAS |
| --- | --- | --- |
| Aluno / Aluna | Azul | `link`, `info-bg`, `info-border` |
| Servidor / Servidora | Amarelo / âmbar | `warning`, `warning-bg`, `warning-border` |
| Docente | Verde | `success`, `success-bg`, `success-border` |

Usar `etiquetaVinculo(tipo)` de `src/ui/vinculo.js` e `src/design/vinculos.css`. O mesmo componente atende os dois portais; não criar estilos locais por tela. O texto permanece visível: a cor não é a única forma de identificar o vínculo. Tipos desconhecidos usam aparência neutra e texto escapado.

A etiqueta representa o vínculo cadastrado, independentemente do portal ou de um perfil de permissão. Vários vínculos exigem várias etiquetas. Aluno não é inferido por alguém abrir o portal do aluno; Administração/Leitor não são vínculos. Cargo e setor continuam disponíveis ao lado da etiqueta da conta.

Cobertura atual: lista e ficha de Pessoas, conta e Minha identificação, vínculos nas prévias, resumo de aluno no TRT e identificação docente na Grade. Filtros nativos mantêm seus rótulos textuais. Cabeçalhos, instruções e etapas de fluxo não são etiquetas de pessoa.

A paleta muda com o tema usando os tokens legados. Validada localmente com Chromium em claro/escuro e 320/1280 px, incluindo leitura das cores computadas e axe. Ver [rodada 143](../../Contexto/rodadas/2026-11-29-143-etiquetas-vinculos.md).
