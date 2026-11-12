# Pendências — GRADIP Plataforma

## V1.3 — Feedback e refinamento imediato

- [ ] Executar `npm install && npm run dev` e verificar o funcionamento visual em navegador.
- [ ] Navegar por todas as 14 telas e testar pesquisa, abertura de fichas, abas, modal de ajuda e tema Sistema/Claro/Escuro.
- [ ] Comparar com os sistemas atuais: tipografia, logos, cabeçalho, menu lateral, botões, abas, filtros, cards, modais e formulários.
- [ ] Ajustar a fidelidade dos módulos que o responsável considerar prioritários.
- [ ] Verificar a apresentação em celular e tela menor.
- [ ] Executar `npm run build` localmente; corrigir eventual erro.
- [ ] Decidir o primeiro deploy experimental Cloudflare, sem dados reais.
- [ ] Avaliar Google Sites como portal mais adiante, sem pressupor iframe autenticado.

## Componentes legados não adaptados funcionalmente

- [ ] Histórico Escolar (análise e parser).
- [ ] Importação e preparação avançadas da Estrutura Curricular.
- [ ] Regras e configurações dos formulários no Painel de Servidores.
- [ ] Contagem e atendimento no Painel de Solicitações.
- [ ] Conteúdo completo das centrais de ajuda por sistema, se for útil.

## V2 / V3 — Não começar automaticamente

- [ ] Levantar entidades e contratos de dados, sem copiar dados reais.
- [ ] Modelar banco SQL beta de pessoas, e-mails, vínculos e atribuições.
- [ ] Estudar login Google validado e integração híbrida com Apps Script.
- [ ] Planejar backups e migração gradual somente após validação.

**Fluxo:** commits diretos na main, sem CI nem PR obrigatório. Contexto curto e fiel ao que realmente foi implementado.

## Conferir divisão de públicos
- [ ] Acessar entrada `#/inicio` e escolher visualização aluno; deve mostrar somente formulários/solicitações.
- [ ] Escolher visualização servidor; menu não pode conter formulários de alunos.
- [ ] Validar URLs `#/aluno/diplomas` e `#/servidor/colacao-form`: devem redirecionar às respectivas páginas iniciais.
- [ ] Antes de dados reais, implementar autorização verdadeira no backend.

## Conferência V1.4 — identidade institucional
- [ ] Conferir marca IPUSP azul no modo claro e branca no modo escuro, sem corte ou distorção.
- [ ] Conferir logotipo USP no canto direito nos dois temas, sem overflow em celular.
- [ ] Comparar cores, sidebar, abas, ícones e cards com os aplicativos Apps Script existentes.
- [ ] Avaliar se a aparência da sidebar deve continuar lateral em todas as telas ou imitar o seletor de abas dos gerenciadores.
