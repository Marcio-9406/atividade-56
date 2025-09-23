const USER_ID = '123';

async function carregarProdutos() {
  const res = await fetch('http://localhost:3000/produtos');
  const produtos = await res.json();
  const lista = document.getElementById('lista-produtos');
  lista.innerHTML = produtos.map(p => `<li>${p.nome} - R$${p.preco.toFixed(2)} <button onclick="adicionar('${p._id}')">Adicionar</button></li>`).join('');
}

async function adicionar(produtoId) {
  await fetch(`http://localhost:3000/carrinho/${USER_ID}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ produtoId, quantidade: 1 })
  });
  carregarCarrinho();
}

async function carregarCarrinho() {
  const res = await fetch(`http://localhost:3000/carrinho/${USER_ID}`);
  const carrinho = await res.json();
  const lista = document.getElementById('lista-carrinho');
  lista.innerHTML = carrinho.itens.map(i => `<li>${i.nome} x${i.quantidade} - R$${(i.preco * i.quantidade).toFixed(2)} <button onclick="atualizar('${i.produtoId}', -1)">-</button> <button onclick="atualizar('${i.produtoId}', 1)">+</button></li>`).join('');
  document.getElementById('total').textContent = `R$ ${carrinho.total.toFixed(2)}`;
}

async function atualizar(produtoId, delta) {
  await fetch(`http://localhost:3000/carrinho/${USER_ID}/${produtoId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantidade: delta })
  });
  carregarCarrinho();
}

async function limparCarrinho() {
  await fetch(`http://localhost:3000/carrinho/${USER_ID}`, { method: 'DELETE' });
  carregarCarrinho();
}

async function exportar() {
  const res = await fetch(`http://localhost:3000/export/${USER_ID}`);
  const json = await res.text();
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'carrinho.json';
  a.click();
}

carregarProdutos();
carregarCarrinho();