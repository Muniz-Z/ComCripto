import express from "express";
import fetch from "node-fetch";
import cors from "cors";

const app = express();
app.use(cors());

// Endpoint para lista de moedas
app.get("/coins/list", async (req, res) => {
  try {
    const response = await fetch("https://api.coingecko.com/api/v3/coins/list");
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: "Erro ao buscar dados" });
  }
});

// Você pode criar mais endpoints se precisar
// Exemplo para pegar dados de uma moeda
app.get("/coins/:id", async (req, res) => {
  try {
    const response = await fetch(`https://api.coingecko.com/api/v3/coins/${req.params.id}`);
    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: "Erro ao buscar dados" });
  }
});

app.listen(3000, () => {
  console.log("✅ Proxy rodando em http://localhost:3000");
});