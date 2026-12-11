(() => {
  const whatsNumber = "5531982363217";

  document.querySelectorAll(".category-card").forEach((originalCard) => {
    const productUrl = originalCard.getAttribute("href");
    const title = originalCard.querySelector("h2")?.textContent.trim();
    const price = originalCard.querySelector("strong")?.textContent.trim();
    if (!productUrl || !title) return;

    const card = document.createElement("article");
    card.className = originalCard.className;

    const productLink = document.createElement("a");
    productLink.className = "category-card__link";
    productLink.href = productUrl;
    while (originalCard.firstChild) productLink.appendChild(originalCard.firstChild);
    card.appendChild(productLink);

    const whatsLink = document.createElement("a");
    whatsLink.className = "category-card__whats";
    const details = [];
    if (title.startsWith("Camiseta")) details.push("tamanho desejado: informar");
    if (title.startsWith("Piranha")) details.push("cor: informar");
    const variation = details.length ? ` | ${details.join("; ")}` : "";
    const directUrl = new URL(productUrl, window.location.href).toString();
    whatsLink.href = `https://wa.me/${whatsNumber}?text=${encodeURIComponent(`Olá! Tenho interesse na "${title}"${price ? ` (${price})` : ""}${variation}. Link direto: ${directUrl}`)}`;
    whatsLink.target = "_blank";
    whatsLink.rel = "noopener";
    whatsLink.textContent = "Comprar via WhatsApp";
    card.appendChild(whatsLink);

    originalCard.replaceWith(card);
  });
})();
