document.addEventListener('DOMContentLoaded', () => {
  // ตรวจสอบว่าอยู่หน้าไหนจาก element ที่มีอยู่ในหน้านั้น
  if (document.getElementById('product-list')) {
    initProductPage();
  }

  if (document.getElementById('orderForm')) {
    initOrderPage();
  }

  if (document.querySelector('#ordersTable tbody')) {
    initAdminPage();
  }
});

/* ==========================================================================
   1. หน้าสินค้า (product.html)
   ========================================================================== */
async function initProductPage() {
  const filterBar = document.getElementById('filter-bar');
  const productList = document.getElementById('product-list');

  const moods = [
    { key: 'all', label: 'ทั้งหมด' },
    { key: 'fresh', label: 'Fresh' },
    { key: 'sweet', label: 'Sweet' },
    { key: 'confident', label: 'Confident' },
    { key: 'romance', label: 'Romance' }
  ];

  // อ่านค่า ?mood=xxx จาก URL parameter
  const urlParams = new URLSearchParams(window.location.search);
  let activeMood = (urlParams.get('mood') || 'all').toLowerCase();
  if (!moods.some(m => m.key === activeMood)) {
    activeMood = 'all';
  }

  let allProducts = [];

  // สร้างปุ่มกรองตาม mood ใน #filter-bar
  function renderFilterButtons() {
    if (!filterBar) return;
    filterBar.innerHTML = moods.map(m => {
      const isActive = m.key === activeMood ? 'active' : '';
      const dotHtml = m.key !== 'all' ? `<span class="mood-dot dot-${m.key}"></span>` : '';
      return `
        <button type="button" class="filter-btn ${isActive}" data-mood="${m.key}">
          ${dotHtml}${m.label}
        </button>
      `;
    }).join('');

    filterBar.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeMood = btn.dataset.mood;
        renderFilterButtons();
        renderProducts();
      });
    });
  }

  // แสดงรายการสินค้าเป็นการ์ดใน #product-list
  function renderProducts() {
    const filtered = activeMood === 'all'
      ? allProducts
      : allProducts.filter(p => p.mood.toLowerCase() === activeMood);

    if (filtered.length === 0) {
      productList.innerHTML = '<p style="text-align:center; grid-column: 1/-1;">ไม่พบสินค้าในหมวดหมู่นี้</p>';
      return;
    }

    productList.innerHTML = filtered.map(product => {
      const displayName = `${product.name} (${product.size})`;
      const orderUrl = `order.html?item=${encodeURIComponent(displayName)}&price=${encodeURIComponent(product.price)}`;

      return `
        <article class="product-card mood-${product.mood.toLowerCase()}">
          <div class="product-image-wrap">
            <img src="${product.image}" alt="${escapeHtml(displayName)}" loading="lazy">
            <span class="product-size-badge">${escapeHtml(product.size)}</span>
          </div>
          <div class="product-body">
            <div class="mood-tag">
              <span class="mood-dot"></span>
              <span>${escapeHtml(product.mood)}</span>
            </div>
            <h3 class="product-title">${escapeHtml(product.name)}</h3>
            <p class="product-desc">${escapeHtml(product.description || '')}</p>
            <div class="product-footer">
              <span class="product-price">฿${Number(product.price).toLocaleString()}</span>
              <a href="${orderUrl}" class="btn btn-sm">สั่งซื้อ</a>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  try {
    const response = await fetch('products.json');
    if (!response.ok) throw new Error('ไม่สามารถโหลดไฟล์ products.json ได้');
    allProducts = await response.json();

    renderFilterButtons();
    renderProducts();
  } catch (error) {
    console.error('Error loading products:', error);
    productList.innerHTML = '<p style="text-align:center; grid-column: 1/-1;">เกิดข้อผิดพลาดในการโหลดรายการสินค้า</p>';
  }
}

/* ==========================================================================
   2. หน้าสั่งซื้อ (order.html)
   ========================================================================== */
function initOrderPage() {
  const orderForm = document.getElementById('orderForm');
  const itemsInput = document.getElementById('items');
  const totalInput = document.getElementById('total');

  // อ่านค่า item และ price จาก URL parameter แล้วเติมลงฟอร์มอัตโนมัติทันที
  const urlParams = new URLSearchParams(window.location.search);
  const itemParam = urlParams.get('item');
  const priceParam = urlParams.get('price');

  if (itemParam !== null && itemsInput) {
    itemsInput.value = itemParam;
  }

  if (priceParam !== null && totalInput) {
    totalInput.value = priceParam;
  }

  // จัดการการส่งฟอร์มสั่งซื้อไปยัง Google Apps Script
  orderForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const submitBtn = orderForm.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'กำลังส่งคำสั่งซื้อ...';
    }

    const payload = {
      customerName: document.getElementById('customerName').value.trim(),
      contact: document.getElementById('contact').value.trim(),
      items: document.getElementById('items').value.trim(),
      total: document.getElementById('total').value.trim(),
      note: document.getElementById('note').value.trim()
    };

    fetch('https://script.google.com/macros/s/AKfycbwObqKZNmlQZoh5xxVaBQiUwJ5FZrlLZcVWmz45sBE3QzcdjZq5irWQ0vVxd3eMJv6bWg/exec', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
    .then(() => { window.location.href = 'thankyou.html'; })
    .catch(error => {
      console.error(error);
      alert('เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง');
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'ยืนยันสั่งซื้อ';
      }
    });
  });
}

/* ==========================================================================
   3. หน้าแอดมิน (admin.html)
   ========================================================================== */
async function initAdminPage() {
  const tbody = document.querySelector('#ordersTable tbody');
  const csvUrl = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vReUSzXtWZfcioUtLyYDQMVQklGYWkVcmGmchLfkIuD8MXWhx4ZT2RQi81a09vxQP50_reQHb5b96fV/pub?gid=0&single=true&output=csv';

  tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">กำลังโหลดข้อมูลคำสั่งซื้อ...</td></tr>';

  try {
    // เพิ่ม cache-busting parameter เล็กน้อยเพื่อให้ดึงข้อมูลล่าสุดเสมอ
    const response = await fetch(`${csvUrl}&_t=${Date.now()}`);
    if (!response.ok) throw new Error('ไม่สามารถดึงข้อมูล CSV ได้');

    const csvText = await response.text();
    const rows = parseCSV(csvText);

    // ตัดแถวหัวตาราง (index 0) ออก และเรียงจากรายการล่าสุดขึ้นก่อน
    const dataRows = rows.slice(1).filter(row => row.some(cell => cell.trim() !== ''));
    dataRows.reverse();

    if (dataRows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">ยังไม่มีรายการสั่งซื้อ</td></tr>';
      return;
    }

    tbody.innerHTML = dataRows.map(row => {
      const [timestamp = '', customerName = '', contact = '', items = '', total = '', note = ''] = row;
      return `
        <tr>
          <td>${escapeHtml(timestamp)}</td>
          <td>${escapeHtml(customerName)}</td>
          <td>${escapeHtml(contact)}</td>
          <td>${escapeHtml(items)}</td>
          <td>${escapeHtml(total)}</td>
          <td>${escapeHtml(note || '-')}</td>
        </tr>
      `;
    }).join('');
  } catch (error) {
    console.error('Error loading admin orders:', error);
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">เกิดข้อผิดพลาดในการโหลดข้อมูลคำสั่งซื้อ</td></tr>';
  }
}

/* ==========================================================================
   Helper Functions (CSV Parser & HTML Escaper)
   ========================================================================== */
function parseCSV(text) {
  const rows = [];
  let currentRow = [];
  let currentCell = '';
  let insideQuotes = false;

  // รองรับทั้งขึ้นบรรทัดใหม่แบบ \r\n และ \n
  const normalizedText = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < normalizedText.length; i++) {
    const char = normalizedText[i];
    const nextChar = normalizedText[i + 1];

    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        // กรณีเครื่องหมายคำพูดซ้อนกัน ("") ภายในฟิลด์
        currentCell += '"';
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (char === ',' && !insideQuotes) {
      currentRow.push(currentCell);
      currentCell = '';
    } else if (char === '\n' && !insideQuotes) {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += char;
    }
  }

  // เก็บเซลล์และแถวสุดท้ายหากไฟล์ไม่ได้ลงท้ายด้วย \n
  if (currentCell !== '' || currentRow.length > 0) {
    currentRow.push(currentCell);
    rows.push(currentRow);
  }

  return rows;
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}