"""Gerador determinístico de dados SINTÉTICOS (nenhum dado real; domínio de e-mail reservado .invalid)."""
import random
from lib import batch, agora, novo_id

T0 = "2026-11-13T12:00:00.000Z"

def semear(c, n_alunos=50, semente=20261113):
    rnd = random.Random(semente)
    ids = {"alunos": [], "disciplinas": []}
    cmds = []
    def add(sql, p): cmds.append((sql, p))
    ids["ip"], ids["dep_a"], ids["dep_b"], ids["sg"] = novo_id(), novo_id(), novo_id(), novo_id()
    for uid, sig, nome, tipo, pai in [(ids["ip"], "UNID", "Unidade Sintética", "UNIDADE", None),
                                      (ids["dep_a"], "DEPA", "Departamento Sintético A", "DEPARTAMENTO", ids["ip"]),
                                      (ids["dep_b"], "DEPB", "Departamento Sintético B", "DEPARTAMENTO", ids["ip"]),
                                      (ids["sg"], "SGRAD", "Serviço de Graduação Sintético", "SERVICO", ids["ip"])]:
        add("INSERT INTO org_unidade (id, sigla, nome, tipo, unidade_pai_id, criado_em, atualizado_em) VALUES (?,?,?,?,?,?,?)", (uid, sig, nome, tipo, pai, T0, T0))
    for s in ("2026-2", "2027-1", "2027-2"):
        a, p = s.split("-"); add("INSERT INTO aca_semestre (id, ano, periodo) VALUES (?,?,?)", (s, int(a), int(p)))
    ids["curso"] = novo_id()
    add("INSERT INTO aca_curso (id, codigo_jupiter, nome, unidade_id) VALUES (?,?,?,?)", (ids["curso"], "SINT-01", "Curso Sintético", ids["ip"]))
    ids["hab_bach"], ids["hab_lic"], ids["hab_form"] = novo_id(), novo_id(), novo_id()
    for hid, cod, nome, tp, pr in [(ids["hab_bach"], "B", "Bacharelado Sintético", "BACHARELADO", 2), (ids["hab_lic"], "L", "Licenciatura Sintética", "LICENCIATURA", 3),
                                   (ids["hab_form"], "F", "Formação Sintética", "FORMACAO_PROFISSIONAL", 1)]:
        add("INSERT INTO aca_habilitacao (id, curso_id, codigo, nome, tipo, prioridade_grade) VALUES (?,?,?,?,?,?)", (hid, ids["curso"], cod, nome, tp, pr))
    ids["curriculo"] = novo_id()
    add("INSERT INTO aca_curriculo (id, habilitacao_id, codigo_jupiter, vigente_desde, situacao) VALUES (?,?,?,?,?)", (ids["curriculo"], ids["hab_bach"], "SINT-B-1", "2026-2", "VIGENTE"))
    for i in range(1, 21):
        did = novo_id(); ids["disciplinas"].append(did)
        add("""INSERT INTO aca_disciplina (id, codigo, nome, universo, creditos_aula, unidade_responsavel_id, situacao, criado_em, atualizado_em)
               VALUES (?,?,?,?,?,?,?,?,?)""", (did, f"SNT{i:04d}", f"Disciplina Sintética {i}", "IP", rnd.choice([2, 4]), ids["dep_a"] if i % 2 else ids["dep_b"], "ATIVA", T0, T0))
        add("INSERT INTO aca_oferta_curricular (id, curriculo_id, disciplina_id, tipo, semestre_ideal, origem) VALUES (?,?,?,?,?,?)",
            (novo_id(), ids["curriculo"], did, "OBRIGATORIA" if i <= 10 else "ELETIVA", (i - 1) % 5 + 1, "JUPITER"))
    def pessoa(nome, email, nusp=None, categoria="ALUNO"):
        pid = novo_id()
        add("INSERT INTO pes_pessoa (id, nome_civil, criado_em, atualizado_em) VALUES (?,?,?,?)", (pid, nome, T0, T0))
        add("INSERT INTO pes_identificador (id, pessoa_id, tipo, valor_normalizado, uso_login, origem, valido_desde, criado_em) VALUES (?,?,?,?,1,'MANUAL',?,?)",
            (novo_id(), pid, "EMAIL_USP", email, T0, T0))
        if nusp:
            add("INSERT INTO pes_identificador (id, pessoa_id, tipo, valor_normalizado, origem, valido_desde, criado_em) VALUES (?,?,'NUSP',?,'MANUAL',?,?)",
                (novo_id(), pid, nusp, T0, T0))
        add("""INSERT INTO pes_vinculo (id, pessoa_id, categoria, unidade_id, curso_id, ingresso_semestre_id, valido_desde, origem, criado_em, atualizado_em)
               VALUES (?,?,?,?,?,?,?,'MANUAL',?,?)""", (novo_id(), pid, categoria, ids["sg"] if categoria == "SERVIDOR" else None,
                                                          ids["curso"] if categoria == "ALUNO" else None, "2026-2" if categoria == "ALUNO" else None, T0, T0, T0))
        return pid
    def atribuir(pid, papel, escopo_tipo="GLOBAL", ref=None, concedido_por=None):
        aid = novo_id()
        add("""INSERT INTO ace_atribuicao (id, pessoa_id, papel_codigo, escopo_tipo, escopo_ref, valido_desde, motivo, concedido_por, concedido_em)
               VALUES (?,?,?,?,?,?,?,?,?)""", (aid, pid, papel, escopo_tipo, ref, T0, "carga sintética", concedido_por, T0))
        return aid
    ids["admin"] = pessoa("Admin Sintético", "admin@exemplo.invalid", categoria="SERVIDOR"); atribuir(ids["admin"], "EQUIPE_ADMIN"); atribuir(ids["admin"], "AUDITOR")
    ids["operador"] = pessoa("Operador Sintético", "operador@exemplo.invalid", categoria="SERVIDOR"); atribuir(ids["operador"], "EQUIPE_OPERADOR", concedido_por=ids["admin"])
    ids["operador_exc"] = pessoa("Operador Escopo Exclusão", "operador.exc@exemplo.invalid", categoria="SERVIDOR")
    ids["atrib_operador_exc"] = atribuir(ids["operador_exc"], "EQUIPE_OPERADOR", "SOL_TIPO", "EXCLUSAO_DISCIPLINAS", ids["admin"])
    ids["leitor"] = pessoa("Leitor Sintético", "leitor@exemplo.invalid", categoria="SERVIDOR"); atribuir(ids["leitor"], "EQUIPE_LEITOR", concedido_por=ids["admin"])
    ids["sem_papel"] = pessoa("Servidor Sem Papel", "sem.papel@exemplo.invalid", categoria="SERVIDOR")
    ids["executor"] = pessoa("Executor de Integração (técnico)", "executor@exemplo.invalid", categoria="SERVIDOR"); atribuir(ids["executor"], "EXECUTOR_INTEGRACAO", concedido_por=ids["admin"])
    for i in range(1, n_alunos + 1):
        pid = pessoa(f"Pessoa Sintética {i:04d}", f"aluno{i:04d}@exemplo.invalid", nusp=str(9900000 + i))
        atribuir(pid, "ALUNO"); ids["alunos"].append(pid)
    for tipo in ("EXCLUSAO_DISCIPLINAS", "TRANCAMENTO_PARCIAL", "TRANCAMENTO_TOTAL", "ABERTURA_HABILITACAO", "COLACAO_GRAU"):
        add("""INSERT INTO per_janela (id, tipo_codigo, semestre_id, finalidade, abre_em, fecha_em, criado_em, atualizado_em)
               VALUES (?,?,?,?,?,?,?,?)""", (novo_id(), tipo, "2027-1", "SUBMISSAO", "2026-01-01T00:00:00.000Z", "2030-01-01T00:00:00.000Z", T0, T0))
    batch(c, cmds)
    ids["n_comandos_semente"] = len(cmds)
    return ids
