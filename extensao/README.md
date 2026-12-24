# GRADIP Bridge

Extensão para Chrome e Brave que apoia a equipe da Graduação no JúpiterWeb e faz a ponte com o Portal dos Servidores.

**Situação em 24/12/2026: versão 0.5.5, pronta para teste no Júpiter real.** Entra pelo portal, busca o aluno pelo número USP, puxa do Júpiter o histórico das habilitações marcadas e confere os requisitos de formação, com um cérebro que se enche conforme o curso avança: em luz no tema escuro, em aquarela no claro. Também confere o histórico já aberto e aparece dentro da ficha do aluno, no portal. Só leitura.

**Janela:** o ícone da barra abre e fecha uma janela flutuante sobre o Júpiter ou o portal. Ela fecha também no X e no Esc, minimiza numa pílula e muda de lugar arrastando pelo topo. Em outros sites, o ícone leva ao Júpiter. Fechar apaga o que foi lido; minimizar, não. O tema é o do portal, também no Júpiter.

| Documento | Conteúdo |
|---|---|
| [ARQUITETURA.md](ARQUITETURA.md) | As três entradas, as peças, o caminho até o histórico, a sessão do Júpiter, a bridge e os limites |
| [DECISOES.md](DECISOES.md) | O que o responsável decidiu, o que está proposto e o que falta responder |

A visão geral, registrada em 28/11/2026, continua no [roadmap do portal](../docs/portal/ROADMAP.md#extensão-chrome--ponte-júpiter--gradip). Em 22/12/2026 o responsável mudou o primeiro recorte: começa pelo **histórico escolar**, e a importação de cadastro vem depois.

## Regras desta pasta

- Nunca versionar histórico, print, número USP, cookie ou endereço com dados de uma pessoa real. Testes usam dados fictícios.
- O leitor e o motor do histórico moram em `shared/historico/`. `montar.mjs` copia os arquivos para o pacote; nada é editado na cópia.
- O que a extensão pode pedir ao portal está em `shared/bridge.mjs`. Ampliar essa lista exige revisão de segurança.

## Logo

O psi da Psicologia como ponte, escolhido pelo responsável em 23/12/2026. Fontes em `marca/` (`logo-16.svg` é a versão da barra do navegador); os PNG de `bridge/icones/` saem delas.

## Montar e instalar

```
npm ci
node extensao/montar.mjs
```

O pacote sai em `dist/gradip-bridge`. No Chrome (`chrome://extensions`) ou no Brave (`brave://extensions`), ligue o **Modo do desenvolvedor**, clique em **Carregar sem compactação** e escolha a pasta. Para atualizar, troque o conteúdo da mesma pasta e clique em recarregar.

Para usar em janela privada, abra os **Detalhes** da extensão e ligue **Permitir em janelas privadas** (no Chrome, **Permitir no modo de navegação anônima**). A janela privada tem login próprio: entre no portal e no Júpiter dentro dela.

O portal precisa estar publicado com a parte do servidor (rodada 205). Antes disso, a extensão avisa que o portal ainda não a aceita.

## Quando publicar o quê

| O que mudou | Portal | Extensão |
|---|---|---|
| Regras cadastradas | nada | nada |
| `shared/historico` | deploy | pacote novo |
| `shared/bridge.mjs` | deploy | só se o identificador mudar |
| `cerebro.js`, `aquarela.js` | deploy | pacote novo |
| Resto de `extensao/bridge` | nada | pacote novo |

Se leitor ou motor forem diferentes dos do portal, a tela avisa para atualizar a extensão.

## Testes

`tests/extensao/conferencia.test.mjs` (pacote, leitura, consulta e cálculo) e `tests/extensao/browser.test.mjs` (Chromium com portal e Júpiter simulados). `aquarela-parada-browser.test.mjs` confere o desenho em computador lento. `BRIDGE_FOTOS=<pasta>` salva os prints das telas.
