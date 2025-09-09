const { requireAdmin, requireUserOrAdmin, requireOwnerOrAdmin, requireRoles, createRoleBasedMiddleware } = require('@/middleware/roleMiddleware')
const { createMockRequest, createMockResponse, createMockNext, createMockUser } = require('../../helpers/testUtils')

// Logger 모킹
jest.mock('@/shared/logger', () => ({
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn()
}))

describe('Role Middleware', () => {
  let mockReq
  let mockRes
  let mockNext

  beforeEach(() => {
    mockReq = createMockRequest()
    mockRes = createMockResponse()
    mockNext = createMockNext()

    jest.clearAllMocks()
  })

  describe('requireAdmin', () => {
    it('should allow admin user', () => {
      const adminUser = createMockUser({ role: 'admin' })
      mockReq.user = adminUser

      requireAdmin(mockReq, mockRes, mockNext)

      expect(mockNext).toHaveBeenCalled()
    })

    it('should deny non-admin user', () => {
      const regularUser = createMockUser({ role: 'user' })
      mockReq.user = regularUser

      requireAdmin(mockReq, mockRes, mockNext)

      expect(mockRes.status).toHaveBeenCalledWith(403)
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: { message: '관리자 권한이 필요합니다.' }
      })
      expect(mockNext).not.toHaveBeenCalled()
    })

    it('should deny when no user', () => {
      mockReq.user = null

      requireAdmin(mockReq, mockRes, mockNext)

      expect(mockRes.status).toHaveBeenCalledWith(401)
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: { message: '인증이 필요합니다.' }
      })
      expect(mockNext).not.toHaveBeenCalled()
    })
  })

  describe('requireUserOrAdmin', () => {
    it('should allow admin user', () => {
      const adminUser = createMockUser({ role: 'admin' })
      mockReq.user = adminUser

      requireUserOrAdmin(mockReq, mockRes, mockNext)

      expect(mockNext).toHaveBeenCalled()
    })

    it('should allow regular user', () => {
      const regularUser = createMockUser({ role: 'user' })
      mockReq.user = regularUser

      requireUserOrAdmin(mockReq, mockRes, mockNext)

      expect(mockNext).toHaveBeenCalled()
    })

    it('should deny invalid role', () => {
      const invalidUser = createMockUser({ role: 'guest' })
      mockReq.user = invalidUser

      requireUserOrAdmin(mockReq, mockRes, mockNext)

      expect(mockRes.status).toHaveBeenCalledWith(403)
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: { message: '유효하지 않은 사용자 역할입니다.' }
      })
      expect(mockNext).not.toHaveBeenCalled()
    })

    it('should deny when no user', () => {
      mockReq.user = null

      requireUserOrAdmin(mockReq, mockRes, mockNext)

      expect(mockRes.status).toHaveBeenCalledWith(401)
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: { message: '인증이 필요합니다.' }
      })
      expect(mockNext).not.toHaveBeenCalled()
    })
  })

  describe('requireOwnerOrAdmin', () => {
    it('should allow admin user', () => {
      const adminUser = createMockUser({ role: 'admin' })
      mockReq.user = adminUser
      mockReq.params = { userId: '507f1f77bcf86cd799439011' }

      const middleware = requireOwnerOrAdmin()
      middleware(mockReq, mockRes, mockNext)

      expect(mockNext).toHaveBeenCalled()
    })

    it('should allow resource owner', () => {
      const userId = '507f1f77bcf86cd799439011'
      const ownerUser = createMockUser({ _id: userId, role: 'user' })
      mockReq.user = ownerUser
      mockReq.params = { userId }

      const middleware = requireOwnerOrAdmin()
      middleware(mockReq, mockRes, mockNext)

      expect(mockNext).toHaveBeenCalled()
    })

    it('should deny non-owner user', () => {
      const userId = '507f1f77bcf86cd799439011'
      const otherUser = createMockUser({ _id: '507f1f77bcf86cd799439012', role: 'user' })
      mockReq.user = otherUser
      mockReq.params = { userId }

      const middleware = requireOwnerOrAdmin()
      middleware(mockReq, mockRes, mockNext)

      expect(mockRes.status).toHaveBeenCalledWith(403)
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: { message: '해당 리소스에 대한 권한이 없습니다.' }
      })
      expect(mockNext).not.toHaveBeenCalled()
    })

    it('should check resource ID in body when not in params', () => {
      const userId = '507f1f77bcf86cd799439011'
      const ownerUser = createMockUser({ _id: userId, role: 'user' })
      mockReq.user = ownerUser
      mockReq.body = { userId }

      const middleware = requireOwnerOrAdmin()
      middleware(mockReq, mockRes, mockNext)

      expect(mockNext).toHaveBeenCalled()
    })

    it('should return 400 when no resource user ID', () => {
      const regularUser = createMockUser({ role: 'user' })
      mockReq.user = regularUser
      mockReq.params = {}
      mockReq.body = {}

      const middleware = requireOwnerOrAdmin()
      middleware(mockReq, mockRes, mockNext)

      expect(mockRes.status).toHaveBeenCalledWith(400)
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: { message: '리소스 사용자 ID가 필요합니다.' }
      })
      expect(mockNext).not.toHaveBeenCalled()
    })

    it('should use custom parameter name', () => {
      const userId = '507f1f77bcf86cd799439011'
      const ownerUser = createMockUser({ _id: userId, role: 'user' })
      mockReq.user = ownerUser
      mockReq.params = { ownerId: userId }

      const middleware = requireOwnerOrAdmin('ownerId')
      middleware(mockReq, mockRes, mockNext)

      expect(mockNext).toHaveBeenCalled()
    })
  })

  describe('requireRoles', () => {
    it('should allow user with allowed role', () => {
      const user = createMockUser({ role: 'user' })
      mockReq.user = user

      const middleware = requireRoles(['user', 'admin'])
      middleware(mockReq, mockRes, mockNext)

      expect(mockNext).toHaveBeenCalled()
    })

    it('should deny user with disallowed role', () => {
      const user = createMockUser({ role: 'guest' })
      mockReq.user = user

      const middleware = requireRoles(['user', 'admin'])
      middleware(mockReq, mockRes, mockNext)

      expect(mockRes.status).toHaveBeenCalledWith(403)
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: { message: '다음 역할이 필요합니다: user, admin' }
      })
      expect(mockNext).not.toHaveBeenCalled()
    })

    it('should deny when no user', () => {
      mockReq.user = null

      const middleware = requireRoles(['user'])
      middleware(mockReq, mockRes, mockNext)

      expect(mockRes.status).toHaveBeenCalledWith(401)
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: { message: '인증이 필요합니다.' }
      })
      expect(mockNext).not.toHaveBeenCalled()
    })
  })

  describe('createRoleBasedMiddleware', () => {
    const roleConfig = {
      admin: { canAccess: ['*'] },
      user: { canAccess: ['/api/users/me', '/api/products*'] },
      guest: { canAccess: ['/api/auth/login', '/api/auth/register'] }
    }

    it('should allow admin to access any path', () => {
      const adminUser = createMockUser({ role: 'admin' })
      mockReq.user = adminUser
      mockReq.path = '/api/admin/users'

      const middleware = createRoleBasedMiddleware(roleConfig)
      middleware(mockReq, mockRes, mockNext)

      expect(mockNext).toHaveBeenCalled()
    })

    it('should allow user to access allowed paths', () => {
      const user = createMockUser({ role: 'user' })
      mockReq.user = user
      mockReq.path = '/api/users/me'

      const middleware = createRoleBasedMiddleware(roleConfig)
      middleware(mockReq, mockRes, mockNext)

      expect(mockNext).toHaveBeenCalled()
    })

    it('should allow user to access paths with wildcard', () => {
      const user = createMockUser({ role: 'user' })
      mockReq.user = user
      mockReq.path = '/api/products/123'

      const middleware = createRoleBasedMiddleware(roleConfig)
      middleware(mockReq, mockRes, mockNext)

      expect(mockNext).toHaveBeenCalled()
    })

    it('should deny user access to disallowed paths', () => {
      const user = createMockUser({ role: 'user' })
      mockReq.user = user
      mockReq.path = '/api/admin/users'

      const middleware = createRoleBasedMiddleware(roleConfig)
      middleware(mockReq, mockRes, mockNext)

      expect(mockRes.status).toHaveBeenCalledWith(403)
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: { message: '해당 경로에 대한 접근 권한이 없습니다.' }
      })
      expect(mockNext).not.toHaveBeenCalled()
    })

    it('should allow guest to access guest paths', () => {
      mockReq.user = null
      mockReq.path = '/api/auth/login'

      const middleware = createRoleBasedMiddleware(roleConfig)
      middleware(mockReq, mockRes, mockNext)

      expect(mockNext).toHaveBeenCalled()
    })

    it('should deny guest access to user paths', () => {
      mockReq.user = null
      mockReq.path = '/api/users/me'

      const middleware = createRoleBasedMiddleware(roleConfig)
      middleware(mockReq, mockRes, mockNext)

      expect(mockRes.status).toHaveBeenCalledWith(403)
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: { message: '해당 경로에 대한 접근 권한이 없습니다.' }
      })
      expect(mockNext).not.toHaveBeenCalled()
    })

    it('should deny access for invalid role', () => {
      const invalidUser = createMockUser({ role: 'invalid' })
      mockReq.user = invalidUser
      mockReq.path = '/api/test'

      const middleware = createRoleBasedMiddleware(roleConfig)
      middleware(mockReq, mockRes, mockNext)

      expect(mockRes.status).toHaveBeenCalledWith(403)
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: { message: '유효하지 않은 사용자 역할입니다.' }
      })
      expect(mockNext).not.toHaveBeenCalled()
    })
  })
})
