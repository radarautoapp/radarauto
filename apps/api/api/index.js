/**
 * Função da Vercel: todo pedido da API passa por aqui (o vercel.json manda todos os caminhos pra
 * cá). Usa a API já compilada no build da Vercel (dist/), montada em dist/serverless.js.
 */
module.exports = require("../dist/serverless.js").default;
