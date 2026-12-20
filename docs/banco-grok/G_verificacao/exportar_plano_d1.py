#!/usr/bin/env python3
"""Exporta o DDL (instrução por instrução) e batches REAIS do serviço de referência para execução
no D1 local do Miniflare/workerd (d1_miniflare.mjs). Somente dados sintéticos."""
import json, sqlite3, sys, os
import lib, dados_sinteticos, servico as S
from lib import criar_banco, novo_id

def instrucoes(sql):
    out, buf = [], ""
    for linha in sql.splitlines(keepends=True):
        if not buf and (linha.strip() == "" or linha.strip().startswith("--")):
            continue
        buf += linha
        if sqlite3.complete_statement(buf):
            out.append(buf.strip()); buf = ""
    assert not buf.strip(), buf
    return out

ddl = []
for f in lib.arquivos_ddl(True):
    ddl += instrucoes(open(f, encoding="utf-8").read())

capturados = []
real_batch = lib.batch
def capturar(c, cmds):
    capturados.append([[s, list(p)] for s, p in cmds]); return real_batch(c, cmds)
dados_sinteticos.batch = capturar; S.batch = capturar
c = criar_banco()
ids = dados_sinteticos.semear(c, n_alunos=10)
r = S.submeter(c, ids["alunos"][0], "EXCLUSAO_DISCIPLINAS", "2027-1", {"obs": "sintético"}, "k-d1-000000000001",
               itens=[{"disciplina_id": ids["disciplinas"][0], "turma": "T1"}],
               detalhe=("sol_det_exclusao", {"ano_ingresso": 2024, "concluira_no_semestre": 0, "observacoes": None}))
S.transicionar(c, ids["operador"], r["id"], "CONCLUIDO", 1, "k-d1-000000000002")
# executor: reservar e concluir o job de recibo (batches reais)
n_antes = len(capturados)
jid = S.reservar_jobs(c, "exec-d1", maximo=1)[0]
S.concluir_job(c, "exec-d1", jid, {"ok": True}, ids["executor"])
job_batches = capturados[n_antes:]
# batch que deve falhar no conflito de versão (versão 1 já não existe) — capturado sem executar
falha = []
S.batch = lambda c, cmds: falha.append([[s, list(p)] for s, p in cmds])
try:
    S.transicionar(c, ids["operador"], r["id"], "PENDENTE", 1, "k-d1-000000000003", motivo="reabertura sintética")
except TypeError:
    pass  # captura sem execução: a resposta não existe (esperado)
plano = {"ddl": ddl, "semente": capturados[0], "submissao": capturados[1], "transicao": capturados[2],
         "conflito": falha[0], "job_reservar": job_batches[0], "job_concluir": job_batches[1], "sid": r["id"], "aluno": ids["alunos"][0]}
destino = sys.argv[1] if len(sys.argv) > 1 else "/tmp/d1local/plano.json"
json.dump(plano, open(destino, "w", encoding="utf-8"), ensure_ascii=False)
print(f"instrucoes_ddl={len(ddl)} semente={len(plano['semente'])} submissao={len(plano['submissao'])} transicao={len(plano['transicao'])} -> {destino}")
