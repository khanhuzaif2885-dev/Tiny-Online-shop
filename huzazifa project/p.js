const productStorageKey = "tinyShopProducts";
const cartStorageKey = "tinyShopCart";
const orderStorageKey = "tinyShopOrders";

const starterProducts = [
  { id: 1, name: "Canvas Tote Bag", price: 12.5, stock: 8, description: "A handy reusable bag for everyday errands." },
  { id: 2, name: "Ceramic Mug", price: 9.99, stock: 12, description: "A simple mug for your favorite hot drink." },
  { id: 3, name: "Pocket Notebook", price: 5.5, stock: 15, description: "A small notebook for notes and ideas." }
];

function loadData(key, defaultValue) {
  const savedData = localStorage.getItem(key);
  return savedData === null ? defaultValue : JSON.parse(savedData);
}

let products = loadData(productStorageKey, starterProducts);
let cart = loadData(cartStorageKey, []);
let orders = loadData(orderStorageKey, []);
let editingProductId = null;

const productList = document.getElementById("product-list");
const cartList = document.getElementById("cart-list");
const orderList = document.getElementById("order-list");
const adminProductList = document.getElementById("admin-product-list");
const searchInput = document.getElementById("search");
const productForm = document.getElementById("product-form");
const checkoutForm = document.getElementById("checkout-form");

function saveData() {
  localStorage.setItem(productStorageKey, JSON.stringify(products));
  localStorage.setItem(cartStorageKey, JSON.stringify(cart));
  localStorage.setItem(orderStorageKey, JSON.stringify(orders));
}

function formatPrice(price) {
  return `$${Number(price).toFixed(2)}`;
}

function makeButton(text, className, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = text;
  button.addEventListener("click", action);
  return button;
}

function renderProducts() {
  productList.replaceChildren();
  const searchText = searchInput.value.trim().toLowerCase();
  const matchingProducts = products.filter(function (product) {
    return product.name.toLowerCase().includes(searchText)
      || product.description.toLowerCase().includes(searchText);
  });

  document.getElementById("empty-products").hidden = matchingProducts.length > 0;

  matchingProducts.forEach(function (product) {
    const card = document.createElement("article");
    card.className = "product-card";

    const name = document.createElement("h3");
    name.textContent = product.name;

    const description = document.createElement("p");
    description.textContent = product.description;

    const price = document.createElement("strong");
    price.textContent = formatPrice(product.price);

    const stock = document.createElement("p");
    stock.className = "stock";
    stock.textContent = product.stock > 0 ? `${product.stock} in stock` : "Out of stock";

    const addButton = makeButton("Add to cart", "button button-primary", function () {
      addToCart(product.id);
    });
    addButton.disabled = product.stock === 0;

    card.append(name, description, price, stock, addButton);
    productList.append(card);
  });
}

function addToCart(productId) {
  const product = products.find(function (item) {
    return item.id === productId;
  });
  const cartItem = cart.find(function (item) {
    return item.productId === productId;
  });

  if (!product || product.stock <= (cartItem ? cartItem.quantity : 0)) {
    return;
  }

  if (cartItem) {
    cartItem.quantity += 1;
  } else {
    cart.push({ productId: productId, quantity: 1 });
  }

  saveData();
  renderCart();
  renderProducts();
}

function updateCartQuantity(productId, quantity) {
  const product = products.find(function (item) {
    return item.id === productId;
  });
  const cartItem = cart.find(function (item) {
    return item.productId === productId;
  });

  if (!product || !cartItem) {
    return;
  }

  if (quantity <= 0) {
    cart = cart.filter(function (item) {
      return item.productId !== productId;
    });
  } else {
    cartItem.quantity = Math.min(quantity, product.stock);
  }

  saveData();
  renderCart();
  renderProducts();
}

function renderCart() {
  cartList.replaceChildren();
  let total = 0;
  let itemCount = 0;

  cart = cart.filter(function (cartItem) {
    return products.some(function (product) {
      return product.id === cartItem.productId;
    });
  });

  cart.forEach(function (cartItem) {
    const product = products.find(function (item) {
      return item.id === cartItem.productId;
    });
    if (!product) {
      return;
    }

    const row = document.createElement("div");
    row.className = "cart-item";
    const details = document.createElement("div");
    details.className = "cart-item-details";

    const name = document.createElement("p");
    name.textContent = product.name;
    const price = document.createElement("span");
    price.textContent = `${formatPrice(product.price)} each`;
    details.append(name, price);

    const actions = document.createElement("div");
    actions.className = "cart-item-actions";

    const quantity = document.createElement("input");
    quantity.className = "quantity-input";
    quantity.type = "number";
    quantity.min = "0";
    quantity.max = String(product.stock);
    quantity.value = String(cartItem.quantity);
    quantity.setAttribute("aria-label", `Quantity of ${product.name}`);
    quantity.addEventListener("change", function () {
      const newQuantity = Number.parseInt(quantity.value, 10);
      updateCartQuantity(product.id, Number.isNaN(newQuantity) ? 0 : newQuantity);
    });

    const removeButton = makeButton("Remove", "text-button", function () {
      updateCartQuantity(product.id, 0);
    });

    actions.append(quantity, removeButton);
    row.append(details, actions);
    cartList.append(row);

    total += product.price * cartItem.quantity;
    itemCount += cartItem.quantity;
  });

  document.getElementById("cart-total").textContent = formatPrice(total);
  document.getElementById("cart-count").textContent = String(itemCount);
  document.querySelector("#checkout-form button[type='submit']").disabled = cart.length === 0;
  saveData();
}

function renderOrders() {
  orderList.replaceChildren();
  document.getElementById("empty-orders").hidden = orders.length > 0;

  orders.forEach(function (order) {
    const card = document.createElement("article");
    card.className = "order-card";

    const heading = document.createElement("h3");
    heading.textContent = `Order #${order.id}`;
    const customer = document.createElement("p");
    customer.textContent = `Customer: ${order.customer}`;
    const date = document.createElement("p");
    date.textContent = `Placed: ${new Date(order.date).toLocaleString()}`;
    const total = document.createElement("p");
    total.textContent = `Total: ${formatPrice(order.total)}`;

    const items = document.createElement("div");
    items.className = "order-items";
    order.items.forEach(function (item) {
      const line = document.createElement("p");
      line.className = "order-item";
      line.textContent = `${item.name} × ${item.quantity}`;
      items.append(line);
    });

    card.append(heading, customer, date, total, items);
    orderList.append(card);
  });
}

function renderAdminProducts() {
  adminProductList.replaceChildren();

  products.forEach(function (product) {
    const row = document.createElement("div");
    row.className = "admin-product";

    const details = document.createElement("div");
    details.className = "admin-product-details";
    const name = document.createElement("strong");
    name.textContent = product.name;
    const info = document.createElement("span");
    info.textContent = ` · ${formatPrice(product.price)} · ${product.stock} in stock`;
    details.append(name, info);

    const actions = document.createElement("div");
    actions.className = "admin-product-actions";
    actions.append(
      makeButton("Edit", "button button-secondary", function () {
        startEditingProduct(product.id);
      }),
      makeButton("Delete", "button button-secondary", function () {
        deleteProduct(product.id);
      })
    );

    row.append(details, actions);
    adminProductList.append(row);
  });
}

function startEditingProduct(productId) {
  const product = products.find(function (item) {
    return item.id === productId;
  });
  if (!product) {
    return;
  }

  editingProductId = productId;
  productForm.elements.name.value = product.name;
  productForm.elements.price.value = product.price;
  productForm.elements.stock.value = product.stock;
  productForm.elements.description.value = product.description;
  document.getElementById("product-form-title").textContent = "Edit product";
  document.getElementById("save-product").textContent = "Save changes";
  document.getElementById("cancel-edit").hidden = false;
  document.getElementById("product-name").focus();
}

function resetProductForm() {
  editingProductId = null;
  productForm.reset();
  document.getElementById("product-form-title").textContent = "Add a product";
  document.getElementById("save-product").textContent = "Add product";
  document.getElementById("cancel-edit").hidden = true;
}

function deleteProduct(productId) {
  const product = products.find(function (item) {
    return item.id === productId;
  });
  if (!product || !window.confirm(`Delete ${product.name}?`)) {
    return;
  }

  products = products.filter(function (item) {
    return item.id !== productId;
  });
  cart = cart.filter(function (item) {
    return item.productId !== productId;
  });

  if (editingProductId === productId) {
    resetProductForm();
  }

  saveData();
  renderAll();
}

function renderAll() {
  renderProducts();
  renderCart();
  renderOrders();
  renderAdminProducts();
}

searchInput.addEventListener("input", renderProducts);

document.getElementById("cancel-edit").addEventListener("click", resetProductForm);

productForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const name = productForm.elements.name.value.trim();
  const price = Number(productForm.elements.price.value);
  const stock = Number(productForm.elements.stock.value);
  const description = productForm.elements.description.value.trim();

  if (!name || !description || !Number.isFinite(price) || price <= 0
      || !Number.isInteger(stock) || stock < 0) {
    return;
  }

  if (editingProductId === null) {
    products.push({
      id: Date.now(),
      name: name,
      price: price,
      stock: stock,
      description: description
    });
  } else {
    const product = products.find(function (item) {
      return item.id === editingProductId;
    });
    if (product) {
      product.name = name;
      product.price = price;
      product.stock = stock;
      product.description = description;
      const cartItem = cart.find(function (item) {
        return item.productId === product.id;
      });
      if (cartItem && cartItem.quantity > stock) {
        cartItem.quantity = stock;
      }
      cart = cart.filter(function (item) {
        return item.quantity > 0;
      });
    }
  }

  resetProductForm();
  saveData();
  renderAll();
});

checkoutForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const customer = checkoutForm.elements.customerName.value.trim();
  if (!customer || cart.length === 0) {
    return;
  }

  const hasEnoughStock = cart.every(function (cartItem) {
    const product = products.find(function (item) {
      return item.id === cartItem.productId;
    });
    return product && cartItem.quantity > 0 && cartItem.quantity <= product.stock;
  });

  if (!hasEnoughStock) {
    document.getElementById("checkout-message").textContent =
      "Some items are no longer available in that quantity. Please check your cart.";
    renderAll();
    return;
  }

  const orderItems = cart.map(function (cartItem) {
    const product = products.find(function (item) {
      return item.id === cartItem.productId;
    });
    return {
      productId: product.id,
      name: product.name,
      price: product.price,
      quantity: cartItem.quantity
    };
  });
  const total = orderItems.reduce(function (sum, item) {
    return sum + item.price * item.quantity;
  }, 0);

  orderItems.forEach(function (item) {
    const product = products.find(function (entry) {
      return entry.id === item.productId;
    });
    product.stock -= item.quantity;
  });

  orders.unshift({
    id: Date.now(),
    customer: customer,
    date: new Date().toISOString(),
    items: orderItems,
    total: total
  });
  cart = [];
  saveData();
  checkoutForm.reset();
  document.getElementById("checkout-message").textContent = "Order placed! It has been added to your order history.";
  renderAll();
});

renderAll();