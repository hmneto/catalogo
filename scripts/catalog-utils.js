const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");

function normalize(value) {
  return String(value || "produto")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}

function loadProducts() {
  const source = fs.readFileSync(path.join(ROOT, "products.js"), "utf8");
  const context = {};
  vm.runInNewContext(`${source}\nresult = products;`, context, { filename: "products.js" });
  return context.result;
}

function productId(product) {
  const file = normalize(path.basename(product.file || "produto", path.extname(product.file || "")))
    .replace(/-simulacao(?=-|$)/gi, "");
  return `${normalize(product.slug || product.name)}-${file}`;
}

function categorySlugs(products) {
  const visible = products.filter((product) => !product.archived);
  const categoryNames = {
    bolsa: "bolsas",
    mochila: "mochilas",
    brinco: "brincos",
    piranha: "piranhas",
    camiseta: "camisetas",
    regata: "regatas",
  };
  const tags = [...new Set(visible.map((product) => categoryNames[product.tag]).filter(Boolean))];
  if (visible.some((product) => product.saleType === "unique")) tags.push("pecas-unicas");
  return tags;
}

function lastModified(relativePath) {
  try {
    const result = execFileSync("git", ["log", "-1", "--format=%cs", "--", relativePath], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    if (result) return result;
  } catch (_) {
    // Fall back to the file timestamp when the generator runs outside a Git checkout.
  }

  const absolutePath = path.join(ROOT, relativePath);
  if (fs.existsSync(absolutePath)) return fs.statSync(absolutePath).mtime.toISOString().slice(0, 10);
  return new Date().toISOString().slice(0, 10);
}

module.exports = { ROOT, normalize, loadProducts, productId, categorySlugs, lastModified };
