#!/usr/bin/env python3
"""Divide SQL em instruções com sqlite3.complete_statement (o mesmo critério do
exportador do Grok, exportar_plano_d1.py). Lê arquivos ou a entrada padrão e
escreve a lista em JSON. Uso: python3 d1_dividir.py [arquivo.sql ...]"""
import json, sqlite3, sys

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

textos = [open(f, encoding="utf-8").read() for f in sys.argv[1:]] or [sys.stdin.read()]
print(json.dumps([s for t in textos for s in instrucoes(t)], ensure_ascii=False))
