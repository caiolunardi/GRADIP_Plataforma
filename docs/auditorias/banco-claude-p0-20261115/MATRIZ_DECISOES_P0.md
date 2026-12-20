# P0 — Revisão independente das 29 decisões DP-01 a DP-29

**Origem:** docs/banco/RISCOS_E_LACUNAS.md, §2.2, PR #13 @ 0bfa1b9b94eedaefad32e6d943ce6a7be37fd7b9.
**Status:** juízo do auditor, **não** aceite humano. Ninguém autorizou mudanças de schema ou operações remotas.

**S** = recomendação tecnicamente sustentada no estágio atual; **C** = sustentada condicionalmente, requer evidência/limitação expressa; **R** = recomendação deve ser revista antes do gate indicado. Nenhuma marca equivale a APROVADO.

| DP | Juízo | Avaliação independente / alternativa ou condição que não pode ser omitida | Gate |
| --- | --- | --- | --- |
| **01** PR para banco e revisão independente | S | Coerente com decisão humana D-015: PR, revisão, aceite e deploy separados. Detalhes do checker ainda precisam do aceite do responsável. | P0/P1 |
| **02** contas de setor somente LEITOR | S | Protege responsabilização individual; alternativa à conta compartilhada é uma identidade nominal por servidor com vínculo de setor. | P3 |
| **03** nome social por expansão posterior | C | Só aceitável se a interface/identidade real ainda não for implantada; preservar espaço para exibição e sigilo do nome civil. Consultar política USP aplicável. | P4 Pessoas |
| **04** flexão neutra em documentos | C | Depende dos modelos oficiais e da autoridade que os assina. O schema deve permitir configuração futura, mas sem inventar concordância. | P4 Diplomas |
| **05** prefixos por tipo de pedido | C | Definição por tipo adequada; exigir unicidade global, estabilidade histórica e plano de migração do protocolo legado. | P4 de cada tipo |
| **06** identificação pendente em todos os pedidos | R | Boa intenção de não fazer o aluno perder prazo, mas generalização pode gerar solicitações sem vínculo legítimo. Alternativa: política por serviço, recepção provisória isolada e controle de abuso. | P4 de cada tipo |
| **07** código de habilitação canônico com 4 dígitos | S | Adequado ao Júpiter documentado. Preservar zeros à esquerda e tabela explícita de equivalências; não converter para inteiro. | P2 |
| **08** anexo direto ao adaptador Google | C | Evita armazenamento pessoal na Cloudflare, mas exige prova de autenticação, CORS, MIME/assinatura, tamanho, quota e confirmação do arquivo. Alternativas temporárias devem ser reavaliadas após ensaio. | P3/P4 Colação |
| **09** selo encadeado e âncora externa | C | Melhora detecção de adulteração, mas não é WORM; precisa custodiante independente, horário, chave/algoritmo, cobertura da cadeia e recuperação ensaiada. | P3 |
| **10** navegação curta sem termos de busca | S | Minimização adequada, mas diverge da captura de busca do legado de Habilitações. Registrar mudança deliberada na matriz de regras e aplicar prazo aprovado. | P3 |
| **11** base legal e prazos de guarda pendentes | C | Correto solicitar decisão institucional. Não expurgar dados sintéticos por ausência de política é diferente de permitir retenção indefinida de dados reais. | P6 |
| **12** auditoria legada arquivada no Drive | C | Preservar o formato e a cadeia evita falsificação do selo; exigir inventário, cadeia de custódia, acesso, hash de exportação, restauração e consulta durante transição. | P5 |
| **13** grades anteriores indexadas e depois importadas | C | Boa migração progressiva; verificar requisito de consulta pública ao histórico e assegurar que a ausência temporária das linhas seja comunicada. | P5 Grade |
| **14** pendência por requer_acao_equipe | C | Bom critério transversal. Exige política por estado/tipo, testes contra diferentes contadores legados e transição apropriada de estados. | P4 |
| **15** conclusão vigente, histórico completo | S | Evita perda de histórico após reabertura; exigir apresentação que diferencie data da primeira e da última conclusão. | P4 Habilitações |
| **16** Free/Paid por medições | S | Não escolher plano sem workload realista. Medir CPU, reads/writes, crescimento, picos, restauração e risco de custo; manter PostgreSQL como comparador. | P1/P2/P6 |
| **17** jurisdição e local dos dados | S | Decisão exclusiva da instituição antes de dados reais. Não presumir que a plataforma permita escolher região brasileira. | P6 |
| **18** ambiente isolado para ensaio da migração | S | Reduz risco de contaminar homologação e produção. Tratar o ambiente e backup como dados pessoais se importação real for autorizada. | P5 |
| **19** encaminhamento automático após o batch | R | Não depender apenas da duração de uma requisição ou da abertura manual de página. Alternativa mais robusta: outbox durável, agendamento/reconciliação, retentativa e detecção de pendências. | P4 Colação |
| **20** múltiplos conjuntos ativos => CONFERIR | S | Resposta conservadora evita decisão automática sem critério; exigir histórico do aluno que permita provar eventual desempate. | P4 Diplomas |
| **21** N3 omitido, N2 na auditoria | C | N3 jamais em valores de audit; N2 não deve ser copiado indiscriminadamente: necessidade, mascaramento, leitores, prazo, expurgo autorizado e risco de busca. | P3 |
| **22** um vínculo ativo por pessoa/tipo | R | Restrição de domínio ainda precisa de exemplos reais: um aluno ou docente pode ter vínculos concorrentes do mesmo tipo? A regra não deve ser imutável antes da resposta. Alternativa: chave composta tipo+contexto+período. | P2 |
| **23** um e-mail pertence a uma pessoa | C | É adequado para associação automática única, mas e-mail reutilizado/compartilhado e troca de vínculo pedem fila de conflito e identidade OIDC imutável. Não deduplicar pessoas por e-mail sozinho. | P2 |
| **24** reenvio da grade preservando preenchimento | R | Preservar por disciplina_id evita retrabalho, mas mudança de oferta, tipo, carga, semestre ideal, docente ou turma pode invalidar dados existentes. Alternativa: diff por campo e ratificação de alterações incompatíveis. | P4 Grade |
| **25** backup diário fora da Cloudflare | C | Bom objetivo; execução em Worker e Drive precisa de medida de CPU, custo, sigilo, periodicidade, criptografia quando aplicável e principalmente ensaio de restauração com RPO/RTO. | P6 |
| **26** incorporar pessoa com reações no mesmo batch | R | Preserva unicidade, mas pode abranger diversos módulos e grande volume, com colisões entre processos/arquivos. Alternativas: estado de incorporação auditado, mapa de aliases e resolução explícita antes da troca de referências, sem quebrar histórico. | P2 |
| **27** encerramento de colação inviável com motivo | C | Fluxo útil; exigir estado, motivo revisado, comunicação e separação de cancelamento do diploma e do pedido. | P4 Colação |
| **28** texto livre do aluno fora do recibo | S | Minimização apropriada; garantir consulta autenticada ao texto e transparência ao aluno. | P4 de cada tipo |
| **29** grade pública durante preenchimento | R | Reprodução do legado não demonstra autorização de publicar informação ainda não ratificada. Definir versão publicada versus rascunho e etiqueta explícita, com escolha do responsável e secretarias. | P4 Grade |

## Conclusões da matriz

- **Requerem revisão efetiva antes dos gates:** DP-06, DP-19, DP-22, DP-24, DP-26 e DP-29. São divergências de recomendação, não reprovações automáticas do P0.
- **Aprovação humana P0:** DP-01, ADR-B001 a B010, princípios propostos e ordem dos módulos P4. Não tratar como decididos por este documento.
- **Antes de implementar a base compartilhada (P2):** DP-07, DP-22, DP-23 e DP-26 afetam restrições e relações; precisam de fechamento fundamentado.
- **Antes de autenticação/integrações (P3):** DP-02, DP-09, DP-10, DP-21 e segurança da revogação no contrato de escrita.
- **Antes de qualquer dado institucional real:** DP-11, DP-17 e DP-25, além da decisão de infraestrutura DP-16 e autorização específica de migração.

## Regra para a correção

Ao fechar uma DP, registrar texto da decisão humana, escopo, versão do contrato, mudança em DDL/regras, teste e efeito sobre consumidores. A escolha do auditor não altera nenhum ADR da proposta Claude.
