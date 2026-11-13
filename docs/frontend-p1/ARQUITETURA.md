# Fronteiras de frontend após a P1

## 1. Topologia preservada

```text
index.html  +  Vite --mode aluno | servidores | laboratorio
  src/main.js (entry, bootstrap e delegação; sem serviço institucional)
   ├─ modules/catalog.js (metadados de páginas e perfis de exibição)
   ├─ modules/routes.js (hash -> view/audience, SEM autorização)
   ├─ pages/render.js (shell e páginas genéricas)
   │   ├─ ui/icons.js
   │   ├─ ui/escape.js (esc central)
   │   ├─ modules/grade-preview.js (consulta; snapshot 2027/1)
   │   ├─ modules/grade-workflow-preview.js (fluxo demonstrativo)
   │   └─ modules/auditoria-preview.js (eventos fictícios)
   ├─ ui/view-state.js (forma do estado efêmero)
   ├─ ui/focus.js (DOM focus snapshot/restore)
   ├─ ui/route-lifecycle.js (título/foco da rota)
   ├─ ui/render-guard.js (falha de composição local)
   └─ design/legacy-theme.js + sete arquivos CSS importados
  ui/feedback.js (contrato novo; adoção nas páginas fica para P2)
```

**Modelo efetivo:** strings de HTML renderizadas em `.content-body.innerHTML` e delegação global de `click/input/change/submit/keydown/hashchange`. P1 não transforma o sistema em React nem introduz reconciliador. A orquestração central foi desacoplada por contratos pequenos e puros para refatoração futura sem alteração do algoritmo acadêmico.

## 2. Responsabilidades e invariantes

| Limite | Pode fazer | Não pode fazer | Contrato/critério LUX |
|---|---|---|---|
| `catalog.js` | título, perfil de menu, fixture de tela, seção ilustrativa | autorização real, identificação institucional | LUX-001/010 |
| `routes.js` | canonicalizar caminhos e modo de apresentação | validar usuário/permissões | LUX-010/041 |
| `main.js` | registrar listeners 1×, coordenar paint/rota, comunicar eventos, manter modal do beta | gravar no banco, administrar identidade, adicionar listeners por linha | LUX-010/011/032 |
| `view-state.js` | estruturar `view/tab/grade/workflow/audit/navMode` | manter dados acadêmicos persistidos, API cache, PII | LUX-010/052/082 |
| `focus.js` | snapshot de controle antes de repintar, restaurar equivalente, evitar recomeçar pelo BODY | prometer controle total de acessibilidade do modal | LUX-031/032 |
| `route-lifecycle.js` | título de documento e destino de foco por troca de rota | permissão/controle de banco | LUX-032/041 |
| `render-guard.js` | conter exceções do renderizador e desenhar alerta genérico | imprimir erro/stack/valor de dados na UI | LUX-004/083/093 |
| `escape.js` | escapar caracteres para texto e atributos quoted; templates escapados | validar URL, sanitizar HTML arbitrário, usar em JavaScript inline | LUX-080 |
| `feedback.js` | UI semântica para estados definidos e mensagens escapadas | afirmar envio real na prévia; validar regra acadêmica | LUX-022/054/072/093 |
| `render.js`, `grade*`, `auditoria` | compor HTML e dados de prévia, preferir esc para qualquer dado | assumir que dado de API é confiável por vir do backend | LUX-011/020/080 |
| CSS `design/*` e `styles.css` | identidade GRADIP, temas e variações documentadas | modificar norma Lunaris DEV | LUX-021/111 |

## 3. O que permanece acoplado (não mascarar)

- `main.js` ainda conhece todos os `data-*`, e `render.js` concentra vários renderizadores: a separação **é parcial**, não arquitetura B plena.
- O estado do formulário do aluno ainda vive no DOM; navegação pode descartar dados digitados. P1 adiciona captura de foco em repintura **da mesma rota**, não rascunho persistente nem confirmação de descarte. CFUX-007/P2.
- Modal com `role=dialog` continua sem foco contido/inert; Tabs ainda não oferecem setas/tabpanel. Esses defeitos não foram declarados resolvidos na P1.
- Funções `button/panel/note` de `render.js` aceitam HTML confiável construído pelo código. P1 centraliza escaping, mas a adoção universal de `safeHtml` e typed fragments por componentes é trabalho de P2.
- `ui/feedback.js` está pronto como receita de estado, mas páginas mantêm seus estados demonstrativos atuais para evitar regressão ampla.
- Os dois bundles ainda incluem componentes do outro perfil, e a Grade ainda renderiza visões múltiplas; desempenho atual não justificou mudar esses detalhes.
- Dados de Grade 2027/1 e demais cenários continuam exatamente como na baseline.

## 4. Limite tecnológico

**A + elementos B pontuais:** Vite, ES modules e CSS, contratos testáveis e acesso a DOM explícito, sem novas dependências de runtime. Adoção futura de TypeScript/biblioteca leve depende de benchmark e ADR. CSS por camadas e extração do `main.js` são possibilidades, não condições para esta P1.

## 5. Backend futuro

As futuras API de autenticação Google, autorização server-side, D1 e Apps Scripts não existem nesta branch. A P1 **não** inventa shapes JSON, endpoints, dados pessoais, estratégia de migration ou autorização pelo navegador. Quando houver backend, contratos `data/error/loading/permission` devem ser desenhados com a frente de dados e com segurança por operação.
