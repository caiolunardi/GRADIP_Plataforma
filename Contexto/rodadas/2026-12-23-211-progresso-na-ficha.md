# Rodada 211 — Progresso no curso na ficha do aluno (23/12/2026)

O responsável aprovou o cérebro da GRADIP Bridge e quis vê-lo também na ficha do aluno, no portal.

## O que mudou

- **Portal:** a ficha de quem tem vínculo de aluno (Comunidade IPUSP) ganha o painel "Progresso no curso", ao lado do cadastro. Um clique busca o histórico no Júpiter e mostra cérebro, resultado e cartões de cada habilitação aberta.
- **Cérebro discreto:** depois dos primeiros prints, o responsável pediu menos destaque na ficha e cores próprias no tema claro. Na ficha ele ficou pequeno; no claro, sobre azul bem claro, porque o branco puro estourava. As cores claras valem também na janela da extensão.
- **Portal:** a ficha abre no topo. Antes, o foco rolava a página e escondia o cabeçalho.
- **Extensão 0.4.0:** o mesmo conteúdo da janela funciona dentro da ficha e segue o tema do portal. Exige Chrome ou Brave 123 ou mais novo.

## Segurança

- O portal não recebe, não vê e não grava nada do histórico: `extensao/ARQUITETURA.md`, "Progresso na ficha".
- CSP: `frame-src` ganha só o endereço do quadro da extensão. As rotas aceitas da extensão não mudam.
- Quem abre a ficha precisa da permissão de Pessoas, e a consulta usa o acesso que a pessoa já tem no Júpiter.

## Verificação

- `tests/extensao/`: 20 testes. O novo usa os módulos reais do portal e prova que abrir a ficha não gera histórico, que salvar não perde o resultado e que trocar de aluno o apaga.
- Portal montado como em produção, com respostas fictícias, nos temas claro e escuro.

**Não testado:** Júpiter real, Brave e janela privada com o quadro na ficha.

## Para depois

- Cérebro na calculadora de créditos do aluno e contagem pela sessão do próprio aluno no Júpiter (pedido do responsável em 23/12/2026).
- Gravar a análise no processo de Diplomas (E3 completa).

## Publicação

Precisa publicar o portal **e** instalar o pacote 0.4.0. Sem migration e sem mudança no adaptador.
