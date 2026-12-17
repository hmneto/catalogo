const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const footer = `
<footer id="contato">
  <p><strong>Cabide da Moda</strong></p>
  <p>Atendimento direto pelo WhatsApp: segunda a sexta, das 9h às 17h.</p>
  <p><a href="https://wa.me/5531982363217?text=Ol%C3%A1!%20Vim%20pelo%20cat%C3%A1logo%20Cabide%20da%20Moda." target="_blank" rel="noopener">Falar no WhatsApp</a></p>
  <div class="footer__policy">
    <p>Peça única: sem troca por tamanho, cor ou modelo, porque não existe outra igual para substituir. Confira fotos e medidas antes de fechar.</p>
    <p>Peças que não forem únicas: troca em até 7 dias, combinada pelo WhatsApp. Como a entrega é só na região de Belo Horizonte, buscamos a peça.</p>
    <p>Defeito: fale no atendimento que resolvemos.</p>
  </div>
</footer>
`;

function filesIn(directory) {
  return fs.readdirSync(path.join(ROOT, directory), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(ROOT, directory, entry.name, "index.html"))
    .filter((file) => fs.existsSync(file));
}

let productCount = 0;
for (const file of filesIn("produto")) {
  let html = fs.readFileSync(file, "utf8");
  if (!html.includes('<main class="product-page"')) continue;
  if (!html.includes('<footer id="contato">')) {
    html = html.replace(/<script src="\.\.\/\.\.\/product\.js\?v=[^"]+"(?: defer)?><\/script>/, `${footer}<script src="../../products.js?v=1.9"></script>\n<script src="../../product.js?v=1.4" defer></script>`);
  } else if (!html.includes("../../products.js?v=1.9")) {
    html = html.replace(/<script src="\.\.\/\.\.\/product\.js\?v=[^"]+"(?: defer)?><\/script>/, '<script src="../../products.js?v=1.9"></script>\n<script src="../../product.js?v=1.4" defer></script>');
  }
  fs.writeFileSync(file, html);
  productCount += 1;
}

let categoryCount = 0;
for (const file of filesIn("categoria")) {
  let html = fs.readFileSync(file, "utf8");
  if (!html.includes("<main class=\"category-page\"")) continue;
  if (!html.includes('<footer id="contato">')) {
    html = html.replace(/<script src="\.\.\/\.\.\/category\.js\?v=[^"]+"(?: defer)?><\/script>/, `${footer}<script src="../../category.js?v=1.2" defer></script>`);
    fs.writeFileSync(file, html);
  }
  categoryCount += 1;
}

console.log(`Updated ${productCount} product pages and ${categoryCount} category pages.`);
