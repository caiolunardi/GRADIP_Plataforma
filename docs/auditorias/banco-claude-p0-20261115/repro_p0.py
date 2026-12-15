#!/usr/bin/env python3
"""P0 Claude — reprodução mínima sintética de dois predicados do DDL/contrato.

NÃO carrega esquema integral. NÃO abre rede, arquivos nem banco remoto.
Usa exclusivamente sqlite3 :memory:; não cria banco persistente.

Referências sob auditoria:
  docs/banco/INTEGRIDADE_E_CONCORRENCIA.md seção 3
  docs/banco/ferramentas/ddl.mjs, concluirPedido
  docs/banco/ddl/proposta/01_sis.sql, CHECK execucao_id
"""
import json
import sqlite3


def checar_revogacao() -> dict:
    con = sqlite3.connect(":memory:")
    con.executescript("""
        CREATE TABLE sis_execucoes_em_curso (
            execucao_id TEXT PRIMARY KEY,
            operacao_codigo TEXT NOT NULL,
            iniciada_em TEXT NOT NULL
        );
        CREATE TABLE aud_eventos (execucao_id TEXT PRIMARY KEY);
        CREATE TABLE sol_solicitacoes (
            id TEXT PRIMARY KEY, tipo_codigo TEXT, versao INTEGER, estado_codigo TEXT
        );
        CREATE TABLE ace_atribuicoes (
            id TEXT PRIMARY KEY, pessoa_id TEXT, modulo_codigo TEXT,
            perfil_codigo TEXT, revogada_em TEXT
        );
        INSERT INTO sol_solicitacoes
            VALUES ('sol-ficticia', 'TRT', 1, 'PENDENTE');
        INSERT INTO ace_atribuicoes
            VALUES ('grant-ficticio','pessoa-ficticia','trt','ADMINISTRADOR',NULL);
    """)
    antes = con.execute("""
        SELECT EXISTS(
            SELECT 1 FROM ace_atribuicoes
            WHERE pessoa_id='pessoa-ficticia'
              AND modulo_codigo='trt'
              AND perfil_codigo='ADMINISTRADOR'
              AND revogada_em IS NULL
        )
    """).fetchone()[0]
    assert antes == 1, "Pré-checagem deveria permitir"
    con.execute("""
        UPDATE ace_atribuicoes
        SET revogada_em='2026-11-15T10:00:00.000Z'
        WHERE id='grant-ficticio'
    """)
    con.commit()
    con.execute("BEGIN")
    # Predicado reproduz a instrução inicial publicada em
    # INTEGRIDADE_E_CONCORRENCIA seção 3 e ddl.mjs/concluirPedido.
    con.execute("""
        INSERT INTO sis_execucoes_em_curso
            (execucao_id, operacao_codigo, iniciada_em)
        SELECT ?, 'TRT.PEDIDO.CONCLUIR', ?
        WHERE EXISTS (
            SELECT 1 FROM sol_solicitacoes
            WHERE id=? AND tipo_codigo='TRT'
              AND versao=? AND estado_codigo='PENDENTE'
        )
          AND NOT EXISTS (
            SELECT 1 FROM aud_eventos WHERE execucao_id=?
        )
    """, ("exec-ficticia", "2026-11-15T10:00:01.000Z",
          "sol-ficticia", 1, "exec-ficticia"))
    con.execute("""
        UPDATE sol_solicitacoes
        SET estado_codigo='CONCLUIDO', versao=versao+1
        WHERE id=? AND EXISTS (
            SELECT 1 FROM sis_execucoes_em_curso WHERE execucao_id=?
        )
    """, ("sol-ficticia", "exec-ficticia"))
    con.commit()
    estado, versao = con.execute("""
        SELECT estado_codigo, versao FROM sol_solicitacoes
        WHERE id='sol-ficticia'
    """).fetchone()
    grant_revogado = con.execute("""
        SELECT revogada_em IS NOT NULL FROM ace_atribuicoes
        WHERE id='grant-ficticio'
    """).fetchone()[0]
    con.close()
    assert grant_revogado == 1, "Grant precisa estar revogado antes da escrita"
    assert (estado, versao) == ("CONCLUIDO", 2), (
        "O predicado reproduzido não deveria impedir a alteração; "
        "se esta asserção falhar, revisar a mudança"
    )
    return {
        "prechecagem_permitiu": bool(antes),
        "grant_revogado_antes_da_transacao": bool(grant_revogado),
        "estado_apos_gravacao": estado,
        "versao_apos_gravacao": versao,
        "resultado": "B-01 demonstrado no recorte mínimo"
    }


def checar_uuid() -> dict:
    con = sqlite3.connect(":memory:")
    con.execute("""
        CREATE TABLE t (
            id TEXT NOT NULL PRIMARY KEY
                CHECK(length(id)=36 AND id NOT GLOB '*[^0-9a-f-]*')
        )
    """)
    malformado = "-" * 36
    con.execute("INSERT INTO t VALUES (?)", (malformado,))
    n = con.execute("SELECT COUNT(*) FROM t WHERE id=?", (malformado,)).fetchone()[0]
    con.close()
    assert n == 1
    return {
        "id_sintetico_36_hifens_aceito": True,
        "resultado": "N-02 demonstrado no recorte mínimo"
    }


if __name__ == "__main__":
    print(json.dumps({
        "escopo": "reprodução mínima sintética, NÃO teste do schema completo",
        "sqlite_version": sqlite3.sqlite_version,
        "toctou": checar_revogacao(),
        "uuid_check": checar_uuid()
    }, ensure_ascii=False, indent=2))
