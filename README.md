# Mini Loja - Carrinho com Redis

## Por que Redis?
Chave-valor para sessões rápidas de carrinho (ex: chave `cart:123` = JSON de itens). Ideal para escalabilidade, sem joins complexos.

## Como Rodar
1. Instale Node.js e Redis (`brew install redis` ou similar).
2. Rode `redis-server` em um terminal.
3. No diretório raiz do projeto, rode: `npm install`.
4. Em outro terminal, inicie o backend: `node index.js`.
5. Abra o arquivo `index.html` no seu navegador (pode usar a extensão Live Server do VSCode).
6. Acesse `http://localhost:5500` (se usar Live Server) ou o caminho do arquivo local.

## Dependências
- Node.js 22+
- Redis local (porta 6379)
- NPM: `express`, `redis`, `cors`, `body-parser`

## Modelagem
- Chaves: `cart:USER_ID` (valor: `{itens: [], total: 0}`)
- Sem índices: buscas por chave exata.

## CRUD
- Create/Update: `POST /carrinho/:id`
- Read: `GET /produtos`, `GET /carrinho/:id`
- Update: `PUT /carrinho/:id/:prodId`
- Delete: `DELETE /carrinho/:id`
