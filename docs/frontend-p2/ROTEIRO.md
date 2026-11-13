# P2 — testes locais para os dois portais

~~~powershell
cd D:\Projetos\GRADIP_Plataforma
git fetch origin
git switch feat/p2-componentes-ux-20261113
git pull --ff-only
npm install --package-lock=false
npm test
npm run build:aluno
npm run build:servidores
npm run build:laboratorio
npm run dev:servidores
# Depois de testar, encerrar com Ctrl+C e executar:
npm run dev:aluno
~~~

| Caso | Rota e ação | Critério |
|---|---|---|
| P2-B01 | Servidores > Pessoas > Ficha, Tab/Shift+Tab/Escape | foco preso no modal, fundo inert e retorno ao invocador |
| P2-B02 | Grade > aula > modal, scroll, click fora/dentro | corpo não rola atrás; fechar só como previsto |
| P2-B03 | Ajuda em ambos portais | nome acessível, foco e Escape |
| P2-B04 | Gerenciadores > abas: setas, Home, End | tab selecionada e painel vinculado, sem perda de foco |
| P2-B05 | Diplomas e Estrutura > alternar abas | aba oculta fora do Tab; navegação e dados intactos |
| P2-B06 | Aluno > Simular envio sem preencher e depois preenchido | required, aria-invalid, resumo, não informa envio real |
| P2-B07 | Aluno > digitar > sair ou Limpar > Cancelar/Aceitar | campos preservados ao cancelar; só descarta com consentimento |
| P2-B08 | Docente > vagas inválidas/horário faltante > simular | erro localizado e foco primeiro campo; sem submissão |
| P2-B09 | Grade > semestre, dia, visual, mapa calor | aria-pressed e foco coerentes, dados 2027/1 continuam não oficiais |
| P2-B10 | Auditoria > busca sem resultados > tabela | EmptyState, coluna de ações nomeada, teclado na região |
| P2-B11 | Pessoas/Estrutura/Workflow > tabela e filtros | operação acessível em overflow horizontal |
| P2-B12 | 320/390/768/1024/1440 + temas claro/escuro | fonte visible no mobile e sem corte importante |
| P2-B13 | movimento reduzido | sem scroll suave forçado na ação de seção |
| P2-B14 | leitor de tela em modal, Toast e erro | mensagem anunciada e foco dentro do diálogo |
| P2-B15 | Back/Forward com formulário alterado | retorno previsível e confirmação de descarte |

Registrar PASS/FAIL/OBS, browser, viewport, tema, SHA e print se falhar. Não testar com documentos reais. **Proibido** rodar wrangler deploy pela branch P2 antes de nova autorização.
