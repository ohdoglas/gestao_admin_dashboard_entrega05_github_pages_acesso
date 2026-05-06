let gameState = { companies: [], rounds: [], events: [], transactions: [] };
let companies = [];
const state = { query: "" };

async function loadCompanies() {
  gameState = await loadGameState();
  companies = getAccessibleCompanies(gameState.companies.map(normalizeCompany));
  render();
}

function renderSummary(list) {
  document.querySelector("#totalCompanies").textContent = companies.length;
  document.querySelector("#topMarketValue").textContent = BRL.format(list.reduce((max, c) => Math.max(max, c.marketValue), 0));
  document.querySelector("#topReputation").textContent = list.reduce((max, c) => Math.max(max, Number(c.reputation) || 0), 0);
  document.querySelector("#topRisk").textContent = list.reduce((max, c) => Math.max(max, Number(c.operationalRisk) || 0), 0);
}

function renderCompanyCard(company) {
  const status = getStatus(company);

  return `<article class="company-card">
    <div class="card-top">
      <div class="logo-wrap"><img src="${company.logo}" alt="Logo da empresa ${company.name}" /></div>
      <div class="company-title">
        <h3>${company.name}</h3>
        <span>${company.segment}</span>
        <span>Dono(a): ${company.owner}</span>
        <span>Fundado: ${company.founded}</span>
        ${company.businessStage ? `<span class="stage-pill">Fase: ${company.businessStage}</span>` : ""}
        ${company.valuation ? `<span>Escala: ${company.valuation.scaleLabel}</span>` : ""}
      </div>
    </div>

    <p class="slogan">“${company.slogan}”</p>

    <div class="metric-highlight">
      <span>Valor estimado da empresa</span>
      <strong>${BRL.format(company.marketValue)}</strong>
    </div>

    <div class="metrics-grid">
      ${metricBox("Créditos", company.credits)}
      ${metricBox("Caixa operacional", BRL.format(company.cash))}
      ${metricBox("Patrimônio", BRL.format(company.valuation?.patrimony || 0))}
      ${metricBox("Potencial", `${company.valuation?.growthPotential || 0}%`, true)}
      ${metricBox("Clientes", company.clients, true)}
      ${metricBox("Reputação", company.reputation, true)}
      ${metricBox("Produtividade", company.productivity, true)}
      ${metricBox("Estoque", company.stock, true)}
      ${metricBox("EXP / Nível", `${company.xp} / ${company.level}`)}
      ${metricBox("Risco", company.operationalRisk, true, true)}
    </div>

    <div class="card-footer">
      <span class="status ${status.className}">${status.label}</span>
      <a class="details-btn" href="company.html?company=${company.id}">Abrir empresa</a>
    </div>
  </article>`;
}

function getFilteredCompanies() {
  const query = state.query.trim().toLowerCase();

  if (!query) return companies;

  return companies.filter(company => {
    return [company.name, company.owner, company.segment, company.slogan]
      .some(value => String(value).toLowerCase().includes(query));
  });
}

function render() {
  const list = getFilteredCompanies();
  renderSummary(list);

  const grid = document.querySelector("#companyGrid");

  if (!list.length) {
    grid.innerHTML = `<p>Nenhuma empresa encontrada.</p>`;
    return;
  }

  grid.innerHTML = list.map(renderCompanyCard).join("");
}

function exportSummary() {
  const payload = {
    exportedAt: new Date().toISOString(),
    source: "dashboard-summary",
    companies: companies.map(company => ({
      id: company.id,
      name: company.name,
      owner: company.owner,
      credits: company.credits,
      cash: company.cash,
      marketValue: company.marketValue,
      clients: company.clients,
      reputation: company.reputation,
      productivity: company.productivity,
      stock: company.stock,
      organization: company.organization,
      innovation: company.innovation,
      xp: company.xp,
      level: company.level,
      operationalRisk: company.operationalRisk
    }))
  };

  exportJson(`resumo-empresas-${new Date().toISOString().slice(0,10)}.json`, payload);
}

document.querySelector("#searchInput").addEventListener("input", event => {
  state.query = event.target.value;
  render();
});

document.querySelector("#btnReload").addEventListener("click", loadCompanies);
document.querySelector("#btnExport").addEventListener("click", exportSummary);

loadCompanies().catch(error => {
  console.error(error);
  document.querySelector("#companyGrid").innerHTML = `
    <div class="summary-card">
      <strong>Erro ao carregar dados</strong>
      <p>Abra este projeto usando um servidor local, como Live Server no VS Code.</p>
    </div>
  `;
});
