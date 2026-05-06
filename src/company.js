let currentCompany = null;
let currentRounds = [];
let currentTransactions = [];
let gameState = null;

function getCompanyIdFromUrl() {
  return getCompanyIdFromAccessUrl();
}

async function loadCompanyPage() {
  const companyId = getCompanyIdFromUrl();
  gameState = await loadGameState();

  currentCompany = gameState.companies.find(company => company.id === companyId);

  if (!currentCompany) {
    renderNotFound();
    return;
  }

  currentRounds = gameState.rounds
    .map(round => ({
      ...round,
      result: (round.companyResults || []).find(result => result.companyId === currentCompany.id)
    }))
    .filter(round => round.result);

  currentTransactions = gameState.transactions
    .filter(transaction => transaction.companyId === currentCompany.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  renderCompanyPage();
}

function renderNotFound() {
  document.querySelector("#pageTitle").textContent = "Empresa não encontrada";
  document.querySelector("#companyHero").innerHTML = `
    <article class="panel">
      <h2>Erro</h2>
      <p>Não foi possível encontrar a empresa selecionada. Volte ao resumo geral e escolha uma empresa cadastrada.</p>
      <a class="btn" href="index.html">Voltar ao resumo</a>
    </article>
  `;
}

function renderCompanyPage() {
  const status = getStatus(currentCompany);

  document.title = `${currentCompany.name} — Detalhes`;
  document.querySelector("#pageTitle").textContent = currentCompany.name;
  document.querySelector("#pageSubtitle").textContent = `${currentCompany.segment} · ${currentCompany.owner}`;

  document.querySelector("#companyHero").innerHTML = `
    <article class="hero-card">
      <div class="hero-logo">
        <img src="${currentCompany.logo}" alt="Logo da empresa ${currentCompany.name}" />
      </div>
      <div class="hero-info">
        <span class="eyebrow">Empresa de ${currentCompany.owner}</span>
        <h2>${currentCompany.name}</h2>
        <p class="hero-slogan">“${currentCompany.slogan}”</p>
        <div class="hero-tags">
          <span>${currentCompany.segment}</span>
          <span>Fundado: ${currentCompany.founded}</span>
          ${currentCompany.businessStage ? `<span>Fase: ${currentCompany.businessStage}</span>` : ""}
          <span class="status ${status.className}">${status.label}</span>
        </div>
      </div>
      <div class="hero-market">
        <span>Valor estimado</span>
        <strong>${BRL.format(currentCompany.marketValue)}</strong>
        <small>Nível ${currentCompany.level} · ${currentCompany.xp} EXP</small>
      </div>
    </article>
  `;

  const valuation = currentCompany.valuation || calculateBusinessFinancials(currentCompany);

  document.querySelector("#valuationGrid").innerHTML = `
    ${detailBox("Escala empresarial", valuation.scaleLabel)}
    ${detailBox("Nível de mercado", valuation.marketLevel)}
    ${detailBox("Valor estimado", BRL.format(valuation.estimatedValue))}
    ${detailBox("Patrimônio", BRL.format(valuation.patrimony))}
    ${detailBox("Ativos", BRL.format(valuation.assetValue))}
    ${detailBox("Gastos acumulados", BRL.format(valuation.totalExpenses))}
    ${detailBox("Lucro acumulado", BRL.format(valuation.accumulatedProfit))}
    ${detailBox("Lucro semanal estimado", BRL.format(valuation.estimatedWeeklyProfit))}
    ${detailBox("Receita semanal estimada", BRL.format(valuation.estimatedWeeklyRevenue))}
    ${detailBox("Despesa semanal estimada", BRL.format(valuation.estimatedWeeklyExpenses))}
    ${detailBox("Potencial de crescimento", `${valuation.growthPotential}%`)}
    ${detailBox("Multiplicador de escala", `${valuation.scaleMultiplier}x`)}
  `;

  document.querySelector("#detailMetrics").innerHTML = `
    ${detailBox("Créditos empresariais", currentCompany.credits)}
    ${detailBox("Caixa atual", BRL.format(currentCompany.cash))}
    ${detailBox("Valor estimado", BRL.format(currentCompany.marketValue))}
    ${detailBox("Clientes", currentCompany.clients)}
    ${detailBox("Reputação", currentCompany.reputation)}
    ${detailBox("Produtividade", currentCompany.productivity)}
    ${detailBox("Estoque", currentCompany.stock)}
    ${detailBox("Organização", currentCompany.organization)}
    ${detailBox("Inovação", currentCompany.innovation)}
    ${detailBox("EXP", currentCompany.xp)}
    ${detailBox("Nível", currentCompany.level)}
    ${detailBox("Risco operacional", currentCompany.operationalRisk)}
  `;

  renderInventory();
  renderWeeklyCosts();
  renderTeacherNotes();
  renderTimeline();
  renderTransactions();
}

function renderInventory() {
  const container = document.querySelector("#inventoryList");
  const inventory = currentCompany.inventory || [];

  if (!inventory.length) {
    container.innerHTML = `
      <div class="empty-state">
        <strong>Nenhum item comprado ainda.</strong>
        <p>Na Entrega 04, a loja de itens adicionará automaticamente produtos, equipamentos, equipe e tecnologia ao inventário.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="inventory-list">
      ${inventory.map(item => `
        <article class="inventory-item">
          <div>
            <strong>${item.name}</strong>
            <span>${item.category || "Sem categoria"} · Nível ${item.level || 1} · ${item.function || "Operação"}</span>
          </div>
          <small>${item.quantity || 1}x · ${item.weeklyCost ? `${item.weeklyCost} cr/sem.` : "sem custo semanal"}</small>
        </article>
      `).join("")}
    </div>
  `;
}


function renderWeeklyCosts() {
  const container = document.querySelector("#weeklyCostList");
  if (!container) return;

  const summary = getWeeklyCostSummary(currentCompany);

  if (!summary.items.length) {
    container.innerHTML = `
      <div class="empty-state">
        <strong>Sem despesas semanais recorrentes.</strong>
        <p>Itens como equipe, sistemas, estruturas e portfólio podem gerar custos semanais depois de comprados.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="weekly-cost-total">
      <span>Total semanal estimado</span>
      <strong>${summary.total} créditos</strong>
    </div>
    <div class="inventory-list">
      ${summary.items.map(item => `
        <article class="inventory-item">
          <div>
            <strong>${item.name}</strong>
            <span>${item.category || "Sem categoria"} · ${item.quantity}x · ${item.weeklyCost} cr/sem. por unidade</span>
          </div>
          <small>${item.weeklyTotal} cr/sem.</small>
        </article>
      `).join("")}
    </div>
  `;
}

function renderTeacherNotes() {
  document.querySelector("#teacherNotes").innerHTML = `
    <p>${currentCompany.notes || "Nenhuma observação cadastrada."}</p>
    <div class="teacher-hint">
      <strong>${isTeacherMode() ? "Painel do Professor:" : "Modo aluno:"}</strong>
      <span>${isTeacherMode() ? "Use o painel para editar observações, aplicar pontos e exportar o estado atualizado." : "Visualização para acompanhamento. Edições são feitas pelo professor."}</span>
    </div>
  `;
}

function renderTimeline() {
  const container = document.querySelector("#roundTimeline");

  if (!currentRounds.length) {
    container.innerHTML = `
      <div class="empty-state">
        <strong>Sem rodadas registradas.</strong>
        <p>Quando novas aulas forem adicionadas em data/rounds.json, elas aparecerão aqui.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = currentRounds.map(round => `
    <article class="timeline-item">
      <div class="timeline-dot"></div>
      <div class="timeline-content">
        <span class="timeline-date">${round.date}</span>
        <h3>${round.title}</h3>
        <p>${round.result.summary}</p>
        <small>${formatEffects(round.result.effects)}</small>
      </div>
    </article>
  `).join("");
}

function renderTransactions() {
  const container = document.querySelector("#transactionTimeline");
  if (!container) return;

  if (!currentTransactions.length) {
    container.innerHTML = `
      <div class="empty-state">
        <strong>Sem ajustes manuais registrados.</strong>
        <p>Os ajustes feitos no Painel do Professor aparecerão aqui.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = currentTransactions.map(transaction => `
    <article class="timeline-item">
      <div class="timeline-dot manual"></div>
      <div class="timeline-content">
        <span class="timeline-date">${new Date(transaction.createdAt).toLocaleString("pt-BR")}</span>
        <h3>${transaction.title}</h3>
        <p>${transaction.description || "Sem descrição."}</p>
        <small>${formatEffects(transaction.effects)}</small>
      </div>
    </article>
  `).join("");
}

function exportCompany() {
  if (!currentCompany) return;

  const payload = {
    exportedAt: new Date().toISOString(),
    company: currentCompany,
    rounds: currentRounds,
    transactions: currentTransactions
  };

  exportJson(`${currentCompany.id}-detalhes-${new Date().toISOString().slice(0,10)}.json`, payload);
}

document.querySelector("#btnExportCompany").addEventListener("click", exportCompany);

loadCompanyPage().catch(error => {
  console.error(error);
  renderNotFound();
});
