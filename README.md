# GRADIP Plataforma

**B10 — Estrutura Curricular candidata:** configuração, importação CSV/PDF/OCR, revisão, ajustes e preparação da grade no portal da equipe. [Contrato, paridade com o legado e validação](docs/estrutura/README.md). Publicação/homologação real pendentes; o fluxo especial da grade e as áreas de secretarias/docentes permanecem no B11 adiado.


Portal do Aluno e Portal dos Servidores do Serviço de Graduação do Instituto de Psicologia da USP.

## Premissa de implementação

As implementações novas preservam os contratos, as regras de negócio e as funcionalidades estabelecidas em [Sistemas_IPUSP_GoogleScript](https://github.com/caiolunardi/Sistemas_IPUSP_GoogleScript), respeitando as mudanças já autorizadas pelo responsável. A entrega inclui a jornada completa do aluno até o atendimento pela equipe, com configurações, avisos, menu, filtros e acompanhamento pertinentes.

Agentes e mantenedores começam por [AGENTS.md](AGENTS.md) e pela [premissa de paridade com o legado](docs/portal/PREMISSA_DE_PARIDADE_COM_LEGADO.md). Cada pacote deve identificar suas fontes e ligar regras/funcionalidades aos resultados verificados. A possível transferência das fontes antigas como acervo histórico fica para etapa futura, sem execução como parte da plataforma.

## Estado atual — 29/11/2026

O Gerenciador de Pessoas já utiliza a base real autorizada pelo responsável: **624 pessoas, 625 vínculos, 7 setores, 5 caixas institucionais e 168 referências de pastas**. O resultado informado da importação registra 17 migrations, zero violações de FK e preservação da administração mestre. Ver [registro da operação](docs/pessoas/real/OPERACAO_INFORMADA_20261129.json).

| Parte | Situação |
| --- | --- |
| Pessoas | Cadastro conectado ao D1, com busca durante a digitação, ficha, contatos, ingresso, vínculos, cargo/setor e referência Drive. Publicação informada pelo responsável. |
| Acessos | Configuração por pessoa e setor, com níveis por seção/menu conferidos no servidor. Cadastro e cargo não concedem direitos. |
| Trancamento total | Formulário e gerenciador conectados, no ensaio exclusivo da administração, sem ato acadêmico ou e-mail. |
| Login e menu da conta | Login institucional existente. Nesta branch, novo botão Google no menu e acesso pelo contato alternativo atual preparados, ainda aguardando publicação/conferência. |
| Portal do aluno | [Pedidos numa página só](docs/portal/ALUNO_PEDIDOS.md), Informações acadêmicas e Atendimento online (rodada 226, substitui as cinco seções). Links antigos preservados. |
| Conferência de Pessoas | Visão de pendências e informações opcionais, preparada nesta branch e ainda não publicada. |
| Acompanhamento | Meus pedidos no aluno e resumo de atendimento na equipe, preparados nesta branch para o trancamento total. |
| Fila de trancamento | Busca automática, período de recebimento e histórico com responsáveis, preparados para a publicação conjunta. |
| Formulários e períodos | Primeiro bloco publicado nos dois portais e funcionamento confirmado pelo responsável: calendário contínuo/sazonal do TRT, permissões, auditoria e situação no aluno. Total informado de 18 migrations e FK zero. |
| Outros serviços | Prévias ou páginas informativas; as permissões configuradas não implementam os fluxos. |

A publicação do controle de formulários na revisão `057eb8a3` foi informada pelo responsável. Ver [JSON final do operador](docs/portal/FORMULARIOS_E_PERIODOS_PUBLICACAO_INFORMADA_20261129.json).

O estado mais recente desta branch está em [Contexto/ATUAL.md](Contexto/ATUAL.md). Publicação informada pelo responsável, teste local e funcionalidade apenas planejada são registrados separadamente. Os relatos de importação/publicação não equivalem a nova verificação remota independente.

## Dois portais, código compartilhado

| Portal | Worker Cloudflare | Endereço |
| --- | --- | --- |
| Aluno | `gradip-plataforma-beta` | https://gradip-plataforma-beta.gradip-usp.workers.dev |
| Servidores | `gradip-servidores-beta` | https://gradip-servidores-beta.gradip-usp.workers.dev |

A navegação principal usa **somente sidebar**. Abas internas de fluxos como Diplomas são preservadas. O menu da conta fica depois do logotipo USP, com identificação/acessos para consulta, aparência e saída. Etiquetas compartilhadas: Aluno azul, Servidor âmbar e Docente verde.

O catálogo desta branch tem 29 rotas: 15 do aluno, 13 da equipe e uma entrada de laboratório. A API e a matriz de acessos determinam o que cada pessoa pode consultar ou alterar.

## Servidor do IPUSP — acesso preparado

O acesso SSH de Caio foi testado em 04/12/2026. O [guia de acesso e retomada da homologação](docs/infra/SERVIDOR_IPUSP_ACESSO_E_HOMOLOGACAO.md) reúne o comando PowerShell, localização da chave, ambiente Podman rootless e os próximos passos. O [inventário completo para a migração](docs/infra/INVENTARIO_SERVIDOR_IPUSP.md) consolida hardware, memória, CPU, disco, rede, serviços, backups, pendências e roteiro de retomada para o Claude Code. Primeiro concluir e validar o portal no ambiente atual; a adaptação e a implantação no servidor ainda serão preparadas.

## Publicação da instância com dados reais

**Para publicar uma mudança já mesclada, de qualquer computador: `publicar.ps1`.** Ver [PUBLICAR.md](docs/portal/PUBLICAR.md). O operador abaixo continua para cargas de planilhas e para o que depende da pasta privada.

Usar o operador fixado na revisão entregue no chat: [laboratorio/pessoas-reais/README.md](laboratorio/pessoas-reais/README.md). Ele confere o alvo, reutiliza a custódia privada e publica os dois Workers com o binding existente.

**Para instalar o controle de formulários pela primeira vez, usar `ImportarPessoas.ps1 -AtualizarFormularios`**: backup novo, apenas a migration 0050 de metadados e publicação dos dois portais, sem reimportar pessoas. O total passa de 17 para 18 migrations. Ver [operação e contrato](docs/portal/FORMULARIOS_E_PERIODOS.md).

**Para atualizar a interface e o código dos portais após a importação, usar `ImportarPessoas.ps1 -AtualizarPortais`.** Este modo não repete a carga nem aplica migrations; nesta revisão, exige as 18 migrations antes de publicar. O `wrangler deploy` direto na raiz não publica nada: para com erro, de propósito. Não trocar de branch com `git pull origin main` por inferência: usar a revisão fixada do pacote vigente.

A execução ocorre no PC autenticado do responsável. Wrangler usa o perfil padrão: `wrangler login` e `wrangler whoami`, sem `--profile`. Os preparos, fontes reais e segredos ficam fora do Git. A homologação P3/B5 é outro alvo e permanece preservada.

## Desenvolvimento e verificação local

Com Node 22 ou superior e as dependências instaladas:

```sh
npm run dev:aluno
npm run dev:servidores
npm run verificar          # tudo que a CI roda: dados sensíveis, suítes, navegador e P4
npm run verificar:rapido   # sem navegador
```

A cada push na `main` e em cada pull request, a [CI](docs/governanca/CI.md) roda o mesmo `scripts/verificar.mjs`. Como contribuir: [CONTRIBUTING.md](CONTRIBUTING.md); segurança: [SECURITY.md](SECURITY.md).

Os comandos `dev` sem configuração de API exibem as prévias. Para testar a integração sem credenciais externas, os testes de `laboratorio/pessoas-reais/` usam fixtures fictícias e D1/workerd local. O [guia do operador](laboratorio/pessoas-reais/README.md) e os guias de cada incremento registram os pré-requisitos e os resultados reproduzíveis.

Arquivos centrais: `src/` (interface compartilhada), `shared/` (contratos compartilhados), `worker/banco/` (núcleo e módulos), `migrations/` (histórico imutável), `laboratorio/` (operação e testes), `docs/` (contratos e evidências) e `Contexto/` (estado e decisões).

## Método de trabalho

Calibrar o esforço antes da implementação: interface N2-C2; autenticação, autorização e escrita cadastral N3-C2 nos recortes que exigem esses controles. Reutilizar as regras existentes e executar verificações proporcionais ao que mudou. Sem GitHub Actions: validação local e registros vinculados à revisão. Alterações candidatas ficam em branches e PRs próprios, sem merge implícito.

O responsável pediu a auditoria do Claude depois da conferência funcional. As autochecagens do executor ficam disponíveis para essa revisão e não a substituem.

## Próximas evoluções

**Chamados.** Arquitetura ratificada. A [Frente A](docs/chamados/README.md) traz a limpeza de marcas e as travas do adaptador em candidato para revisão. A publicação e as demais etapas continuam pendentes.

**Frente futura, após concluir e validar o portal atual:** [roadmap Laravel e integrações USPdev](docs/portal/ROADMAP_LARAVEL_USPDEV.md), acompanhado do [levantamento de projetos e pacotes](docs/portal/USPDEV_LEVANTAMENTO_2026-12-04.md). Registra etapas, paridade funcional, reaproveitamento, dados, infraestrutura e virada gradual; não inicia migração nem altera a prioridade dos pacotes atuais.

Acompanhamento dos pedidos e resumo de atendimento já estão preparados nesta branch; ver [contrato](docs/portal/ACOMPANHAMENTO.md). Próximas evoluções: expansão gradual dos serviços acadêmicos conectados, notificações por eventos reais e extensão Chrome de apoio no Júpiter. Ver [roadmap](docs/portal/ROADMAP.md) e [pendências](Contexto/PENDENCIAS.md).

## Histórico das prévias visuais

Os registros abaixo descrevem incrementos anteriores. Não substituem o estado atual, os acessos ou o procedimento de publicação acima.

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

Na instância atual com Pessoas reais, a publicação segue o operador descrito acima. Nenhum deploy é realizado ao comitar.


## Prévia da Central de Auditoria
No Portal dos Servidores, rota `#/servidor/auditoria`: eventos sintéticos de formulários dos alunos e gerenciadores, com filtros, antes/depois e panorama. Nada é coletado ou persistido; ver `docs/AUDITORIA_GRADIP_PREVIA.md`. Não altera o Portal do Aluno, Apps Scripts nem o banco em projeto.


## Navegação categorizada — Portal dos Servidores
A sidebar dos servidores possui cinco seções recolhíveis: Painel e auditoria; Atendimento e solicitações; Formação e conclusão; Planejamento acadêmico; Grade colaborativa (prévia). A seção da página atual abre automaticamente. Naquela rodada, os modos Menu/Abas foram preservados e o Portal do Aluno não mudou. Depois, a rodada 139 retirou as abas globais e a rodada 145 reorganizou o aluno por seções. Documentação: docs/NAVEGACAO_SERVIDORES_CATEGORIAS.md.
