let gameState = null;
let shopItems = [];
let selectedCompanyId = null;

const shopFilters = {
  category: "all",
  level: "all",
  search: ""
};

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

function isItemCompatible(item, companyId) {
  return item.companyTypes.includes("all") || item.companyTypes.includes(companyId);
}

function getCompanyInventoryItem(company, itemId) {
  return (company.inventory || []).find(item => item.itemId === itemId);
}

function formatPurchaseType(type) {
  return {
    one_time: "compra única",
    recurring: "recorrente",
    consumable: "consumível",
    permanent_upgrade: "melhoria permanente"
  }[type] || "melhoria permanente";
}

function getAvailableItems() {
  const company = getSelectedCompany();
  if (!company) return [];

  return shopItems.filter(item => {
    if (!isItemCompatible(item, company.id)) return false;

    if (shopFilters.category !== "all" && item.category !== shopFilters.category) return false;

    if (shopFilters.level !== "all" && String(item.level) !== shopFilters.level) return false;

    const query = shopFilters.search.trim().toLowerCase();
    if (query) {
      const haystack = [item.name, item.category, item.description].join(" ").toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

async function initShop() {
  const [state, items] = await Promise.all([
    loadGameState(),
    fetchJson("data/items.json", [])
  ]);

  gameState = state;
  shopItems = items;
  const scopedCompanyId = getCompanyIdFromAccessUrl();
  selectedCompanyId = scopedCompanyId || gameState.companies[0]?.id || null;

  populateCompanySelect();
  populateCategoryFilter();
  bindEvents();
  renderShop();
}

function populateCompanySelect() {
  const select = document.querySelector("#companySelect");

  const visibleCompanies = getAccessibleCompanies(gameState.companies);
  select.innerHTML = visibleCompanies.map(company => `
    <option value="${company.id}">${company.name} — ${company.owner}</option>
  `).join("");
  if (!visibleCompanies.some(company => company.id === selectedCompanyId)) {
    selectedCompanyId = visibleCompanies[0]?.id || selectedCompanyId;
  }
  select.value = selectedCompanyId;
  select.disabled = !isTeacherMode();
}

function populateCategoryFilter() {
  const select = document.querySelector("#categoryFilter");
  const categories = [...new Set(shopItems.map(item => item.category))].sort();

  select.innerHTML = `<option value="all">Todas</option>` + categories.map(category => `
    <option value="${category}">${category}</option>
  `).join("");
}

function bindEvents() {
  document.querySelector("#companySelect").addEventListener("change", event => {
    selectedCompanyId = event.target.value;
    renderShop();
  });

  document.querySelector("#categoryFilter").addEventListener("change", event => {
    shopFilters.category = event.target.value;
    renderShop();
  });

  document.querySelector("#levelFilter").addEventListener("change", event => {
    shopFilters.level = event.target.value;
    renderShop();
  });

  document.querySelector("#itemSearch").addEventListener("input", event => {
    shopFilters.search = event.target.value;
    renderShop();
  });

  document.querySelector("#btnReloadShop").addEventListener("click", async () => {
    const reset = confirm("Recarregar a loja? Isso mantém o estado salvo, mas atualiza os itens do JSON.");
    if (!reset) return;

    gameState = await loadGameState();
    shopItems = await fetchJson("data/items.json", []);
    renderShop();
    showToast("Loja recarregada.");
  });

  document.querySelector("#btnExportState").addEventListener("click", () => {
    exportJson(`gestao-admin-estado-${new Date().toISOString().slice(0,10)}.json`, {
      exportedAt: new Date().toISOString(),
      source: "shop",
      state: normalizeState(gameState)
    });
  });
}

function renderShop() {
  gameState.companies = gameState.companies.map(normalizeCompany);
  renderBuyerCard();
  renderItems();
  renderPurchaseTimeline();
}

function renderBuyerCard() {
  const company = getSelectedCompany();
  if (!company) return;

  const status = getStatus(company);
  const inventoryQuantity = (company.inventory || []).reduce((total, item) => total + (Number(item.quantity) || 1), 0);

  document.querySelector("#buyerCard").innerHTML = `
    ${!isTeacherMode() ? `<div class="access-note"><strong>Modo aluno:</strong> loja em visualização. O professor confirma as compras.</div>` : ""}
    <div class="buyer-header">
      <img src="${company.logo}" alt="Logo da empresa ${company.name}" />
      <div>
        <strong>${company.name}</strong>
        <span>${company.segment}</span>
      </div>
    </div>

    <div class="buyer-metrics">
      <div><span>Créditos</span><strong>${company.credits}</strong></div>
      <div><span>Caixa</span><strong>${BRL.format(company.cash)}</strong></div>
      <div><span>Nível</span><strong>${company.level}</strong></div>
      <div><span>Status</span><strong class="${status.className}">${status.label}</strong></div>
    </div>
  `;

  document.querySelector("#buyerCredits").textContent = company.credits;
  document.querySelector("#inventoryCount").textContent = inventoryQuantity;
}

function renderItems() {
  const items = getAvailableItems();
  const company = getSelectedCompany();
  const grid = document.querySelector("#itemsGrid");

  document.querySelector("#availableItemsCount").textContent = items.length;

  if (!items.length) {
    grid.innerHTML = `
      <div class="empty-state">
        <strong>Nenhum item disponível.</strong>
        <p>Altere os filtros ou selecione outra empresa.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = items.map(item => renderItemCard(item, company)).join("");

  grid.querySelectorAll(".buy-item-btn").forEach(button => {
    button.addEventListener("click", () => {
      const itemId = button.dataset.itemId;
      const qtyInput = document.querySelector(`#qty-${itemId}`);
      const quantity = Math.max(1, Number(qtyInput?.value) || 1);
      buyItem(itemId, quantity);
    });
  });
}

function renderItemCard(item, company) {
  const owned = getCompanyInventoryItem(company, item.id);
  const isUniqueOwned = item.unique && owned;
  const totalPrice = item.price;

  return `
    <article class="item-card ${isUniqueOwned ? "owned" : ""}">
      <div class="item-card-top">
        <span class="item-level">Nível ${item.level}</span>
        <span class="item-category">${item.category}</span>
      </div>

      <h3>${item.name}</h3>
      <p>${item.description}</p>

      <div class="item-effects">
        <strong>Efeitos:</strong>
        <span>${formatEffects(item.effects)}</span>
      </div>

      <div class="item-effects">
        <strong>Função:</strong>
        <span>${item.function || "Operação"} · Tipo de compra: ${formatPurchaseType(item.purchaseType)}</span>
      </div>

      <div class="item-effects recurring-cost">
        <strong>Custo semanal:</strong>
        <span>${item.weeklyCost ? `${item.weeklyCost} créditos por semana` : "Sem custo semanal"}</span>
      </div>

      <div class="item-purchase">
        <div class="price-box">
          <span>Preço</span>
          <strong>${totalPrice} créditos</strong>
        </div>

        <label>
          <span>Qtd.</span>
          <input id="qty-${item.id}" type="number" min="1" step="1" value="1" ${item.unique ? "disabled" : ""} />
        </label>

        <button class="btn buy-item-btn" data-item-id="${item.id}" ${(!isTeacherMode() || isUniqueOwned) ? "disabled" : ""}>
          ${!isTeacherMode() ? "Somente professor" : (isUniqueOwned ? "Já comprado" : "Comprar")}
        </button>
      </div>
    </article>
  `;
}

function buyItem(itemId, quantity) {
  if (!isTeacherMode()) {
    showToast("Modo aluno: compras são apenas visualizadas. O professor confirma as compras.");
    return;
  }
  const item = shopItems.find(entry => entry.id === itemId);
  const company = getSelectedCompany();

  if (!item || !company) return;

  if (!isItemCompatible(item, company.id)) {
    showToast("Este item não está disponível para esta empresa.");
    return;
  }

  if (item.unique && getCompanyInventoryItem(company, item.id)) {
    showToast("Este item é único e já foi comprado.");
    return;
  }

  const finalQuantity = item.unique ? 1 : Math.max(1, quantity);
  const totalPrice = item.price * finalQuantity;

  if (company.credits < totalPrice) {
    showToast("Créditos insuficientes para esta compra.");
    return;
  }

  const confirmPurchase = confirm(`Confirmar compra de ${finalQuantity}x ${item.name} por ${totalPrice} créditos?`);
  if (!confirmPurchase) return;

  const multipliedEffects = {};
  Object.entries(item.effects || {}).forEach(([key, value]) => {
    multipliedEffects[key] = safeNumber(value) * finalQuantity;
  });

  const purchaseEffects = {
    credits: -totalPrice,
    ...multipliedEffects
  };

  let updatedCompany = applyCompanyEffects(company, purchaseEffects);

  const inventory = [...(updatedCompany.inventory || [])];
  const existing = inventory.find(entry => entry.itemId === item.id);

  if (existing) {
    existing.quantity = (Number(existing.quantity) || 1) + finalQuantity;
    existing.lastPurchasedAt = new Date().toISOString();
  } else {
    inventory.push({
      itemId: item.id,
      name: item.name,
      category: item.category,
      level: item.level,
      quantity: finalQuantity,
      unitPrice: item.price,
      weeklyCost: item.weeklyCost || 0,
      purchasedAt: new Date().toISOString(),
      effects: item.effects || {},
      purchaseType: item.purchaseType || "permanent_upgrade",
      function: item.function || "Operação",
      unique: Boolean(item.unique)
    });
  }

  updatedCompany = normalizeCompany({
    ...updatedCompany,
    inventory
  });

  const transaction = createTransaction({
    companyId: company.id,
    title: `Compra — ${item.name}`,
    description: `Compra de ${finalQuantity}x ${item.name} na loja da gamificação.`,
    effects: purchaseEffects,
    type: "shop-purchase"
  });

  gameState.companies = gameState.companies.map(entry => {
    if (entry.id !== company.id) return entry;
    return updatedCompany;
  });

  gameState.transactions = [transaction, ...gameState.transactions];
  gameState = saveGameState(gameState);

  showToast("Compra realizada e registrada.");
  renderShop();
}

function renderPurchaseTimeline() {
  const company = getSelectedCompany();
  const container = document.querySelector("#purchaseTimeline");

  const purchases = gameState.transactions
    .filter(transaction => transaction.companyId === company.id && transaction.type === "shop-purchase")
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 8);

  if (!purchases.length) {
    container.innerHTML = `
      <div class="empty-state">
        <strong>Sem compras registradas.</strong>
        <p>As compras feitas nesta loja aparecerão aqui.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = purchases.map(transaction => `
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

initShop().catch(error => {
  console.error(error);
  document.querySelector(".shop-main").innerHTML = `
    <div class="summary-card">
      <strong>Erro ao carregar a loja</strong>
      <p>Abra este projeto usando um servidor local, como Live Server no VS Code.</p>
    </div>
  `;
});
