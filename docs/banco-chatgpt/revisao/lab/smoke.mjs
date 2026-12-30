// Sonda mínima da API oficial D1. Nenhuma rede.
export default {
  async test(_controller,env) {
    const result=await env.DB.batch([
      env.DB.prepare("CREATE TABLE t(n INTEGER PRIMARY KEY) STRICT"),
      env.DB.prepare("INSERT INTO t VALUES(1)"),
      env.DB.prepare("SELECT n FROM t")
    ]);
    if (result[2].results[0].n!==1) throw Error("Unexpected result");
    console.log(JSON.stringify(result));
  }
};
