import "./styles.css";

// Somente dados e interações fictícios. Nenhuma conexão externa ou persistência.
const pessoas = [
  { id: "P-001", nome: "Ana Exemplo", usp: "00000001", perfil: "Aluna", situacao: "Ativo" },
  { id: "P-002", nome: "Bruno Teste", usp: "00000002", perfil: "Docente", situacao: "Ativo" },
  { id: "P-003", nome: "Carla Demonstração", usp: "00000003", perfil: "Servidora", situacao: "Ativo" },
  { id: "P-004", nome: "Daniel Fictício", usp: "00000004", perfil: "Egresso", situacao: "Inativo" }
];

const diplomas = [
  { protocolo: "DEMO-001", pessoa: "Ana Exemplo", curso: "Psicologia", situacao: "Em conferência" },
  { protocolo: "DEMO-002", pessoa: "Daniel Fictício", curso: "Psicologia", situacao: "Concluído" },
  { protocolo: "DEMO-003", pessoa: "Carla Demonstração", curso: "Psicologia", situacao: "Aguardando" }
];

const rotas = [
  { id: "painel", icon: "▦", label: "Painel" },
  { id: "pessoas", icon: "♙", label: "Pessoas" },
  { id: "diplomas", icon: "▤", label: "Diplomas" }
];
const state = { view: "painel", search: "", dark: false };
const root = document.querySelector("#app");

const safe = (s) => String(s).replace(/[&<>"']/g, (ch) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[ch]));

function pageTitle() {
  return {
    painel: ["Painel GRADIP", "Visão inicial dos módulos e das atividades da plataforma."],
    pessoas: ["Gerenciador de Pessoas", "Demonstração do futuro cadastro centralizado."],
    diplomas: ["Gerenciador de Diplomas", "Protótipo da consulta e acompanhamento de processos."]
  }[state.view];
}

function shell() {
  const [heading, subtitle] = pageTitle();
  root.innerHTML = \`
    <div class="layout">
      <aside class="sidebar" aria-label="Navegação principal">
        <div class="brand"><div class="brand-mark">G</div><div><strong>GRADIP</strong><small>Plataforma beta</small></div></div>
        <div class="sidebar-label">GERENCIADORES</div>
        <nav class="nav">
          \${rotas.map((item) => \`
            <button class="nav-item \${state.view === item.id ? "active" : ""}" data-view="\${item.id}" \${state.view === item.id ? 'aria-current="page"' : ""}>
              <span class="nav-icon" aria-hidden="true">\${item.icon}</span>\${item.label}
            </button>\`).join("")}
        </nav>
        <div class="side-foot"><span class="status-dot"></span> Laboratório visual<br /><small>Sem conexão com produção</small></div>
      </aside>
      <main class="main">
        <header class="topbar">
          <div class="eyebrow">SERVIÇO DE GRADUAÇÃO • IPUSP</div>
          <div class="top-actions">
            <span class="chip">Dados fictícios</span>
            <button class="theme-button" type="button" id="toggle-theme" aria-label="Alternar tema">\${state.dark ? "☀ Claro" : "☾ Escuro"}</button>
          </div>
        </header>
        <div class="content">
          <div class="page-heading"><div><h1>\${heading}</h1><p>\${subtitle}</p></div><span class="beta">DEMONSTRAÇÃO</span></div>
          \${state.view === "painel" ? painel() : state.view === "pessoas" ? paginaPessoas() : paginaDiplomas()}
        </div>
        <footer>GRADIP • Protótipo sem autenticação, banco de dados ou registros reais.</footer>
      </main>
    </div>\`;
  document.documentElement.dataset.theme = state.dark ? "dark" : "light";
}

function painel() {
  return \`
    <div class="metrics">
      <section class="metric"><span>Pessoas (amostra)</span><strong>04</strong><small>Cadastro simulado</small></section>
      <section class="metric"><span>Diplomas (amostra)</span><strong>03</strong><small>Registros simulados</small></section>
      <section class="metric"><span>Módulos em demonstração</span><strong>03</strong><small>Somente interface</small></section>
    </div>
    <section class="panel">
      <div class="panel-heading"><div><h2>Central de gerenciadores</h2><p>Experimente a navegação sem modificar nenhum sistema atual.</p></div></div>
      <div class="module-grid">
        <button class="module-card" data-view="pessoas"><span class="module-icon">♙</span><strong>Pessoas</strong><small>Cadastro compartilhado e vínculos</small><span class="module-action">Explorar →</span></button>
        <button class="module-card" data-view="diplomas"><span class="module-icon">▤</span><strong>Diplomas</strong><small>Processos e acompanhamento</small><span class="module-action">Explorar →</span></button>
        <div class="module-card is-future"><span class="module-icon">▥</span><strong>Outros módulos</strong><small>Grade, Colação e Habilitações: futuros</small><span class="module-action">Planejado</span></div>
      </div>
    </section>
    <div class="notice"><strong>Objetivo da V1:</strong> avaliar cores, tipografia, sidebar, tabelas, responsividade e fluidez. O banco D1 será tratado em etapa posterior.</div>
  \`;
}

function rowsPessoas() {
  const termo = state.search.toLocaleLowerCase("pt-BR");
  const dados = pessoas.filter((p) => [p.nome, p.usp, p.perfil].some((v) => v.toLocaleLowerCase("pt-BR").includes(termo)));
  if (!dados.length) return '<tr><td colspan="4" class="empty">Nenhuma pessoa fictícia encontrada.</td></tr>';
  return dados.map((p) => \`<tr><td><strong>\${safe(p.nome)}</strong><small>\${safe(p.id)}</small></td><td class="mono">\${safe(p.usp)}</td><td>\${safe(p.perfil)}</td><td><span class="state-label \${p.situacao === "Ativo" ? "ok" : ""}">\${safe(p.situacao)}</span></td></tr>\`).join("");
}

function paginaPessoas() {
  return \`
    <section class="panel">
      <div class="panel-heading"><div><h2>Cadastro central</h2><p>Futuramente, outros módulos referenciarão a PK da pessoa.</p></div><button class="primary" id="demo-action">+ Nova pessoa</button></div>
      <label class="search-label" for="person-search">Pesquisar pessoas fictícias</label>
      <input id="person-search" class="search" type="search" placeholder="Nome, Número USP ou vínculo..." value="\${safe(state.search)}" autocomplete="off" />
      <div class="table-scroll"><table><thead><tr><th>Pessoa</th><th>Nº USP</th><th>Vínculo ilustrativo</th><th>Situação</th></tr></thead><tbody id="people-rows">\${rowsPessoas()}</tbody></table></div>
    </section>
    <div class="notice">Esta tabela não grava dados. Os Números USP acima são inteiramente fictícios.</div>
  \`;
}

function paginaDiplomas() {
  return \`
    <section class="panel">
      <div class="panel-heading"><div><h2>Acompanhamento de diplomas</h2><p>Protótipo visual para testar consultas e leitura de status.</p></div><button class="primary" id="demo-action">+ Novo processo</button></div>
      <div class="table-scroll"><table><thead><tr><th>Protocolo</th><th>Pessoa</th><th>Curso</th><th>Situação</th></tr></thead><tbody>
        \${diplomas.map((d) => \`<tr><td class="mono">\${safe(d.protocolo)}</td><td><strong>\${safe(d.pessoa)}</strong></td><td>\${safe(d.curso)}</td><td><span class="state-label \${d.situacao === "Concluído" ? "ok" : ""}">\${safe(d.situacao)}</span></td></tr>\`).join("")}
      </tbody></table></div>
    </section>
    <div class="notice">Nenhuma operação de emissão, documento, planilha ou Google Drive está conectada neste beta.</div>
  \`;
}

document.addEventListener("click", (event) => {
  const btnNav = event.target.closest("[data-view]");
  if (btnNav) {
    state.view = btnNav.dataset.view;
    state.search = "";
    shell();
    return;
  }
  if (event.target.closest("#toggle-theme")) {
    state.dark = !state.dark;
    shell();
    return;
  }
  if (event.target.closest("#demo-action")) {
    window.alert("Demonstração visual: esta ação ainda não salva ou envia dados.");
  }
});

document.addEventListener("input", (event) => {
  if (event.target.id === "person-search") {
    state.search = event.target.value;
    document.querySelector("#people-rows").innerHTML = rowsPessoas();
  }
});

shell();
