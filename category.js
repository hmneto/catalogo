(() => {
  const whatsNumber = "5531982363217";

  document.querySelectorAll(".category-card").forEach((originalCard) => {
    const productUrl = originalCard.getAttribute("href");
    const title = originalCard.querySelector("h2")?.textContent.trim();
    const price = originalCard.querySelector("strong")?.textContent.trim();
    const productSlug = productUrl.split("/").filter(Boolean).pop() || "";
    const reservedSlugs = new Set(["bolsa-com-pompom-nude-10"]);
    const status = reservedSlugs.has(productSlug) ? "reserved" : (originalCard.dataset.status || "available");
    if (!productUrl || !title) return;

    const card = document.createElement("article");
    card.className = originalCard.className;

    const productLink = document.createElement("a");
    productLink.className = "category-card__link";
    productLink.href = productUrl;
    while (originalCard.firstChild) productLink.appendChild(originalCard.firstChild);
    if (status === "reserved" || status === "sold") {
      const statusBadge = document.createElement("span");
      statusBadge.className = `category-card__status ${status}`;
      statusBadge.textContent = status === "reserved" ? "Reservado" : "Vendido";
      productLink.prepend(statusBadge);
    }
    card.appendChild(productLink);

    const whatsLink = document.createElement("a");
    whatsLink.className = "category-card__whats";
    const details = [];
    if (title.startsWith("Camiseta")) details.push("tamanho desejado: informar");
    if (title.startsWith("Piranha")) details.push("cor: informar");
    const variation = details.length ? ` | ${details.join("; ")}` : "";
    const directUrl = new URL(productUrl, window.location.href).toString();
    if (status === "sold") {
      whatsLink.textContent = "Vendido";
      whatsLink.classList.add("is-unavailable");
      whatsLink.setAttribute("aria-disabled", "true");
    } else {
      const prefix = status === "reserved"
        ? `A peça "${title}"${price ? ` (${price})` : ""} está reservada. Quero entrar na fila caso seja liberada.`
        : `Olá! Tenho interesse na "${title}"${price ? ` (${price})` : ""}${variation}.`;
      whatsLink.href = `https://wa.me/${whatsNumber}?text=${encodeURIComponent(`${prefix} Bairro/cidade para calcular a entrega: informar. Pagamento via Pix. Link direto: ${directUrl}`)}`;
    }
    whatsLink.target = "_blank";
    whatsLink.rel = "noopener";
    whatsLink.textContent = "Comprar via WhatsApp";
    card.appendChild(whatsLink);

    originalCard.replaceWith(card);
  });
})();
