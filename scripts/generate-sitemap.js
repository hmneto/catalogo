const fs = require("fs");
const path = require("path");
const { ROOT, loadProducts, productId, categorySlugs, lastModified } = require("./catalog-utils");

const baseUrl = "https://cabidedamoda.com.br";
const products = loadProducts();
const visibleProducts = products.filter((product) => !product.archived);
const urls = [
  { url: "/", file: "index.html" },
  ...categorySlugs(products).map((slug) => ({ url: `/categoria/${slug}/`, file: `categoria/${slug}/index.html` })),
  ...visibleProducts.map((product) => {
    const id = productId(product);
    return { url: `/produto/${id}/`, file: `produto/${id}/index.html` };
  }),
];

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.flatMap(({ url, file }) => [
    "  <url>",
    `    <loc>${baseUrl}${url}</loc>`,
    `    <lastmod>${lastModified(file)}</lastmod>`,
    "  </url>",
  ]),
  "</urlset>",
  "",
].join("\n");

fs.writeFileSync(path.join(ROOT, "sitemap.xml"), xml);
console.log(`Generated sitemap.xml with ${urls.length} URLs.`);
