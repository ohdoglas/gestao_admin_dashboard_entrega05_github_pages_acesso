const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

const STORAGE_KEY = "gestaoAdminGameState.v1";


/* ===== Entrega 05: Acesso simples para GitHub Pages =====
   GitHub Pages é estático: isto é barreira de uso em sala, não segurança real. */
const TEACHER_PASSWORD = "professor123";
const AUTH_STORAGE_KEY = "gestaoAdminTeacherMode.v1";
function isTeacherMode(){ return localStorage.getItem(AUTH_STORAGE_KEY)==="true"; }
function enableTeacherMode(password){ if(password===TEACHER_PASSWORD){ localStorage.setItem(AUTH_STORAGE_KEY,"true"); return true; } return false; }
function disableTeacherMode(){ localStorage.removeItem(AUTH_STORAGE_KEY); }
function getCompanyIdFromAccessUrl(){ const p=new URLSearchParams(window.location.search); return p.get("company") || p.get("id"); }
function getCompanyScopedUrl(page, companyId=null){ const id=companyId || getCompanyIdFromAccessUrl(); if(!id) return page; const sep=page.includes("?")?"&":"?"; return `${page}${sep}company=${encodeURIComponent(id)}`; }
function requireTeacherAccess(){ if(isTeacherMode()) return true; const password=prompt("Acesso restrito ao professor. Digite a senha administrativa:"); if(enableTeacherMode(password)){ alert("Modo professor ativado."); return true; } alert("Senha inválida. Você será redirecionado para o resumo."); window.location.href=getCompanyScopedUrl("index.html"); return false; }
function getAccessibleCompanies(companies){ if(isTeacherMode()) return companies; const id=getCompanyIdFromAccessUrl(); return id ? companies.filter(c=>c.id===id) : companies; }
function activateTeacherModeFromButton(){ if(isTeacherMode()){ if(confirm("Modo professor está ativo. Deseja sair?")){ disableTeacherMode(); window.location.reload(); } return; } const p=prompt("Digite a senha administrativa:"); if(enableTeacherMode(p)){ alert("Modo professor ativado."); window.location.reload(); } else alert("Senha inválida."); }
function applyAccessModeUI(){ const teacher=isTeacherMode(); const companyId=getCompanyIdFromAccessUrl(); document.body.classList.toggle("teacher-mode",teacher); document.body.classList.toggle("student-mode",!teacher); document.querySelectorAll('a[href="admin.html"],a[href="events.html"]').forEach(a=>{ if(!teacher){ a.classList.add("hidden-by-access"); a.setAttribute("aria-hidden","true"); a.tabIndex=-1; }}); document.querySelectorAll('a[href="index.html"],a[href="shop.html"]').forEach(a=>{ if(!teacher && companyId){ a.href=getCompanyScopedUrl(a.getAttribute("href"),companyId); }}); document.querySelectorAll(".teacher-only").forEach(e=>e.classList.toggle("hidden-by-access",!teacher)); const actions=document.querySelector(".header-actions"); if(actions && !document.querySelector("#btnTeacherMode")){ const b=document.createElement("button"); b.id="btnTeacherMode"; b.type="button"; b.className=teacher?"btn secondary":"btn"; b.textContent=teacher?"Sair do modo professor":"Modo professor"; b.addEventListener("click",activateTeacherModeFromButton); actions.appendChild(b); } if(!teacher){ document.querySelectorAll("#btnExport,#btnExportState,#btnImport,#btnResetBase,#btnApplyWeeklyCost,#btnApplyAllWeeklyCosts,#btnDrawEvent,#btnExportCompany,#btnReloadEvents").forEach(e=>e.classList.add("hidden-by-access")); }}
document.addEventListener("DOMContentLoaded",applyAccessModeUI);

function clamp(value, min = 0, max = 100) {
  return Math.min(Math.max(Number(value) || 0, min), max);
}

function safeNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function calculateLevel(xp) {
  return Math.max(1, Math.floor((Number(xp) || 0) / 100) + 1);
}

const BUSINESS_SCALES = {
  artesanal: {
    label: "Artesanal",
    multiplier: 1.0,
    baseValue: 15000,
    assetWeight: 0.95,
    clientWeight: 180,
    reputationWeight: 260,
    productivityWeight: 180,
    organizationWeight: 160,
    innovationWeight: 150,
    riskWeight: 230
  },
  micro_internacional: {
    label: "Micro internacional",
    multiplier: 1.25,
    baseValue: 18000,
    assetWeight: 1.0,
    clientWeight: 230,
    reputationWeight: 300,
    productivityWeight: 190,
    organizationWeight: 190,
    innovationWeight: 190,
    riskWeight: 260
  },
  pequeno_varejo: {
    label: "Pequeno varejo",
    multiplier: 1.5,
    baseValue: 24000,
    assetWeight: 1.05,
    clientWeight: 260,
    reputationWeight: 340,
    productivityWeight: 220,
    organizationWeight: 210,
    innovationWeight: 200,
    riskWeight: 300
  },
  varejo_moda: {
    label: "Varejo de moda",
    multiplier: 1.6,
    baseValue: 30000,
    assetWeight: 1.08,
    clientWeight: 290,
    reputationWeight: 390,
    productivityWeight: 220,
    organizationWeight: 230,
    innovationWeight: 260,
    riskWeight: 330
  },
  servico_tecnico: {
    label: "Serviço técnico",
    multiplier: 1.8,
    baseValue: 38000,
    assetWeight: 1.12,
    clientWeight: 310,
    reputationWeight: 420,
    productivityWeight: 360,
    organizationWeight: 260,
    innovationWeight: 280,
    riskWeight: 380
  },
  nicho_tecnologico: {
    label: "Nicho tecnológico",
    multiplier: 2.2,
    baseValue: 70000,
    assetWeight: 1.18,
    clientWeight: 430,
    reputationWeight: 520,
    productivityWeight: 380,
    organizationWeight: 310,
    innovationWeight: 520,
    riskWeight: 520
  },
  automotivo_performance: {
    label: "Automotivo performance",
    multiplier: 6.0,
    baseValue: 210000,
    assetWeight: 1.18,
    clientWeight: 1200,
    reputationWeight: 1800,
    productivityWeight: 950,
    organizationWeight: 900,
    innovationWeight: 1350,
    riskWeight: 2600
  },
  automotivo_premium: {
    label: "Automotivo premium",
    multiplier: 8.0,
    baseValue: 360000,
    assetWeight: 1.22,
    clientWeight: 1650,
    reputationWeight: 2600,
    productivityWeight: 1050,
    organizationWeight: 1000,
    innovationWeight: 1500,
    riskWeight: 3400
  }
};

function getBusinessScaleConfig(company) {
  return BUSINESS_SCALES[company.businessScale] || BUSINESS_SCALES.pequeno_varejo;
}

function getInventoryAssetValue(company) {
  const inventory = Array.isArray(company.inventory) ? company.inventory : [];
  return inventory.reduce((total, item) => {
    const quantity = Math.max(1, safeNumber(item.quantity, 1));
    const unitPrice = safeNumber(item.unitPrice, safeNumber(item.price, 0));
    return total + unitPrice * quantity;
  }, 0);
}

function calculateBusinessFinancials(company) {
  const scale = getBusinessScaleConfig(company);
  const financials = company.financials || {};
  const baseAssets = safeNumber(financials.baseAssets, 0);
  const inventoryAssets = getInventoryAssetValue(company) * scale.multiplier;
  const assetValue = Math.round(baseAssets + inventoryAssets);

  const cash = safeNumber(company.cash, 0);
  const totalExpenses = safeNumber(financials.totalExpenses, 0);
  const accumulatedProfit = safeNumber(financials.accumulatedProfit, 0);

  const revenuePotential = Math.round(
    safeNumber(company.clients, 0) * scale.clientWeight +
    safeNumber(company.reputation, 0) * scale.reputationWeight +
    safeNumber(company.productivity, 0) * scale.productivityWeight +
    safeNumber(company.organization, 0) * scale.organizationWeight +
    safeNumber(company.innovation, 0) * scale.innovationWeight
  );

  const riskPenalty = Math.round(safeNumber(company.operationalRisk, 0) * scale.riskWeight);
  const stagePenaltyRate = company.businessStage === "Fundação" ? 0.62 : 1;
  const estimatedValueRaw = (
    scale.baseValue +
    cash +
    assetValue * scale.assetWeight +
    accumulatedProfit +
    revenuePotential -
    totalExpenses -
    riskPenalty
  ) * stagePenaltyRate;

  const estimatedValue = Math.max(Math.round(scale.baseValue * 0.35), Math.round(estimatedValueRaw));

  const weeklyCostSummary = typeof getWeeklyCostSummary === "function"
    ? getWeeklyCostSummary(company)
    : { total: 0 };

  const estimatedWeeklyRevenue = Math.round(
    safeNumber(company.clients, 0) *
    (18 + safeNumber(company.reputation, 0) * 0.5 + safeNumber(company.productivity, 0) * 0.35) *
    scale.multiplier
  );

  const estimatedWeeklyExpenses = Math.round(weeklyCostSummary.total * (35 + scale.multiplier * 5));
  const estimatedWeeklyProfit = Math.max(-estimatedWeeklyExpenses, estimatedWeeklyRevenue - estimatedWeeklyExpenses);

  const growthPotential = clamp(
    Math.round(
      safeNumber(company.innovation, 0) * 0.28 +
      safeNumber(company.organization, 0) * 0.22 +
      safeNumber(company.reputation, 0) * 0.22 +
      safeNumber(company.productivity, 0) * 0.18 +
      safeNumber(company.clients, 0) * 0.18 -
      safeNumber(company.operationalRisk, 0) * 0.30
    )
  );

  const marketLevel = getMarketLevel(estimatedValue, scale.multiplier);

  return {
    scaleKey: company.businessScale || "pequeno_varejo",
    scaleLabel: scale.label,
    scaleMultiplier: scale.multiplier,
    estimatedValue,
    assetValue,
    patrimony: Math.round(cash + assetValue),
    totalExpenses,
    accumulatedProfit,
    estimatedWeeklyRevenue,
    estimatedWeeklyExpenses,
    estimatedWeeklyProfit,
    growthPotential,
    marketLevel
  };
}

function getMarketLevel(estimatedValue, multiplier) {
  const normalized = estimatedValue / Math.max(1, multiplier);
  if (normalized >= 280000) return "Líder de mercado";
  if (normalized >= 160000) return "Empresa consolidada";
  if (normalized >= 85000) return "Em expansão";
  if (normalized >= 42000) return "Operação estável";
  return "Empresa iniciante";
}

function calculateMarketValue(company) {
  return calculateBusinessFinancials(company).estimatedValue;
}


/* calculateMarketValue substituído pelo sistema de valoração empresarial da Entrega 04. */

function normalizeCompany(company) {
  return {
    ...company,
    credits: safeNumber(company.credits),
    cash: safeNumber(company.cash),
    clients: safeNumber(company.clients),
    reputation: clamp(company.reputation),
    productivity: clamp(company.productivity),
    stock: safeNumber(company.stock),
    organization: clamp(company.organization),
    innovation: clamp(company.innovation),
    xp: safeNumber(company.xp),
    operationalRisk: clamp(company.operationalRisk),
    inventory: Array.isArray(company.inventory) ? company.inventory : [],
    financials: company.financials || {},
    businessStage: company.businessStage || "Fundação",
    businessScale: company.businessScale || "pequeno_varejo",
    marketValue: calculateMarketValue(company),
    valuation: calculateBusinessFinancials(company),
    level: calculateLevel(company.xp)
  };
}

function normalizeState(state) {
  return {
    companies: Array.isArray(state.companies) ? state.companies.map(normalizeCompany) : [],
    rounds: Array.isArray(state.rounds) ? state.rounds : [],
    events: Array.isArray(state.events) ? state.events : [],
    transactions: Array.isArray(state.transactions) ? state.transactions : []
  };
}

function getStatus(company) {
  const risk = Number(company.operationalRisk) || 0;
  const cash = Number(company.cash) || 0;
  const reputation = Number(company.reputation) || 0;

  if (risk >= 65 || cash <= 100 || reputation <= 25) {
    return { label: "Em alerta", className: "danger" };
  }

  if (risk >= 35 || cash <= 300 || reputation <= 40) {
    return { label: "Atenção", className: "warning" };
  }

  return { label: "Estável", className: "ok" };
}

async function fetchJson(path, fallback = null) {
  try {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Não foi possível carregar ${path}`);
    return response.json();
  } catch (error) {
    if (fallback !== null) return fallback;
    throw error;
  }
}

async function loadBaseGameState() {
  const [companies, rounds, events, transactions] = await Promise.all([
    fetchJson("data/companies.json", []),
    fetchJson("data/rounds.json", []),
    fetchJson("data/events.json", []),
    fetchJson("data/transactions.json", [])
  ]);

  return normalizeState({ companies, rounds, events, transactions });
}

async function loadGameState() {
  const stored = localStorage.getItem(STORAGE_KEY);

  if (stored) {
    try {
      return normalizeState(JSON.parse(stored));
    } catch (error) {
      console.warn("Estado salvo inválido. Carregando JSON base.", error);
    }
  }

  const baseState = await loadBaseGameState();
  saveGameState(baseState);
  return baseState;
}

function saveGameState(state) {
  const normalized = normalizeState(state);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized, null, 2));
  return normalized;
}

async function resetGameStateFromBase() {
  const baseState = await loadBaseGameState();
  saveGameState(baseState);
  return baseState;
}

function exportJson(filename, payload) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

function metricBox(label, value, progress = false, risk = false) {
  const safe = clamp(value);
  return `
    <div class="metric">
      <span>${label}</span>
      <strong>${value}</strong>
      ${progress ? `<div class="progress ${risk ? "risk" : ""}"><i style="--value:${safe}%"></i></div>` : ""}
    </div>
  `;
}

function detailBox(label, value) {
  return `
    <div class="detail-box">
      <span>${label}</span>
      <strong>${value}</strong>
    </div>
  `;
}

function formatEffects(effects = {}) {
  const entries = Object.entries(effects);
  if (!entries.length) return "Sem efeitos registrados.";

  return entries.map(([key, value]) => {
    const signal = Number(value) >= 0 ? "+" : "";
    const label = {
      credits: "Créditos",
      cash: "Caixa",
      clients: "Clientes",
      reputation: "Reputação",
      productivity: "Produtividade",
      stock: "Estoque",
      organization: "Organização",
      innovation: "Inovação",
      xp: "EXP",
      operationalRisk: "Risco"
    }[key] || key;

    return `${label}: ${signal}${value}`;
  }).join(" · ");
}

function createTransaction({ companyId, title, description, effects = {}, type = "manual-adjustment" }) {
  return {
    id: `tx-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    createdAt: new Date().toISOString(),
    companyId,
    title,
    description,
    effects,
    type
  };
}

function getMetricLabel(key) {
  return {
    credits: "Créditos empresariais",
    cash: "Caixa atual",
    clients: "Clientes",
    reputation: "Reputação",
    productivity: "Produtividade",
    stock: "Estoque",
    organization: "Organização",
    innovation: "Inovação",
    xp: "EXP",
    operationalRisk: "Risco operacional"
  }[key] || key;
}

function applyCompanyEffects(company, effects) {
  const updated = { ...company };

  Object.entries(effects).forEach(([key, delta]) => {
    const current = safeNumber(updated[key], 0);
    const next = current + safeNumber(delta, 0);

    if (["reputation", "productivity", "organization", "innovation", "operationalRisk"].includes(key)) {
      updated[key] = clamp(next);
    } else {
      updated[key] = Math.max(0, next);
    }
  });

  return normalizeCompany(updated);
}


function getWeeklyCostSummary(company) {
  const inventory = Array.isArray(company.inventory) ? company.inventory : [];

  const items = inventory
    .map(item => {
      const quantity = Math.max(1, safeNumber(item.quantity, 1));
      const weeklyCost = Math.max(0, safeNumber(item.weeklyCost, 0));
      const total = weeklyCost * quantity;

      return {
        ...item,
        quantity,
        weeklyCost,
        weeklyTotal: total
      };
    })
    .filter(item => item.weeklyTotal > 0);

  const total = items.reduce((sum, item) => sum + item.weeklyTotal, 0);

  return {
    total,
    items
  };
}

function getCompatibleEvents(events, company) {
  return events.filter(event => {
    if (!Array.isArray(event.companyTypes)) return true;
    return event.companyTypes.includes("all") || event.companyTypes.includes(company.id);
  });
}
