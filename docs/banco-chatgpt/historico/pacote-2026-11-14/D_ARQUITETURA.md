# D — Arquitetura geral: separação por responsabilidades

## Decisão de desenho (proposta independente)

A **fonte transacional da plataforma** deve ser um banco relacional com migrações versionadas e restrições executadas na gravação; a **fonte de identidade** é um provedor OIDC validado no Worker; a **fonte de arquivos institucionais** permanece no Google Workspace até aprovação expressa em contrário. Esta divisão evita tanto um banco “grande planilha” como a duplicação de onze servidores independentes.

```mermaid
flowchart TD
 A[Portal do Aluno] --> W[Worker API GRADIP]
 S[Portal da Equipe] --> W
 W --> I[OIDC + validação de sessão]
 W --> G[Autorização e políticas por operação]
 G --> D[(Banco relacional transacional)]
 D --> J[Jobs e comprovantes de integração]
 J --> C[Executor Google Workspace]
 C --> F[Drive e Docs institucionais]
 C --> E[Serviço de correio aprovado]
 C --> D
 D --> R[Leituras filtradas e exportação]
```

## Limites e invariantes

- Portais são clientes não confiáveis: nunca transportam papel, e-mail, conta ou grant autoritativos.
- Worker identifica sujeito OIDC por `(issuer,subject)` e consulta concessões atuais, não somente o estado carregado no login. Uma rota demonstrativa não se converte em autorização.
- **Banco:** custódia de pessoas, vínculos, protocolos, processos, matrículas declaradas, estados, ofertas, histórico, manifesto de anexos e trilha auditável.
- **Google Workspace:** execução de operações de Drive/Docs/Mail sob conta institucional adequada; IDs opacos apenas na camada servidor; pasta por pessoa e referências por processo; nenhuma alteração externa durante uma transação SQL.
- **Integrador assíncrono:** persistir intenção única antes de executar trabalho externo; confirmar por recibo externo; reconciliar resultados incertos; jamais afirmar “e-mail não enviado” se a operação pode ter sido concluída.
- **Dados de leitura pública:** projeções específicas e saneadas para grade e períodos. Nunca compartilhar internamente a mesma resposta que contém ficha de aluno.
- **Ciclos de preparação:** importação Júpiter e regras curriculares são snapshots versionados, não substituição direta do estado publicado.

## Domínios propostos e dependências

1. `identity`: pessoa, identificadores, e-mails, vínculos e contas (fonte central de pessoa, sem presumir e-mail USP perpétuo).
2. `access`: unidades e concessões pontuais; papéis legados viram capacidades por recurso.
3. `curriculum`: programa, currículo revisado, disciplina, regras e vínculos.
4. `requests`: janelas, protocolo, itens, observações e histórico.
5. `degree`: processo de colação com múltiplas etapas; não colapsar processos diferentes da mesma pessoa.
6. `scheduling`: grade ciclo/departamento/oferta, versão e ratificação.
7. `documents`: manifesto do Drive e referências a pedidos/colações; conteúdo binário fora do D1.
8. `integration`: fila, tentativas, comprovantes e notificações.
9. `governance`: auditoria e decisões de migração.
10. `schema`: migrations e linhagem.

Fluxos entre domínios se fazem por **FK e contratos**, não por acesso ilimitado a todas as tabelas. Separar código de aplicação por bounded context, mantendo integridade num banco único até o volume justificar fragmentação. Extensões têm namespaces/tabelas próprios, não novos campos `campo1...campoN` em `academic_request`.

## Alternativas consideradas

- **Planilhas como persistência principal da nova SPA:** transações multi-planilhas, concorrência e integração não atômicas; descartada para o núcleo.
- **Bancos independentes por módulo:** isolamento facilita deploy, mas fragmenta identidade, matrícula, notificação e auditoria; não recomendado sem equipe e contratos maduros.
- **PostgreSQL com RLS nativo:** alternativa material para políticas por sessão, operação complexa e recursos SQL; exige estudo real de implantação e custos; ver P.

## Fonte de prova

`GRADIP_Plataforma/README.md` declara preview sem API/autorização. `Sistemas_IPUSP_GoogleScript/docs/ARQUITETURA_GERAL.md` confirma `ID_INDEX`, planilhas e integração entre Web Apps. Este desenho **não foi implementado no Worker**, é um candidato físico validado só em SQLite local.
