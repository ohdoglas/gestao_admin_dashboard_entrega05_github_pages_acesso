let gameState = null;
let selectedCompanyId = null;

const metricKeys = [
  "credits",
  "cash",
  "clients",
  "reputation",
  "productivity",
  "stock",
  "organization",
  "innovation",
  "xp",
  "operationalRisk"
];

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("visible");

  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => {
    toast.classList.remove("visible");
  }, 2800);
}

function getSelectedCompany() {
  return gameState.companies.find(company => company.id === selectedCompanyId);
}

async function initAdmin() {
  if (!requireTeacherAccess()) return;
  gameState = await loadGameState();

  if (!gameState.companies.length) {
    document.querySelector("#adminCompanyList").innerHTML = `<p>Nenhuma empresa cadastrada.</p>`;
    return;
  }

  selectedCompanyId = gameState.companies[0].id;
  renderAdmin();
}

function renderAdmin() {
  gameState.companies = gameState.companies.map(normalizeCompany);
  renderCompanyList();
  renderSelectedCompany();
}

function renderCompanyList() {
  const list = document.querySelector("#adminCompanyList");

  list.innerHTML = gameState.companies.map(company => `
    <button class="admin-company-btn ${company.id === selectedCompanyId ? "active" : ""}" data-company-id="${company.id}">
      <img src="${company.logo}" alt="" />
      <span>
        <strong>${company.name}</strong>
        <small>${company.owner}</small>
      </span>
    </button>
  `).join("");

  list.querySelectorAll(".admin-company-btn").forEach(button => {
    button.addEventListener("click", () => {
      selectedCompanyId = button.dataset.companyId;
      renderAdmin();
    });
  });
}

function renderSelectedCompany() {
  const company = getSelectedCompany();
  if (!company) return;

  const status = getStatus(company);

  document.querySelector("#adminCompanyPreview").innerHTML = `
    <article class="hero-card">
      <div class="hero-logo">
        <img src="${company.logo}" alt="Logo da empresa ${company.name}" />
      </div>
      <div class="hero-info">
        <span class="eyebrow">Empresa de ${company.owner}</span>
        <h2>${company.name}</h2>
        <p class="hero-slogan">“${company.slogan}”</p>
        <div class="hero-tags">
          <span>${company.segment}</span>
          <span>Fundado: ${company.founded}</span>
          ${company.businessStage ? `<span>Fase: ${company.businessStage}</span>` : ""}
          <span class="status ${status.className}">${status.label}</span>
        </div>
      </div>
      <div class="hero-market">
        <span>Valor estimado</span>
        <strong>${BRL.format(company.marketValue)}</strong>
        <small>Nível ${company.level} · ${company.xp} EXP</small>
      </div>
    </article>
  `;

  fillIdentityForm(company);
  fillFinancialForm(company);
  renderMetricsForm(company);
  renderTransactions();
}

function fillIdentityForm(company) {
  const form = document.querySelector("#identityForm");
  form.name.value = company.name || "";
  form.owner.value = company.owner || "";
  form.segment.value = company.segment || "";
  form.founded.value = company.founded || "";
  if (form.businessScale) form.businessScale.value = company.businessScale || "pequeno_varejo";
  if (form.businessStage) form.businessStage.value = company.businessStage || "Fundação";
  form.slogan.value = company.slogan || "";
  form.logo.value = company.logo || "";
  form.notes.value = company.notes || "";
}

function fillFinancialForm(company) {
  const form = document.querySelector("#financialForm");
  if (!form) return;

  const financials = company.financials || {};
  form.startingCapital.value = financials.startingCapital || 0;
  form.baseAssets.value = financials.baseAssets || 0;
  form.totalExpenses.value = financials.totalExpenses || 0;
  form.accumulatedProfit.value = financials.accumulatedProfit || 0;
  form.lastRoundProfit.value = financials.lastRoundProfit || 0;
}

function handleFinancialSubmit(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const company = getSelectedCompany();

  const updatedCompany = {
    ...company,
    financials: {
      ...(company.financials || {}),
      startingCapital: safeNumber(form.startingCapital.value, 0),
      baseAssets: safeNumber(form.baseAssets.value, 0),
      totalExpenses: safeNumber(form.totalExpenses.value, 0),
      accumulatedProfit: safeNumber(form.accumulatedProfit.value, 0),
      lastRoundProfit: safeNumber(form.lastRoundProfit.value, 0),
      valuationNotes: "Atualizado pelo Painel do Professor."
    }
  };

  const transaction = createTransaction({
    companyId: company.id,
    title: "Finanças atualizadas",
    description: "O professor atualizou dados financeiros usados na valoração empresarial.",
    effects: {},
    type: "financial-update"
  });

  updateCompany(updatedCompany, transaction);
  showToast("Finanças e valoração salvas.");
}

function renderMetricsForm(company) {
  const form = document.querySelector("#metricsForm");

  form.innerHTML = metricKeys.map(key => `
    <label>
      <span>${getMetricLabel(key)}</span>
      <input name="${key}" type="number" step="1" value="${company[key] ?? 0}" />
    </label>
  `).join("") + `
    <button class="btn span-2" type="submit">Salvar métricas editadas</button>
  `;
}

function updateCompany(updatedCompany, transaction = null) {
  gameState.companies = gameState.companies.map(company => {
    if (company.id !== selectedCompanyId) return company;
    return normalizeCompany(updatedCompany);
  });

  if (transaction) {
    gameState.transactions = [transaction, ...gameState.transactions];
  }

  gameState = saveGameState(gameState);
  renderAdmin();
}

function handleIdentitySubmit(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const company = getSelectedCompany();

  const updatedCompany = {
    ...company,
    name: form.name.value.trim(),
    owner: form.owner.value.trim(),
    segment: form.segment.value.trim(),
    founded: form.founded.value.trim(),
    businessScale: form.businessScale ? form.businessScale.value : company.businessScale,
    businessStage: form.businessStage ? form.businessStage.value : company.businessStage,
    statusLabel: form.businessStage ? (form.businessStage.value === "Operação" ? "Em operação" : "Em fundação") : company.statusLabel,
    slogan: form.slogan.value.trim(),
    logo: form.logo.value.trim(),
    notes: form.notes.value.trim()
  };

  const transaction = createTransaction({
    companyId: company.id,
    title: "Identidade atualizada",
    description: "O professor atualizou informações de identidade, slogan, logo ou observações da empresa.",
    effects: {},
    type: "identity-update"
  });

  updateCompany(updatedCompany, transaction);
  showToast("Identidade e observações salvas.");
}

function handleMetricsSubmit(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const company = getSelectedCompany();
  const updatedCompany = { ...company };
  const effects = {};

  metricKeys.forEach(key => {
    const oldValue = safeNumber(company[key], 0);
    let newValue = safeNumber(form[key].value, 0);

    if (["reputation", "productivity", "organization", "innovation", "operationalRisk"].includes(key)) {
      newValue = clamp(newValue);
    } else {
      newValue = Math.max(0, newValue);
    }

    updatedCompany[key] = newValue;

    const delta = newValue - oldValue;
    if (delta !== 0) effects[key] = delta;
  });

  const transaction = Object.keys(effects).length
    ? createTransaction({
        companyId: company.id,
        title: "Métricas editadas manualmente",
        description: "O professor editou diretamente uma ou mais métricas da empresa.",
        effects,
        type: "metrics-edit"
      })
    : null;

  updateCompany(updatedCompany, transaction);
  showToast("Métricas salvas.");
}

function handleQuickAdjust(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const company = getSelectedCompany();
  const metric = form.metric.value;
  const amount = safeNumber(form.amount.value, 0);
  const reason = form.reason.value.trim() || `Ajuste manual em ${getMetricLabel(metric)}.`;

  if (!metric || amount === 0) {
    showToast("Informe uma métrica e um valor diferente de zero.");
    return;
  }

  const effects = { [metric]: amount };
  const updatedCompany = applyCompanyEffects(company, effects);

  const transaction = createTransaction({
    companyId: company.id,
    title: `${amount > 0 ? "Bônus" : "Penalidade"} — ${getMetricLabel(metric)}`,
    description: reason,
    effects,
    type: "quick-adjustment"
  });

  updateCompany(updatedCompany, transaction);

  form.amount.value = amount > 0 ? 10 : -10;
  form.reason.value = "";

  showToast("Ajuste aplicado e registrado.");
}

function renderTransactions() {
  const company = getSelectedCompany();
  const container = document.querySelector("#adminTransactionTimeline");

  const transactions = gameState.transactions
    .filter(transaction => transaction.companyId === company.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  if (!transactions.length) {
    container.innerHTML = `
      <div class="empty-state">
        <strong>Sem ajustes manuais registrados.</strong>
        <p>Use o ajuste rápido ou edite métricas para registrar ações no histórico.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = transactions.map(transaction => `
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

function exportFullState() {
  const payload = {
    exportedAt: new Date().toISOString(),
    source: "teacher-panel",
    state: normalizeState(gameState)
  };

  exportJson(`gestao-admin-estado-${new Date().toISOString().slice(0,10)}.json`, payload);
}

function handleImportClick() {
  document.querySelector("#importFile").click();
}

function handleImportFile(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const payload = JSON.parse(reader.result);
      const importedState = payload.state || payload;

      if (!Array.isArray(importedState.companies)) {
        throw new Error("Arquivo importado não possui lista de empresas.");
      }

      gameState = saveGameState(importedState);
      selectedCompanyId = gameState.companies[0]?.id || null;
      renderAdmin();
      showToast("Estado importado com sucesso.");
    } catch (error) {
      console.error(error);
      showToast("Erro ao importar JSON. Verifique o arquivo.");
    } finally {
      event.target.value = "";
    }
  };

  reader.readAsText(file, "utf-8");
}

async function handleResetBase() {
  const confirmReset = confirm("Tem certeza que deseja resetar para o JSON base? Exporte um backup antes de continuar.");
  if (!confirmReset) return;

  gameState = await resetGameStateFromBase();
  selectedCompanyId = gameState.companies[0]?.id || null;
  renderAdmin();
  showToast("Estado resetado para o JSON base.");
}

document.querySelector("#identityForm").addEventListener("submit", handleIdentitySubmit);
document.querySelector("#financialForm").addEventListener("submit", handleFinancialSubmit);
document.querySelector("#metricsForm").addEventListener("submit", handleMetricsSubmit);
document.querySelector("#quickAdjustForm").addEventListener("submit", handleQuickAdjust);
document.querySelector("#btnExportState").addEventListener("click", exportFullState);
document.querySelector("#btnImport").addEventListener("click", handleImportClick);
document.querySelector("#importFile").addEventListener("change", handleImportFile);
document.querySelector("#btnResetBase").addEventListener("click", handleResetBase);

initAdmin().catch(error => {
  console.error(error);
  document.querySelector(".admin-main").innerHTML = `
    <div class="summary-card">
      <strong>Erro ao carregar o painel</strong>
      <p>Abra este projeto usando um servidor local, como Live Server no VS Code.</p>
    </div>
  `;
});
