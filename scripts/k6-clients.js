import http from 'k6/http';
import { check, sleep } from 'k6';

const baseUrl = __ENV.BASE_URL || 'http://127.0.0.1:3340';
const token = __ENV.ATLAS_PERF_TOKEN;

if (!token) {
  throw new Error('Define ATLAS_PERF_TOKEN con un token de laboratorio efímero.');
}

export const options = {
  stages: [
    { duration: __ENV.RAMP_UP || '30s', target: Number(__ENV.VUS || 50) },
    { duration: __ENV.DURATION || '60s', target: Number(__ENV.VUS || 50) },
    { duration: __ENV.RAMP_UP || '30s', target: 0 }
  ],
  thresholds: {
    checks: ['rate>0.99'],
    http_req_duration: ['p(95)<300'],
    http_req_failed: ['rate<0.01']
  }
};

export default function () {
  const response = http.get(`${baseUrl}/api/clients?limit=50&page=1`, {
    headers: { Authorization: `Bearer ${token}` }
  });

  check(response, {
    'client listing responds 200': (result) => result.status === 200
  });
  sleep(1);
}
