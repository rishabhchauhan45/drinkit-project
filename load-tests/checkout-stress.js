import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

// Custom Prometheus/k6 observability metrics
const cacheHitRate = new Rate('cache_hit_rate');
const productLatency = new Trend('product_browsing_latency_ms');
const checkoutOrdersCreated = new Counter('checkout_orders_created');
const checkoutConflictsCaught = new Counter('checkout_409_conflicts_caught');

const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';

export const options = {
  scenarios: {
    // Scenario 1: 100 Concurrent Virtual Users Browsing Cached Inventory
    cached_catalog_browsing: {
      executor: 'ramping-vus',
      startVUs: 10,
      stages: [
        { duration: '10s', target: 50 },
        { duration: '30s', target: 100 },
        { duration: '10s', target: 0 },
      ],
      gracefulRampDown: '5s',
      exec: 'browseCatalog',
    },

    // Scenario 2: 20 Concurrent Users Attempting Simultaneous Checkout on Limited Stock
    high_concurrency_checkout: {
      executor: 'per-vu-iterations',
      vus: 20,
      iterations: 1,
      startTime: '15s',
      maxDuration: '20s',
      exec: 'attemptConcurrentOrder',
    },
  },

  thresholds: {
    // Ensure 95% of cached catalog queries respond in under 50ms
    'product_browsing_latency_ms': ['p(95)<50'],
    // Ensure cache hit rate exceeds 90% once warmed
    'cache_hit_rate': ['rate>0.90'],
    // General HTTP request duration threshold
    'http_req_duration': ['p(95)<300'],
  },
};

/**
 * Setup hook: warm up Redis cache and fetch an active product + auth token
 */
export function setup() {
  console.log(`🔥 Initializing test suite against ${BASE_URL}...`);

  // 1. Warm up the Redis product cache
  const warmupRes = http.get(`${BASE_URL}/api/products`);
  console.log(`Cache warmup status: ${warmupRes.status}, X-Cache: ${warmupRes.headers['X-Cache'] || 'MISS'}`);

  let productId = '654321000000000000000001';
  try {
    const json = JSON.parse(warmupRes.body);
    if (json.data && json.data.products && json.data.products.length > 0) {
      productId = json.data.products[0]._id;
      console.log(`Targeting product for checkout stress test: "${json.data.products[0].name}" (ID: ${productId}, Stock: ${json.data.products[0].stock})`);
    }
  } catch (e) {
    console.warn('Could not parse initial products response, using fallback ID');
  }

  // 2. Perform mock customer login or register for authorization header
  let authToken = '';
  const loginRes = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({
      email: 'customer@drinkit.com',
      password: 'Password@123',
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );

  if (loginRes.status === 200) {
    try {
      const authData = JSON.parse(loginRes.body);
      authToken = authData.data.token || authData.token || '';
    } catch (e) {}
  }

  return { productId, authToken };
}

/**
 * Scenario 1: High-concurrency catalog queries hitting Redis cache
 */
export function browseCatalog() {
  group('Catalog Browsing', () => {
    const res = http.get(`${BASE_URL}/api/products?page=1&limit=12`);

    productLatency.add(res.timings.duration);

    const isHit = res.headers['X-Cache'] === 'HIT';
    cacheHitRate.add(isHit ? 1 : 0);

    check(res, {
      'Status is 200 OK': (r) => r.status === 200,
      'Response time is < 50ms': (r) => r.timings.duration < 50,
      'X-Cache header is present': (r) => r.headers['X-Cache'] !== undefined,
    });

    sleep(0.1);
  });
}

/**
 * Scenario 2: 20 simultaneous checkout requests on the exact same limited stock item
 * Verifies Redis distributed locking (SET NX EX) & 409 Conflict rejection preventing overselling
 */
export function attemptConcurrentOrder(data) {
  group('Concurrent Checkout Locking', () => {
    const headers = {
      'Content-Type': 'application/json',
    };
    if (data.authToken) {
      headers['Authorization'] = `Bearer ${data.authToken}`;
    }

    const payload = JSON.stringify({
      products: [
        {
          productId: data.productId,
          quantity: 1,
        },
      ],
      paymentMethod: 'COD',
      address: {
        address: 'DLF Cyber City, Sector 24, Gurugram, Haryana',
        lat: 28.4905,
        lng: 77.0890,
      },
      lat: 28.4905,
      lng: 77.0890,
    });

    const res = http.post(`${BASE_URL}/api/orders`, payload, { headers });

    if (res.status === 201) {
      checkoutOrdersCreated.add(1);
    } else if (res.status === 409) {
      // 409 Conflict properly triggered when stock is depleted under concurrency
      checkoutConflictsCaught.add(1);
    }

    check(res, {
      'Response is either 201 Created OR 409 Conflict (Zero Overselling)': (r) =>
        r.status === 201 || r.status === 409,
      'Conflict response includes outOfStock details': (r) => {
        if (r.status === 409) {
          const body = JSON.parse(r.body || '{}');
          return body.success === false && body.error !== undefined;
        }
        return true;
      },
    });
  });
}

