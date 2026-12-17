(() => {
  const button = document.querySelector(".product-page__cta");
  const title = document.querySelector(".product-page h1")?.textContent.trim();
  const price = document.querySelector(".product-page__price")?.textContent.trim();
  const descriptionElement = document.querySelector(".product-page__desc");
  let description = descriptionElement?.textContent.trim() || "";
  const exactKitSentence = "O kit é a cartela completa da foto, com todos os pares. Não vendemos par avulso.";
  if (title.startsWith("Kit Brincos") || title === "Brinco Prateado Ondulado Cravejado" || title === "Brinco Argola Dupla Aço Inoxidável") {
    description = description.replace(/O kit é a cartela completa da foto\. Não vendemos par avulso\./g, exactKitSentence);
    if (descriptionElement) descriptionElement.textContent = description;
  }
  const visual = document.querySelector(".product-page__visual");
  const page = document.querySelector(".product-page");
  const mainImage = visual?.querySelector(":scope > img");
  const gallery = document.querySelector(".product-page__gallery");
  function normalizeProductPart(value) {
    return String(value || "produto")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/gi, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase();
  }

  function getStaticProductId(product) {
    const name = normalizeProductPart(product.slug || product.name);
    const file = normalizeProductPart((product.file || "produto").split("/").pop().replace(/\.[^.]+$/, ""))
      .replace(/-simulacao(?=-|$)/gi, "");
    return `${name}-${file}`;
  }

  function addProductNavigation() {
    if (!page || page.querySelector(".product-page__navigation")) return;
    const catalogProducts = typeof products !== "undefined" ? products : [];
    const currentId = window.location.pathname.match(/\/produto\/([^/]+)\/?$/)?.[1];
    const currentProduct = catalogProducts.find((product) => getStaticProductId(product) === currentId);
    if (!currentProduct) return;

    const categoryProducts = catalogProducts.filter((product) => !product.archived && product.tag === currentProduct.tag);
    const currentIndex = categoryProducts.findIndex((product) => getStaticProductId(product) === currentId);
    if (currentIndex < 0) return;

    const navigation = document.createElement("nav");
    navigation.className = "product-page__navigation";
    navigation.setAttribute("aria-label", "Navegação entre produtos da categoria");

    const makeLink = (label, product, hidden) => {
      const link = document.createElement("a");
      link.className = "product-page__navigation-link";
      link.textContent = label;
      link.href = `/produto/${getStaticProductId(product)}/`;
      link.hidden = hidden;
      link.setAttribute("aria-hidden", hidden ? "true" : "false");
      return link;
    };

    navigation.append(
      makeLink("Anterior", categoryProducts[currentIndex - 1] || currentProduct, currentIndex === 0),
      makeLink("Próxima", categoryProducts[currentIndex + 1] || currentProduct, currentIndex === categoryProducts.length - 1),
    );
    page.querySelector(".product-page__card")?.after(navigation);
  }

  addProductNavigation();
  if (!button || !title || !price || !visual || !mainImage || !gallery) return;

  const productCode = title.match(/R\d{2}/)?.[0];
  const storyboardImages = {
    R07: "regata-07-gg-simulacao.png",
    R04: "regata-04-p.jpg",
    R05: "regata-05-g-simulacao.png",
    R09: "regata-09-p.jpg",
    R10: "regata-10-p.jpg",
    R12: "regata-12-p.jpg",
    R13: "regata-13-gg-simulacao.png",
    R15: "regata-15-g-simulacao.png",
  };
  const storyboardImage = storyboardImages[productCode];
  if (storyboardImage) {
    gallery.querySelectorAll("img").forEach((image) => {
      const src = image.getAttribute("src") || "";
      if (src.endsWith(`/${storyboardImage}`)) image.remove();
    });
  }
  const videoSources = {
    R07: "../../videos/regatas/regata-r07-giro-360-pacote-sem-audio.mp4",
    R04: "../../videos/regatas/regata-r04-giro-360-pacote-sem-audio.mp4",
    R05: "../../videos/regatas/regata-r05-giro-360-pacote-sem-audio.mp4",
    R09: "../../videos/regatas/regata-r09-giro-360-pacote-sem-audio.mp4",
    R10: "../../videos/regatas/regata-r10-giro-360-pacote-sem-audio.mp4",
    R12: "../../videos/regatas/regata-r12-giro-360-pacote-sem-audio.mp4",
    R13: "../../videos/regatas/regata-r13-giro-360-pacote-v3-sem-audio.mp4",
    R15: "../../videos/regatas/regata-r15-giro-360-pacote-sem-audio.mp4",
  };
  const videoSrc = page?.dataset.video?.trim() || videoSources[productCode];
  let productVideo = null;
  if (videoSrc && !visual.querySelector(".product-page__video")) {
    productVideo = document.createElement("video");
    productVideo.className = "product-page__video";
    productVideo.controls = true;
    productVideo.playsInline = true;
    productVideo.loop = true;
    productVideo.muted = true;
    productVideo.preload = "metadata";
    productVideo.poster = mainImage.src;
    productVideo.setAttribute("aria-label", `${title} - vídeo`);
    productVideo.src = videoSrc;
    mainImage.after(productVideo);
    productVideo.hidden = true;
  }

  const productSlug = window.location.pathname.split("/").filter(Boolean).pop() || "";
  const soldSlugs = new Set(["bolsa-com-pompom-nude-10"]);
  const status = soldSlugs.has(productSlug) ? "sold" : (page?.dataset.status || "available");
  if (page) page.dataset.status = status;
  const statusLabels = { reserved: "Reservado", sold: "Vendido" };
  const statusLabel = statusLabels[status] || "";
  const info = document.querySelector(".product-page__info");
  let shareButton = document.querySelector(".product-page__share");
  let shareStatus = document.querySelector(".product-page__share-status");
  if (info && !shareButton) {
    shareButton = document.createElement("button");
    shareButton.type = "button";
    shareButton.className = "product-page__share";
    shareButton.textContent = "Copiar link da peça";
    button.after(shareButton);
  }
  if (info && !shareStatus) {
    shareStatus = document.createElement("span");
    shareStatus.className = "product-page__share-status";
    shareStatus.setAttribute("aria-live", "polite");
    (shareButton || button).after(shareStatus);
  }
  const existingBadge = info?.querySelector(".product-page__badge");
  if (statusLabel) {
    if (existingBadge) {
      existingBadge.textContent = [existingBadge.textContent.trim(), statusLabel].filter(Boolean).join(" · ");
    } else if (info) {
      const badge = document.createElement("span");
      badge.className = `product-page__badge product-page__badge--status ${status}`;
      badge.textContent = statusLabel;
      info.prepend(badge);
    }
  }

  const material = page?.dataset.material?.trim();
  const measurements = page?.dataset.measurements?.trim();
  const shirtMeasurements = title.startsWith("Camiseta Masculina")
    ? "P: ombro 47,5 cm, manga 21 cm, peito 51 cm, altura 73 cm; M: ombro 49 cm, manga 22 cm, peito 56 cm, altura 74 cm; G: ombro 52 cm, manga 21 cm, peito 58 cm, altura 76 cm; GG: ombro 56 cm, manga 22 cm, peito 62 cm, altura 79 cm; G1: ombro 58 cm, manga 25 cm, peito 63 cm, altura 76 cm"
    : "";
  const regataMeasurements = {
    R01: "Busto 76 cm; cintura 72 cm; comprimento 51 cm; barra 84 cm",
    R02: "Busto 88 cm; cintura 88 cm; comprimento 52 cm; barra 92 cm",
    R03: "Busto 82 cm; cintura 76 cm; comprimento 54 cm; barra 84 cm",
    R04: "Busto 70 cm; cintura 64 cm; comprimento 48 cm; barra 72 cm",
    R05: "Busto 86 cm; cintura 84 cm; comprimento 55 cm; barra 104 cm",
    R06: "Busto 90 cm; cintura 82 cm; comprimento 49 cm; barra 80 cm",
    R07: "Busto 92 cm; cintura 92 cm; comprimento 57 cm; barra 96 cm",
    R08: "Busto 76 cm; cintura 68 cm; comprimento 45 cm; barra 70 cm",
    R09: "Busto 74 cm; cintura 62 cm; comprimento 51 cm; barra 76 cm",
    R10: "Busto 72 cm; cintura 68 cm; comprimento 46 cm; barra 70 cm",
    R11: "Busto 74 cm; cintura 70 cm; comprimento 41 cm; barra 70 cm",
    R12: "Busto 76 cm; cintura 68 cm; comprimento 47 cm; barra 68 cm",
    R13: "Busto 96 cm; cintura 88 cm; comprimento 56 cm; barra 94 cm",
    R14: "Busto 104 cm; cintura 94 cm; comprimento 60 cm; barra 100 cm",
    R15: "Busto 90 cm; cintura 86 cm; comprimento 60 cm; barra 100 cm",
  };
  const regataCode = title.match(/R\d{2}/)?.[0];
  const measurementsText = measurements || shirtMeasurements || regataMeasurements[regataCode] || "";
  if (material || measurementsText) {
    const specs = document.createElement("div");
    specs.className = "product-page__specs";
    if (material) specs.innerHTML += `<p><strong>Material:</strong> ${material}</p>`;
    if (measurementsText) {
      const measurementsLabel = regataCode
        ? "Circunferência aproximada (medida frontal × 2; comprimento mantido):"
        : "Medidas:";
      specs.innerHTML += `<p><strong>${measurementsLabel}</strong> ${measurementsText}</p>`;
    }
    document.querySelector(".product-page__desc")?.after(specs);
  }

  const isUnique = page?.dataset.saleType === "unique" || title.startsWith("Regata");
  const tradePolicy = isUnique
    ? "Peça única: sem troca por tamanho, cor ou modelo, porque não existe outra igual para substituir. Confira fotos e medidas antes de fechar. Defeito: fale no atendimento que resolvemos."
    : "Peças que não forem únicas: troca em até 7 dias, combinada pelo WhatsApp. Como a entrega é só na região de Belo Horizonte, buscamos a peça. Defeito: fale no atendimento que resolvemos.";
  const policyNote = document.querySelector(".product-page__note");
  if (policyNote) policyNote.textContent = tradePolicy;

  const directUrl = new URL(window.location.href);
  directUrl.search = "";
  directUrl.hash = "";

  const details = [];
  if (title.startsWith("Camiseta")) {
    const sizes = description.match(/Tamanhos disponíveis: (.+?)\./)?.[1];
    if (sizes) details.push(`tamanho desejado (disponíveis: ${sizes})`);
  }
  const clothingSize = description.match(/^Tamanho ([^.]+)\./)?.[1];
  if (clothingSize) details.push(`tamanho: ${clothingSize}`);
  if (title.startsWith("Piranha")) details.push("cor: informar no atendimento");
  const quantity = page?.dataset.quantity?.trim();
  if (quantity) details.push(`quantidade: ${quantity}`);

  const variation = details.length ? ` | ${details.join("; ")}` : "";
  const messageText = status === "reserved"
    ? `A peça "${title}" (${price}) está reservada. Quero entrar na fila caso seja liberada.${variation} Bairro/cidade para calcular a entrega: informar. Pagamento via Pix. Link direto: ${directUrl.toString()}`
    : `Olá! Tenho interesse na "${title}" (${price})${variation}. Bairro/cidade para calcular a entrega: informar. Pagamento via Pix. Link direto: ${directUrl.toString()}`;
  const message = encodeURIComponent(messageText);
  if (status === "sold") {
    button.removeAttribute("href");
    button.textContent = "Vendido";
    button.classList.add("is-unavailable");
    button.setAttribute("aria-disabled", "true");
  } else {
    button.href = `https://wa.me/5531982363217?text=${message}`;
    button.textContent = "Comprar via WhatsApp";
    if (status === "reserved") button.textContent = "Entrar na fila pelo WhatsApp";
  }
  shareButton?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(directUrl.toString());
      if (shareStatus) shareStatus.textContent = "Link copiado.";
    } catch (error) {
      if (shareStatus) shareStatus.textContent = "Não foi possível copiar agora.";
    }
  });

  // Cria o visualizador na própria página de detalhes. Assim, nada depende do
  // modal do catálogo e os controles continuam disponíveis em tela estreita.
  const lightbox = document.createElement("div");
  lightbox.className = "lightbox product-lightbox";
  lightbox.setAttribute("aria-hidden", "true");
  lightbox.innerHTML = '<button class="lightbox__close" type="button" aria-label="Fechar foto ampliada">&times;</button><img alt="" draggable="false">';
  document.body.appendChild(lightbox);
  const lightboxImg = lightbox.querySelector("img");

  const thumbImages = [...gallery.querySelectorAll("img")];
  let zoomed = false;
  let lastTap = 0;

  function openLightbox(src, alt) {
    zoomed = false;
    lightboxImg.src = src;
    lightboxImg.alt = alt;
    lightboxImg.style.transform = "scale(1)";
    lightboxImg.classList.remove("is-zoomed");
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
  }

  function closeLightbox() {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    lightboxImg.style.transform = "scale(1)";
    lightboxImg.classList.remove("is-zoomed");
    document.body.classList.remove("modal-open");
  }

  function toggleZoom() {
    zoomed = !zoomed;
    lightboxImg.style.transform = `scale(${zoomed ? 2.4 : 1})`;
    lightboxImg.classList.toggle("is-zoomed", zoomed);
  }

  thumbImages.forEach((image, index) => {
    const thumb = document.createElement("button");
    thumb.type = "button";
    thumb.className = "product-page__thumb";
    thumb.setAttribute("aria-label", `Selecionar foto ${index + 1} de ${thumbImages.length}`);
    image.parentNode.replaceChild(thumb, image);
    thumb.appendChild(image);
    thumb.addEventListener("click", () => {
      mainImage.src = image.src;
      mainImage.alt = image.alt;
      mainImage.hidden = false;
      if (productVideo) {
        productVideo.hidden = true;
        productVideo.pause();
      }
      gallery.querySelectorAll(".product-page__thumb").forEach((item) => item.classList.remove("active"));
      thumb.classList.add("active");
    });
  });

  const thumbs = [...gallery.querySelectorAll(".product-page__thumb")];
  if (thumbs[0]) thumbs[0].classList.add("active");
  if (productVideo) {
    const videoThumb = document.createElement("button");
    videoThumb.type = "button";
    videoThumb.className = "product-page__thumb product-page__thumb--video";
    videoThumb.setAttribute("aria-label", "Selecionar vídeo da peça");
    videoThumb.innerHTML = '<span aria-hidden="true">▶</span><span>Vídeo</span>';
    videoThumb.addEventListener("click", () => {
      gallery.querySelectorAll(".product-page__thumb").forEach((item) => item.classList.remove("active"));
      videoThumb.classList.add("active");
      mainImage.hidden = true;
      productVideo.hidden = false;
      productVideo.play().catch(() => {});
    });
    gallery.appendChild(videoThumb);
  }
  mainImage.addEventListener("click", () => openLightbox(mainImage.src, mainImage.alt));
  lightboxImg.addEventListener("dblclick", (event) => {
    event.preventDefault();
    toggleZoom();
  });
  lightboxImg.addEventListener("touchend", () => {
    const now = Date.now();
    if (now - lastTap < 320) toggleZoom();
    lastTap = now;
  }, { passive: true });
  lightbox.querySelector(".lightbox__close").addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && lightbox.classList.contains("open")) closeLightbox();
  });
})();
