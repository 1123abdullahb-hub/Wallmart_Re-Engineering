const baseUrl = process.env.API_URL || 'http://localhost:5000';

async function api(path, options = {}) {
  const response = await fetch(baseUrl + path, options);
  const body = await response.json();
  if (!response.ok) throw new Error(`${response.status}: ${body.error || 'Request failed'}`);
  return body;
}

async function main() {
  await api('/api/health');

  const email = `smoke-${Date.now()}@example.com`;
  const auth = await api('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Smoke Test', email, password: 'secret123' })
  });
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${auth.token}`
  };
  const catalog = await api('/api/products?limit=1');
  const productId = catalog.items[0].id;

  await api('/api/cart/items', {
    method: 'POST',
    headers,
    body: JSON.stringify({ productId, quantity: 2 })
  });
  const idempotencyKey = `smoke-${Date.now()}`;
  const order = await api('/api/checkout/submit', {
    method: 'POST',
    headers: { ...headers, 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ address: 'Test address', fulfillment: 'Pickup', paymentMethod: 'test-card' })
  });
  const duplicate = await api('/api/checkout/submit', {
    method: 'POST',
    headers: { ...headers, 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ address: 'Test address', fulfillment: 'Pickup', paymentMethod: 'test-card' })
  });

  if (order.status !== 'Confirmed') throw new Error('Order was not confirmed');
  if (!order.id) throw new Error('Order ID missing');
  if (!duplicate.id) throw new Error('Duplicate check failed');
  console.log(`Smoke test passed: ${order.id}`);
}

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
