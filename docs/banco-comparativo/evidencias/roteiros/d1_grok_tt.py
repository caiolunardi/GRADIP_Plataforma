#!/usr/bin/env python3
"""Confronto do mandato 03: exporta, para o D1 local, a conclusão de um pedido de Trancamento
Total na proposta Grok (PR #1, 1e6297b), com a camada de serviço do próprio autor. Mesmo método do
exportador do autor (G_verificacao/exportar_plano_d1.py): DDL instrução por instrução e os batches
reais do serviço, capturados enquanto rodam no SQLite. Dados sintéticos.
Uso: python3 d1_grok_tt.py <caminho de G_verificacao> <saida.json>"""
import json, os, sys
G = os.path.abspath(sys.argv[1]); sys.path.insert(0, G)
import lib, dados_sinteticos, servico as S
from lib import criar_banco
import sqlite3

def instrucoes(sql):  # a mesma função de G_verificacao/exportar_plano_d1.py (lá ela roda no import, por isso a cópia)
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
capturados = []; leituras = []
real_batch = lib.batch
def capturar(c, cmds):
    capturados.append([[s, list(p)] for s, p in cmds]); return real_batch(c, cmds)
dados_sinteticos.batch = capturar; S.batch = capturar
c = criar_banco()
ids = dados_sinteticos.semear(c, n_alunos=10)
r = S.submeter(c, ids["alunos"][0], "TRANCAMENTO_TOTAL", "2027-1", {}, "k-d1-tt-0000000001",
               detalhe=("sol_det_trancamento_total", {"ano_ingresso": 2024, "email_contato_id": None, "justificativa": None}))
# Leitura prévia de idempotência que transicionar faz fora do batch (_idem_pre).
leitura = ["SELECT hash_requisicao, resposta_json FROM sys_idempotencia WHERE escopo = ? AND chave = ?", ["sol.transicionar", "k-d1-tt-0000000002"]]
S.transicionar(c, ids["operador"], r["id"], "CONCLUIDO", 1, "k-d1-tt-0000000002")
plano = {"ddl": ddl, "semente": capturados[0], "submissao": capturados[1], "leitura_previa": leitura, "conclusao": capturados[2], "sid": r["id"]}
json.dump(plano, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False)
print(json.dumps({"ddl": len(ddl), "semente": len(plano["semente"]), "submissao": len(plano["submissao"]), "conclusao": len(plano["conclusao"])}))
