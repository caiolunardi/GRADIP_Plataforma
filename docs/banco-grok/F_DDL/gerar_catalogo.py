#!/usr/bin/env python3
"""Gera 30_catalogo_base.sql: catálogos de referência (sem dado pessoal, sem ID real).
Valores marcados PEND seguem o padrão conservador até decisão do responsável."""
import os
T = "2026-11-13T00:00:00.000Z"
q = lambda v: "NULL" if v is None else (str(v) if isinstance(v, int) else "'" + str(v).replace("'", "''") + "'")
L = ["-- GERADO por gerar_catalogo.py — não editar à mão.", "-- Catálogo base. Nenhum dado pessoal; nenhum ID real.", ""]
def ins(t, cols, rows):
    for r in rows:
        L.append(f"INSERT INTO {t} ({', '.join(cols)}) VALUES ({', '.join(q(v) for v in r)});")
    L.append("")
ins("sys_modulo", ["codigo","nome","descricao","ativo","criado_em"], [
 ("SOLICITACOES","Solicitações de alunos","Núcleo de pedidos",1,T),
 ("COLACAO","Colação de grau e diplomas","Pedidos e processos de colação",1,T),
 ("PESSOAS","Comunidade IPUSP","Cadastro de pessoas",1,T),
 ("CURRICULO","Estrutura e regras curriculares","Currículos, disciplinas, rulesets",1,T),
 ("GRADE","Grade horária","Grade por semestre",1,T),
 ("PLATAFORMA","Plataforma","Acesso, auditoria, integração",1,T)])
ins("sys_parametro", ["chave","valor","tipo","descricao","classificacao","versao","atualizado_em"], [
 ("fuso","America/Sao_Paulo","TEXTO","Fuso de exibição (PER-09)",0,1,T),
 ("ace.cache_permissao_s","60","DURACAO_S","TTL máximo de cache de permissão (ACE-08)",0,1,T),
 ("idempotencia.ttl_s","604800","DURACAO_S","Retenção de chaves de idempotência",0,1,T),
 ("int.lease_s","300","DURACAO_S","Lease de job no executor",0,1,T),
 ("int.backoff_base_s","60","DURACAO_S","Base do backoff exponencial",0,1,T),
 ("ntf.max_cco","49","INTEIRO","Máximo de destinatários em CCO (COL-11)",0,1,T),
 ("colacao.max_arquivos_envio","5","INTEIRO","COL-07",0,1,T)])
P = [("solicitacao","submeter",0),("solicitacao","ler_propria",0),("solicitacao","cancelar_propria",0),
     ("solicitacao","ler",1),("solicitacao","tratar",0),("solicitacao","indeferir",0),("solicitacao","reabrir",0),
     ("pessoa","ler",1),("pessoa","editar",0),("pessoa","decidir_cadastro",0),("acesso","administrar",0),
     ("periodo","configurar",0),("curriculo","ler",0),("curriculo","importar",0),("curriculo","ajustar",0),
     ("regra","editar",0),("regra","ativar",0),("colacao","ler",1),("colacao","tratar",0),("colacao","devolver",0),
     ("colacao","cancelar",0),("documento","enviar",0),("documento","ler",1),("documento","gerar",0),
     ("grade","ler",0),("grade","editar_departamento",0),("grade","conferir",0),("grade","ratificar",0),("grade","publicar",0),
     ("auditoria","ler",1),("integracao","executar",0),("integracao","reconciliar",0),("migracao","executar",0)]
ins("ace_permissao", ["codigo","recurso","operacao","descricao","sensivel","criado_em"],
    [(f"{r}.{o}", r, o, f"{o} em {r}", s, T) for r, o, s in P])
R = {"ALUNO":["solicitacao.submeter","solicitacao.ler_propria","solicitacao.cancelar_propria","documento.enviar","grade.ler","curriculo.ler"],
     "EQUIPE_LEITOR":["solicitacao.ler","pessoa.ler","curriculo.ler","colacao.ler","documento.ler","grade.ler"],
     "EQUIPE_OPERADOR":["solicitacao.ler","solicitacao.tratar","solicitacao.indeferir","solicitacao.reabrir","pessoa.ler","pessoa.editar",
                        "pessoa.decidir_cadastro","curriculo.ler","colacao.ler","colacao.tratar","colacao.devolver","documento.ler",
                        "documento.enviar","documento.gerar","grade.ler"],
     "EQUIPE_ADMIN":["acesso.administrar","periodo.configurar","curriculo.importar","curriculo.ajustar","regra.editar","regra.ativar",
                     "colacao.cancelar","grade.publicar","integracao.reconciliar","auditoria.ler"],
     "SECRETARIA_DEPTO":["grade.ler","grade.editar_departamento","curriculo.ler"],
     "DOCENTE":["grade.ler","curriculo.ler"],
     "CONFERENTE_GRADE":["grade.ler","grade.conferir"],
     "RATIFICADOR_GRADE":["grade.ler","grade.ratificar"],
     "AUDITOR":["auditoria.ler"],
     "EXECUTOR_INTEGRACAO":["integracao.executar"],
     "OPERADOR_MIGRACAO":["migracao.executar"]}
ins("ace_papel", ["codigo","nome","descricao","ativo","criado_em"], [(k, k.replace("_"," ").title(), "Papel base", 1, T) for k in R])
ins("ace_papel_permissao", ["papel_codigo","permissao_codigo"], [(k, p) for k, ps in R.items() for p in ps])
TIPOS = [("EXCLUSAO_DISCIPLINAS","Exclusão de disciplinas","SOLICITACOES","EXC",6,4000),
         ("TRANCAMENTO_PARCIAL","Trancamento parcial de matrícula","SOLICITACOES","TPA",6,4000),
         ("TRANCAMENTO_TOTAL","Trancamento total de matrícula","SOLICITACOES","TTO",0,4000),
         ("ABERTURA_HABILITACAO","Abertura de habilitação","SOLICITACOES","HAB",0,2000)]
rows=[(c,n,m,p,"ALUNO","JANELA","CONFIRMAR","PENDENTE",mx,tx,1,1,T,T) for c,n,m,p,mx,tx in TIPOS]
rows.append(("COLACAO_GRAU","Pedido de colação de grau","COLACAO","PCG","ALUNO","JANELA","CONFIRMAR","RECEBIDO",0,2000,1,1,T,T))
ins("sol_tipo", ["codigo","nome","modulo_codigo","prefixo_protocolo","publico","modo_abertura","politica_duplicidade","estado_inicial",
                 "max_itens_disciplina","max_texto","ativo","versao","criado_em","atualizado_em"], rows)
E=[];TR=[]
for c,*_ in TIPOS:
    E += [(c,"PENDENTE","Pendente",0,1,1),(c,"CONCLUIDO","Concluído",1,0,2),(c,"INDEFERIDO","Indeferido",1,0,3),(c,"CANCELADO","Cancelado pelo aluno",1,0,4)]
    TR += [(c,"PENDENTE","CONCLUIDO","solicitacao.tratar",0),(c,"PENDENTE","INDEFERIDO","solicitacao.indeferir",1),
           (c,"PENDENTE","CANCELADO","solicitacao.cancelar_propria",0),(c,"CONCLUIDO","PENDENTE","solicitacao.reabrir",1),
           (c,"INDEFERIDO","PENDENTE","solicitacao.reabrir",1)]
E += [("COLACAO_GRAU","RECEBIDO","Recebido",0,1,1),("COLACAO_GRAU","EM_CORRECAO","Correção solicitada",0,1,2),
      ("COLACAO_GRAU","ENCAMINHADO","Encaminhado ao processo",1,0,3),("COLACAO_GRAU","CANCELADO","Cancelado",1,0,4)]
TR += [("COLACAO_GRAU","RECEBIDO","EM_CORRECAO","colacao.tratar",1),("COLACAO_GRAU","EM_CORRECAO","RECEBIDO","solicitacao.submeter",0),
       ("COLACAO_GRAU","RECEBIDO","ENCAMINHADO","colacao.tratar",0),("COLACAO_GRAU","RECEBIDO","CANCELADO","solicitacao.cancelar_propria",0),
       ("COLACAO_GRAU","EM_CORRECAO","CANCELADO","solicitacao.cancelar_propria",0)]
ins("sol_estado", ["tipo_codigo","codigo","nome","terminal","conta_como_pendente","ordem"], E)
ins("sol_transicao", ["tipo_codigo","de_codigo","para_codigo","permissao_codigo","exige_motivo"], TR)
CT=[("DADOS_PESSOAIS","HISTORICO","colacao.tratar",0),("HISTORICO","COLACAO","colacao.tratar",0),("COLACAO","DIPLOMA","colacao.tratar",0),
    ("DIPLOMA","ENCERRADO","colacao.tratar",0),("HISTORICO","DADOS_PESSOAIS","colacao.devolver",1),("COLACAO","HISTORICO","colacao.devolver",1),
    ("DIPLOMA","COLACAO","colacao.devolver",1)]
CT += [(e,"CANCELADO","colacao.cancelar",1) for e in ("DADOS_PESSOAIS","HISTORICO","COLACAO","DIPLOMA")]
ins("col_transicao", ["de_etapa","para_etapa","permissao_codigo","exige_motivo"], CT)
D=[("SOLICITACAO.CRIAR","SOLICITACAO","MEDIA"),("SOLICITACAO.TRANSICIONAR","SOLICITACAO","MEDIA"),("SOLICITACAO.CORRIGIR","SOLICITACAO","MEDIA"),
   ("SOLICITACAO.COMENTAR","SOLICITACAO","BAIXA"),("SOLICITACAO.LER","SOLICITACAO","BAIXA"),("PESSOA.LER","CADASTRO","MEDIA"),("PESSOA.CRIAR","CADASTRO","ALTA"),
   ("PESSOA.ALTERAR","CADASTRO","ALTA"),("CADASTRO.DECIDIR","CADASTRO","ALTA"),("ACESSO.CONCEDER","ACESSO","CRITICA"),
   ("ACESSO.REVOGAR","ACESSO","CRITICA"),("ACESSO.NEGADO","SEGURANCA","ALTA"),("SESSAO.ABRIR","ACESSO","BAIXA"),("SESSAO.REVOGAR","ACESSO","MEDIA"),
   ("PERIODO.ALTERAR","CONFIGURACAO","ALTA"),("CURRICULO.IMPORTAR","CURRICULO","ALTA"),("CURRICULO.AJUSTAR","CURRICULO","ALTA"),
   ("REGRA.ALTERAR","CURRICULO","ALTA"),("REGRA.ATIVAR","CURRICULO","CRITICA"),("COLACAO.TRANSICIONAR","COLACAO","ALTA"),
   ("DOCUMENTO.ANEXAR","DOCUMENTO","MEDIA"),("DOCUMENTO.REMOVER","DOCUMENTO","ALTA"),("DOCUMENTO.GERAR","DOCUMENTO","MEDIA"),
   ("GRADE.ALTERAR","GRADE","MEDIA"),("GRADE.SUBMETER","GRADE","ALTA"),("GRADE.PUBLICAR","GRADE","CRITICA"),
   ("INTEGRACAO.JOB_CONCLUIR","INTEGRACAO","BAIXA"),("INTEGRACAO.JOB_FALHAR","INTEGRACAO","MEDIA"),("INTEGRACAO.DIVERGENCIA","INTEGRACAO","ALTA"),
   ("MIGRACAO.APLICAR","MIGRACAO","CRITICA"),("CONFIGURACAO.ALTERAR","CONFIGURACAO","ALTA"),("AUDITORIA.SELAR","SEGURANCA","BAIXA")]
ins("aud_dicionario_evento", ["codigo","categoria","criticidade","descricao","criado_em"], [(c,k,v,c.lower(),T) for c,k,v in D])
ins("doc_tipo", ["codigo","nome","mimes_permitidos","max_bytes","classificacao","ativo"], [
 ("COLACAO_DOCUMENTO","Documento do pedido de colação",'["application/pdf","image/jpeg","image/png"]',10485760,3,1),
 ("EQUIPE_ANEXO","Anexo da equipe",'["application/pdf","image/jpeg","image/png"]',15728640,3,1),
 ("DOCUMENTO_GERADO","Documento gerado por modelo",'["application/pdf","application/vnd.openxmlformats-officedocument.wordprocessingml.document"]',26214400,2,1)])
ins("doc_modelo", ["codigo","nome","recurso_chave","versao_modelo","ativo"], [
 ("CERTIFICADO_CONCLUSAO","Certificado de conclusão","TEMPLATE_CERTIFICADO_ID",1,1),
 ("OFICIO_DIPLOMA","Ofício de encaminhamento de diploma","TEMPLATE_OFICIO_ID",1,1),
 ("LISTA_FORMANDOS","Lista de formandos","TEMPLATE_FORMANDOS_ID",1,1)])
ins("ntf_modelo", ["codigo","assunto","corpo","versao_modelo","ativo"], [
 ("RECIBO_SOLICITACAO","Recebemos sua solicitação {{protocolo}}","Texto a definir pela equipe.",1,1),
 ("SOLICITACAO_CONCLUIDA","Solicitação {{protocolo}} concluída","Texto a definir pela equipe.",1,1)])
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "30_catalogo_base.sql"), "w", encoding="utf-8").write("\n".join(L))
print("linhas INSERT:", sum(1 for l in L if l.startswith("INSERT")))
