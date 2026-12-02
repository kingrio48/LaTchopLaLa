import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from './app.js';

describe('API foundation', () => {
  it('exposes a liveness endpoint without requiring MongoDB', async () => {
    const app = createApp({ isDatabaseConnected: () => false });
    const response = await request(app).get('/api/v1/health/live');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('reports readiness as unavailable while MongoDB is disconnected', async () => {
    const app = createApp({ isDatabaseConnected: () => false });
    const response = await request(app).get('/api/v1/health/ready');

    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe('DATABASE_UNAVAILABLE');
  });

  it('returns a consistent not-found error response', async () => {
    const app = createApp({ isDatabaseConnected: () => true });
    const response = await request(app).get('/route-inconnue');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
    expect(response.body.error.message).toBe('Ressource introuvable.');
  });

  it('returns a client error for malformed JSON', async () => {
    const app = createApp({ isDatabaseConnected: () => true });
    const response = await request(app)
      .post('/api/v1/example')
      .set('Content-Type', 'application/json')
      .send('{');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_JSON');
  });
});
