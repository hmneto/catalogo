const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");

function read(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath) {
  return fs.existsSync(path.join(ROOT, relativePath));
}

function loadProducts() {
  const source = read("products.js");
  const context = {};
  vm.runInNewContext(`${source}\nresult = products;`, context, { filename: "products.js" });
  return context.result;
}

function productId(product) {
  const normalize = (value) => String(value || "produto")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
  const file = normalize(path.basename(product.file || "produto", path.extname(product.file || "")));
  return `${normalize(product.slug || product.name)}-${file}`;
}

function productImages(product) {
  if (Array.isArray(product.images) && product.images.length) return product.images;
  if (product.tag === "regata") {
    const base = product.file.replace(/\.[^.]+$/, "");
    return [...new Set([
      product.cover || product.file,
      product.file,
      `${base}-1.jpg`,
      `${base}-2.jpg`,
      `${base}-3.jpg`,
      `${base}-4.jpg`,
    ])];
  }
  return [product.file];
}

test("o inventário tem produtos e categorias esperadas", () => {
  const products = loadProducts();
  assert.equal(products.length, 65);

  const counts = products.reduce((result, product) => {
    result[product.tag] = (result[product.tag] || 0) + 1;
    return result;
  }, {});

  assert.deepEqual(counts, {
    bolsa: 26,
    mochila: 3,
    brinco: 8,
    piranha: 8,
    camiseta: 4,
    bermuda: 1,
    regata: 15,
  });
});

test("cada imagem do inventário existe dentro da pasta imagens", () => {
  const products = loadProducts();
  const missing = [];

  for (const product of products) {
    for (const image of productImages(product)) {
      if (!exists(image)) missing.push(`${product.name}: ${image}`);
    }
  }

  assert.deepEqual(missing, []);
});

test("cada produto tem página estática, canonical e imagem principal", () => {
  const products = loadProducts();
  const ids = new Set();
  const missingPages = [];

  for (const product of products) {
    const id = productId(product);
    assert.equal(ids.has(id), false, `ID de produto duplicado: ${id}`);
    ids.add(id);

    const page = `produto/${id}/index.html`;
    if (!exists(page)) {
      missingPages.push(page);
      continue;
    }

    const html = read(page);
    assert.match(html, new RegExp(`canonical" href="[^\"]*/produto/${id}/`));
    assert.match(html, new RegExp(`src="[^\"]*${path.basename(product.cover || product.file)}"`));
  }

  assert.deepEqual(missingPages, []);
});

test("a organização das imagens mantém categorias e separa pendências", () => {
  for (const category of ["bolsas", "mochilas", "brincos", "piranhas", "camisetas", "bermudas", "regatas", "geral", "pendentes"]) {
    assert.equal(exists(`imagens/${category}`), true, `pasta ausente: imagens/${category}`);
  }

  const rootImages = fs.readdirSync(ROOT).filter((file) => /\.(png|jpe?g|webp|gif)$/i.test(file));
  assert.deepEqual(rootImages, [], `imagens ficaram soltas na raiz: ${rootImages.join(", ")}`);
});

test("as correções de navegação, galeria, zoom e WhatsApp permanecem no código", () => {
  const app = read("app.js");
  const productScript = read("product.js");
  const styles = read("styles.css");

  assert.match(app, /split\("\/"\)\.pop\(\)/, "o ID não pode incorporar a pasta da imagem");
  assert.match(app, /window\.location\.href\s*=\s*getProductUrl\(p\)/, "o card deve abrir a página de detalhes");
  assert.match(app, /Link direto: \$\{getProductUrl\(p\)\}/, "a mensagem do catálogo precisa do link direto");
  assert.match(productScript, /Selecionar foto/, "o seletor de fotos precisa permanecer acessível");
  assert.match(productScript, /toggleZoom/, "o zoom precisa permanecer disponível");
  assert.match(productScript, /Link direto: \$\{directUrl\.toString\(\)\}/, "a página de detalhes precisa enviar seu próprio link");
  assert.match(styles, /\.grid\s*\{[\s\S]*grid-template-columns/, "o layout do catálogo precisa definir a grade");
  assert.match(styles, /@media\s*\(max-width:\s*640px\)[\s\S]*\.grid[\s\S]*grid-template-columns:\s*1fr/, "no celular deve haver um produto por linha");
  assert.match(app, /const PAGE_SIZE = 12/, "o catálogo deve carregar a lista em páginas");
  assert.match(app, /loading=\"lazy\"/, "as imagens dos cards devem usar carregamento tardio");
  assert.match(app, /IntersectionObserver/, "o carregamento progressivo deve acompanhar a rolagem");
});

test("a promoção da Bermuda mantém selo e preço de/por", () => {
  const products = loadProducts();
  const bermuda = products.find((product) => product.name === "Bermuda de Academia");
  assert.ok(bermuda);
  assert.equal(bermuda.badge, "Promoção");
  assert.equal(bermuda.oldPrice, "R$ 60,00");
  assert.equal(bermuda.price, "R$ 30,00");

  const category = read("categoria/bermudas/index.html");
  const product = read("produto/bermuda-de-academia-bermuda-academia-bolso-celular/index.html");
  assert.match(category, /Promoção/);
  assert.match(category, /R\$ 60,00.*R\$ 30,00/);
  assert.match(product, /Promoção/);
  assert.match(product, /R\$ 60,00.*R\$ 30,00/);
});
