// Static product list (IDs are example UUIDs — replace with real product IDs if available)
const PRODUCTS = [
  { id: '019e7f1b-4aad-7bc4-813b-cfd8fab45a19', name: 'Áo thun Cotton', price: 199000 },
  { id: '019e7f1b-981e-75c1-859b-00a049503955', name: 'Quần jean xanh', price: 399000 },
  { id: '019e7f1b-df95-7a04-8763-7dc4f344bdc4', name: 'Giày thể thao', price: 799000 }
]

// Provided access token (use exactly as given)
const ACCESS_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjAxOWU3ZTcxLTNmOTgtNzM2Zi05N2ZmLWJlNGE1MGQ0ZjRjYiIsImVtYWlsIjoiYWJjQGdtYWlsLmNvbSIsImlhdCI6MTc4MDMyNTkyOCwiZXhwIjoxNzgwNDEyMzI4fQ.HyRJv0sdfYQ3qoFtyHUiJ-uys5Oxe0zpXsM0t3aHXE4'

function el(id){ return document.getElementById(id) }

function renderProducts(){
  const container = el('products')
  container.innerHTML = ''
  for (const p of PRODUCTS){
    const card = document.createElement('div')
    card.className = 'product'
    card.innerHTML = `
      <h3>${p.name}</h3>
      <div class="meta">Giá: ${p.price.toLocaleString()} VND</div>
      <label>Số lượng: <input type="number" min="0" value="0" data-product-id="${p.id}"></label>
    `
    container.appendChild(card)
  }
}

async function createCheckoutSession(){
  const inputs = Array.from(document.querySelectorAll('#products input[type=number]'))
  const items = inputs.map(i => ({ productId: i.dataset.productId, quantity: Number(i.value) }))
    .filter(it => it.quantity > 0)

  const resultEl = el('result')
  if (!items.length){ resultEl.textContent = 'Vui lòng chọn ít nhất 1 sản phẩm.'; return }

  resultEl.textContent = 'Đang tạo checkout session...'
  el('createSession').disabled = true

  const PAY_URL = 'http://localhost:8080'

  try {
    console.log(ACCESS_TOKEN)
    const resp = await fetch(`${PAY_URL}/api/orders/checkout-session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${ACCESS_TOKEN}`
      },
      body: JSON.stringify(items)
    })

    const data = await resp.json()
    if (!resp.ok) {
      resultEl.textContent = `Lỗi: ${data?.message || resp.statusText}`
    } else {
      resultEl.textContent = `Thành công: ${data?.message || 'Checkout session created.'}`
      console.log(resultEl)
      // Điều hướng sang trang thanh toán với session ID và số tiền
      setTimeout(() => {
        const params = new URLSearchParams({
          sessionId: data.checkoutSessionId,
          totalAmount: data.totalAmount,
          clientSecret: data.clientSecret
        })
        window.location.href = `../checkoutPage/index.html?${params.toString()}`
      }, 1000)
    }
  } catch (err) {
    resultEl.textContent = `Lỗi kết nối: ${err.message || err}`
  } finally {
    el('createSession').disabled = false
  }
}

window.addEventListener('DOMContentLoaded', () => {
  renderProducts()
  el('createSession').addEventListener('click', createCheckoutSession)
})