const express = require('express');
const redis = require('redis');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = 3000;
app.use(cors());
app.use(bodyParser.json());

// Conectar Redis
const client = redis.createClient({ url: 'redis://localhost:6379' });
client.connect().catch(console.error);

// Produtos fixos (em memória para simplicidade; poderia ser em outra coleção Redis)
const produtos = [
  { id: 1, nome: 'Camisa', preco: 29.99 },
  { id: 2, nome: 'Calça', preco: 59.99 },
  { id: 3, nome: 'Tênis', preco: 89.99 }
];

// READ: Listar produtos
app.get('/produtos', (req, res) => {
  res.json(produtos);
});

// CREATE/UPDATE: Adicionar/atualizar item no carrinho (usuário simulado por ID)
app.post('/carrinho/:userId', async (req, res) => {
  const { userId } = req.params;
  const { produtoId, quantidade } = req.body;
  const chave = `cart:${userId}`;
  let carrinho = await client.get(chave);
  carrinho = carrinho ? JSON.parse(carrinho) : { itens: [], total: 0 };

  // Encontrar produto
  const produto = produtos.find(p => p.id === produtoId);
  if (!produto) return res.status(404).json({ erro: 'Produto não encontrado' });

  // Adicionar/atualizar quantidade
  const itemIndex = carrinho.itens.findIndex(i => i.id === produtoId);
  if (itemIndex > -1) {
    carrinho.itens[itemIndex].quantidade += quantidade;
  } else {
    carrinho.itens.push({ ...produto, quantidade });
  }

  // Recalcular total
  carrinho.total = carrinho.itens.reduce((sum, i) => sum + (i.preco * i.quantidade), 0);

  await client.set(chave, JSON.stringify(carrinho));
  res.json(carrinho);
});

// READ: Buscar carrinho
app.get('/carrinho/:userId', async (req, res) => {
  const { userId } = req.params;
  const chave = `cart:${userId}`;
  let carrinho = await client.get(chave);
  carrinho = carrinho ? JSON.parse(carrinho) : { itens: [], total: 0 };
  res.json(carrinho);
});

// UPDATE: Atualizar quantidade (ex: +1 ou -1)
app.put('/carrinho/:userId/:produtoId', async (req, res) => {
  const { userId, produtoId } = req.params;
  const { quantidade } = req.body; // Novo valor ou delta
  const chave = `cart:${userId}`;
  let carrinho = await client.get(chave);
  carrinho = carrinho ? JSON.parse(carrinho) : { itens: [], total: 0 };

  const itemIndex = carrinho.itens.findIndex(i => i.id == produtoId);
  if (itemIndex > -1) {
    carrinho.itens[itemIndex].quantidade = Math.max(0, carrinho.itens[itemIndex].quantidade + quantidade);
    if (carrinho.itens[itemIndex].quantidade === 0) {
      carrinho.itens.splice(itemIndex, 1); // Remove se zero
    }
    carrinho.total = carrinho.itens.reduce((sum, i) => sum + (i.preco * i.quantidade), 0);
    await client.set(chave, JSON.stringify(carrinho));
    res.json(carrinho);
  } else {
    res.status(404).json({ erro: 'Item não encontrado' });
  }
});

// DELETE: Limpar carrinho
app.delete('/carrinho/:userId', async (req, res) => {
  const { userId } = req.params;
  const chave = `cart:${userId}`;
  await client.del(chave);
  res.json({ mensagem: 'Carrinho limpo' });
});

// Exportar carrinho em JSON (simula histórico)
app.get('/export/:userId', async (req, res) => {
  const { userId } = req.params;
  const chave = `cart:${userId}`;
  let carrinho = await client.get(chave);
  carrinho = carrinho ? JSON.stringify(JSON.parse(carrinho), null, 2) : '{}';
  res.set('Content-Type', 'application/json');
  res.send(carrinho);
});

app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));
