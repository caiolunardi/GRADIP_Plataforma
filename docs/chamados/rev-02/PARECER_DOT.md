# CHAMADOS-REV-03 — Conferência independente da correção REV-02

**Data:** 27/12/2026. **Base operacional observada em main:** `af0fcd6e4f451c74667c8df7223e4c1cec37f13a` (PR #151). **Veredito: APTO COM RESSALVAS para aceite documental (etapa 0).** Não apto a publicação. Nenhuma implementação, migration, ativação, ou atualização de Apps Script foi autorizada nem executada nesta conferência. A arquitetura não precisa de nova rodada ampla. A ratificação e a autorização da Frente A continuam sendo atos do responsável.

## Evidência recebida e conferência

- Claude (25/12): arquitetura definitiva CHAMADOS-ARQ-01; Antigravity/Helium: AUD-01, 22 achados (3 críticos, 8 altos, 8 médios e 3 baixos); remediação documental em cópia local. Claude REV-02: 10 tratamentos suficientes, 11 parciais, 1 insuficiente e 20 novos achados. Em 25/12, Caio aceitou a opção A, seis recomendações e ressalvas relativas ao noreply e aos limites sem impedir pedidos legítimos. Claude devolveu a correção em 27/12.
- ZIP original `CHAMADOS-REV-02_PACOTE_CORRIGIDO.zip`, 42.899.668 bytes, SHA-256 `c82c2b5cc0e236e6da5d7cc8aee5d12631c63708a830342f391174793066f836`. 345 arquivos, CRC íntegro, 344 entradas do manifesto SHA-256 conferidas, sem arquivo extra não explicado. Os cinco arquivos avulsos recebidos são idênticos aos internos do ZIP. 326 PNGs válidos: 316 capturas (158 telas x 2 temas) e dez antes/depois. Inspecionei as 14 capturas refeitas (sete telas nos dois temas), não recapturei as restantes. A alegação de 302 capturas inalteradas é do produtor; o ZIP anterior não foi disponibilizado nesta sessão para comparação byte a byte. O pacote original completo permanece preservado na conversa privada de 27/12; o repositório registra os textos, a maquete, os roteiros e os logs sem duplicar os 42 MB de capturas. A maquete SHA-256 `be778847b0055c7b64be024748b9d455014163d55ca787a7f543062d7db6e12d` coincide com o relatório.
- Logs JSON: 52 registros distintos por versão (25 casos, temas claro/escuro e tamanhos previstos); primeira 22/52, revisada 14/52, corrigida 52/52. Conferi o roteiro, os resultados, a sintaxe de ambos os scripts HTML e dos quatro MJS, além dos blocos alterados da maquete e capturas. Não repeti a suíte de navegador nesta sessão: o Chromium local não está instalado funcionalmente. Os 52 passes são a execução do Claude, não uma nova execução do Dot; não provam funcionamento do backend.
- Comparei a matriz dos 20 achados com os contratos da arquitetura e a alocação AT da seção 18.2 com o cronograma. Os conjuntos AT por etapa coincidem. Recuperei também o parecer AUD-01 original, que não estava no ZIP (SHA-256 `507f05aac0a5196f6fa06f215c95f8ba92f67d49bace6dce08f00e87839b4648`); os 22 IDs continuam rastreáveis pela matriz de remediação. O parecer original integral fica preservado no acervo privado, não é necessário relê-lo a cada rodada.
- Conferência dirigida do código em main: `adaptador/apps-script/Nucleo.js` 62–110 (marca antes/depois do Gmail) e 247–275 (pasta); `Codigo.js` 63–70, 155–166, 183–207 e envio direto; `worker/banco/modulos/int.mjs` 61, 88–111, 193–230, 240–275, 313–319; `worker/banco/api.mjs` 182–198. Essas fontes confirmam os pontos de partida, não as correções operacionais (que ainda não existem).

## Conferência do delta: 20/20 tratados na especificação ou maquete

| Achado | Parecer sobre o tratamento | Gate que permanece |
|---|---|---|
| REV-01 | Limpeza depende de ENVIADA + tarefa CONCLUIDA + id correspondente + idade pelo banco; marca incerta não apagada. Espaço pré-reserva e falha da segunda gravação explícitos. | F-11, AT-14A e ensaio no Google. |
| REV-02 | Cancelamento no batch da transferência, rechecagem antes da reserva, sem alterar reservadas(); janela já reservada explicitada. | AT-14B nas 1B/2. |
| REV-03 | Rota A preservada; Frente C independente, desligada e opcional para etapa 2. | AT-05A na A/C; AT-05B/C só C; errata abaixo. |
| REV-04 | Núcleo próprio cha, eventos, pastas e reações, sem reconstruir sol_solicitacoes. | AT-26, etapa 2. |
| REV-05 | Estado de resposta/nota isolado por pedido/aba e perspectiva; descarte persistente, retenção nova e anexos; quatro defeitos adicionais tratados. | M-01–11 reportados; AT-03/U-11 no produto, com duas identidades reais distintas. |
| REV-06 | ATE.NOTIFICACAO.REENVIAR inclui ligação dip_comunicacoes, mantém mestre-only de INT e alcance por pedido. | AT-06. |
| REV-07 | Alcance nos resultados e totais de MIX/DIP, inclusive subconsulta de disciplinas. | AT-19, 1B. |
| REV-08 | Resumo opcional, desligado, dia útil, etapa 2. | AT-22. |
| REV-09 | AT-04/05/14 separados; testes de diferentes etapas definidos. | Preservar cada gate; não repetir indiscriminadamente. |
| REV-10 | Locks distintos por ciclo e arquivo, proteção de pasta curta; serialização de arquivos. | AT-04A, concorrência real e nenhuma aquisição reentrante. |
| REV-11 | Calendário único editado pelo mestre, só leitura chefia; peculiaridade eliminada. | M-19 reportado / AT-15. |
| REV-12 | Verificação por ritmo, não teto por chamado; sem perder texto/anexos; espera limitada. | AT-23/16; limites técnicos globais de externos são distintos. |
| REV-13 | Desligar admissão não esconde chamados abertos; 1B não desliga enquanto houver chamados abertos. | AT-24. |
| REV-14 | Checklist gov.br desmarcado e obrigatório, métodos separados; servidor precisa validar. | M-16/17 reportados / AT-25; regra institucional pendente. |
| REV-15 | Transferência ao próprio parecerista cancela o parecer e a espera; desfazer restaura ambos. | M-14/15 reportados / AT-17. |
| REV-16 | Códigos técnicos removidos, complemento visível, Ctrl+Enter na aba ativa. | M-12/13/18/20 reportados, teste real de acessibilidade. |
| REV-17 | AVI-R02 acrescenta arquivos ausentes PT/EN e exige busca final. | AT-13, verificar inventário ao implementar. |
| REV-18 | Segregação Financeiro/Graduação aplicada nas duas direções, bloqueio individual prevalece. | AT-08, 1A. |
| REV-19 | Gmail sem hd; outros domínios geridos exigem hd; identidade sem vínculo, sessão/reautenticação. | AT-11, 5. |
| REV-20 | D-22 bloqueia 5; saídas seguras para demais; FK recontada no ensaio da 6. | AT-20, etapa 6; decisões institucionais nas etapas próprias. |

## Ressalvas de leitura vinculantes antes de implementar (não reabrem decisões)

1. **Noreply é objetivo, não requisito de entrada da etapa 2.** ARQ AVI-R01, tabela 15.1, 18.1 e anexo 22 conservam formulações categóricas antigas sobre o remetente. Prevalecem N-06, a Frente C independente e as cláusulas explícitas de fallback da seção 15.1 e F-08. A rota A atual pode permanecer mesmo depois da etapa 2; nenhuma mudança em remetente, escopo Google, destinatário ou Reply-To na Frente A. O remetente real da rota B só será considerado provado após AT-05B.
2. **Rascunho protegido por identidade autenticada, não por papel.** A demonstração usa `s.ver` (perspectiva fixa da maquete) como prefixo da chave; M-11 alterna servidor/chefia. Isso não demonstra duas pessoas com o mesmo perfil. No produto, a chave deve incluir identidade/sessão + pedido/parecer + aba, limpar/migrar de forma segura ao trocar de conta e recusar acesso servidor-side. Acrescentar ao AT-03: duas pessoas com o mesmo papel e acesso sucessivo ao mesmo pedido, incluindo arquivo, nota e resposta retida. Nenhum dado de uma sessão fica para outra.
3. **F-11 é ensaio sob volume definido, não promessa de armazenamento ilimitado.** Uma acumulação indefinida de marcas incertas não estabiliza necessariamente após 35 dias. Medir volume/base e dobro, registrar ocupação/pico e tempo de retomada após 3 dias de indisponibilidade; diante de capacidade insuficiente, preservar as marcas e a fila, não reservar nem apagar para liberar espaço à força. Provar caso de falha de conclusão depois de Gmail aceitar e falha da segunda marca; reserva Gmail vencida permanece incerta e não reenvia automaticamente. Reenvio deliberado exige nova confirmação humana, sem reutilizar autorização passada como permissão de retry. Não usar 500 placeholders individuais no D1: lotes limitados ou JSON parametrizado, validar formato e escopo do adaptador. Esses são critérios para a implementação, não evidência já obtida.

A D-27 continua recomendada para dimensionar a 1A (8 pessoas/até 300 pedidos é hipótese), sem bloquear a arquitetura nem a Frente A. As demais pendências continuam nas etapas próprias: D-56, D-22, D-09, saídas institucionais D-15/16/21 e cadastros de chefias/pareceristas/verificadores. O site novo não deve prometer chamados públicos antes da homologação e da URL definitiva.

## Escolhas da seção 4 da matriz

Favorável à Frente C isolada; mensagens prontas acrescentadas sem sobrescrever; arquivos serializados (lock de pasta preservado); indicador de envio parado a partir da 1B; calendário mestre sem captura independente (especificação já define operação e gate); quatro correções adicionais da maquete pertinentes. São detalhes de projeto submetidos à ratificação final de Caio, não mudanças de regras acadêmicas.

## Próximo passo

Ratificar a etapa 0 em PR exclusivamente documental. Após autorização expressa da Frente A, desenvolver somente a limpeza/locks do adaptador e a rota de conferência. Frente B pode seguir em PR próprio após confirmação do Painel Financeiro; Frente C depois da A em produção e homologação própria. 1A observação, 1B recusa e etapa 2 somente conforme pré-requisitos. Nenhum merge, deploy, migração remota, e-mail real ou operação de dados institucionais por inferência deste parecer.
