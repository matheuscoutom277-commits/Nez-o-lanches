"use strict";

import { FIREBASE_API_KEY, FIREBASE_URL } from "./config.js";

const WHATSAPP_NUMBER = "5514997220907";
const BUSINESS_NAME = "Lanches Do Nezão";
const DELIVERY_FEE = 5;
const STOCK_URL = `${FIREBASE_URL.replace(/\/+$/, "")}/estoque.json`;
const FIREBASE_AUTH_URL = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`;
const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80";
const CATEGORIES = ["Todos", "Lanches", "Pastéis", "Porções", "Bebidas"];
const EXTRAS = [
  { name: "Catupiry", price: 3 },
  { name: "Bacon", price: 4 },
  { name: "Cheddar", price: 3 },
  { name: "Maionese Caseira Extra", price: 0 }
];
const DRINK_FLAVORS = {
  "refri-lata": [
    { nome: "Coca-Cola Normal", disponivel: true },
    { nome: "Coca-Cola Zero", disponivel: true },
    { nome: "Guaraná Antártica", disponivel: true },
    { nome: "Fanta Laranja", disponivel: false },
    { nome: "Sprite", disponivel: true }
  ],
  suco: [
    { nome: "Laranja (Natural)", disponivel: true },
    { nome: "Limonada", disponivel: true },
    { nome: "Uva", disponivel: true },
    { nome: "Maracujá", disponivel: true }
  ]
};
const PRODUCTS = [
  { id: "x-burguer", name: "X-Burguer", category: "Lanches", description: "Pão, hambúrguer, queijo, alface, tomate e maionese.", price: 18, imagem: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80", badge: "Mais pedido" },
  { id: "x-salada", name: "X-Salada", category: "Lanches", description: "Pão, hambúrguer, queijo, alface, tomate e maionese.", price: 20, imagem: "https://images.unsplash.com/photo-1571091718767-18b5b1457add?auto=format&fit=crop&w=800&q=80" },
  { id: "x-bacon", name: "X-Bacon", category: "Lanches", description: "Hambúrguer, queijo, bacon crocante, alface e tomate.", price: 23, imagem: "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80", badge: "Sai na hora" },
  { id: "x-tudo", name: "X-Tudo", category: "Lanches", description: "Hambúrguer, queijo, presunto, ovo, bacon e salada.", price: 27, imagem: "https://images.unsplash.com/photo-1561758033-d89a9ad46330?auto=format&fit=crop&w=800&q=80" },
  { id: "pastel-carne", name: "Pastel de Carne", category: "Pastéis", description: "Massa crocante recheada com carne temperada.", price: 10, imagem: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80", badge: "Sai na hora" },
  { id: "pastel-queijo", name: "Pastel de Queijo", category: "Pastéis", description: "Queijo derretido em massa sequinha e crocante.", price: 10, imagem: "https://images.unsplash.com/photo-1601050690117-94f5f6fa8bd7?auto=format&fit=crop&w=800&q=80" },
  { id: "pastel-pizza", name: "Pastel de Pizza", category: "Pastéis", description: "Queijo, presunto, tomate e orégano.", price: 12, imagem: "https://images.unsplash.com/photo-1625220194771-7ebdea0b70b9?auto=format&fit=crop&w=800&q=80" },
  { id: "batata-simples", name: "Batata Frita Simples", category: "Porções", description: "Porção de batata frita sequinha com sal.", price: 18, imagem: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=80" },
  { id: "batata-cheddar-bacon", name: "Batata com Cheddar e Bacon", category: "Porções", description: "Batata frita coberta com cheddar cremoso e bacon.", price: 28, imagem: "https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?auto=format&fit=crop&w=800&q=80", badge: "Pra dividir" },
  { id: "refri-lata", name: "Refrigerante Lata", category: "Bebidas", description: "Lata 350 ml · consulte os sabores disponíveis.", price: 6, imagem: "https://images.unsplash.com/photo-1527960471264-932f39eb5846?auto=format&fit=crop&w=800&q=80" },
  { id: "suco", name: "Suco", category: "Bebidas", description: "Suco gelado · consulte os sabores disponíveis.", price: 8, imagem: "https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=800&q=80" }
];
const ITEM_AVAILABILITY = Object.fromEntries(PRODUCTS.map((product) => [product.id, true]));
const DEFAULT_ITEM_AVAILABILITY = { ...ITEM_AVAILABILITY };
const DEFAULT_DRINK_AVAILABILITY = Object.fromEntries(
  Object.entries(DRINK_FLAVORS).map(([productId, flavors]) => [
    productId,
    Object.fromEntries(flavors.map((flavor) => [flavor.nome, flavor.disponivel]))
  ])
);

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const menuGrid = document.querySelector("#menu-grid");
const filters = document.querySelector("#category-filters");
const menuSearch = document.querySelector("#menu-search");
const modal = document.querySelector("#product-modal");
const customizeForm = document.querySelector("#customize-form");
const cartItemsElement = document.querySelector("#cart-items");
const mobileCartBar = document.querySelector("#mobile-cart-bar");
const cart = [];
let selectedCategory = "Todos";
let selectedProduct = null;
let modalTriggerElement = null; // Elemento que abriu o modal (para devolver o foco)
let stockRefreshInProgress = false;
let stockSaveInProgress = false;
let stockRevision = 0;
let firebaseIdToken = "";

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function applyStockAvailability(stock) {
  if (stock !== null && !isRecord(stock)) {
    throw new TypeError("Formato de estoque recebido do Firebase inválido.");
  }

  Object.assign(ITEM_AVAILABILITY, DEFAULT_ITEM_AVAILABILITY);
  Object.entries(DRINK_FLAVORS).forEach(([productId, flavors]) => {
    flavors.forEach((flavor) => {
      flavor.disponivel = DEFAULT_DRINK_AVAILABILITY[productId][flavor.nome];
    });
  });
  if (stock === null) return;

  if (stock.flavors !== undefined) {
    if (!isRecord(stock.flavors)) throw new TypeError("Formato de sabores recebido do Firebase inválido.");
    Object.entries(DRINK_FLAVORS).forEach(([productId, flavors]) => {
      const savedFlavors = stock.flavors[productId];
      if (savedFlavors === undefined) return;
      if (!isRecord(savedFlavors)) throw new TypeError(`Formato de sabores inválido para ${productId}.`);
      flavors.forEach((flavor) => {
        const savedStatus = savedFlavors[flavor.nome]
          ?? (flavor.nome === "Guaraná Antártica" ? savedFlavors["Guaraná Antarctica"] : undefined);
        if (typeof savedStatus === "boolean") {
          flavor.disponivel = savedStatus;
        }
      });
    });
  }

  if (stock.items !== undefined) {
    if (!isRecord(stock.items)) throw new TypeError("Formato de itens recebido do Firebase inválido.");
    Object.keys(ITEM_AVAILABILITY).forEach((productId) => {
      if (typeof stock.items[productId] === "boolean") {
        ITEM_AVAILABILITY[productId] = stock.items[productId];
      }
    });
  }
}

function getStockAvailability() {
  return {
    items: { ...ITEM_AVAILABILITY },
    flavors: Object.fromEntries(
      Object.entries(DRINK_FLAVORS).map(([productId, flavors]) => [
        productId,
        Object.fromEntries(flavors.map((flavor) => [flavor.nome, flavor.disponivel]))
      ])
    )
  };
}

function refreshStockViews() {
  renderProducts();
  if (!modal.open || selectedProduct?.category !== "Bebidas") return;

  const selectedFlavor = customizeForm.querySelector('input[name="drinkFlavor"]:checked')?.value;
  renderDrinkFlavors(selectedProduct.id);
  if (selectedFlavor) {
    const stillAvailable = DRINK_FLAVORS[selectedProduct.id].some(
      (flavor) => flavor.nome === selectedFlavor && flavor.disponivel
    );
    if (stillAvailable || selectedFlavor === "Outro" || selectedFlavor === "Sem preferência") {
      const radio = Array.from(customizeForm.querySelectorAll('input[name="drinkFlavor"]'))
        .find((input) => input.value === selectedFlavor);
      if (radio) radio.checked = true;
    }
  }
  updateCustomFlavorField();
}

async function loadStockAvailability() {
  if (stockRefreshInProgress || stockSaveInProgress) return;
  stockRefreshInProgress = true;
  const requestedRevision = stockRevision;
  try {
    const response = await fetch(STOCK_URL, { cache: "no-store" });
    if (!response.ok) throw new Error(`Firebase respondeu com HTTP ${response.status}.`);
    const stock = await response.json();
    if (requestedRevision !== stockRevision) return;
    applyStockAvailability(stock);
    refreshStockViews();
    if (stockManagerPanel && stockManagerModal.open && !stockManagerPanel.classList.contains("hidden")) {
      renderStockManager();
    }
  } catch (error) {
    console.warn("Não foi possível atualizar o estoque do Firebase; mantendo os valores atuais.", error);
  } finally {
    stockRefreshInProgress = false;
  }
}

async function saveStockAvailability() {
  stockRevision += 1;
  stockSaveInProgress = true;
  try {
    if (!firebaseIdToken) throw new Error("Faça login novamente para salvar o estoque.");
    const response = await fetch(`${STOCK_URL}?auth=${encodeURIComponent(firebaseIdToken)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(getStockAvailability())
    });
    if (response.status === 401) {
      firebaseIdToken = "";
      const error = new Error("Sessão expirada. Faça login novamente.");
      error.status = 401;
      throw error;
    }
    if (response.status === 403) {
      const error = new Error("Acesso negado pelo Firebase. Confira se sua conta tem permissão para alterar o estoque.");
      error.status = 403;
      throw error;
    }
    if (!response.ok) throw new Error(`Firebase respondeu com HTTP ${response.status}.`);
    await response.json();
  } finally {
    stockSaveInProgress = false;
  }
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function makeProductImage(product, className) {
  const image = makeElement("img", className);
  image.src = product.imagem;
  image.alt = product.name;
  image.loading = "lazy";
  image.decoding = "async";
  image.setAttribute("onerror", `this.onerror=null;this.src='${FALLBACK_IMAGE}';`);
  return image;
}

function normalizeSearchText(value) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

function updateBusinessStatus(now = new Date()) {
  const day = now.getDay();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const isOpenDay = day === 0 || (day >= 2 && day <= 6);
  const isOpen = isOpenDay && minutes >= 18 * 60 + 30 && minutes < 24 * 60;
  const status = document.querySelector("#business-status");

  status.textContent = isOpen ? "ABERTO AGORA NA PRAÇA" : "FECHADO • ABRE ÀS 18:30";
  status.classList.toggle("bg-[#2A9D8F]", isOpen);
  status.classList.toggle("bg-[#E63946]", !isOpen);
}

function renderFilters() {
  filters.replaceChildren();
  CATEGORIES.forEach((category) => {
    const button = makeElement("button", "min-h-11 shrink-0 rounded-lg border px-5 text-sm font-bold tracking-wide transition-all");
    button.type = "button";
    button.textContent = category;
    button.setAttribute("aria-pressed", String(category === selectedCategory));
    button.classList.toggle("border-[#FCA311]", category === selectedCategory);
    button.classList.toggle("bg-[#FCA311]", category === selectedCategory);
    button.classList.toggle("text-[#141210]", category === selectedCategory);
    button.classList.toggle("border-[#332E28]", category !== selectedCategory);
    button.classList.toggle("bg-[#1F1C18]", category !== selectedCategory);
    button.classList.toggle("text-[#A8A29E]", category !== selectedCategory);
    button.addEventListener("click", () => {
      selectedCategory = category;
      renderFilters();
      renderProducts();
    });
    filters.append(button);
  });
}

function renderProducts() {
  menuGrid.replaceChildren();
  const categoryProducts = selectedCategory === "Todos"
    ? PRODUCTS
    : PRODUCTS.filter((product) => product.category === selectedCategory);
  const query = normalizeSearchText(menuSearch.value.trim());
  const visibleProducts = categoryProducts.filter((product) => {
    const searchableText = normalizeSearchText(`${product.name} ${product.description} ${product.category}`);
    return searchableText.includes(query);
  });

  if (visibleProducts.length === 0) {
    menuGrid.append(makeElement("p", "rounded-xl border border-[#332E28] bg-[#1F1C18] p-5 text-sm font-semibold text-[#A8A29E] sm:col-span-2 lg:col-span-3", "Nenhum item encontrado. Tente outro termo ou categoria."));
    return;
  }

  visibleProducts.forEach((product) => {
    const available = ITEM_AVAILABILITY[product.id];
    const card = makeElement("article", `group flex min-h-80 flex-col overflow-hidden rounded-2xl border border-[#332E28] bg-[#1F1C18] shadow-[0_12px_30px_rgba(0,0,0,0.22)] ${available ? "" : "opacity-70"}`);
    const imageContainer = makeElement("div", "relative h-44 overflow-hidden bg-[#141210]");
    imageContainer.append(makeProductImage(product, "h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"));
    if (product.badge) {
      const badge = makeElement("span", "absolute right-3 top-3 rounded-md border border-[#332E28] bg-[#E63946] px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-[#FAF7F2]", product.badge);
      imageContainer.append(badge);
    }
    if (!available) {
      imageContainer.append(makeElement("span", "absolute bottom-3 left-3 rounded-md border border-[#E63946] bg-[#141210]/90 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-[#E63946]", "Esgotado"));
    }

    const content = makeElement("div", "flex flex-1 flex-col p-4");
    const title = makeElement("h3", "font-display text-xl font-bold text-[#FAF7F2]", product.name);
    const description = makeElement("p", "mt-1 flex-1 text-sm leading-6 text-[#A8A29E]", product.description);
    const bottom = makeElement("div", "mt-4 flex items-center justify-between gap-3");
    const price = makeElement("p", "font-display text-xl font-bold text-[#FCA311]", money.format(product.price));
    const addButton = makeElement("button", `min-h-11 rounded-lg border border-[#332E28] px-4 text-sm font-bold text-[#FAF7F2] transition-all ${available ? "bg-[#E63946] hover:bg-[#C92F3B] active:scale-[0.98]" : "cursor-not-allowed bg-[#332E28] opacity-60"}`);
    addButton.type = "button";
    addButton.textContent = available ? "Personalizar +" : "Esgotado hoje";
    addButton.disabled = !available;
    addButton.setAttribute("aria-label", available ? `Personalizar e adicionar ${product.name}` : `${product.name}: esgotado hoje`);
    if (available) addButton.addEventListener("click", (event) => openProductModal(product, event.currentTarget));
    bottom.append(price, addButton);
    content.append(title, description, bottom);
    card.append(imageContainer, content);
    menuGrid.append(card);
  });
}

function openProductModal(product, triggerElement) {
  if (!ITEM_AVAILABILITY[product.id]) return;
  modalTriggerElement = triggerElement || null;
  selectedProduct = product;
  const modalImage = document.querySelector("#modal-image");
  modalImage.src = product.imagem;
  modalImage.alt = product.name;
  document.querySelector("#modal-category").textContent = product.category;
  document.querySelector("#modal-title").textContent = product.name;
  document.querySelector("#modal-description").textContent = product.description;
  const extrasList = document.querySelector("#extras-list");
  const drinkFlavorsList = document.querySelector("#drink-flavors-list");
  const isDrink = product.category === "Bebidas";
  document.querySelector("#order-notes").placeholder = isDrink
    ? "Ex.: com gelo e limão, bem gelada..."
    : "Ex.: sem cebola, bem passado...";
  extrasList.replaceChildren();
  drinkFlavorsList.replaceChildren();
  document.querySelector("#extras-fieldset").classList.toggle("hidden", isDrink);
  document.querySelector("#drink-flavor-fieldset").classList.toggle("hidden", !isDrink);

  if (isDrink) {
    renderDrinkFlavors(product.id);
  } else {
    EXTRAS.forEach((extra, index) => {
      const label = makeElement("label", "flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-lg border border-b-a11y bg-[#141210] px-3 py-2 transition-colors hover:border-[#FCA311]");
      const text = makeElement("span", "text-sm font-semibold text-[#FAF7F2]", extra.name);
      const price = makeElement("span", "ml-auto text-sm font-bold text-[#FCA311]", extra.price === 0 ? "Grátis" : `+ ${money.format(extra.price)}`);
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.name = "extra";
      checkbox.value = String(index);
      checkbox.className = "h-5 w-5 accent-[#FCA311]";
      checkbox.addEventListener("change", updateModalTotal);
      label.append(text, price, checkbox);
      extrasList.append(label);
    });
  }

  customizeForm.reset();
  updateCustomFlavorField();
  customizeForm.elements.quantity.value = "1";
  updateModalTotal();

  // Remove listeners anteriores de close para evitar duplicação
  const onModalClose = () => {
    if (modalTriggerElement) {
      modalTriggerElement.focus();
      modalTriggerElement = null;
    }
    modal.removeEventListener("close", onModalClose);
  };
  modal.addEventListener("close", onModalClose, { once: true });

  modal.showModal();
  // Move o foco para o título do modal ( anunciante para leitores de tela )
  const modalTitle = document.querySelector("#modal-title");
  modalTitle.setAttribute("tabindex", "-1");
  modalTitle.focus();
}

function renderDrinkFlavors(productId) {
  const drinkFlavorsList = document.querySelector("#drink-flavors-list");
  const flavors = DRINK_FLAVORS[productId];
  const hasUnavailableFlavors = flavors.some((flavor) => !flavor.disponivel);
  const notice = document.querySelector("#unavailable-flavors-notice");
  notice.classList.toggle("hidden", !hasUnavailableFlavors);
  drinkFlavorsList.replaceChildren();

  [...flavors, { nome: "Outro" }, { nome: "Sem preferência" }].forEach((flavor) => {
    const available = flavor.disponivel !== false;
    const label = makeElement(
      "label",
      `flex min-h-12 items-center gap-3 rounded-lg border border-[#332E28] bg-[#141210] px-3 py-2 transition-colors ${available ? "cursor-pointer hover:border-[#FCA311]" : "cursor-not-allowed opacity-50"}`
    );
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "drinkFlavor";
    radio.value = flavor.nome;
    radio.required = true;
    radio.disabled = !available;
    radio.className = "h-5 w-5 accent-[#FCA311]";
    radio.addEventListener("change", updateCustomFlavorField);
    const nameClass = available
      ? "text-sm font-semibold text-[#FAF7F2]"
      : "text-sm font-semibold text-[#A8A29E] line-through";
    label.append(radio, makeElement("span", nameClass, flavor.nome));
    if (!available) {
      label.append(makeElement("span", "ml-auto rounded border border-[#E63946] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#E63946]", "ESGOTADO"));
    }
    drinkFlavorsList.append(label);
  });
}

function renderStockManager() {
  const stockList = document.querySelector("#stock-manager-list");
  stockList.replaceChildren();
  const drinkNames = {
    "refri-lata": "Refrigerante Lata",
    suco: "Suco"
  };

  const itemsGroup = makeElement("fieldset", "space-y-2");
  itemsGroup.append(makeElement("legend", "mb-2 font-display text-lg font-bold text-[#FAF7F2]", "Itens do cardápio"));
  PRODUCTS.forEach((product) => {
    const available = ITEM_AVAILABILITY[product.id];
    const label = makeElement("label", "flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#332E28] bg-[#141210] px-3 py-2");
    const name = makeElement("span", "text-sm font-semibold text-[#FAF7F2]", product.name);
    const control = makeElement("span", "flex items-center gap-2 text-xs font-bold uppercase tracking-wide");
    const status = makeElement("span", available ? "text-[#2A9D8F]" : "text-[#E63946]", available ? "Disponível" : "Esgotado");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = available;
    checkbox.disabled = stockSaveInProgress;
    checkbox.className = "h-5 w-5 accent-[#FCA311]";
    checkbox.setAttribute("aria-label", `${product.name}: ${available ? "disponível" : "esgotado"}`);
    checkbox.addEventListener("change", () => updateStockStatus(ITEM_AVAILABILITY, product.id, checkbox.checked));
    control.append(status, checkbox);
    label.append(name, control);
    itemsGroup.append(label);
  });
  stockList.append(itemsGroup);

  Object.entries(DRINK_FLAVORS).forEach(([productId, flavors]) => {
    const group = makeElement("fieldset", "space-y-2");
    group.append(makeElement("legend", "mb-2 font-display text-lg font-bold text-[#FAF7F2]", drinkNames[productId]));
    flavors.forEach((flavor) => {
      const label = makeElement("label", "flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#332E28] bg-[#141210] px-3 py-2");
      const name = makeElement("span", "text-sm font-semibold text-[#FAF7F2]", flavor.nome);
      const control = makeElement("span", "flex items-center gap-2 text-xs font-bold uppercase tracking-wide");
      const status = makeElement("span", flavor.disponivel ? "text-[#2A9D8F]" : "text-[#E63946]", flavor.disponivel ? "Disponível" : "Esgotado");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = flavor.disponivel;
      checkbox.disabled = stockSaveInProgress;
      checkbox.className = "h-5 w-5 accent-[#FCA311]";
      checkbox.setAttribute("aria-label", `${flavor.nome}: ${flavor.disponivel ? "disponível" : "esgotado"}`);
      checkbox.addEventListener("change", () => updateStockStatus(flavor, "disponivel", checkbox.checked));
      control.append(status, checkbox);
      label.append(name, control);
      group.append(label);
    });
    stockList.append(group);
  });
}

async function updateStockStatus(target, key, available) {
  const previousStatus = target[key];
  target[key] = available;
  refreshStockViews();
  const saveRequest = saveStockAvailability();
  renderStockManager();
  try {
    await saveRequest;
  } catch (error) {
    target[key] = previousStatus;
    console.error("Não foi possível salvar o estoque no Firebase.", error);
    if (error.status === 401) {
      stockManagerPanel.classList.add("hidden");
      managerAccessForm.classList.remove("hidden");
      managerAccessForm.reset();
      const loginError = document.querySelector("#manager-login-error");
      loginError.textContent = error.message;
      loginError.classList.remove("hidden");
      document.querySelector("#manager-email").focus();
    } else if (error.status === 403) {
      window.alert(error.message);
    } else {
      window.alert("Não foi possível salvar a alteração no estoque. Verifique a conexão e tente novamente.");
    }
  }
  refreshStockViews();
  renderStockManager();
}

function getChosenExtras() {
  return Array.from(customizeForm.querySelectorAll('input[name="extra"]:checked'))
    .map((input) => EXTRAS[Number(input.value)]);
}

function getChosenDrinkFlavor() {
  const selectedFlavor = customizeForm.querySelector('input[name="drinkFlavor"]:checked');
  if (!selectedFlavor) return "";
  return selectedFlavor.value === "Outro"
    ? customizeForm.elements.customFlavor.value.trim()
    : selectedFlavor.value;
}

function updateCustomFlavorField() {
  const isOtherFlavor = customizeForm.querySelector('input[name="drinkFlavor"]:checked')?.value === "Outro";
  const customFlavor = customizeForm.elements.customFlavor;
  document.querySelector("#custom-flavor-field").classList.toggle("hidden", !isOtherFlavor);
  customFlavor.required = isOtherFlavor;
  if (!isOtherFlavor) customFlavor.value = "";
  customFlavor.setCustomValidity(isOtherFlavor && !customFlavor.value.trim() ? "Informe o sabor desejado." : "");
}

function updateModalTotal() {
  if (!selectedProduct) return;
  const quantity = Number(customizeForm.elements.quantity.value) || 1;
  const extrasTotal = getChosenExtras().reduce((sum, extra) => sum + extra.price, 0);
  document.querySelector("#modal-total").textContent = money.format((selectedProduct.price + extrasTotal) * quantity);
}

function cartSubtotal() {
  return cart.reduce((sum, item) => sum + (item.product.price + item.extras.reduce((extraSum, extra) => extraSum + extra.price, 0)) * item.quantity, 0);
}

function renderCart() {
  cartItemsElement.replaceChildren();
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  document.querySelector("#cart-count").textContent = `(${count} ${count === 1 ? "item" : "itens"})`;
  mobileCartBar.classList.toggle("hidden", count === 0);
  document.body.classList.toggle("has-mobile-cart", count > 0);
  document.querySelector("#mobile-cart-count").textContent = `${count} ${count === 1 ? "item" : "itens"}`;

  if (cart.length === 0) {
    cartItemsElement.append(makeElement("p", "rounded-lg bg-[#141210] px-3 py-4 text-sm text-[#A8A29E]", "Seu carrinho está vazio. Escolha algo gostoso no cardápio!"));
  } else {
    cart.forEach((item, index) => {
      const row = makeElement("div", "flex flex-col gap-3 border-b border-b-a11y py-4 sm:flex-row sm:items-start sm:justify-between");
      const details = makeElement("div", "min-w-0 flex-1");
      const heading = makeElement("p", "font-display font-bold text-[#FAF7F2]", `${item.quantity}× ${item.product.name}`);
      const extras = item.extras.length
        ? makeElement("p", "mt-1 text-xs text-[#A8A29E]", `Extras: ${item.extras.map((extra) => extra.name).join(", ")}`)
        : null;
      details.append(heading);
      if (extras) details.append(extras);
      if (item.flavor) details.append(makeElement("p", "mt-1 text-xs text-[#A8A29E]", `Sabor: ${item.flavor}`));
      if (item.notes) details.append(makeElement("p", "mt-1 text-xs text-[#A8A29E]", `Obs.: ${item.notes}`));

      const unitPrice = item.product.price + item.extras.reduce((sum, extra) => sum + extra.price, 0);
      const controls = makeElement("div", "flex shrink-0 items-center justify-between gap-3 sm:justify-end");
      controls.append(makeElement("span", "text-sm font-bold text-[#FCA311]", money.format(unitPrice * item.quantity)));

      const quantityControls = makeElement("div", "flex items-center overflow-hidden rounded-lg border border-b-a11y bg-[#141210]");
      const decrease = makeElement("button", "h-10 w-10 text-lg font-bold text-[#FAF7F2] transition-colors hover:bg-[#FCA311] hover:text-[#141210] active:bg-[#FCA311]");
      decrease.type = "button";
      decrease.textContent = "−";
      decrease.setAttribute("aria-label", `Diminuir quantidade de ${item.product.name}`);
      decrease.addEventListener("click", () => updateCartQuantity(index, -1));
      const quantity = makeElement("span", "min-w-9 text-center text-sm font-bold text-[#FAF7F2]", String(item.quantity));
      const increase = makeElement("button", "h-10 w-10 border-l border-b-a11y text-lg font-bold text-[#FAF7F2] transition-colors hover:bg-[#FCA311] hover:text-[#141210] active:bg-[#FCA311]");
      increase.type = "button";
      increase.textContent = "+";
      increase.setAttribute("aria-label", `Aumentar quantidade de ${item.product.name}`);
      increase.addEventListener("click", () => updateCartQuantity(index, 1));
      quantityControls.append(decrease, quantity, increase);
      controls.append(quantityControls);

      const remove = makeElement("button", "min-h-10 rounded-lg border border-b-a11y bg-[#E63946] px-3 text-sm font-bold text-[#FAF7F2] transition-all hover:bg-[#C92F3B] active:scale-[0.98]");
      remove.type = "button";
      remove.textContent = "Remover";
      remove.setAttribute("aria-label", `Remover ${item.product.name} do carrinho`);
      remove.addEventListener("click", () => removeCartItem(index));
      controls.append(remove);
      row.append(details, controls);
      cartItemsElement.append(row);
    });
  }

  const subtotal = cartSubtotal();
  const isDelivery = document.querySelector('input[name="fulfillment"]:checked').value === "delivery";
  const deliveryCharge = count > 0 && isDelivery ? DELIVERY_FEE : 0;
  document.querySelector("#subtotal").textContent = money.format(subtotal);
  document.querySelector("#delivery-fee-row").classList.toggle("hidden", deliveryCharge === 0);
  document.querySelector("#delivery-fee-row").classList.toggle("flex", deliveryCharge > 0);
  const total = subtotal + deliveryCharge;
  document.querySelector("#total").textContent = money.format(total);
  document.querySelector("#mobile-cart-total").textContent = money.format(total);
}

// Anuncia mudanças no carrinho para leitores de tela (WCAG 4.1.2)
function announceCart(message) {
  const announcer = document.querySelector("#cart-announcer");
  if (announcer) {
    announcer.textContent = "";
    setTimeout(() => { announcer.textContent = message; }, 50);
  }
}

function updateCartQuantity(index, change) {
  const item = cart[index];
  if (!item) return;
  item.quantity += change;
  if (item.quantity <= 0) {
    cart.splice(index, 1);
    announceCart(`${item.product.name} removido do carrinho.`);
  } else {
    announceCart(`Quantidade de ${item.product.name} alterada para ${item.quantity}.`);
  }
  renderCart();
}

function removeCartItem(index) {
  const item = cart[index];
  if (!item) return;
  cart.splice(index, 1);
  announceCart(`${item.product.name} removido do carrinho.`);
  renderCart();
}

function updateFulfillmentFields() {
  const isDelivery = document.querySelector('input[name="fulfillment"]:checked').value === "delivery";
  const pickupField = document.querySelector("#pickup-field");
  const addressField = document.querySelector("#address-field");
  pickupField.classList.toggle("hidden", isDelivery);
  addressField.classList.toggle("hidden", !isDelivery);
  document.querySelector('[name="pickupLocation"]').required = !isDelivery;
  document.querySelector('[name="address"]').required = isDelivery;

  // Sincroniza aria-expanded para leitores de tela (WCAG 4.1.2)
  const pickupRadio = document.querySelector("#fulfillment-pickup");
  const deliveryRadio = document.querySelector("#fulfillment-delivery");
  if (pickupRadio) pickupRadio.setAttribute("aria-expanded", String(!isDelivery));
  if (deliveryRadio) deliveryRadio.setAttribute("aria-expanded", String(isDelivery));

  renderCart();
}

function updatePaymentFields() {
  const isCash = document.querySelector('input[name="payment"]:checked').value === "Dinheiro";
  const changeField = document.querySelector("#change-field");
  changeField.classList.toggle("hidden", !isCash);
  document.querySelector('[name="changeFor"]').required = false;
}

function buildOrderMessage(form) {
  const values = new FormData(form);
  const isDelivery = values.get("fulfillment") === "delivery";
  const cleanText = (value) => String(value || "").replace(/\s+/g, " ").trim();
  const orderNumber = `#NZ-${Math.floor(100 + Math.random() * 900)}`;
  const itemLines = cart.flatMap((item) => {
    const itemTotal = (item.product.price + item.extras.reduce((sum, extra) => sum + extra.price, 0)) * item.quantity;
    const lines = [`• *${item.quantity}x ${item.product.name}* — ${money.format(itemTotal)}`];
    if (item.extras.length > 0) {
      const extras = item.extras.map((extra) => {
        const price = extra.price === 0 ? "grátis" : `+${money.format(extra.price)} cada`;
        return `${extra.name} (${price})`;
      });
      lines.push(`  *Adicionais:* ${extras.join(", ")}`);
    }
    if (item.flavor) lines.push(`  *Bebida:* ${cleanText(item.product.name)} - ${cleanText(item.flavor)}`);
    if (item.notes) lines.push(`  *Obs:* ${cleanText(item.notes)}`);
    return lines;
  });

  const total = cartSubtotal() + (isDelivery ? DELIVERY_FEE : 0);
  return [
    `*${BUSINESS_NAME} | Pedido ${orderNumber}*`,
    "",
    "*Itens*",
    ...itemLines,
    "",
    `*Local: ${isDelivery ? "Endereço" : "Praça"}*`,
    `*Cliente:* ${cleanText(values.get("customerName"))}`,
    isDelivery
      ? `*Endereço:* ${cleanText(values.get("address"))}`
      : `*Ponto:* ${cleanText(values.get("pickupLocation"))}`,
    "",
    `*Pagamento:* ${values.get("payment")}`,
    ...(values.get("payment") === "Dinheiro" && values.get("changeFor")
      ? [`*Troco para:* ${cleanText(values.get("changeFor"))}`]
      : []),
    "",
    `*Subtotal:* ${money.format(cartSubtotal())}`,
    ...(isDelivery ? [`*Taxa de entrega:* ${money.format(DELIVERY_FEE)}`] : []),
    `*Total:* ${money.format(total)}`
  ].join("\n");
}

customizeForm.addEventListener("input", (event) => {
  if (event.target.name === "quantity") updateModalTotal();
  if (event.target.name === "customFlavor") {
    event.target.setCustomValidity(event.target.value.trim() ? "" : "Informe o sabor desejado.");
  }
});
customizeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!selectedProduct || !customizeForm.reportValidity()) return;
  if (!ITEM_AVAILABILITY[selectedProduct.id]) {
    modal.close();
    window.alert("Este item acabou de esgotar. Escolha outro item do cardápio.");
    refreshStockViews();
    return;
  }
  const quantity = Number(customizeForm.elements.quantity.value);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
    customizeForm.elements.quantity.setCustomValidity("Escolha uma quantidade entre 1 e 20.");
    customizeForm.elements.quantity.reportValidity();
    customizeForm.elements.quantity.setCustomValidity("");
    return;
  }
  cart.push({
    product: selectedProduct,
    extras: getChosenExtras(),
    flavor: selectedProduct.category === "Bebidas" ? getChosenDrinkFlavor() : "",
    notes: customizeForm.elements.notes.value.trim(),
    quantity
  });
  announceCart(`${quantity}× ${selectedProduct.name} adicionado ao carrinho.`);
  modal.close();
  renderCart();
  document.querySelector("#order-section").scrollIntoView({ behavior: "smooth", block: "start" });
});

document.querySelector("#close-modal").addEventListener("click", () => modal.close());
modal.addEventListener("click", (event) => {
  if (event.target === modal) modal.close();
});
const stockManagerModal = document.querySelector("#stock-manager-modal");
const managerAccessForm = document.querySelector("#manager-access-form");
const stockManagerPanel = document.querySelector("#stock-manager-panel");
const stockManagerButton = document.querySelector("#open-stock-manager");
let stockManagerTriggerElement = null;

stockManagerButton.addEventListener("click", (event) => {
  stockManagerTriggerElement = event.currentTarget;
  firebaseIdToken = "";
  managerAccessForm.reset();
  managerAccessForm.classList.remove("hidden");
  stockManagerPanel.classList.add("hidden");
  document.querySelector("#manager-login-error").classList.add("hidden");

  const onStockModalClose = () => {
    if (stockManagerTriggerElement) {
      stockManagerTriggerElement.focus();
      stockManagerTriggerElement = null;
    }
    stockManagerModal.removeEventListener("close", onStockModalClose);
  };
  stockManagerModal.addEventListener("close", onStockModalClose, { once: true });

  stockManagerModal.showModal();
  document.querySelector("#manager-email").focus();
});
function revealStockManager(openPasswordModal = false) {
  stockManagerButton.classList.remove("hidden");
  if (openPasswordModal) stockManagerButton.click();
}

if (new URLSearchParams(window.location.search).get("admin") === "1") {
  revealStockManager();
}

const businessTitle = document.querySelector("#business-title");
let titleClickCount = 0;
let titleClickResetTimer;
businessTitle.addEventListener("click", () => {
  titleClickCount += 1;
  window.clearTimeout(titleClickResetTimer);
  if (titleClickCount >= 5) {
    titleClickCount = 0;
    revealStockManager(true);
    return;
  }
  titleClickResetTimer = window.setTimeout(() => {
    titleClickCount = 0;
  }, 2_500);
});
managerAccessForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = document.querySelector("#manager-email");
  const password = document.querySelector("#manager-password");
  const submitButton = managerAccessForm.querySelector('button[type="submit"]');
  const loginError = document.querySelector("#manager-login-error");
  loginError.classList.add("hidden");
  submitButton.disabled = true;

  try {
    const response = await fetch(FIREBASE_AUTH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: email.value.trim(),
        password: password.value,
        returnSecureToken: true
      })
    });
    const result = await response.json();
    if (!response.ok || !result.idToken) {
      const authError = result.error?.message;
      const error = new Error(
        ["EMAIL_NOT_FOUND", "INVALID_PASSWORD", "INVALID_LOGIN_CREDENTIALS", "USER_DISABLED"].includes(authError)
          ? "E-mail ou senha incorretos."
          : "Não foi possível autenticar. Verifique a conexão e tente novamente."
      );
      throw error;
    }

    firebaseIdToken = result.idToken;
    managerAccessForm.classList.add("hidden");
    stockManagerPanel.classList.remove("hidden");
    renderStockManager();
    document.querySelector("#close-stock-manager").focus();
  } catch (error) {
    console.warn("Não foi possível autenticar o gerente no Firebase.", error);
    loginError.textContent = ["E-mail ou senha incorretos.", "Não foi possível autenticar. Verifique a conexão e tente novamente."]
      .includes(error.message)
      ? error.message
      : "Não foi possível autenticar. Verifique a conexão e tente novamente.";
    loginError.classList.remove("hidden");
  } finally {
    submitButton.disabled = false;
  }
});
document.querySelector("#close-stock-manager").addEventListener("click", () => stockManagerModal.close());
document.querySelector("#lock-stock-manager").addEventListener("click", () => {
  firebaseIdToken = "";
  stockManagerPanel.classList.add("hidden");
  managerAccessForm.classList.remove("hidden");
  managerAccessForm.reset();
  document.querySelector("#manager-login-error").classList.add("hidden");
  document.querySelector("#manager-email").focus();
});
stockManagerModal.addEventListener("click", (event) => {
  if (event.target === stockManagerModal) stockManagerModal.close();
});
stockManagerModal.addEventListener("close", () => {
  firebaseIdToken = "";
  stockManagerPanel.classList.add("hidden");
  managerAccessForm.classList.remove("hidden");
  managerAccessForm.reset();
});
menuSearch.addEventListener("input", renderProducts);
document.querySelectorAll('input[name="fulfillment"]').forEach((input) => input.addEventListener("change", updateFulfillmentFields));
document.querySelectorAll('input[name="payment"]').forEach((input) => input.addEventListener("change", updatePaymentFields));
// Limpa estados de erro de validação ao digitar nos campos do pedido
document.querySelectorAll("#order-form input, #order-form textarea, #order-form select").forEach((field) => {
  field.addEventListener("input", () => {
    field.setAttribute("aria-invalid", "false");
    field.removeAttribute("aria-describedby");
  });
});

document.querySelector("#order-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (cart.length === 0) {
    document.querySelector("#menu-title").scrollIntoView({ behavior: "smooth", block: "start" });
    window.alert("Seu carrinho está vazio. Adicione pelo menos um item antes de enviar o pedido.");
    return;
  }
  if (!form.reportValidity()) {
    // Marca campos inválidos para leitores de tela e foca o primeiro
    const invalidFields = Array.from(form.elements).filter((el) => el.tagName && !el.checkValidity && el.checkValidity && !el.checkValidity());
    invalidFields.forEach((field) => {
      field.setAttribute("aria-invalid", "true");
    });
    if (invalidFields.length > 0) {
      invalidFields[0].focus();
    }
    return;
  }
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildOrderMessage(form))}`;
  window.open(url, "_blank", "noopener,noreferrer");
});

renderFilters();
renderProducts();
renderCart();
updateFulfillmentFields();
updatePaymentFields();
updateBusinessStatus();
loadStockAvailability();
window.setInterval(loadStockAvailability, 15_000);
window.setInterval(updateBusinessStatus, 60_000);
