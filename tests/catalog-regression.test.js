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

function normalize(value) {
  return String(value || "produto")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}

function loadProducts() {
  const source = read("products.js");
  const context = {};
  vm.runInNewContext(`${source}\nresult = products;`, context, { filename: "products.js" });
  return context.result;
}

function productId(product) {
  const file = normalize(path.basename(product.file || "produto", path.extname(product.file || "")));
  return `${normalize(product.slug || product.name)}-${file.replace(/-simulacao(?=-|$)/gi, "")}`;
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

function loadRedirects() {
  return JSON.parse(read("redirects.json"));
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

test("a Bermuda permanece arquivada e fora do catálogo público", () => {
  const products = loadProducts();
  const bermuda = products.find((product) => product.name === "Bermuda de Academia");
  assert.ok(bermuda);
  assert.equal(bermuda.archived, true);
  assert.equal(products.filter((product) => !product.archived).length, 64);

  const index = read("index.html");
  const sitemap = read("sitemap.xml");
  assert.doesNotMatch(index, /data-filter="bermuda"/);
  assert.doesNotMatch(sitemap, /bermuda/i);
  assert.doesNotMatch(index, /revenda/i);
  assert.doesNotMatch(read("app.js"), /revenda/i);
  assert.doesNotMatch(sitemap, /revenda/i);
  assert.match(read("app.js"), /const selectedFilter = selectedBtn \? f : "all"/);
});

test("os campos opcionais de medidas e material existem sem valores inventados", () => {
  const products = loadProducts();
  for (const product of products) {
    assert.equal(Object.prototype.hasOwnProperty.call(product, "measurements"), true, `${product.name} sem campo measurements`);
    assert.equal(Object.prototype.hasOwnProperty.call(product, "material"), true, `${product.name} sem campo material`);
  }
  assert.equal(products.find((product) => product.name === "Regata com Decote Quadrado G - R06").material, "viscolycra");
  assert.equal(products.find((product) => product.name === "Camiseta Masculina Branca").material, "Malha PV anti-pilling: 67% poliéster e 33% viscose.");
  assert.equal(products.every((product) => ["available", "reserved", "sold"].includes(product.status)), true);
  assert.equal(products.find((product) => product.name === "Bolsa com Pompom Nude").status, "sold");
  assert.match(products.find((product) => product.name === "Camiseta Masculina Chumbo").measurements, /P: ombro 47,5 cm/);
  const regatas = products.filter((product) => product.tag === "regata");
  assert.equal(regatas.length, 15);
  assert.ok(regatas.every((product) => /^Busto \d+ cm; cintura \d+ cm; comprimento \d+ cm; barra \d+ cm$/.test(product.measurements)));
  assert.match(regatas.find((product) => product.name.endsWith("R02")).measurements, /Busto 88 cm; cintura 88 cm; comprimento 52 cm; barra 92 cm/);
  assert.equal(regatas.find((product) => product.name.endsWith("R03")).measurements, "Busto 82 cm; cintura 76 cm; comprimento 54 cm; barra 84 cm");
  assert.match(read("product.js"), /Circunferência aproximada \(medida frontal × 2; comprimento mantido\)/);
  assert.match(regatas.find((product) => product.name.endsWith("R14")).measurements, /Busto 104 cm/);
  const r09 = regatas.find((product) => product.name.endsWith("R09"));
  assert.equal(r09.video, "videos/regatas/regata-r09-giro-360-pacote-sem-audio.mp4");
  assert.equal(exists(r09.video), true);
  assert.deepEqual(Array.from(r09.images), [
    "imagens/regatas/regata-09-p-1.jpg",
    "imagens/regatas/regata-09-p-2.jpg",
    "imagens/regatas/regata-09-p-3.jpg",
    "imagens/regatas/regata-09-p-4.jpg",
  ]);
  assert.match(read("product.js"), /shirtMeasurements/);
  assert.match(read("product.js"), /regataMeasurements/);
  assert.match(read("product.js"), /Circunferência aproximada \(medida frontal × 2; comprimento mantido\)/);
});

test("as páginas não exibem material não informado quando o dado já foi confirmado", () => {
  const r06 = read("produto/regata-com-decote-quadrado-g-r06-regata-06-g/index.html");
  assert.match(r06, /Material: viscolycra/);
  assert.doesNotMatch(r06, /Material não informado/);
});

test("os brincos informam a cartela completa e a quantidade correta", () => {
  const earrings = loadProducts().filter((product) => product.tag === "brinco");
  assert.equal(earrings.length, 8);
  const standardKits = earrings.filter((product) => product.name !== "Brinco Argola Geométrica Aço Inoxidável");
  for (const product of standardKits) {
    assert.match(product.desc, /cartela|cartelas/i);
    assert.match(product.desc, /O kit é a cartela completa da foto, com todos os pares\. Não vendemos par avulso\./);
    assert.ok(product.quantity);
  }
  const geometric = earrings.find((product) => product.name === "Brinco Argola Geométrica Aço Inoxidável");
  assert.match(geometric.desc, /Preço das 2 cartelas da foto \(2 pares\)\. Não vendemos par avulso\./);
  assert.equal(earrings.find((product) => product.name === "Kit Brincos Prateados Argola e Gota").quantity, "cartela com 2 pares");
  assert.equal(earrings.find((product) => product.name === "Brinco Argola Geométrica Aço Inoxidável").quantity, "2 cartelas da foto (2 pares)");
});

test("a página inicial usa os textos confirmados e não oferece meios removidos", () => {
  const index = read("index.html");
  for (const text of [
    "Atendimento direto pelo WhatsApp: segunda a sexta, das 9h às 17h.",
    "Entrega na região de Belo Horizonte, combinada pelo WhatsApp. Não trabalhamos com retirada. Prazo e valor da entrega são confirmados no atendimento, de segunda a sexta, das 9h às 17h.",
    "Pagamento via Pix. A chave é informada no atendimento pelo WhatsApp, após a confirmação da peça.",
    "Peça única: sem troca por tamanho, cor ou modelo, porque não existe outra igual para substituir. Confira fotos e medidas antes de fechar.",
    "Peças que não forem únicas: troca em até 7 dias, combinada pelo WhatsApp. Como a entrega é só na região de Belo Horizonte, buscamos a peça.",
    "Defeito: fale no atendimento que resolvemos.",
  ]) assert.match(index, new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.doesNotMatch(index, /Instagram|instagram|cartão|dinheiro/);
  assert.match(index, /Procuro%3A%20informar/);
  assert.match(index, /Bairro%2Fcidade%20para%20calcular%20a%20entrega/);
  assert.doesNotMatch(index, /Pagamento, troca, devolução, Instagram e horário/);
  assert.doesNotMatch(index, /Entrega ou retirada: combinar pelo WhatsApp/);
});

test("a política de troca é condicional à peça única", () => {
  const app = read("app.js");
  const product = read("product.js");
  const uniquePolicy = /Peça única: sem troca por tamanho, cor ou modelo, porque não existe outra igual para substituir\./;
  assert.match(app, uniquePolicy);
  assert.match(app, /Peças que não forem únicas: troca em até 7 dias, combinada pelo WhatsApp\./);
  assert.match(app, /Como a entrega é só na região de Belo Horizonte, buscamos a peça\./);
  assert.match(product, /Defeito: fale no atendimento que resolvemos\./);
  assert.match(app, /p\?\.saleType === "unique"/);
  assert.match(product, uniquePolicy);
  assert.match(product, /page\?\.dataset\.saleType === "unique" \|\| title\.startsWith\("Regata"\)/);
  assert.match(product, /policyNote\.textContent = tradePolicy/);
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

test("o vídeo da R09 está ligado às visualizações do catálogo", () => {
  const regatas = loadProducts().filter((product) => product.tag === "regata");
  assert.match(read("product.js"), /product-page__video/);
  assert.match(read("product.js"), /regata-r09-giro-360-pacote-sem-audio\.mp4/);
  const r07 = regatas.find((product) => product.name.endsWith("R07"));
  assert.equal(r07.video, "videos/regatas/regata-r07-giro-360-pacote-sem-audio.mp4");
  assert.equal(exists(r07.video), true);
  assert.deepEqual(JSON.stringify(r07.images), JSON.stringify([
    "imagens/regatas/regata-07-gg-simulacao-1.jpg",
    "imagens/regatas/regata-07-gg-simulacao-2.jpg",
    "imagens/regatas/regata-07-gg-simulacao-3.jpg",
    "imagens/regatas/regata-07-gg-simulacao-4.jpg",
  ]));
  const r04 = regatas.find((product) => product.name.endsWith("R04"));
  assert.equal(r04.video, "videos/regatas/regata-r04-giro-360-pacote-sem-audio.mp4");
  assert.equal(exists(r04.video), true);
  assert.deepEqual(JSON.stringify(r04.images), JSON.stringify([
    "imagens/regatas/regata-04-p-1.jpg",
    "imagens/regatas/regata-04-p-2.jpg",
    "imagens/regatas/regata-04-p-3.jpg",
    "imagens/regatas/regata-04-p-4.jpg",
  ]));
  const r05 = regatas.find((product) => product.name.endsWith("R05"));
  assert.equal(r05.video, "videos/regatas/regata-r05-giro-360-pacote-sem-audio.mp4");
  assert.equal(exists(r05.video), true);
  assert.deepEqual(JSON.stringify(r05.images), JSON.stringify([
    "imagens/regatas/regata-05-g-simulacao-1.jpg",
    "imagens/regatas/regata-05-g-simulacao-2.jpg",
    "imagens/regatas/regata-05-g-simulacao-3.jpg",
    "imagens/regatas/regata-05-g-simulacao-4.jpg",
  ]));
  const r10 = regatas.find((product) => product.name.endsWith("R10"));
  assert.equal(r10.video, "videos/regatas/regata-r10-giro-360-pacote-sem-audio.mp4");
  assert.equal(exists(r10.video), true);
  assert.deepEqual(JSON.stringify(r10.images), JSON.stringify([
    "imagens/regatas/regata-10-p-1.jpg",
    "imagens/regatas/regata-10-p-2.jpg",
    "imagens/regatas/regata-10-p-3.jpg",
    "imagens/regatas/regata-10-p-4.jpg",
  ]));
  const r12 = regatas.find((product) => product.name.endsWith("R12"));
  assert.equal(r12.video, "videos/regatas/regata-r12-giro-360-pacote-sem-audio.mp4");
  assert.equal(exists(r12.video), true);
  assert.deepEqual(JSON.stringify(r12.images), JSON.stringify([
    "imagens/regatas/regata-12-p-1.jpg",
    "imagens/regatas/regata-12-p-2.jpg",
    "imagens/regatas/regata-12-p-3.jpg",
    "imagens/regatas/regata-12-p-4.jpg",
  ]));
  const r13 = regatas.find((product) => product.name.endsWith("R13"));
  assert.equal(r13.video, "videos/regatas/regata-r13-giro-360-pacote-v3-sem-audio.mp4");
  assert.equal(exists(r13.video), true);
  assert.deepEqual(JSON.stringify(r13.images), JSON.stringify([
    "imagens/regatas/regata-13-gg-simulacao-1.jpg",
    "imagens/regatas/regata-13-gg-simulacao-2.jpg",
    "imagens/regatas/regata-13-gg-simulacao-3.jpg",
    "imagens/regatas/regata-13-gg-simulacao-4.jpg",
  ]));
  const r15 = regatas.find((product) => product.name.endsWith("R15"));
  assert.equal(r15.video, "videos/regatas/regata-r15-giro-360-pacote-sem-audio.mp4");
  assert.equal(exists(r15.video), true);
  assert.deepEqual(JSON.stringify(r15.images), JSON.stringify([
    "imagens/regatas/regata-15-g-simulacao-1.jpg",
    "imagens/regatas/regata-15-g-simulacao-2.jpg",
    "imagens/regatas/regata-15-g-simulacao-3.jpg",
    "imagens/regatas/regata-15-g-simulacao-4.jpg",
  ]));
  assert.match(read("product.js"), /productVideo\.loop = true/);
  assert.match(read("product.js"), /productVideo\.muted = true/);
  assert.match(read("product.js"), /product-page__thumb--video/);
  assert.match(read("product.js"), /regata-r07-giro-360-pacote-sem-audio\.mp4/);
  assert.match(read("product.js"), /regata-r04-giro-360-pacote-sem-audio\.mp4/);
  assert.match(read("product.js"), /regata-r10-giro-360-pacote-sem-audio\.mp4/);
  assert.match(read("product.js"), /regata-r12-giro-360-pacote-sem-audio\.mp4/);
  assert.match(read("product.js"), /regata-r13-giro-360-pacote-v3-sem-audio\.mp4/);
  assert.match(read("product.js"), /regata-r15-giro-360-pacote-sem-audio\.mp4/);
  assert.match(read("app.js"), /detailVideo/);
  assert.match(read("app.js"), /detail-modal__thumb--video/);
  assert.match(read("index.html"), /id="detailVideo"[^>]*loop[^>]*muted/);
  assert.match(read("app.js"), /detailImg\.hidden = true/);
  assert.match(read("app.js"), /detailVideo\.hidden = false/);
  assert.match(read("styles.css"), /\.detail-modal__image-wrapper img\[hidden\]/);
  assert.match(read("styles.css"), /\.product-page__visual > img\[hidden\]/);
});

test("as regatas simuladas têm URLs limpas e redirecionamentos legados", () => {
  const products = loadProducts().filter((product) => product.tag === "regata" && /simulacao/i.test(product.file));
  assert.equal(products.length, 8);
  for (const product of products) {
    const oldFile = path.basename(product.file, path.extname(product.file));
    const cleanId = productId(product);
    const oldId = `${normalize(product.slug || product.name)}-${normalize(oldFile)}`;
    const cleanPage = read(`produto/${cleanId}/index.html`);
    const legacyPage = read(`produto/${oldId}/index.html`);
    assert.doesNotMatch(cleanPage, /-simulacao\//);
    assert.match(legacyPage, new RegExp(`url=https://cabidedamoda\\.com\\.br/produto/${cleanId}/`));
  }
  assert.doesNotMatch(read("sitemap.xml"), /simulacao/i);
});

test("o sitemap é gerado do inventário visível e cada URL tem lastmod", () => {
  const sitemap = read("sitemap.xml");
  const urls = [...sitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>\s*<\/url>/g)];
  assert.equal(urls.length, 72);
  assert.equal(new Set(urls.map(([, url]) => url)).size, 72);
  assert.equal(urls.filter(([, url]) => /\/categoria\//.test(url)).length, 7);
  assert.equal(urls.filter(([, url]) => /\/produto\//.test(url)).length, 64);
  assert.ok(urls.every(([, , lastmod]) => /^\d{4}-\d{2}-\d{2}$/.test(lastmod)));
  assert.doesNotMatch(sitemap, /bermuda-de-academia/i);
});

test("os slugs legados conhecidos apontam para páginas atuais", () => {
  const redirects = loadRedirects();
  assert.ok(redirects.length >= 11);
  for (const redirect of redirects) {
    assert.match(redirect.from, /^\/produto\/[^/]+\/$/);
    assert.match(redirect.to, /^\/produto\/[^/]+\/$/);
    const source = read(`${redirect.from.slice(1)}index.html`);
    assert.match(source, new RegExp(`canonical" href="https://cabidedamoda\\.com\\.br${redirect.to}`));
    assert.match(source, new RegExp(`location\\.replace\\(\\"https://cabidedamoda\\.com\\.br${redirect.to}`));
  }
  assert.equal(redirects.find((item) => item.from.includes("regata-verde-canelada-r01"))?.to, "/produto/regata-viscolycra-p-r01-regata-01-p/");
});

test("as páginas de produto têm navegação por categoria sem alterar a galeria", () => {
  const productScript = read("product.js");
  assert.match(productScript, /product-page__navigation/);
  assert.match(productScript, /categoryProducts = catalogProducts\.filter/);
  assert.match(productScript, /makeLink\("Anterior"/);
  assert.match(productScript, /makeLink\("Próxima"/);
  assert.match(productScript, /currentIndex === 0/);
  assert.match(productScript, /currentIndex === categoryProducts\.length - 1/);
  assert.match(read("styles.css"), /\.product-page__navigation-link[\s\S]*min-height: 44px/);

  for (const entry of fs.readdirSync(path.join(ROOT, "produto"), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const relative = `produto/${entry.name}/index.html`;
    if (!exists(relative) || !read(relative).includes('<main class="product-page"')) continue;
    assert.match(read(relative), /<script src="\.\.\/\.\.\/products\.js\?v=1\.9"><\/script>/, relative);
  }
});

test("a regra de troca e o contato ficam no rodapé de todas as páginas", () => {
  const footerTexts = [
    "Peça única: sem troca por tamanho, cor ou modelo, porque não existe outra igual para substituir. Confira fotos e medidas antes de fechar.",
    "Peças que não forem únicas: troca em até 7 dias, combinada pelo WhatsApp. Como a entrega é só na região de Belo Horizonte, buscamos a peça.",
    "Defeito: fale no atendimento que resolvemos.",
  ];
  const pages = ["index.html"];
  for (const directory of ["categoria", "produto"]) {
    for (const entry of fs.readdirSync(path.join(ROOT, directory), { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const relative = `${directory}/${entry.name}/index.html`;
      if (exists(relative) && read(relative).includes("<footer id=\"contato\">")) pages.push(relative);
    }
  }

  assert.equal(pages.length, 74);
  for (const relative of pages) {
    const html = read(relative);
    assert.match(html, /<footer id="contato">/, relative);
    assert.match(html, /Falar no WhatsApp/, relative);
    for (const text of footerTexts) assert.match(html, new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), relative);
    assert.doesNotMatch(html, /peça única de queima/i, relative);
  }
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
  assert.doesNotMatch(productScript, /product-page__zoom|zoomButton|textContent = "＋"/);
  assert.doesNotMatch(app, /detailZoomBtn|detail-modal__zoom|textContent = "＋"/, "a página de detalhes não deve exibir o botão +");
  assert.match(productScript, /Link direto: \$\{directUrl\.toString\(\)\}/, "a página de detalhes precisa enviar seu próprio link");
  assert.match(productScript, /Pagamento via Pix/, "a mensagem da página precisa informar Pix");
  assert.match(productScript, /Bairro\/cidade para calcular a entrega/, "a mensagem precisa pedir bairro/cidade");
  assert.match(styles, /\.grid\s*\{[\s\S]*grid-template-columns/, "o layout do catálogo precisa definir a grade");
  assert.match(styles, /@media\s*\(max-width:\s*640px\)[\s\S]*\.grid[\s\S]*grid-template-columns:\s*1fr/, "no celular deve haver um produto por linha");
  assert.match(app, /const PAGE_SIZE = 12/, "o catálogo deve carregar a lista em páginas");
  assert.match(app, /loading=\"lazy\"/, "as imagens dos cards devem usar carregamento tardio");
  assert.match(app, /IntersectionObserver/, "o carregamento progressivo deve acompanhar a rolagem");
  assert.match(app, /normalizeSearch/, "a busca deve ignorar acentos e maiúsculas");
  assert.match(app, /Nenhuma peça encontrada para/, "a busca precisa ter estado vazio claro");
  assert.match(read("index.html"), /id="catalogSearch"/);
  assert.match(productScript, /Copiar link da peça/);
  assert.match(productScript, /status === "reserved"/);
  assert.match(productScript, /status === "sold"/);
  assert.match(read("category.js"), /category-card__status/);
  assert.match(productScript, /bolsa-com-pompom-nude-10/);
  assert.match(read("category.js"), /bolsa-com-pompom-nude-10/);
  assert.match(productScript, /exactKitSentence/);
  assert.match(productScript, /button\.textContent = "Vendido"/);
  assert.match(read("category.js"), /whatsLink\.textContent = "Vendido"/);
  assert.match(styles, /@media \(max-width: 380px\)[\s\S]*\.grid[\s\S]*grid-template-columns: 1fr/);
  assert.match(styles, /@media \(max-width: 380px\)[\s\S]*\.btn-whats[\s\S]*width: 100%/);
});

test("o topo é único e os campos pendentes não aparecem como texto", () => {
  const index = read("index.html");
  assert.doesNotMatch(index, /<a href="#sobre">|<a href="#contato">/);
  assert.match(index, /<a href="#topo" id="nav-catalogo">Catálogo<\/a>/);
  for (const product of loadProducts().filter((product) => !product.archived)) {
    const html = read(`produto/${productId(product)}/index.html`);
    assert.doesNotMatch(html, /não informado|não informada/i);
  }
});

test("todas as páginas de produto têm botão padronizado e copiar link", () => {
  for (const product of loadProducts()) {
    const html = read(`produto/${productId(product)}/index.html`);
    assert.match(html, /product-page__share/);
    assert.match(html, /Comprar via WhatsApp/);
    assert.match(html, /Falar no WhatsApp/);
    assert.doesNotMatch(html, /Confirme disponibilidade, entrega, pagamento e demais detalhes/);
  }
});

test("a promoção da Bermuda mantém selo e preço de/por", () => {
  const products = loadProducts();
  const bermuda = products.find((product) => product.name === "Bermuda de Academia");
  assert.ok(bermuda);
  assert.equal(bermuda.badge, "Promoção");
  assert.equal(bermuda.oldPrice, "R$ 60,00");
  assert.equal(bermuda.price, "R$ 30,00");

  const product = read("produto/bermuda-de-academia-bermuda-academia-bolso-celular/index.html");
  assert.match(product, /Promoção/);
  assert.match(product, /R\$ 60,00.*R\$ 30,00/);
});
