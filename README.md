# GRADIP Plataforma — Laboratório visual beta

Nova interface integrada dos sistemas do Serviço de Graduação do Instituto de Psicologia da USP.

**Estado:** V1.6 — **14 prévias navegáveis de módulos**, inspiradas nos frontends do [repositório Apps Script](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript). Dados inteiramente fictícios. Nenhum módulo foi migrado funcionalmente e nenhum sistema de produção foi modificado.

## Dois portais GRADIP — URLs distintas

**A distribuição acordada é de apenas dois sites; o antigo laboratório foi destinado ao Portal do Aluno.**

| Portal | Worker Cloudflare | Endereço |
| --- | --- | --- |
| Aluno | `gradip-plataforma-beta` | https://gradip-plataforma-beta.gradip-usp.workers.dev |
| Servidores | `gradip-servidores-beta` | https://gradip-servidores-beta.gradip-usp.workers.dev (publicado em 12/11/2026) |

**Mesmo código-fonte:** `src/`, estilos, identidade IPUSP/USP e componentes são compartilhados. O build Vite por modo fixa o público:
- `npm run build` / `npm run build:aluno` → `dist/aluno` → `wrangler.jsonc` (Worker existente).
- `npm run build:servidores` → `dist/servidores` → `wrangler.servidores.jsonc` (novo Worker).

Não usamos mais o Worker `gradip-alunos-beta` previsto anteriormente. O arquivo redundante `wrangler.aluno.jsonc` foi retirado; `wrangler.jsonc` agora é a configuração canônica do **Portal do Aluno**. Assim `npm run build` seguido de `npx wrangler deploy` publica o aluno, não o seletor antigo.

### Publicar no computador do trabalho

Verifique `npx wrangler whoami`: conta `gradip@usp.br`.

```powershell
cd D:\Projetos\GRADIP_Plataforma
git pull origin main
npm run deploy:aluno
npm run deploy:servidores
```

O primeiro comando de deploy atualiza o endereço que já existe para abrir **diretamente no Portal do Aluno**. O segundo cria/publica **um novo endereço para os servidores**, sem alterar o primeiro.

### Testar localmente

```powershell
npm install
npm run dev               # Aluno (padrão)
npm run dev:servidores    # Servidores
npm run dev:laboratorio   # Seleção de público, apenas diagnóstico local
```

Os builds dedicados ocultam a troca de público e redirecionam URLs incompatíveis para o início do painel correspondente. Esta divisão da interface não implementa autenticação. Não há dados nem funções reais até esta fase.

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

## Identidade visual V1.6

A nova camada `src/design/legacy-look.css` aproxima a apresentação do design system oficial dos Apps Scripts: sidebar clara/escura sem gradiente, ícones Lucide do legado, logotipos IPUSP/USP oficiais e abas com barra azul. Esse CSS e os ícones são compartilhados por todas as telas. A diferença entre público Aluno/Servidor continua apenas no menu e nos módulos, nunca na duplicação da infraestrutura.

Créditos/termos dos ícones: `docs/LICENCA_ICONES.txt`.

## V1.7 — Prévia da Grade Horária web (12/11/2026)

A Grade Horária v2.1 do legado foi analisada; a nova demonstração usa o mesmo contrato conceitual de disciplina, mas **somente registros fictícios**. O componente `src/modules/grade-preview.js` e a folha `src/design/grade-preview.css` são compartilhados.

- Aluno: `#/aluno/grade-aluno`, item **Consultas acadêmicas** e card no painel de solicitações.
- Servidor: `#/servidor/grade`, preservando o módulo de consulta existente.
- Semestre de referência, semestre ideal, natureza, dia, modos Semana/Agenda, conflitos visuais e ficha da disciplina.
- Celular inicia no modo Agenda. PDF, edição por secretaria e integração com Sheets ou banco não fazem parte desta prévia.

Mais detalhes: `docs/GRADE_HORARIA_PREVIA.md`.

## V1.9 — Teaser de 2027/1 a partir do XLSX fornecido

O cenário `2027/1` da Grade Horária usa um **snapshot estático, não oficial** de 52 disciplinas selecionadas do arquivo de preenchimento de 2027/1 entregue pelo responsável. A aba `Outros Cursos` e os campos de controle e observações foram excluídos. Os campos vazios não são preenchidos com dados inventados. `2026/2` permanece explicitamente fictício.

Cards e fichas foram aprimorados por natureza: **Obrigatória/verde, Eletiva/azul, Livre/rosa**, com microinterações, glow, modal responsivo e suporte a redução de movimento. Nenhuma operação ou conexão com produção foi adicionada. Consulte `docs/GRADE_HORARIA_PREVIA.md`.

## V2.0 — Teaser do fluxo colaborativo da Grade Horária

Quatro novas telas demonstrativas no **Portal dos Servidores**, com seleção livre de perspectivas (Docente → Secretaria → Ratificação → Graduação) e ações simuladas apenas em memória. O protótipo ilustra como abandonar a circulação de cópias de planilhas entre departamentos. Todos os registros e status dessa área são fictícios; não há banco, credenciais, Júpiter, autorização ou envio.

Detalhes, limitações e pendências: `docs/FLUXO_GRADE_DEPARTAMENTAL_PREVIA.md`. O código está isolado em `src/modules/grade-workflow-preview.js` e `src/design/grade-workflow-preview.css`.

Como publicar o **Portal dos Servidores** após verificação local: `npm run deploy:servidores`. Nenhum deploy é realizado ao comitar.


## Prévia da Central de Auditoria
No Portal dos Servidores, rota `#/servidor/auditoria`: eventos sintéticos de formulários dos alunos e gerenciadores, com filtros, antes/depois e panorama. Nada é coletado ou persistido; ver `docs/AUDITORIA_GRADIP_PREVIA.md`. Não altera o Portal do Aluno, Apps Scripts nem o banco em projeto.


## Navegação categorizada — Portal dos Servidores
A sidebar dos servidores possui cinco seções recolhíveis: Painel e auditoria; Atendimento e solicitações; Formação e conclusão; Planejamento acadêmico; Grade colaborativa (prévia). A seção da página atual abre automaticamente. Nenhuma rota mudou, e os modos Menu/Abas foram preservados. O Portal do Aluno continua inalterado. Documentação: docs/NAVEGACAO_SERVIDORES_CATEGORIAS.md.
