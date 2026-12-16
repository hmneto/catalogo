const grid = document.getElementById("grid");
const filters = document.getElementById("filters");
const catalogPagination = document.getElementById("catalogPagination");
const loadMoreBtn = document.getElementById("loadMoreBtn");
const loadMoreStatus = document.getElementById("loadMoreStatus");
const catalogSearch = document.getElementById("catalogSearch");
const whatsNumber = "5531982363217";
const visibleProducts = products.filter((product) => !product.archived);

const detailModal = document.getElementById("detailModal");
const detailImg = document.getElementById("detailImg");
const detailTitle = document.getElementById("detailTitle");
const detailDesc = document.getElementById("detailDesc");
const detailPrice = document.getElementById("detailPrice");
const detailBuyBtn = document.getElementById("detailBuyBtn");
const detailBadge = document.getElementById("detailBadge");
const detailImageWrapper = document.getElementById("detailImageWrapper");
const detailGallery = document.getElementById("detailGallery");
const detailVideo = document.getElementById("detailVideo");
const detailContent = document.getElementById("detailContent");
const detailShareBtn = document.getElementById("detailShareBtn");
const detailShareStatus = document.getElementById("detailShareStatus");
const btnPrev = document.querySelector(".detail-modal__nav.prev");
const btnNext = document.querySelector(".detail-modal__nav.next");
const detailBuyMarkup = detailBuyBtn ? detailBuyBtn.innerHTML : "";

const appScript = document.querySelector('script[src*="app.js"]');
const assetBaseUrl = new URL("./", appScript ? appScript.src : window.location.href);

const lightbox = document.getElementById("lightbox");
const lightboxImg = lightbox.querySelector("img");

document.getElementById("year").textContent = new Date().getFullYear();

let currentList = [...visibleProducts];
let currentRenderList = [];
let renderedCount = 0;
const PAGE_SIZE = 12;
let currentFilter = "all";
let currentSearch = "";
let currentIndex = 0;
let currentImageIndex = 0;
let historySyncing = false;
const defaultPageTitle = document.title;
const defaultMetaDescription = document.querySelector('meta[name="description"]');
const defaultOgTitle = document.querySelector('meta[property="og:title"]');
const defaultOgDescription = document.querySelector('meta[property="og:description"]');
const defaultOgUrl = document.querySelector('meta[property="og:url"]');
const defaultOgImage = document.querySelector('meta[property="og:image"]');

function getProductId(p) {
  const name = (p.slug || p.name || "produto")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
  const file = (p.file || "produto").split("/").pop()
    .replace(/\.[^.]+$/, "")
    .replace(/-simulacao(?=-|$)/gi, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
  return `${name}-${file}`;
}

function getProductUrl(p) {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  url.pathname = `/produto/${getProductId(p)}/`;
  return url.toString();
}

function assetUrl(src) {
  return new URL(src, assetBaseUrl).href;
}

function getCategoryUrl(tag) {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  url.pathname = `/categoria/${tag}/`;
  return url.toString();
}

function findProductById(id) {
  return visibleProducts.find(p => getProductId(p) === id);
}

function buildWhatsAppMessage(p) {
  const variations = [];
  if (p.color) variations.push(`cor: ${p.color}`);
  if (Array.isArray(p.sizes) && p.sizes.length) variations.push(`tamanho desejado (disponíveis: ${p.sizes.join(", ")})`);
  if (p.size) variations.push(`tamanho: ${p.size}`);
  if (p.quantity) variations.push(`quantidade: ${p.quantity}`);
  if (p.tag === "piranha" && !p.color) variations.push("cor: informar no atendimento");
  const variationText = variations.length ? ` | ${variations.join("; ")}` : "";
  const prefix = p.status === "reserved"
    ? `A peça "${p.name}" (${p.price}) está reservada. Quero entrar na fila caso seja liberada.`
    : `Olá! Tenho interesse na "${p.name}" (${p.price})${variationText}.`;
  return encodeURIComponent(`${prefix} Bairro/cidade para calcular a entrega: informar. Pagamento via Pix. Link direto: ${getProductUrl(p)}`);
}

function buildGenericWhatsAppMessage() {
  return encodeURIComponent("Olá! Vim pelo catálogo Cabide da Moda. Procuro: informar. Tamanho/cor/quantidade: informar. Bairro/cidade para calcular a entrega: informar.");
}

function getStatusLabel(status) {
  if (status === "reserved") return "Reservado";
  if (status === "sold") return "Vendido";
  return "";
}

function isUnavailable(p) {
  return p.status === "sold";
}

function getTradePolicy(p) {
  return p?.saleType === "unique"
    ? "Peça única: sem troca por tamanho, cor ou modelo, porque não existe outra igual para substituir. Confira fotos e medidas antes de fechar. Defeito: fale no atendimento que resolvemos."
    : "Peças que não forem únicas: troca em até 7 dias, combinada pelo WhatsApp. Como a entrega é só na região de Belo Horizonte, buscamos a peça. Defeito: fale no atendimento que resolvemos.";
}

function getBadgeMarkup(p) {
  const badge = p.badge ? `<span class="badge">${p.badge}</span>` : "";
  const status = getStatusLabel(p.status);
  return `${badge}${status ? `<span class="badge badge--status badge--${p.status}">${status}</span>` : ""}`;
}

function updateShareMeta(p) {
  if (!p) return;
  const title = `${p.name} | Cabide da Moda`;
  const priceText = p.oldPrice ? `De ${p.oldPrice} por ${p.price}` : p.price;
  const description = `${p.desc} ${priceText}. Atendimento na Região Metropolitana de BH pelo WhatsApp.`;
  document.title = title;
  if (defaultMetaDescription) defaultMetaDescription.content = description;
  if (defaultOgTitle) defaultOgTitle.content = title;
  if (defaultOgDescription) defaultOgDescription.content = description;
  if (defaultOgUrl) defaultOgUrl.content = getProductUrl(p);
  if (defaultOgImage) defaultOgImage.content = assetUrl(p.cover || p.file);
}

function restoreShareMeta() {
  document.title = defaultPageTitle;
  if (defaultMetaDescription) defaultMetaDescription.content = "Bolsas, roupas e acessórios em Belo Horizonte. Veja preços, fotos e fale pelo WhatsApp.";
  if (defaultOgTitle) defaultOgTitle.content = "Cabide da Moda | Bolsas, roupas e acessórios";
  if (defaultOgDescription) defaultOgDescription.content = "Bolsas, roupas e acessórios na Região Metropolitana de BH, com atendimento direto pelo WhatsApp.";
  if (defaultOgUrl) defaultOgUrl.content = "https://cabidedamoda.com.br/";
  if (defaultOgImage) defaultOgImage.content = "https://cabidedamoda.com.br/imagens/bolsas/09.jpeg";
}

function priceMarkup(p) {
  if (p.oldPrice) {
    return `<span class="price-label">De</span><del>${p.oldPrice}</del><span class="price-label">Por</span><span class="price-current">${p.price}</span>`;
  }
  if (Object.prototype.hasOwnProperty.call(p, "priceNote")) {
    return `${p.price}${p.priceNote ? `<small>${p.priceNote}</small>` : ""}`;
  }
  return p.price;
}

function getProductImages(p) {
  if (Array.isArray(p.images) && p.images.length) return p.images;
  if (p.tag === "regata") {
    const base = p.file.replace(/\.[^.]+$/, "");
    return [...new Set([p.cover || p.file, p.file, `${base}-1.jpg`, `${base}-2.jpg`, `${base}-3.jpg`, `${base}-4.jpg`])];
  }
  return [p.file];
}

function renderProductGallery(p) {
  const images = getProductImages(p);
  detailGallery.innerHTML = "";
  detailGallery.style.display = images.length > 1 ? "flex" : "none";
  images.forEach((src, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `detail-modal__thumb${index === currentImageIndex ? " active" : ""}`;
    button.setAttribute("aria-label", `Foto ${index + 1} de ${images.length}`);
    button.innerHTML = `<img src="${assetUrl(src)}" alt="" loading="lazy" />`;
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      currentImageIndex = index;
      updateDetailImage(p);
    });
    detailGallery.appendChild(button);
  });
  if (p.video) {
    const videoButton = document.createElement("button");
    videoButton.type = "button";
    videoButton.className = "detail-modal__thumb detail-modal__thumb--video";
    videoButton.setAttribute("aria-label", "Selecionar vídeo da peça");
    videoButton.innerHTML = '<span aria-hidden="true">▶</span><span>Vídeo</span>';
    videoButton.addEventListener("click", (event) => {
      event.stopPropagation();
      detailGallery.querySelectorAll(".detail-modal__thumb").forEach((item) => item.classList.remove("active"));
      videoButton.classList.add("active");
      detailImg.hidden = true;
      detailVideo.hidden = false;
      detailVideo?.play().catch(() => {});
    });
    detailGallery.appendChild(videoButton);
  }
}

function updateDetailImage(p) {
  const images = getProductImages(p);
  currentImageIndex = Math.max(0, Math.min(currentImageIndex, images.length - 1));
  detailImg.src = assetUrl(images[currentImageIndex]);
  detailImg.alt = `${p.name} - foto ${currentImageIndex + 1}`;
  detailImg.hidden = false;
  if (detailVideo) {
    detailVideo.hidden = true;
    detailVideo.pause();
  }
  detailGallery.querySelectorAll(".detail-modal__thumb").forEach((button, index) => {
    button.classList.toggle("active", index === currentImageIndex);
  });
}

document.getElementById("nav-catalogo").addEventListener("click", (e) => {
  e.preventDefault();
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (history.replaceState) history.replaceState(null, "", window.location.pathname);
});

/* ─────────────────────────────────────────────
   Render Grid
───────────────────────────────────────────── */
function updatePagination() {
  const remaining = Math.max(0, currentRenderList.length - renderedCount);
  const hasMore = remaining > 0;
  catalogPagination.hidden = !hasMore && currentRenderList.length > 0;
  loadMoreBtn.hidden = !hasMore;
  loadMoreBtn.disabled = !hasMore;
  loadMoreStatus.textContent = currentRenderList.length
    ? `Mostrando ${renderedCount} de ${currentRenderList.length} produtos.`
    : currentSearch
      ? `Nenhuma peça encontrada para "${currentSearch}".`
      : "Nenhuma peça encontrada.";
}

function appendNextPage() {
  const page = currentRenderList.slice(renderedCount, renderedCount + PAGE_SIZE);
  page.forEach((p) => {
    const card = document.createElement("article");
    card.className = "card";
    card.dataset.productId = getProductId(p);
    const badge = getBadgeMarkup(p);
    const msg = buildWhatsAppMessage(p);
    card.innerHTML = `
      <div class="card__image">
        ${badge}
        <img src="${assetUrl(p.cover || p.file)}" alt="${p.name}" loading="lazy" draggable="false" />
      </div>
      <div class="card__body">
        <h3 class="card__title">${p.name}</h3>
        <p class="card__desc">${p.desc}</p>
        ${p.saleType === "unique" ? '<span class="sale-type unique">Peça única</span>' : ""}
        <div class="card__footer">
          <div class="price">${priceMarkup(p)}</div>
          <a class="btn-whats" href="https://wa.me/${whatsNumber}?text=${msg}" target="_blank" rel="noopener">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
            Comprar via WhatsApp
          </a>
        </div>
      </div>
    `;

    if (isUnavailable(p)) {
      const buy = card.querySelector(".btn-whats");
      if (buy) {
        const state = document.createElement("span");
        state.className = `availability-state ${p.status}`;
        state.textContent = getStatusLabel(p.status);
        state.setAttribute("aria-label", `Produto ${getStatusLabel(p.status).toLowerCase()}`);
        buy.replaceWith(state);
      }
    }

    card.addEventListener("click", (e) => {
      if (e.target.closest(".btn-whats")) return;
      // No celular e no desktop, a peça abre sua página própria.
      // A página tem URL estável, seletor de fotos e zoom independentes.
      window.location.href = getProductUrl(p);
    });

    grid.appendChild(card);
  });

  renderedCount += page.length;
  updatePagination();
}

function render(list) {
  currentList = list;
  currentRenderList = list;
  renderedCount = 0;
  grid.innerHTML = "";
  appendNextPage();
}

loadMoreBtn.addEventListener("click", appendNextPage);

if ("IntersectionObserver" in window) {
  const paginationObserver = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) appendNextPage();
  }, { rootMargin: "480px 0px" });
  paginationObserver.observe(catalogPagination);
}

function normalizeSearch(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function getFilteredProducts() {
  const byCategory = currentFilter === "all"
    ? visibleProducts
    : currentFilter === "unique"
      ? visibleProducts.filter(p => p.saleType === currentFilter)
      : visibleProducts.filter(p => p.tag === currentFilter);
  const query = normalizeSearch(currentSearch);
  if (!query) return byCategory;
  return byCategory.filter((p) => {
    const searchable = normalizeSearch([p.name, p.code, p.slug, p.file, getProductId(p)].join(" "));
    return searchable.includes(query);
  });
}

function updateCatalogUrl() {
  if (!history.replaceState) return;
  const url = new URL(window.location.href);
  url.search = "";
  if (currentFilter !== "all") url.searchParams.set("categoria", currentFilter);
  if (currentSearch) url.searchParams.set("busca", currentSearch);
  url.hash = "";
  history.replaceState(null, "", url);
}

function applyFilter(f, updateUrl = true) {
  const selectedBtn = filters.querySelector(`[data-filter="${f}"]`);
  const btn = selectedBtn || filters.querySelector('[data-filter="all"]');
  const selectedFilter = selectedBtn ? f : "all";
  currentFilter = selectedFilter;
  filters.querySelectorAll("button").forEach(b => b.classList.toggle("active", b === btn));
  render(getFilteredProducts());
  if (updateUrl) updateCatalogUrl();
}

filters.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (btn) applyFilter(btn.dataset.filter);
});

catalogSearch?.addEventListener("input", () => {
  currentSearch = catalogSearch.value.trim();
  render(getFilteredProducts());
  updateCatalogUrl();
});

/* ─────────────────────────────────────────────
   Detail Modal Logic
───────────────────────────────────────────── */
function updateDetailContent() {
  const p = currentList[currentIndex];
  if (!p) return;

  currentImageIndex = 0;
  renderProductGallery(p);
  updateDetailImage(p);
  if (detailVideo) {
    detailVideo.hidden = true;
    detailVideo.autoplay = false;
    detailVideo.muted = true;
    detailVideo.loop = true;
    detailVideo.poster = p.video ? assetUrl(p.cover || p.file) : "";
    detailVideo.src = p.video ? assetUrl(p.video) : "";
    if (p.video) {
      detailVideo.play().catch(() => {});
    } else {
      detailVideo.load();
    }
  }
  detailTitle.textContent = p.name;
  const detailText = p.measurements ? `${p.desc} Medidas: ${p.measurements}.` : p.desc;
  detailDesc.textContent = `${detailText} ${getTradePolicy(p)}`;
  detailPrice.innerHTML = priceMarkup(p);

  const detailBadgeText = [p.badge, getStatusLabel(p.status)].filter(Boolean).join(" · ");
  if (detailBadgeText) {
    detailBadge.textContent = detailBadgeText;
    detailBadge.style.display = "inline-block";
  } else {
    detailBadge.style.display = "none";
  }

  const msg = buildWhatsAppMessage(p);
  const unavailable = isUnavailable(p);
  detailBuyBtn.classList.toggle("is-unavailable", unavailable);
  detailBuyBtn.setAttribute("aria-disabled", unavailable ? "true" : "false");
  detailBuyBtn.href = unavailable ? "#" : `https://wa.me/${whatsNumber}?text=${msg}`;
  detailBuyBtn.innerHTML = unavailable ? `<span>${getStatusLabel(p.status)}</span>` : detailBuyMarkup;
  detailShareBtn.dataset.productId = getProductId(p);
  detailShareStatus.textContent = "";
  updateShareMeta(p);

  detailContent.scrollTop = 0;
}

function openDetailModal(index, syncUrl = true) {
  currentIndex = index;
  updateDetailContent();
  detailModal.classList.add("open");
  document.body.classList.add("modal-open");
  if (syncUrl) {
    try { history.pushState({ view: "detail", productId: getProductId(currentList[index]) }, "", getProductUrl(currentList[index])); } catch (err) {}
  }
}

function closeDetailModal(fromHistory) {
  detailModal.classList.remove("open");
  document.body.classList.remove("modal-open");
  restoreShareMeta();
  if (!fromHistory && history.state && history.state.view === "detail") {
    historySyncing = true;
    try { history.back(); } catch (err) {}
  }
}

function navigateDetail(dir) {
  if (currentList.length === 0) return;
  currentIndex = (currentIndex + dir + currentList.length) % currentList.length;
  updateDetailContent();
  const p = currentList[currentIndex];
  if (p) {
    try { history.replaceState({ view: "detail", productId: getProductId(p) }, "", getProductUrl(p)); } catch (err) {}
  }
}

document.querySelector(".detail-modal__close").addEventListener("click", () => closeDetailModal(false));
detailModal.addEventListener("click", (e) => {
  if (e.target === detailModal) closeDetailModal(false);
});

detailShareBtn.addEventListener("click", async () => {
  const p = currentList[currentIndex];
  if (!p) return;
  const url = getProductUrl(p);
  try {
    if (navigator.share) {
      await navigator.share({ title: p.name, text: `Confira: ${p.name}`, url });
      detailShareStatus.textContent = "Link pronto para compartilhar.";
    } else if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(url);
      detailShareStatus.textContent = "Link copiado.";
    } else {
      window.prompt("Copie o link desta peça:", url);
    }
  } catch (err) {
    if (err && err.name !== "AbortError") detailShareStatus.textContent = "Não foi possível copiar agora.";
  }
});

detailBuyBtn.addEventListener("click", (e) => {
  if (detailBuyBtn.classList.contains("is-unavailable")) e.preventDefault();
});

btnPrev.addEventListener("click", (e) => { e.stopPropagation(); navigateDetail(-1); });
btnNext.addEventListener("click", (e) => { e.stopPropagation(); navigateDetail(1); });

detailImageWrapper.addEventListener("click", () => {
  const p = currentList[currentIndex];
  if (p) openLightbox(getProductImages(p)[currentImageIndex], p.name);
});

let swipeStartX = 0;
let swipeStartY = 0;
let isSwiping = false;

detailContent.addEventListener("touchstart", (e) => {
  swipeStartX = e.touches[0].clientX;
  swipeStartY = e.touches[0].clientY;
  isSwiping = false;
}, { passive: true });

detailContent.addEventListener("touchmove", (e) => {
  if (e.touches.length > 1) return;
  const dx = e.touches[0].clientX - swipeStartX;
  const dy = e.touches[0].clientY - swipeStartY;

  if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 30) {
    isSwiping = true;
  }
}, { passive: true });

detailContent.addEventListener("touchend", (e) => {
  if (!isSwiping) return;
  const dx = e.changedTouches[0].clientX - swipeStartX;

  if (dx > 50) {
    navigateDetail(-1);
  } else if (dx < -50) {
    navigateDetail(1);
  }
  isSwiping = false;
}, { passive: true });

let isMouseDown = false;
detailContent.addEventListener("mousedown", (e) => {
  if (e.target.closest("a, button")) return;
  isMouseDown = true;
  swipeStartX = e.clientX;
  swipeStartY = e.clientY;
  isSwiping = false;
});

window.addEventListener("mousemove", (e) => {
  if (!isMouseDown) return;
  const dx = e.clientX - swipeStartX;
  const dy = e.clientY - swipeStartY;
  if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 30) {
    isSwiping = true;
  }
});

window.addEventListener("mouseup", (e) => {
  if (!isMouseDown) return;
  isMouseDown = false;
  if (!isSwiping) return;
  const dx = e.clientX - swipeStartX;

  if (dx > 80) {
    navigateDetail(-1);
  } else if (dx < -80) {
    navigateDetail(1);
  }
  isSwiping = false;
});

/* ─────────────────────────────────────────────
   Zoom / Pan state (Lightbox)
───────────────────────────────────────────── */
const MIN_SCALE = 1;
const MAX_SCALE = 5;

let scale = 1;
let tx = 0;
let ty = 0;
let baseW = 0;
let baseH = 0;

let isDragging = false;
let panActive = false;
let lastDragEndTime = 0;
let lastTapTime = 0;

let pinchStartDist = 0;
let pinchStartScale = 1;
let pinchStartTx = 0;
let pinchStartTy = 0;

let panStartX = 0, panStartY = 0, panStartTx = 0, panStartTy = 0;
let touchStartX = 0, touchStartY = 0, touchStartTime = 0;
let mouseDown = false, mouseStartX = 0, mouseStartY = 0, mouseStartTx = 0, mouseStartTy = 0;

function vpCenter() {
  return [window.innerWidth / 2, window.innerHeight / 2];
}

function getDist(t1, t2) {
  return Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
}

function getMid(touches) {
  let x = 0, y = 0;
  for (const t of touches) { x += t.clientX; y += t.clientY; }
  return { x: x / touches.length, y: y / touches.length };
}

function applyTransform(animate) {
  lightboxImg.style.transition = animate ? "transform 0.22s ease-out" : "none";
  lightboxImg.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
  if (scale > 1.001) {
    lightboxImg.classList.add("is-zoomed");
  } else {
    lightboxImg.classList.remove("is-zoomed");
  }
}

function clampTranslation() {
  if (scale <= 1.001) { tx = 0; ty = 0; return; }
  const maxX = Math.max(0, (baseW * scale - window.innerWidth) / 2);
  const maxY = Math.max(0, (baseH * scale - window.innerHeight) / 2);
  tx = Math.max(-maxX, Math.min(maxX, tx));
  ty = Math.max(-maxY, Math.min(maxY, ty));
}

function zoomAtPoint(newScale, px, py, animate) {
  newScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, newScale));
  const k = newScale / scale;
  if (Math.abs(k - 1) < 1e-4) return;
  const [cx, cy] = vpCenter();
  const vx = px - cx, vy = py - cy;
  tx = (1 - k) * vx + k * tx;
  ty = (1 - k) * vy + k * ty;
  scale = newScale;
  clampTranslation();
  applyTransform(animate);
}

function resetZoom(animate) {
  scale = 1;
  tx = 0;
  ty = 0;
  applyTransform(animate);
}

function measureBase() {
  const r = lightboxImg.getBoundingClientRect();
  if (r.width > 0 && r.height > 0) {
    baseW = r.width;
    baseH = r.height;
  }
}

function openLightbox(src, alt) {
  scale = 1;
  tx = 0;
  ty = 0;
  isDragging = false;
  panActive = false;
  mouseDown = false;
  lastTapTime = 0;
  lastDragEndTime = 0;
  lightboxImg.style.transition = "none";
  lightboxImg.style.transform = "translate(0px, 0px) scale(1)";
  lightboxImg.classList.remove("is-zoomed", "is-grabbing");

  lightboxImg.src = assetUrl(src);
  lightboxImg.alt = alt;
  lightbox.classList.add("open");
  try { history.pushState({ view: "lightbox" }, ""); } catch (err) {}

  if (lightboxImg.complete && lightboxImg.naturalWidth) {
    requestAnimationFrame(() => requestAnimationFrame(measureBase));
  }
}

function closeLightbox(fromHistory) {
  lightbox.classList.remove("open");
  scale = 1;
  tx = 0;
  ty = 0;
  isDragging = false;
  panActive = false;
  mouseDown = false;
  lightboxImg.style.transition = "none";
  lightboxImg.style.transform = "translate(0px, 0px) scale(1)";
  lightboxImg.classList.remove("is-zoomed", "is-grabbing");
  lightboxImg.src = "";
  if (!fromHistory && history.state && history.state.view === "lightbox") {
    historySyncing = true;
    try { history.back(); } catch (err) {}
  }
}

lightboxImg.addEventListener("load", () => {
  if (lightbox.classList.contains("open")) {
    requestAnimationFrame(measureBase);
  }
});

lightboxImg.addEventListener("touchstart", (e) => {
  e.stopPropagation();
  if (e.touches.length === 2) {
    e.preventDefault();
    isDragging = false;
    panActive = false;
    lastTapTime = 0;
    pinchStartDist = getDist(e.touches[0], e.touches[1]);
    pinchStartScale = scale;
    pinchStartTx = tx;
    pinchStartTy = ty;
  } else if (e.touches.length === 1) {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    touchStartTime = Date.now();
    isDragging = false;
    if (scale > 1.001) {
      panActive = true;
      panStartX = e.touches[0].clientX;
      panStartY = e.touches[0].clientY;
      panStartTx = tx;
      panStartTy = ty;
    } else {
      panActive = false;
    }
  }
}, { passive: false });

lightboxImg.addEventListener("touchmove", (e) => {
  if (e.touches.length === 2) {
    e.preventDefault();
    isDragging = true;
    const dist = getDist(e.touches[0], e.touches[1]);
    const mid = getMid(e.touches);
    let ns = pinchStartScale * (dist / pinchStartDist);
    ns = Math.min(MAX_SCALE, Math.max(MIN_SCALE, ns));
    const k = ns / pinchStartScale;
    const [cx, cy] = vpCenter();
    tx = (1 - k) * (mid.x - cx) + k * pinchStartTx;
    ty = (1 - k) * (mid.y - cy) + k * pinchStartTy;
    scale = ns;
    clampTranslation();
    applyTransform(false);
  } else if (e.touches.length === 1 && panActive) {
    const dx = e.touches[0].clientX - panStartX;
    const dy = e.touches[0].clientY - panStartY;
    if (!isDragging && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
      isDragging = true;
      lightboxImg.classList.add("is-grabbing");
    }
    if (isDragging) {
      e.preventDefault();
      tx = panStartTx + dx;
      ty = panStartTy + dy;
      clampTranslation();
      applyTransform(false);
    }
  }
}, { passive: false });

lightboxImg.addEventListener("touchend", (e) => {
  if (e.touches.length > 0) return;
  lightboxImg.classList.remove("is-grabbing");
  const duration = Date.now() - touchStartTime;
  if (!isDragging && duration < 300) {
    const now = Date.now();
    if (now - lastTapTime < 300) {
      if (scale > 1.001) { resetZoom(true); } else { zoomAtPoint(2.5, touchStartX, touchStartY, true); }
      lastTapTime = 0;
    } else { lastTapTime = now; }
  }
  if (isDragging) lastDragEndTime = Date.now();
  isDragging = false;
  panActive = false;
  if (scale < 1) resetZoom(true);
}, { passive: false });

lightboxImg.addEventListener("wheel", (e) => {
  e.preventDefault();
  const factor = e.deltaY < 0 ? 1.2 : 1 / 1.2;
  zoomAtPoint(scale * factor, e.clientX, e.clientY, false);
}, { passive: false });

lightboxImg.addEventListener("mousedown", (e) => {
  if (scale <= 1.001) return;
  e.preventDefault();
  mouseDown = true;
  isDragging = false;
  mouseStartX = e.clientX;
  mouseStartY = e.clientY;
  mouseStartTx = tx;
  mouseStartTy = ty;
});

window.addEventListener("mousemove", (e) => {
  if (!mouseDown) return;
  const dx = e.clientX - mouseStartX;
  const dy = e.clientY - mouseStartY;
  if (!isDragging && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
    isDragging = true;
    lightboxImg.classList.add("is-grabbing");
  }
  if (isDragging) {
    tx = mouseStartTx + dx;
    ty = mouseStartTy + dy;
    clampTranslation();
    applyTransform(false);
  }
});

window.addEventListener("mouseup", () => {
  if (!mouseDown) return;
  mouseDown = false;
  lightboxImg.classList.remove("is-grabbing");
  if (isDragging) lastDragEndTime = Date.now();
  isDragging = false;
});

lightboxImg.addEventListener("dblclick", (e) => {
  e.preventDefault();
  if (scale > 1.001) { resetZoom(true); } else { zoomAtPoint(2.5, e.clientX, e.clientY, true); }
});

lightbox.addEventListener("click", (e) => {
  const isCloseBtn = e.target.classList.contains("lightbox__close");
  const isBackground = e.target === lightbox;
  if (!isCloseBtn && !isBackground) return;
  if (!isCloseBtn && Date.now() - lastDragEndTime < 100) return;
  closeLightbox(false);
});

/* ─────────────────────────────────────────────
   Back button (History) — fecha zoom, depois detalhes
───────────────────────────────────────────── */
window.addEventListener("popstate", () => {
  if (historySyncing) {
    historySyncing = false;
    return;
  }
  if (lightbox.classList.contains("open")) {
    closeLightbox(true);
    return;
  }
  if (detailModal.classList.contains("open")) {
    closeDetailModal(true);
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (lightbox.classList.contains("open")) closeLightbox(false);
    else if (detailModal.classList.contains("open")) closeDetailModal(false);
  }
});

const initialUrl = new URL(window.location.href);
const categoryFromUrl = initialUrl.searchParams.get("categoria");
currentSearch = initialUrl.searchParams.get("busca") || "";
if (catalogSearch) catalogSearch.value = currentSearch;
applyFilter(categoryFromUrl || "all", false);

const pathProductMatch = initialUrl.pathname.match(/^\/produto\/([^/]+)\/?$/);
const productFromUrl = initialUrl.searchParams.get("produto") || (pathProductMatch && pathProductMatch[1]);
if (productFromUrl) {
  const product = findProductById(productFromUrl);
  if (product) {
    currentList = visibleProducts;
    openDetailModal(visibleProducts.indexOf(product), false);
  }
}
