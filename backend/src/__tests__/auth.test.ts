import request from 'supertest'
import app from '../app'
import { authService } from '../services/auth.service'

jest.mock('../services/auth.service', () => ({
  authService: {
    register: jest.fn(),
    login: jest.fn(),
    refreshToken: jest.fn(),
    logout: jest.fn(),
    verifyEmail: jest.fn(),
    forgotPassword: jest.fn(),
    resetPassword: jest.fn(),
    resendVerificationEmail: jest.fn(),
  },
  AppError: class AppError extends Error {
    constructor(message: string, public statusCode: number) {
      super(message)
      this.name = 'AppError'
    }
  },
}))

describe('Auth Endpoints', () => {
  it('should register a new user successfully', async () => {
    ;(authService.register as jest.Mock).mockResolvedValue({
      user: { id: 'test', email: 'test@test.com', username: 'testuser' },
      accessToken: 'token',
      refreshToken: 'refresh',
    })

    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'test@test.com',
        password: 'Password123!',
        displayName: 'Test User',
        username: 'testuser',
      })

    expect(res.status).toBe(201)
    expect(res.body.success).toBe(true)
    expect(res.body.data).toHaveProperty('accessToken')
  })

  it('should return 409 on duplicate registration', async () => {
    const { AppError } = jest.requireActual('../services/auth.service') as {
      AppError: new (msg: string, code: number) => Error & { statusCode: number }
    }
    ;(authService.register as jest.Mock).mockRejectedValue(new AppError('E-posta zaten kullanımda', 409))

    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'test@test.com',
        password: 'Password123!',
        displayName: 'Test User',
        username: 'testuser',
      })

    expect(res.status).toBe(409)
    expect(res.body.success).toBe(false)
  })
})
