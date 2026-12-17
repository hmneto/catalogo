const fs = require("fs");
const path = require("path");
const { ROOT, loadProducts, productId } = require("./catalog-utils");

const manualRedirects = JSON.parse(fs.readFileSync(path.join(ROOT, "legacy-redirects.json"), "utf8"));
const redirects = [...manualRedirects];

for (const product of loadProducts().filter((item) => item.tag === "regata" && /simulacao/i.test(item.file))) {
  const cleanId = productId(product);
  const oldFile = path.basename(product.file, path.extname(product.file));
  const oldId = `${String(product.slug || product.name)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase()}-${oldFile
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase()}`;
  redirects.push({
    from: `/produto/${oldId}/`,
    to: `/produto/${cleanId}/`,
    reason: "slug antigo com -simulacao",
  });
}

const unique = new Map(redirects.map((redirect) => [redirect.from, redirect]));
const generated = [...unique.values()].sort((a, b) => a.from.localeCompare(b.from));

for (const redirect of generated) {
  const relativeDir = redirect.from.replace(/^\//, "");
  const outputDir = path.join(ROOT, relativeDir);
  fs.mkdirSync(outputDir, { recursive: true });
  const target = `https://cabidedamoda.com.br${redirect.to}`;
  const html = `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8">
    <meta name="robots" content="noindex">
    <meta http-equiv="refresh" content="0;url=${target}">
    <link rel="canonical" href="${target}">
    <title>Redirecionando…</title>
  </head>
  <body>
    <p>Esta peça mudou de endereço. <a href="${target}">Abrir página da peça</a>.</p>
    <script>location.replace(${JSON.stringify(target)});</script>
  </body>
</html>
`;
  fs.writeFileSync(path.join(outputDir, "index.html"), html);
}

fs.writeFileSync(path.join(ROOT, "redirects.json"), `${JSON.stringify(generated, null, 2)}\n`);
console.log(`Generated ${generated.length} legacy redirects.`);
