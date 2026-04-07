import request from 'supertest';
import app from '../app';
import * as authService from '../services/auth.service';

jest.mock('../services/auth.service');

describe('Auth Endpoints', () => {
  it('should register a new user successfully', async () => {
    (authService.register as jest.Mock).mockResolvedValue({
      user: { id: 'test', email: 'test@test.com', username: 'testuser' },
      accessToken: 'token',
      refreshToken: 'refresh'
    });

    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'test@test.com',
        password: 'Password123!',
        displayName: 'Test User',
        username: 'testuser'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('accessToken');
  });

  it('should format error on duplicate registration', async () => {
    (authService.register as jest.Mock).mockRejectedValue(new Error('Kullanıcı adı veya e-posta zaten kayıtlı'));

    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'test@test.com',
        password: 'Password123!',
        displayName: 'Test User',
        username: 'testuser'
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
