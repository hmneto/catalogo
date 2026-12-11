(() => {
  const button = document.querySelector(".product-page__cta");
  const title = document.querySelector(".product-page h1")?.textContent.trim();
  const price = document.querySelector(".product-page__price")?.textContent.trim();
  const description = document.querySelector(".product-page__desc")?.textContent.trim() || "";
  if (!button || !title || !price) return;

  const directUrl = new URL(window.location.href);
  directUrl.search = "";
  directUrl.hash = "";

  const details = [];
  if (title.startsWith("Camiseta")) {
    const sizes = description.match(/Tamanhos disponíveis: (.+?)\./)?.[1];
    if (sizes) details.push(`tamanho desejado (disponíveis: ${sizes})`);
  }
  if (title.startsWith("Piranha")) details.push("cor: informar no atendimento");

  const variation = details.length ? ` | ${details.join("; ")}` : "";
  const message = encodeURIComponent(`Olá! Tenho interesse na "${title}" (${price})${variation}. Link direto: ${directUrl.toString()}`);
  button.href = `https://wa.me/5531982363217?text=${message}`;
})();
