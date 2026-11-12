# GRADIP Plataforma — Laboratório visual beta

Nova interface integrada dos sistemas do Serviço de Graduação do Instituto de Psicologia da USP.

**Estado:** V1.5 — **14 prévias navegáveis de módulos**, inspiradas nos frontends do [repositório Apps Script](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript). Dados inteiramente fictícios. Nenhum módulo foi migrado funcionalmente e nenhum sistema de produção foi modificado.

## Rodar localmente

Requisitos: Node.js compatível com Vite 7 e npm.

```powershell
npm install
npm run dev
```

Abra o endereço local mostrado no terminal. O build está configurado com `npm run build`. A publicação não é automática.

## Dois painéis distintos

A página de entrada `#/inicio` permite simular **Aluno** ou **Servidor**. Estudantes visualizam apenas solicitações e formulários; servidores visualizam somente gerenciadores e ferramentas internas. **Não é login ou autorização:** o backend futuro terá de validar o perfil e as operações.

## Publicação em três Workers (mesmo repositório)

A divisão entre públicos é feita em **builds próprios**, mantendo um único código-fonte, tema, logotipos e componentes.

| Instância | Build Vite | Worker / configuração | Situação |
| --- | --- | --- | --- |
| Laboratório com seletor de público | `npm run build` | `wrangler.jsonc`, `gradip-plataforma-beta` | Já publicado na Cloudflare |
| Portal do Aluno | `npm run build:aluno` | `wrangler.aluno.jsonc`, `gradip-alunos-beta` | A publicar |
| Portal dos Servidores | `npm run build:servidores` | `wrangler.servidores.jsonc`, `gradip-servidores-beta` | A publicar |

O modo de build fixa a área exibida. Não há seletor ou botão para trocar de público nos Workers dedicados; URLs com rotas do outro perfil retornam à página inicial do perfil fixo. Isso é apenas navegação, não autorização.

### Publicar pelo computador do trabalho

Confirme `npx wrangler whoami`: deve ser a conta `gradip@usp.br`. Depois, nesta ordem:

```powershell
cd D:\Projetos\GRADIP_Plataforma
git pull origin main
npm install
npm run deploy:aluno
npm run deploy:servidores
```

Os novos Workers deverão fornecer os endereços (somente após publicação bem-sucedida):
- `https://gradip-alunos-beta.gradip-usp.workers.dev`
- `https://gradip-servidores-beta.gradip-usp.workers.dev`

A URL laboratorial existente `https://gradip-plataforma-beta.gradip-usp.workers.dev` não é alterada por esses comandos.

**Não divulgar aos alunos como portal funcional ainda:** formulários e dados são fictícios, sem envio real. Antes de habilitar serviços verdadeiros, implantar autenticação, autorização por operação e homologação. O portal dos servidores não pode proteger informações simplesmente escondendo menus.

### Testar localmente

```powershell
npm run dev:aluno
# ou, em outra sessão
npm run dev:servidores
```

## O que dá para experimentar

- Navegação entre 14 telas sem recarregar todo o aplicativo.
- Modo **Menu lateral / Abas**, inclusive em telas pequenas.
- Tema **Sistema / Claro / Escuro** com a implementação de preferência reaproveitada do legado GRADIP.
- Logos IPUSP oficiais em SVG, com variante específica para cada tema.
- Catálogo central de módulos, cards, campos, tabelas, badges, botões, abas e modais.
- Cinco formulários estudantis com etapas e campos adaptados.
- Gerenciadores de Pessoas, Habilitações, Trancamento, Diplomas, Estrutura Curricular e Grade Horária.
- Busca por nome e vínculo, ficha fictícia, abas de processos e ações **simuladas**.
- Ajuda geral compartilhada.

Os botões ilustrativos não enviam pedidos, e-mails, arquivos, nem produzem documentos. **Não há login ou autorização real:** ninguém deve usar esta demonstração para atender alunos.

## Arquitetura visual

```text
src/
├── main.js                     # Inicialização, rotas e interações globais
├── styles.css                  # Layout e componentes de uso comum
├── design/
│   ├── legacy-theme.js         # Mecanismo de tema adaptado do Apps Script
│   └── legacy-theme.css        # Tokens originais GRADIP
├── modules/catalog.js         # Módulos, rotas e formulários de exemplo
├── pages/render.js            # Páginas usando os componentes comuns
└── ui/icons.js                # Ícones de interface comuns
public/assets/                  # Logos SVG oficiais IPUSP/USP
docs/
├── ARQUITETURA.md
└── INVENTARIO_FRONTENDS.md    # Fontes consultadas e cobertura
Contexto/
├── ATUAL.md
├── DECISOES.md
├── PENDENCIAS.md
└── rodadas/
```

A ideia é **um shell, uma folha de estilos e um sistema de tema**. Os módulos alteram somente o conteúdo. Não existem múltiplos HTMLs independentes, nem duplicação do mesmo tema para cada formulário.

## Método leve, por decisão do responsável

- Desenvolvimento diretamente na `main`, sem PR obrigatório.
- Sem GitHub Actions, CI ou suíte de testes obrigatória neste beta.
- **Contexto curto, porém atualizado** em `Contexto/` após mudanças relevantes.
- Mudanças no banco de dados, autenticação, integrações ou tratamento de dados reais exigem planejamento próprio.

## Futuro — ainda não implementado

1. Refinar identidade visual após navegar por todas as prévias.
2. Modelar banco relacional beta com dados fictícios (D1).
3. Integrar Worker e serviços Apps Script auxiliares para e-mail, documentos e auditorias.
4. Avaliar Google Sites como portal institucional de entrada.
5. Validar segurança, homologação e migração gradual, sem tocar nos sistemas atuais até decisão específica.

**Referências:** [inventário dos frontends](docs/INVENTARIO_FRONTENDS.md) · [estado atual](Contexto/ATUAL.md) · [decisões](Contexto/DECISOES.md).

## Identidade visual V1.5

A nova camada `src/design/legacy-look.css` aproxima a apresentação do design system oficial dos Apps Scripts: sidebar clara/escura sem gradiente, ícones Lucide do legado, logotipos IPUSP/USP oficiais e abas com barra azul. Esse CSS e os ícones são compartilhados por todas as telas. A diferença entre público Aluno/Servidor continua apenas no menu e nos módulos, nunca na duplicação da infraestrutura.

Créditos/termos dos ícones: `docs/LICENCA_ICONES.txt`.
