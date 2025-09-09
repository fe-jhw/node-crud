const { authMiddleware, optionalAuthMiddleware, jwtAuthMiddleware, guestMiddleware } = require('@/middleware/authMiddleware')
const { createMockRequest, createMockResponse, createMockNext, createMockUser } = require('../../helpers/testUtils')

// UserService 모킹
const mockUserService = {
  getUserById: jest.fn(),
  verifyToken: jest.fn()
}

jest.mock('@/services/userService', () => {
  return jest.fn().mockImplementation(() => mockUserService)
})

// Logger 모킹
jest.mock('@/shared/logger', () => ({
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn()
}))

describe('Auth Middleware', () => {
  let mockReq
  let mockRes
  let mockNext

  beforeEach(() => {
    mockReq = createMockRequest()
    mockRes = createMockResponse()
    mockNext = createMockNext()

    jest.clearAllMocks()
  })

  describe('authMiddleware', () => {
    it('should pass authentication with valid session', async () => {
      const mockUser = createMockUser()
      mockReq.session = { userId: mockUser._id.toString() }
      mockUserService.getUserById.mockResolvedValue(mockUser)

      await authMiddleware(mockReq, mockRes, mockNext)

      expect(mockUserService.getUserById).toHaveBeenCalledWith(mockUser._id.toString())
      expect(mockReq.user).toEqual(mockUser)
      expect(mockNext).toHaveBeenCalled()
    })

    it('should return 401 when no session', async () => {
      mockReq.session = null

      await authMiddleware(mockReq, mockRes, mockNext)

      expect(mockRes.status).toHaveBeenCalledWith(401)
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: { message: '인증이 필요합니다. 로그인해주세요.' }
      })
      expect(mockNext).not.toHaveBeenCalled()
    })

    it('should return 401 when no userId in session', async () => {
      mockReq.session = {}

      await authMiddleware(mockReq, mockRes, mockNext)

      expect(mockRes.status).toHaveBeenCalledWith(401)
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: { message: '인증이 필요합니다. 로그인해주세요.' }
      })
      expect(mockNext).not.toHaveBeenCalled()
    })

    it('should return 401 when user not found', async () => {
      mockReq.session = { userId: '507f1f77bcf86cd799439011' }
      mockUserService.getUserById.mockResolvedValue(null)
      mockReq.session.destroy = jest.fn()

      await authMiddleware(mockReq, mockRes, mockNext)

      expect(mockReq.session.destroy).toHaveBeenCalled()
      expect(mockRes.status).toHaveBeenCalledWith(401)
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: { message: '유효하지 않은 세션입니다. 다시 로그인해주세요.' }
      })
      expect(mockNext).not.toHaveBeenCalled()
    })

    it('should handle service error', async () => {
      mockReq.session = { userId: '507f1f77bcf86cd799439011' }
      mockUserService.getUserById.mockRejectedValue(new Error('Database error'))

      await authMiddleware(mockReq, mockRes, mockNext)

      expect(mockRes.status).toHaveBeenCalledWith(500)
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: { message: '인증 처리 중 오류가 발생했습니다.' }
      })
      expect(mockNext).not.toHaveBeenCalled()
    })
  })

  describe('optionalAuthMiddleware', () => {
    it('should set user when valid session exists', async () => {
      const mockUser = createMockUser()
      mockReq.session = { userId: mockUser._id.toString() }
      mockUserService.getUserById.mockResolvedValue(mockUser)

      await optionalAuthMiddleware(mockReq, mockRes, mockNext)

      expect(mockReq.user).toEqual(mockUser)
      expect(mockNext).toHaveBeenCalled()
    })

    it('should continue without user when no session', async () => {
      mockReq.session = null

      await optionalAuthMiddleware(mockReq, mockRes, mockNext)

      expect(mockReq.user).toBeNull()
      expect(mockNext).toHaveBeenCalled()
    })

    it('should continue without user when user not found', async () => {
      mockReq.session = { userId: '507f1f77bcf86cd799439011' }
      mockUserService.getUserById.mockResolvedValue(null)
      mockReq.session.destroy = jest.fn()

      await optionalAuthMiddleware(mockReq, mockRes, mockNext)

      expect(mockReq.session.destroy).toHaveBeenCalled()
      expect(mockReq.user).toBeNull()
      expect(mockNext).toHaveBeenCalled()
    })

    it('should continue even when service error occurs', async () => {
      mockReq.session = { userId: '507f1f77bcf86cd799439011' }
      mockUserService.getUserById.mockRejectedValue(new Error('Database error'))

      await optionalAuthMiddleware(mockReq, mockRes, mockNext)

      expect(mockNext).toHaveBeenCalled()
    })
  })

  describe('jwtAuthMiddleware', () => {
    it('should authenticate with valid JWT token', async () => {
      const mockUser = createMockUser()
      const mockToken = 'valid.jwt.token'
      const mockDecoded = { userId: mockUser._id.toString() }

      mockReq.headers = { authorization: `Bearer ${mockToken}` }
      mockUserService.verifyToken.mockResolvedValue(mockDecoded)
      mockUserService.getUserById.mockResolvedValue(mockUser)

      await jwtAuthMiddleware(mockReq, mockRes, mockNext)

      expect(mockUserService.verifyToken).toHaveBeenCalledWith(mockToken)
      expect(mockUserService.getUserById).toHaveBeenCalledWith(mockUser._id.toString())
      expect(mockReq.user).toEqual(mockUser)
      expect(mockReq.token).toEqual(mockDecoded)
      expect(mockNext).toHaveBeenCalled()
    })

    it('should return 401 when no authorization header', async () => {
      mockReq.headers = {}

      await jwtAuthMiddleware(mockReq, mockRes, mockNext)

      expect(mockRes.status).toHaveBeenCalledWith(401)
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: { message: '인증 토큰이 필요합니다.' }
      })
      expect(mockNext).not.toHaveBeenCalled()
    })

    it('should return 401 when authorization header does not start with Bearer', async () => {
      mockReq.headers = { authorization: 'Invalid token' }

      await jwtAuthMiddleware(mockReq, mockRes, mockNext)

      expect(mockRes.status).toHaveBeenCalledWith(401)
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: { message: '인증 토큰이 필요합니다.' }
      })
      expect(mockNext).not.toHaveBeenCalled()
    })

    it('should return 401 when user not found', async () => {
      const mockToken = 'valid.jwt.token'
      const mockDecoded = { userId: '507f1f77bcf86cd799439011' }

      mockReq.headers = { authorization: `Bearer ${mockToken}` }
      mockUserService.verifyToken.mockResolvedValue(mockDecoded)
      mockUserService.getUserById.mockResolvedValue(null)

      await jwtAuthMiddleware(mockReq, mockRes, mockNext)

      expect(mockRes.status).toHaveBeenCalledWith(401)
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: { message: '유효하지 않은 토큰입니다.' }
      })
      expect(mockNext).not.toHaveBeenCalled()
    })

    it('should return 401 when token verification fails', async () => {
      const mockToken = 'invalid.jwt.token'

      mockReq.headers = { authorization: `Bearer ${mockToken}` }
      mockUserService.verifyToken.mockRejectedValue(new Error('Invalid token'))

      await jwtAuthMiddleware(mockReq, mockRes, mockNext)

      expect(mockRes.status).toHaveBeenCalledWith(401)
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: { message: '유효하지 않은 토큰입니다.' }
      })
      expect(mockNext).not.toHaveBeenCalled()
    })
  })

  describe('guestMiddleware', () => {
    it('should allow access when no session', () => {
      mockReq.session = null

      guestMiddleware(mockReq, mockRes, mockNext)

      expect(mockNext).toHaveBeenCalled()
    })

    it('should allow access when no userId in session', () => {
      mockReq.session = {}

      guestMiddleware(mockReq, mockRes, mockNext)

      expect(mockNext).toHaveBeenCalled()
    })

    it('should return 400 when user is already logged in', () => {
      mockReq.session = { userId: '507f1f77bcf86cd799439011' }

      guestMiddleware(mockReq, mockRes, mockNext)

      expect(mockRes.status).toHaveBeenCalledWith(400)
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: { message: '이미 로그인되어 있습니다.' }
      })
      expect(mockNext).not.toHaveBeenCalled()
    })
  })
})
