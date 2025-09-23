const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = 3000;
app.use(cors());
app.use(bodyParser.json());

// Conectar ao MongoDB Atlas
const url = 'mongodb+srv://marcio:enroladinho123@cluster0.fnkipdc.mongodb.net/mini-loja?retryWrites=true&w=majority&appName=Cluster0';
const dbName = 'mini-loja';
let db;

const client = new MongoClient(url);
client.connect()
  .then(() => {
    db = client.db(dbName);
    console.log('Conectado ao MongoDB Atlas');
    // Inicializar produtos no banco se a coleção estiver vazia
    const produtosCollection = db.collection('produtos');
    produtosCollection.countDocuments().then(count => {
      if (count === 0) {
        const initialProdutos = [
          { nome: 'Camiseta Branca', preco: 29.99 },
          { nome: 'Calça Jeans Azul', preco: 59.99 },
          { nome: 'Tênis Preto', preco: 89.99 }
        ];
        produtosCollection.insertMany(initialProdutos)
          .then(() => console.log('Produtos iniciais adicionados ao banco'))
          .catch(err => console.error('Erro ao adicionar produtos iniciais:', err));
      }
    });
  })
  .catch(err => console.error('Erro ao conectar ao MongoDB Atlas:', err));

// READ: Listar produtos
app.get('/produtos', async (req, res) => {
  const produtos = await db.collection('produtos').find().toArray();
  res.json(produtos);
});

// CREATE: Adicionar um novo produto
app.post('/produtos', async (req, res) => {
  const { nome, preco } = req.body;
  if (!nome || preco == null) {
    return res.status(400).json({ erro: 'Nome e preço são obrigatórios' });
  }
  try {
    const novoProduto = { nome, preco };
    const result = await db.collection('produtos').insertOne(novoProduto);
    res.status(201).json({ ...novoProduto, _id: result.insertedId });
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao adicionar produto' });
  }
});

// CREATE/UPDATE: Adicionar/atualizar item no carrinho
app.post('/carrinho/:userId', async (req, res) => {
  const { userId } = req.params;
  const { produtoId, quantidade } = req.body;

  const carrinho = await db.collection('carrinhos').findOne({ _id: userId }) || { itens: [], total: 0 };
  const produto = await db.collection('produtos').findOne({ _id: new ObjectId(produtoId) });
  if (!produto) return res.status(404).json({ erro: 'Produto não encontrado' });

  const itemIndex = carrinho.itens.findIndex(i => i.produtoId === produtoId);
  if (itemIndex > -1) {
    carrinho.itens[itemIndex].quantidade += quantidade;
  } else {
    carrinho.itens.push({ ...produto, produtoId, quantidade });
  }

  carrinho.total = carrinho.itens.reduce((sum, i) => sum + (i.preco * i.quantidade), 0);

  await db.collection('carrinhos').updateOne(
    { _id: userId },
    { $set: carrinho },
    { upsert: true }
  );
  res.json(carrinho);
});

// READ: Buscar carrinho
app.get('/carrinho/:userId', async (req, res) => {
  const { userId } = req.params;
  const carrinho = await db.collection('carrinhos').findOne({ _id: userId }) || { itens: [], total: 0 };
  res.json(carrinho);
});

// UPDATE: Atualizar quantidade
app.put('/carrinho/:userId/:produtoId', async (req, res) => {
  const { userId, produtoId } = req.params;
  const { quantidade } = req.body;
  const carrinho = await db.collection('carrinhos').findOne({ _id: userId }) || { itens: [], total: 0 };

  const itemIndex = carrinho.itens.findIndex(i => i.produtoId == produtoId);
  if (itemIndex > -1) {
    carrinho.itens[itemIndex].quantidade = Math.max(0, carrinho.itens[itemIndex].quantidade + quantidade);
    if (carrinho.itens[itemIndex].quantidade === 0) {
      carrinho.itens.splice(itemIndex, 1);
    }
    carrinho.total = carrinho.itens.reduce((sum, i) => sum + (i.preco * i.quantidade), 0);
    await db.collection('carrinhos').updateOne({ _id: userId }, { $set: carrinho });
    res.json(carrinho);
  } else {
    res.status(404).json({ erro: 'Item não encontrado' });
  }
});

// DELETE: Limpar carrinho
app.delete('/carrinho/:userId', async (req, res) => {
  const { userId } = req.params;
  await db.collection('carrinhos').deleteOne({ _id: userId });
  res.json({ mensagem: 'Carrinho limpo' });
});

// Exportar carrinho em JSON
app.get('/export/:userId', async (req, res) => {
  const { userId } = req.params;
  const carrinho = await db.collection('carrinhos').findOne({ _id: userId }) || { itens: [], total: 0 };
  res.set('Content-Type', 'application/json');
  res.send(JSON.stringify(carrinho, null, 2));
});

app.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));

process.on('SIGINT', () => {
  client.close();
  process.exit();
});