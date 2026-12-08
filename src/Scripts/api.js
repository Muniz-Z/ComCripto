// src/Scripts/api.js
export const API_BASE = "https://api.coingecko.com/api/v3";

// Lista de moedas (id, symbol, name)
export async function getCoinList() {
  const res = await fetch(`${API_BASE}/coins/list`);
  if (!res.ok) throw new Error("Erro ao carregar lista de moedas");
  return res.json();
}

// Dados completos da moeda (com preço, variação, imagem, market cap, volume)
export async function getCoinData(id) {
  const url = `${API_BASE}/coins/${id}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=false`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Erro ao buscar dados de ${id}`);
  return res.json();
}

// Série histórica para o gráfico
export async function getCoinMarketChart(id, days = 30, vs = "usd") {
  const res = await fetch(`${API_BASE}/coins/${id}/market_chart?vs_currency=${vs}&days=${days}`);
  if (!res.ok) throw new Error(`Erro ao buscar gráfico de ${id}`);
  return res.json();
}