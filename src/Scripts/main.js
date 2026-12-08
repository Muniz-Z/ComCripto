// src/Scripts/main.js
import { getCoinList, getCoinData, getCoinMarketChart, API_BASE } from "./api.js";

/* ====================  HEADER / MENU / TEMA  ==================== */
// Menu hambúrguer
const hamburger = document.getElementById('hamburger');
const nav = document.getElementById('primary-nav');
const overlay = document.createElement('div');
overlay.className = 'nav-overlay';
document.body.appendChild(overlay);

function openMenu() {
  nav.classList.add('open');
  hamburger.classList.add('open');
  hamburger.setAttribute('aria-expanded', 'true');
  overlay.classList.add('active');
  document.body.classList.add('no-scroll');
}
function closeMenu() {
  nav.classList.remove('open');
  hamburger.classList.remove('open');
  hamburger.setAttribute('aria-expanded', 'false');
  overlay.classList.remove('active');
  document.body.classList.remove('no-scroll');
}
hamburger.addEventListener('click', () => {
  nav.classList.contains('open') ? closeMenu() : openMenu();
});
overlay.addEventListener('click', closeMenu);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) closeMenu();
});
nav.querySelectorAll('a').forEach(a => {
  a.addEventListener('click', () => {
    if (window.innerWidth <= 1026) closeMenu();
  });
});
window.addEventListener('resize', () => {
  if (window.innerWidth > 1026 && nav.classList.contains('open')) {
    closeMenu();
  }
});

const themeToggle = document.getElementById('theme-toggle');
  const body = document.body;

  // Se o usuário já escolheu um tema antes, aplica ao carregar
  if (localStorage.getItem('theme') === 'dark') {
    body.classList.add('dark-theme');
    themeToggle.textContent = '☀️';
  }

  themeToggle.addEventListener('click', () => {
    body.classList.toggle('dark-theme');
    
    const isDark = body.classList.contains('dark-theme');
    themeToggle.textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  });
/* ====================  APP: AUTOCOMPLETE + CARDS + GRÁFICO  ==================== */

let COIN_LIST = [];
let chartInstance = null;

const input1 = document.getElementById("asset1");
const input2 = document.getElementById("asset2");
const datalist1 = document.getElementById("coins1");
const datalist2 = document.getElementById("coins2");
const compareBtn = document.getElementById("compareButton");

// Carrega lista de moedas ao iniciar
document.addEventListener("DOMContentLoaded", async () => {
  try {
    COIN_LIST = await getCoinList();
    populateDatalists(COIN_LIST);
  } catch (e) {
    console.error(e);
    alert("Não foi possível carregar a lista de moedas.");
  }
});

function populateDatalists(list) {
  const frag1 = document.createDocumentFragment();
  const frag2 = document.createDocumentFragment();

  list.forEach(c => {
    const opt1 = document.createElement("option");
    opt1.value = c.name;              // o usuário digita/seleciona pelo nome
    opt1.label = `${c.name} (${c.symbol.toUpperCase()})`;
    frag1.appendChild(opt1);

    const opt2 = document.createElement("option");
    opt2.value = c.name;
    opt2.label = `${c.name} (${c.symbol.toUpperCase()})`;
    frag2.appendChild(opt2);
  });

  datalist1.appendChild(frag1);
  datalist2.appendChild(frag2);
}

// Resolve o ID da moeda a partir do que o usuário digitou (nome, símbolo ou id)
function resolveCoinId(userInput) {
  if (!userInput) return null;
  const value = userInput.trim().toLowerCase();

  // 1) id exato
  let found = COIN_LIST.find(c => c.id.toLowerCase() === value);
  if (found) return found.id;

  // 2) nome exato
  found = COIN_LIST.find(c => c.name.toLowerCase() === value);
  if (found) return found.id;

  // 3) símbolo exato
  found = COIN_LIST.find(c => c.symbol.toLowerCase() === value);
  if (found) return found.id;

  // 4) começa com (ajuda no autocomplete se o usuário não confirmou)
  found = COIN_LIST.find(c => c.name.toLowerCase().startsWith(value));
  if (found) return found.id;

  return null;
}

// Clique para comparar
compareBtn?.addEventListener("click", async () => {
  const id1 = resolveCoinId(input1.value);
  const id2 = resolveCoinId(input2.value);

  if (!id1 || !id2) {
    alert("Selecione nomes válidos de criptomoedas.");
    return;
  }

  try {
    // Busca detalhes para os cards
    const [coin1, coin2] = await Promise.all([getCoinData(id1), getCoinData(id2)]);
    renderCards(coin1, coin2);

    // Busca série para o gráfico (30 dias, USD)
    const [series1, series2] = await Promise.all([
      getCoinMarketChart(id1, 30, "usd"),
      getCoinMarketChart(id2, 30, "usd"),
    ]);

    const labels = series1.prices.map(p => {
      const d = new Date(p[0]);
      return d.toLocaleDateString(); // simples; se quiser formatar tipo 'Jan 02', dá pra ajustar
    });

    const data = {
      labels,
      name1: coin1.name,
      name2: coin2.name,
      ativo1: series1.prices.map(p => p[1]),
      ativo2: series2.prices.map(p => p[1]),
    };

    renderChart(data);
    /* ==========================
       SALVAR NO HISTÓRICO
    ========================== */
    const resultado1 = coin1.market_data.price_change_percentage_24h || 0;
    const resultado2 = coin2.market_data.price_change_percentage_24h || 0;

    // decide vencedor pela % 24h
    const vencedor = resultado1 >= resultado2 ? coin1 : coin2;
    const diferenca = (Math.abs(resultado1 - resultado2)).toFixed(2);

    const historico = JSON.parse(localStorage.getItem("historico")) || [];

    historico.unshift({
      comparacao: `${coin1.symbol.toUpperCase()} vs ${coin2.symbol.toUpperCase()}`,
      data: new Date().toLocaleDateString("pt-BR"),
      resultado: { moeda: vencedor.symbol.toUpperCase(), valor: `+${diferenca}` },
      favorito: false
    });

    localStorage.setItem("historico", JSON.stringify(historico));

    renderHistorico(historico);

  } catch (err) {
    console.error(err);
    alert("Erro ao comparar os ativos.");
  }
});

// Monta os dois cards dentro do #Card_Compare
function renderCards(coin1, coin2) {
  const section = document.getElementById("Card_Compare");
  let row = section.querySelector(".cards-row");
  if (!row) {
    row = document.createElement("div");
    row.className = "cards-row";
    section.appendChild(row);
  }

  row.innerHTML = `
    ${assetCardHTML(coin1)}
    ${assetCardHTML(coin2)}
  `;
}

function assetCardHTML(coin) {
  const price = coin.market_data.current_price.usd ?? 0;
  const pct = coin.market_data.price_change_percentage_24h ?? 0;
  const cap = coin.market_data.market_cap.usd ?? 0;
  const vol = coin.market_data.total_volume.usd ?? 0;

  const pctClass = pct >= 0 ? "pct-up" : "pct-down";
  const pctText = `${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%`;

  return `
    <article class="asset-card">
      <div class="asset-left">
        <div class="asset-icon">
          <img src="${coin.image?.small || coin.image?.thumb}" alt="${coin.name}">
        </div>
        <div class="asset-name">
          <h3>${coin.name}</h3>
          <span>${coin.symbol.toUpperCase()}</span>
        </div>
      </div>

      <div class="asset-right">
        <div class="asset-price">$${formatMoney(price)}</div>
        <span class="pct ${pctClass}">${pctText}</span>
      </div>
    
      <div class="asset-meta">
      <div>
        <label>Market Cap</label>
       <strong title="$${formatMoney(cap)}">$${formatAbbreviated(cap)}</strong>
     </div>
      <div>
               <label>Volume</label>
         <strong title="$${formatMoney(vol)}">$${formatAbbreviated(vol)}</strong>
       </div>
     </div>
    </article>
  `;
}

function formatMoney(n) {
  return Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
}
function formatAbbreviated(n) {
  const num = Number(n) || 0;
  const sign = num < 0 ? "-" : "";
  const abs = Math.abs(num);

  if (abs >= 1_000_000_000_000) return sign + (abs / 1_000_000_000_000).toFixed(1).replace(/\.0$/, '') + "T";
  if (abs >= 1_000_000_000)     return sign + (abs / 1_000_000_000).toFixed(1).replace(/\.0$/, '') + "B";
  if (abs >= 1_000_000)         return sign + (abs / 1_000_000).toFixed(1).replace(/\.0$/, '') + "M";
  if (abs >= 1_000)             return sign + (abs / 1_000).toFixed(1).replace(/\.0$/, '') + "K";
  return sign + abs.toString();
}

/* ====== Estado para ranges ====== */
let currentComparison = null;     // { id1, id2, name1, name2 }
let lastChartData = null;         // cache p/ re-render (ex.: ao trocar tema)

/* Helper: paleta conforme o tema */
function getThemePalette() {
  const isDark = document.body.classList.contains('dark-theme');
  return {
    text: isDark ? '#a7acb4' : '#a7acb4',
    grid: isDark ? '#334155' : '#e5e7eb',
    legend: isDark ? '#e5e7eb' : '#0b1720'
  };
}

/* Helper: formata rótulos pelo range */
function formatTimestamp(ts, days) {
  const d = new Date(ts);
  if (days <= 1) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString();
}

/* Atualiza dados conforme range selecionado (1,7,30,365 dias) */
async function updateChartRange(days) {
  if (!currentComparison) return;

  try {
    const [s1, s2] = await Promise.all([
      getCoinMarketChart(currentComparison.id1, days, "usd"),
      getCoinMarketChart(currentComparison.id2, days, "usd"),
    ]);

    const labels = s1.prices.map(p => formatTimestamp(p[0], days));
    const data = {
      labels,
      name1: currentComparison.name1,
      name2: currentComparison.name2,
      ativo1: s1.prices.map(p => p[1]),
      ativo2: s2.prices.map(p => p[1]),
      days
    };

    lastChartData = data;
    renderChart(data);
  } catch (e) {
    console.error(e);
    alert("Erro ao atualizar o gráfico para o período selecionado.");
  }
}

/* Deixa um botão ativo visualmente */
function setActiveRangeButton(days) {
  document.querySelectorAll('#Grafico .range-btn').forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.days) === Number(days));
  });
}

/* Liga os botões de intervalo */
document.querySelectorAll('#Grafico .range-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const days = Number(btn.dataset.days);
    setActiveRangeButton(days);
    updateChartRange(days);
  });
});

/* Redesenha o chart respeitando o tema atual */
function renderChart(data) {
  const ctx = document.getElementById("comparisonChart").getContext("2d");
  const palette = getThemePalette();

  if (chartInstance) chartInstance.destroy();

  chartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels: data.labels,
      datasets: [
        {
          label: data.name1,
          data: data.ativo1,
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.25,
          borderColor: "#3b82f6",
          backgroundColor: "#3b82f6"
        },
        {
          label: data.name2,
          data: data.ativo2,
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.25,
          borderColor: "#f59e0b",
          backgroundColor: "#f59e0b"
        }
      ]
    },
    options: {
      responsive: true,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          position: "bottom",
          labels: { color: palette.legend }
        },
        tooltip: {
          callbacks: {
            label: ctx => {
              const v = ctx.parsed.y;
              return `${ctx.dataset.label}: $${Number(v).toLocaleString()}`;
            }
          }
        }
      },
      scales: {
        x: {
          ticks: { color: palette.text },
          grid: { color: palette.grid }
        },
        y: {
          ticks: {
            color: palette.text,
            callback: v => "$" + Number(v).toLocaleString()
          },
          grid: { color: palette.grid },
          title: {
            display: true,
            text: "Preço ($)",
            color: palette.text,
            padding: { bottom: 6 }
          }
        }
      }
    }
  });
}

/* ====== Integração com o botão de comparar ====== */
compareBtn?.addEventListener("click", async () => {
  // ... seu código para pegar id1, id2, coin1, coin2 ...

  currentComparison = {
    id1,
    id2,
    name1: coin1.name,
    name2: coin2.name
  };

  // Marca 1M (30 dias) como padrão
  setActiveRangeButton(30);
  await updateChartRange(30);
});

/* ====== Redesenha ao trocar tema ====== */
themeToggle?.addEventListener('click', () => {
  if (lastChartData) {
    setTimeout(() => renderChart(lastChartData), 0);
  }
});

// Busca estatísticas do mercado
async function getMarketStats() {
  try {
    const res = await fetch(`${API_BASE}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&sparkline=false`);
    if (!res.ok) throw new Error("Erro ao buscar estatísticas do mercado");
    const coins = await res.json();

    // Melhor desempenho (maior variação 24h)
    const melhor = coins.reduce((a, b) =>
      (a.price_change_percentage_24h || -Infinity) > (b.price_change_percentage_24h || -Infinity) ? a : b
    );

    // Pior desempenho (menor variação 24h)
    const pior = coins.reduce((a, b) =>
      (a.price_change_percentage_24h || Infinity) < (b.price_change_percentage_24h || Infinity) ? a : b
    );

    // Maior volume
    const volume = coins.reduce((a, b) =>
      (a.total_volume || 0) > (b.total_volume || 0) ? a : b
    );

    renderMarketStats(melhor, pior, volume);
  } catch (err) {
    console.error(err);
    alert("Erro ao carregar estatísticas do mercado.");
  }
}

// Renderiza os cards
function renderMarketStats(melhor, pior, volume) {
  const container = document.getElementById("Card_status");
  container.innerHTML = `
    <div class="status-card green">
      <div class="icon-circle green">
        <i class="icon"><img src="/assets/Images/arrow-up.png" alt="Arrow-up" /></i>
      </div>
      <div>
        <h2>Melhor Desempenho</h2>
        <p>${melhor.symbol.toUpperCase()} ${melhor.price_change_percentage_24h.toFixed(2)}%</p>
      </div>
    </div>

    <div class="status-card red">
      <div class="icon-circle red">
        <i class="icon"><img src="/assets/Images/arrow-down.png" alt="Arrow-down" /></i>
      </div>
      <div>
        <h2>Pior Desempenho</h2>
        <p>${pior.symbol.toUpperCase()} ${pior.price_change_percentage_24h.toFixed(2)}%</p>
      </div>
    </div>

    <div class="status-card purple">
      <div class="icon-circle purple">
        <i class="icon"><img src="/assets/Images/bar-chart.png" alt="Graphic" /></i>
      </div>
      <div>
        <h2>Maior Volume</h2>
        <p>${volume.symbol.toUpperCase()} $${formatAbbreviated(volume.total_volume)}</p>
      </div>
    </div>
  `;
}

// Chama ao iniciar
document.addEventListener("DOMContentLoaded", () => {
  getMarketStats();
});
// Exemplo de dados do histórico
const historicoExemplo = [
  {
    comparacao: "BTC vs ETH",
    data: "15/01/2024",
    resultado: { moeda: "BTC", valor: "+12" }, // moeda vencedora e % ou valor
    favorito: true
  },
  {
    comparacao: "ADA vs DOGE",
    data: "10/01/2024",
    resultado: { moeda: "DOGE", valor: "+8.5" },
    favorito: false
  }
];

// Função para renderizar histórico
function renderHistorico(dados) {
  const container = document.getElementById("Table_Historic");
  container.innerHTML = `
    <table class="historic-table">
      <thead>
        <tr>
          <th>Comparação</th>
          <th>Data</th>
          <th>Resultado</th>
          <th>Ações</th>
        </tr>
      </thead>
      <tbody>
        ${dados.map(item => `
          <tr>
            <td>${item.comparacao}</td>
            <td>${item.data}</td>
            <td>
              <span class="resultado-badge">${item.resultado.moeda} ${item.resultado.valor}%</span>
            </td>
            <td class="acoes">
              <button class="star-btn ${item.favorito ? "active" : ""}"><img src="/assets/Images/star.png" alt="Favorite" /></button>
              <button class="view-btn"><img src="/assets/Images/eye.png" alt="Visualizar" /></button>
            </td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
}

// Carrega histórico salvo no localStorage ao iniciar
document.addEventListener("DOMContentLoaded", () => {
  const historico = JSON.parse(localStorage.getItem("historico")) || [];
  renderHistorico(historico);
});