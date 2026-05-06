let gameState = null;
let eventsData = [];
let selectedCompanyId = null;
let drawnEvent = null;

const eventFilters = {
  category: "all",
  search: ""
};

const effectKeys = [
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

async function initEventsPage() {
  if (!requireTeacherAccess()) return;
  const [state, events] = await Promise.all([
    loadGameState(),
    fetchJson("data/events.json", [])
  ]);

  gameState = state;
  eventsData = events;
  selectedCompanyId = gameState.companies[0]?.id || null;

  populateCompanySelect();
  populateEventCategoryFilter();
  bindEvents();
  renderPage();
}

function populateCompanySelect() {
  const select = document.querySelector("#companySelect");

  select.innerHTML = gameState.companies.map(company => `
    <option value="${company.id}">${company.name} — ${company.owner}</option>
  `).join("");

  select.value = selectedCompanyId;
}

function populateEventCategoryFilter() {
  const select = document.querySelector("#eventCategoryFilter");
  const categories = [...new Set(eventsData.map(event => event.category))].sort();

  select.innerHTML = `<option value="all">Todas</option>` + categories.map(category => `
    <option value="${category}">${category}</option>
  `).join("");
}

function bindEvents() {
  document.querySelector("#companySelect").addEventListener("change", event => {
    selectedCompanyId = event.target.value;
    drawnEvent = null;
    renderPage();
  });

  document.querySelector("#eventCategoryFilter").addEventListener("change", event => {
    eventFilters.category = event.target.value;
    renderEventsList();
  });

  document.querySelector("#eventSearch").addEventListener("input", event => {
    eventFilters.search = event.target.value;
    renderEventsList();
  });

  document.querySelector("#btnDrawEvent").addEventListener("click", drawRandomEvent);
  document.querySelector("#eventEffectsForm").addEventListener("submit", applyDrawnEvent);
  document.querySelector("#btnApplyWeeklyCost").addEventListener("click", () => applyWeeklyCostToCompany(selectedCompanyId));
  document.querySelector("#btnApplyAllWeeklyCosts").addEventListener("click", applyWeeklyCostsToAll);

  document.querySelector("#btnReloadEvents").addEventListener("click", async () => {
    gameState = await loadGameState();
    eventsData = await fetchJson("data/events.json", []);
    renderPage();
    showToast("Eventos recarregados.");
  });

  document.querySelector("#btnExportState").addEventListener("click", () => {
    exportJson(`gestao-admin-estado-${new Date().toISOString().slice(0,10)}.json`, {
      exportedAt: new Date().toISOString(),
      source: "events",
      state: normalizeState(gameState)
    });
  });
}

function renderPage() {
  gameState.companies = gameState.companies.map(normalizeCompany);
  renderCompanyPreview();
  renderDrawnEvent();
  renderWeeklyCostPanel();
  renderEventsList();
  renderTimeline();
}

function renderCompanyPreview() {
  const company = getSelectedCompany();
  const status = getStatus(company);

  document.querySelector("#eventCompanyPreview").innerHTML = `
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
          <span>Créditos: ${company.credits}</span>
          ${company.businessStage ? `<span>Fase: ${company.businessStage}</span>` : ""}
          <span class="status ${status.className}">${status.label}</span>
        </div>
      </div>
      <div class="hero-market">
        <span>Valor de mercado</span>
        <strong>${BRL.format(company.marketValue)}</strong>
        <small>Nível ${company.level} · ${company.xp} EXP</small>
      </div>
    </article>
  `;
}

function getFilteredEvents() {
  const company = getSelectedCompany();
  const compatible = getCompatibleEvents(eventsData, company);

  return compatible.filter(event => {
    if (eventFilters.category !== "all" && event.category !== eventFilters.category) return false;

    const query = eventFilters.search.trim().toLowerCase();
    if (query) {
      const haystack = [event.title, event.category, event.description, event.challenge].join(" ").toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

function drawRandomEvent() {
  const events = getFilteredEvents();

  if (!events.length) {
    showToast("Nenhum evento compatível com os filtros atuais.");
    return;
  }

  drawnEvent = events[Math.floor(Math.random() * events.length)];
  renderDrawnEvent();
  showToast("Evento sorteado.");
}

function renderDrawnEvent() {
  const container = document.querySelector("#drawnEvent");
  const form = document.querySelector("#eventEffectsForm");

  if (!drawnEvent) {
    container.className = "drawn-event empty-state";
    container.innerHTML = `
      <strong>Nenhum evento sorteado ainda.</strong>
      <p>Clique em sortear para gerar uma adversidade da rodada.</p>
    `;
    form.classList.add("hidden");
    form.innerHTML = "";
    return;
  }

  container.className = "drawn-event";
  container.innerHTML = `
    <span class="item-category">${drawnEvent.category}</span>
    <h3>${drawnEvent.title}</h3>
    <p>${drawnEvent.description}</p>
    <div class="challenge-box">
      <strong>Desafio para o aluno:</strong>
      <span>${drawnEvent.challenge || "Resolver a situação com uma decisão administrativa."}</span>
    </div>
    <div class="item-effects">
      <strong>Impacto sugerido:</strong>
      <span>${formatEffects(drawnEvent.suggestedEffects)}</span>
    </div>
  `;

  form.classList.remove("hidden");
  form.innerHTML = `
    <div class="section-title compact span-2">
      <h2>Editar impacto antes de aplicar</h2>
      <p>Altere os valores se quiser ajustar a dificuldade da rodada.</p>
    </div>
    ${effectKeys.map(key => `
      <label>
        <span>${getMetricLabel(key)}</span>
        <input name="${key}" type="number" step="1" value="${drawnEvent.suggestedEffects?.[key] ?? 0}" />
      </label>
    `).join("")}
    <label class="span-2">
      <span>Observação do professor</span>
      <input name="reason" type="text" value="${drawnEvent.challenge || ""}" />
    </label>
    <button class="btn span-2" type="submit">Aplicar evento na empresa</button>
  `;
}

function applyDrawnEvent(event) {
  event.preventDefault();

  if (!drawnEvent) {
    showToast("Sorteie um evento antes de aplicar.");
    return;
  }

  const company = getSelectedCompany();
  const form = event.currentTarget;
  const effects = {};

  effectKeys.forEach(key => {
    const value = safeNumber(form[key].value, 0);
    if (value !== 0) effects[key] = value;
  });

  const updatedCompany = applyCompanyEffects(company, effects);

  const transaction = createTransaction({
    companyId: company.id,
    title: `Evento — ${drawnEvent.title}`,
    description: form.reason.value.trim() || drawnEvent.description,
    effects,
    type: "event"
  });

  gameState.companies = gameState.companies.map(entry => entry.id === company.id ? updatedCompany : entry);
  gameState.transactions = [transaction, ...gameState.transactions];
  gameState = saveGameState(gameState);

  drawnEvent = null;
  showToast("Evento aplicado e registrado.");
  renderPage();
}

function renderWeeklyCostPanel() {
  const company = getSelectedCompany();
  const summary = getWeeklyCostSummary(company);
  const container = document.querySelector("#weeklyCostPanel");

  if (!summary.items.length) {
    container.innerHTML = `
      <div class="empty-state">
        <strong>Sem custos semanais.</strong>
        <p>Quando a empresa comprar equipe, sistemas, estruturas ou itens com despesa recorrente, eles aparecerão aqui.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="weekly-cost-total">
      <span>Total semanal da empresa</span>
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

function applyWeeklyCostToCompany(companyId, silent = false) {
  const company = gameState.companies.find(entry => entry.id === companyId);
  if (!company) return false;

  const summary = getWeeklyCostSummary(company);

  if (summary.total <= 0) {
    if (!silent) showToast("Esta empresa não possui custos semanais.");
    return false;
  }

  const insufficientCredits = company.credits < summary.total;
  const paidAmount = Math.min(company.credits, summary.total);

  const effects = {
    credits: -paidAmount
  };

  if (insufficientCredits) {
    effects.operationalRisk = 10;
    effects.reputation = -5;
    effects.organization = -4;
  }

  const updatedCompany = applyCompanyEffects(company, effects);

  const transaction = createTransaction({
    companyId: company.id,
    title: insufficientCredits ? "Fechamento semanal — pagamento parcial" : "Fechamento semanal — despesas pagas",
    description: insufficientCredits
      ? `A empresa tinha ${company.credits} créditos, mas precisava pagar ${summary.total}. Pagou parcialmente e entrou em alerta.`
      : `Despesas semanais pagas: ${summary.total} créditos.`,
    effects,
    type: "weekly-cost"
  });

  gameState.companies = gameState.companies.map(entry => entry.id === company.id ? updatedCompany : entry);
  gameState.transactions = [transaction, ...gameState.transactions];
  gameState = saveGameState(gameState);

  if (!silent) {
    showToast(insufficientCredits ? "Custos aplicados com alerta financeiro." : "Custos semanais aplicados.");
    renderPage();
  }

  return true;
}

function applyWeeklyCostsToAll() {
  const confirmAll = confirm("Aplicar custos semanais para todas as empresas?");
  if (!confirmAll) return;

  let applied = 0;

  gameState.companies.forEach(company => {
    if (applyWeeklyCostToCompany(company.id, true)) applied++;
  });

  gameState = saveGameState(gameState);
  showToast(`Fechamento aplicado em ${applied} empresa(s).`);
  renderPage();
}

function renderEventsList() {
  const events = getFilteredEvents();
  const container = document.querySelector("#eventsList");

  if (!events.length) {
    container.innerHTML = `
      <div class="empty-state">
        <strong>Nenhum evento encontrado.</strong>
        <p>Ajuste os filtros para visualizar eventos compatíveis.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = events.map(event => `
    <article class="item-card">
      <div class="item-card-top">
        <span class="item-level">${event.scope === "company" ? "Empresa" : "Global"}</span>
        <span class="item-category">${event.category}</span>
      </div>
      <h3>${event.title}</h3>
      <p>${event.description}</p>
      <div class="challenge-box">
        <strong>Desafio:</strong>
        <span>${event.challenge || "Resolver a situação administrativa."}</span>
      </div>
      <div class="item-effects">
        <strong>Efeitos sugeridos:</strong>
        <span>${formatEffects(event.suggestedEffects)}</span>
      </div>
      <button class="btn use-event-btn" data-event-id="${event.id}">Usar este evento</button>
    </article>
  `).join("");

  container.querySelectorAll(".use-event-btn").forEach(button => {
    button.addEventListener("click", () => {
      drawnEvent = eventsData.find(event => event.id === button.dataset.eventId);
      renderDrawnEvent();
      window.scrollTo({ top: 0, behavior: "smooth" });
      showToast("Evento carregado para aplicação.");
    });
  });
}

function renderTimeline() {
  const company = getSelectedCompany();
  const container = document.querySelector("#eventsTimeline");

  const records = gameState.transactions
    .filter(transaction => transaction.companyId === company.id && ["event", "weekly-cost"].includes(transaction.type))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 10);

  if (!records.length) {
    container.innerHTML = `
      <div class="empty-state">
        <strong>Sem eventos ou custos aplicados.</strong>
        <p>Os eventos e fechamentos semanais aparecerão aqui.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = records.map(transaction => `
    <article class="timeline-item">
      <div class="timeline-dot manual"></div>
      <div class="timeline-content">
        <span class="timeline-date">${new Date(transaction.createdAt).toLocaleString("pt-BR")}</span>
        <h3>${transaction.title}</h3>
        <p>${transaction.description}</p>
        <small>${formatEffects(transaction.effects)}</small>
      </div>
    </article>
  `).join("");
}

initEventsPage().catch(error => {
  console.error(error);
  document.querySelector(".events-layout").innerHTML = `
    <div class="summary-card">
      <strong>Erro ao carregar eventos</strong>
      <p>Abra este projeto usando um servidor local, como Live Server no VS Code.</p>
    </div>
  `;
});
