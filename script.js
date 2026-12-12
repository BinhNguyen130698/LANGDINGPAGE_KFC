const FALLBACK_CATEGORIES_CSV = `category_id,category_name,description,display_order
CAT01,Gà rán,Các món gà rán giòn cay và truyền thống chuẩn vị KFC,1
CAT02,Burger & Cơm,Burger gà giòn và cơm gà nóng hổi tiện lợi,2
CAT03,Món ăn kèm,Khoai tây chiên và các món ăn nhẹ đi kèm,3
CAT04,Thức uống,Nước ngọt có gas và đồ uống giải nhiệt,4
CAT05,Combo tiết kiệm,Phần ăn kết hợp tiết kiệm cho cá nhân và nhóm,5`;

const FALLBACK_PRODUCTS_CSV = `id,name,category_id,category_name,price,unit,description,image,is_featured,in_stock
KFC01,Gà rán truyền thống (1 miếng),CAT01,Gà rán,40000,VND,Gà rán tẩm 11 loại gia vị bí truyền giòn thơm hấp dẫn.,images/ga-ran.svg,true,true
KFC02,Gà rán giòn cay (1 miếng),CAT01,Gà rán,42000,VND,Gà rán phủ lớp bột giòn cay đậm đà chuẩn vị KFC.,images/ga-ran.svg,false,true
KFC03,Gà rán (3 miếng),CAT01,Gà rán,115000,VND,Phần 3 miếng gà rán vàng rụm tùy chọn truyền thống hoặc giòn cay.,images/ga-ran.svg,false,true
KFC04,Cánh gà giòn cay (3 miếng),CAT01,Gà rán,69000,VND,Cánh gà chiên giòn cay nóng hổi thơm ngon khó cưỡng.,images/ga-ran.svg,false,true
KFC05,Burger Zinger,CAT02,Burger & Cơm,55000,VND,Phi lê gà giòn cay kèm xà lách tươi và sốt mayonnaise.,images/ga-ran.svg,false,true
KFC06,Burger Tôm,CAT02,Burger & Cơm,49000,VND,Nhân tôm chiên giòn rụm kết hợp sốt tartar béo nhẹ.,images/ga-ran.svg,false,true
KFC07,Cơm gà rán,CAT02,Burger & Cơm,52000,VND,Cơm trắng dẻo ăn kèm 1 miếng gà rán và xà lách tươi.,images/ga-ran.svg,false,true
KFC08,Khoai tây chiên (vừa),CAT03,Món ăn kèm,20000,VND,Khoai tây cắt sợi chiên vàng giòn rụm vừa miệng.,images/khoai-tay-chien.svg,true,true
KFC09,Khoai tây chiên (lớn),CAT03,Món ăn kèm,32000,VND,Phần khoai tây chiên cỡ lớn giòn tan phù hợp chia sẻ.,images/khoai-tay-chien.svg,false,true
KFC10,Khoai tây nghiền (vừa),CAT03,Món ăn kèm,18000,VND,Khoai tây nghiền mịn béo ngậy phủ sốt gravy đậm đà.,images/khoai-tay-chien.svg,false,true
KFC11,Bắp cải trộn (vừa),CAT03,Món ăn kèm,18000,VND,Salad bắp cải và cà rốt giòn mát giúp cân bằng vị giác.,images/khoai-tay-chien.svg,false,true
KFC12,Pepsi (ly vừa),CAT04,Thức uống,10000,VND/ly,Nước ngọt có gas mát lạnh sảng khoái giải nhiệt tức thì.,images/pepsi.svg,true,true
KFC13,Pepsi không calo (ly vừa),CAT04,Thức uống,12000,VND/ly,Hương vị Pepsi sảng khoái không đường ít calo.,images/pepsi.svg,false,true
KFC14,Trà đào hạt chia,CAT04,Thức uống,25000,VND/ly,Trà đào thanh mát kết hợp hạt chia bổ dưỡng.,images/pepsi.svg,false,true
KFC15,Combo Gà Rán Tiết Kiệm,CAT05,Combo tiết kiệm,65000,VND,Gồm 1 gà rán + 1 khoai tây chiên vừa + 1 Pepsi mát lạnh.,images/ga-ran.svg,false,true`;

function parseCSV(csvText) {
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim());

  return lines.slice(1).map((line) => {
    const values = line.split(',').map((v) => v.trim());
    const row = {};
    headers.forEach((header, idx) => {
      row[header] = values[idx] ?? '';
    });
    return row;
  });
}

async function loadCSV(path, fallbackText) {
  try {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return parseCSV(await response.text());
  } catch {
    return parseCSV(fallbackText);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const cart = {};
  const cartCountEl = document.getElementById('cartCount');
  const cartItemsEl = document.getElementById('cartItems');
  const cartTotalEl = document.getElementById('cartTotal');
  const orderMessageEl = document.getElementById('orderMessage');
  const confirmOrderBtn = document.getElementById('confirmOrderBtn');
  const toastEl = document.getElementById('cartToast');
  const toastBodyEl = document.getElementById('cartToastBody');
  const menuGridEl = document.getElementById('menuGrid');
  const categoryFiltersEl = document.getElementById('categoryFilters');
  const toastInstance = toastEl ? new bootstrap.Toast(toastEl, { delay: 2200 }) : null;

  function formatVnd(amount, unit = 'VND') {
    return `${Number(amount).toLocaleString('vi-VN')} ${unit}`;
  }

  function updateCartUI() {
    const entries = Object.entries(cart);
    let totalQty = 0;
    let totalAmount = 0;

    if (entries.length === 0) {
      cartItemsEl.innerHTML = '<p class="text-muted mb-0">Chưa có món nào trong giỏ hàng.</p>';
      confirmOrderBtn.disabled = true;
    } else {
      cartItemsEl.innerHTML = entries
        .map(([name, item]) => {
          totalQty += item.qty;
          totalAmount += item.price * item.qty;
          return `
            <div class="d-flex justify-content-between align-items-center py-2 border-bottom">
              <div>
                <div class="fw-bold">${name}</div>
                <small class="text-muted">${formatVnd(item.price)} x ${item.qty}</small>
              </div>
              <div class="d-flex align-items-center gap-2">
                <span class="fw-bold text-danger">${formatVnd(item.price * item.qty)}</span>
                <button type="button" class="btn btn-sm btn-outline-secondary remove-item-btn" data-name="${name}" aria-label="Xóa ${name}">
                  &times;
                </button>
              </div>
            </div>
          `;
        })
        .join('');
      confirmOrderBtn.disabled = false;
    }

    cartCountEl.textContent = totalQty;
    cartTotalEl.textContent = formatVnd(totalAmount);
  }

  function renderProducts(products, categoryId = 'ALL') {
    const filtered = categoryId === 'ALL'
      ? products
      : products.filter((p) => p.category_id === categoryId);

    menuGridEl.innerHTML = filtered
      .map((product) => {
        const badge = product.is_featured === 'true'
          ? '<span class="badge bg-danger position-absolute top-0 end-0 m-3">Nổi bật</span>'
          : '';
        return `
          <div class="col-md-6 col-lg-4">
            <div class="card product-card position-relative">
              ${badge}
              <div class="product-img-wrap">
                <img src="${product.image}" alt="${product.name}" loading="lazy" />
              </div>
              <div class="card-body p-4 d-flex flex-column">
                <span class="text-uppercase small fw-semibold text-danger mb-1">${product.category_name}</span>
                <h3 class="h5 fw-bold mb-2">${product.name}</h3>
                <p class="text-muted small mb-3">${product.description}</p>
                <div class="mt-auto d-flex justify-content-between align-items-center">
                  <span class="product-price">${formatVnd(product.price, product.unit)}</span>
                  <button
                    type="button"
                    class="btn btn-kfc-outline btn-sm px-3 py-2 add-to-cart-btn"
                    data-name="${product.name}"
                    data-price="${product.price}"
                  >
                    + Chọn món
                  </button>
                </div>
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderCategoryFilters(categories, products) {
    const allBtn = `
      <button type="button" class="btn btn-kfc btn-sm px-3 py-2 category-btn active" data-category="ALL">
        Tất cả (${products.length})
      </button>
    `;

    const catBtns = categories
      .sort((a, b) => Number(a.display_order) - Number(b.display_order))
      .map((cat) => {
        const count = products.filter((p) => p.category_id === cat.category_id).length;
        return `
          <button type="button" class="btn btn-kfc-outline btn-sm px-3 py-2 category-btn" data-category="${cat.category_id}">
            ${cat.category_name} (${count})
          </button>
        `;
      })
      .join('');

    categoryFiltersEl.innerHTML = allBtn + catBtns;
  }

  const [categories, products] = await Promise.all([
    loadCSV('data/categories.csv', FALLBACK_CATEGORIES_CSV),
    loadCSV('data/products.csv', FALLBACK_PRODUCTS_CSV),
  ]);

  renderCategoryFilters(categories, products);
  renderProducts(products, 'ALL');

  categoryFiltersEl.addEventListener('click', (event) => {
    const btn = event.target.closest('.category-btn');
    if (!btn) return;

    categoryFiltersEl.querySelectorAll('.category-btn').forEach((b) => {
      b.classList.remove('btn-kfc', 'active');
      b.classList.add('btn-kfc-outline');
    });
    btn.classList.remove('btn-kfc-outline');
    btn.classList.add('btn-kfc', 'active');

    renderProducts(products, btn.dataset.category);
  });

  menuGridEl.addEventListener('click', (event) => {
    const btn = event.target.closest('.add-to-cart-btn');
    if (!btn) return;

    const name = btn.dataset.name;
    const price = Number(btn.dataset.price);

    if (!cart[name]) {
      cart[name] = { price, qty: 0 };
    }
    cart[name].qty += 1;

    if (orderMessageEl) {
      orderMessageEl.classList.add('d-none');
    }

    updateCartUI();

    if (toastInstance && toastBodyEl) {
      toastBodyEl.textContent = `Đã thêm "${name}" vào giỏ hàng!`;
      toastInstance.show();
    }
  });

  cartItemsEl.addEventListener('click', (event) => {
    const removeBtn = event.target.closest('.remove-item-btn');
    if (!removeBtn) return;

    const name = removeBtn.dataset.name;
    delete cart[name];
    updateCartUI();
  });

  confirmOrderBtn.addEventListener('click', () => {
    Object.keys(cart).forEach((key) => delete cart[key]);
    updateCartUI();
    orderMessageEl.classList.remove('d-none');
  });

  // Highlight active nav link on scroll
  const sections = document.querySelectorAll('section[id], footer[id]');
  const navLinks = document.querySelectorAll('.kfc-navbar .nav-link');

  window.addEventListener('scroll', () => {
    let currentId = 'home';
    sections.forEach((sec) => {
      const top = sec.offsetTop - 120;
      if (window.scrollY >= top) {
        currentId = sec.id;
      }
    });

    navLinks.forEach((link) => {
      link.classList.toggle('active', link.getAttribute('href') === `#${currentId}`);
    });
  });
});
