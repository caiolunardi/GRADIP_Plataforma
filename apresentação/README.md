# Apresentação à Congregação do IPUSP — 30/11/2026

> **Área de trabalho independente do produto GRADIP.** Esta pasta **não faz parte da aplicação**, não altera seus contratos, não integra builds/deploys e não substitui a documentação técnica em `Contexto/` e `docs/`.

**Atualização de 28/11:** o [roteiro da apresentação](ROTEIRO_30NOV_PILOTO.md) agora prevê uma jornada funcional de trancamento total, com dados fictícios nos dois URLs beta já publicados, usando banco separado. A publicação e o ensaio final têm conferência própria; os demais módulos mantêm suas classificações.

## Contexto
- **Evento:** reunião da Congregação do Instituto de Psicologia da USP (IPUSP).
- **Data:** segunda-feira, **30 de novembro de 2026**.
- **Tempo concedido:** **15 minutos**, solicitados pelo presidente da Comissão de Graduação para apresentar os projetos em Google Apps Script do Serviço de Graduação.
- **Objetivo:** demonstrar resultados efetivamente alcançados com os sistemas já implantados e encerrar com uma **prévia identificada como protótipo** da futura Plataforma GRADIP e um roadmap institucional.
- **Público:** membros da Congregação, com níveis diferentes de familiaridade com os fluxos e com tecnologia.

## Mensagem principal
**Da automação de rotinas à integração dos serviços de graduação:** soluções que já melhoram processos administrativos e uma visão responsável de continuidade, documentação e evolução institucional.

A tecnologia (Apps Script, Google Workspace, Cloudflare etc.) é **meio**, não resultado em si. Priorizar problemas resolvidos, experiência do aluno e dos servidores, rastreabilidade, ganho operacional e continuidade administrativa.

## Roteiro inicial — sujeito a revisão na semana da reunião
| Tempo | Bloco | Foco |
|---|---|---|
| 0:00–2:00 | Contexto | Problemas anteriores, sem exagero ou críticas pessoais |
| 2:00–9:00 | Entregas já funcionando | Exemplos selecionados de atendimento, gestão acadêmica, colação/diplomas; benefícios demonstráveis |
| 9:00–13:00 | Teaser GRADIP | Dois portais beta e Grade Horária web, **sempre apresentada como protótipo** |
| 13:00–15:00 | Roadmap | Caminho proposto, etapas e critérios de passagem à produção; encerramento institucional |

**Não produzir slides definitivos ainda.** O desenvolvimento dos sistemas continua; perto de 30/11 serão selecionadas demonstrações, capturas, vídeos curtos, roteiro verbal e o deck final.

## Arquivos de trabalho
- [ROADMAP_PRELIMINAR.md](ROADMAP_PRELIMINAR.md) — narrativa da evolução e possíveis fases; **não é compromisso institucional ou cronograma aprovado**.
- [MATERIAIS_E_EVIDENCIAS.md](MATERIAIS_E_EVIDENCIAS.md) — checklist de evidências, recursos, roteiro e apresentação.
- Futuros arquivos de slides, imagens, vídeos e ensaios ficarão neste diretório apenas quando necessários.

## Regras desta pasta
1. **Não tocar** em `src/`, `wrangler*.jsonc`, `package.json`, migrations, banco ou Apps Scripts apenas para preparar slides.
2. Não conflitar com o trabalho paralelo de arquitetura de banco realizado pelo Claude.
3. Distinguir, em qualquer material: **produção existente**, **protótipo visual**, **proposta futura** e **decisão pendente**.
4. Não incluir dados pessoais de alunos, logs sensíveis, credenciais, nomes em prints de processos internos ou documentos restritos.
5. Não inventar resultados, indicadores, aprovações, prazos nem capacidades já implementadas.
6. Revisar o estado real do GitHub e dos sistemas **antes de montar o deck final**; esta pasta contém apenas planejamento da apresentação, não a fonte de verdade do projeto.
7. Não automatizar deploy, nem publicar esta pasta no frontend.

## Critério de sucesso
Em 15 minutos, a Congregação deverá compreender **o que já existe, qual problema resolve, por que importa à gestão acadêmica e qual será o próximo passo**, sem confundir prévia com entrega concluída.
