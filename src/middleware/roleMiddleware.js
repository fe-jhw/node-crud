const logger = require('@/shared/logger')

/**
 * 역할 기반 접근 제어 미들웨어
 */

/**
 * 관리자 권한 확인 미들웨어
 */
const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: { message: '인증이 필요합니다.' }
    })
  }

  if (req.user.role !== 'admin') {
    logger.warn('관리자 권한 없는 접근 시도:', {
      userId: req.user._id,
      userRole: req.user.role,
      path: req.path,
      method: req.method
    })

    return res.status(403).json({
      success: false,
      error: { message: '관리자 권한이 필요합니다.' }
    })
  }

  next()
}

/**
 * 사용자 또는 관리자 권한 확인 미들웨어
 */
const requireUserOrAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: { message: '인증이 필요합니다.' }
    })
  }

  if (!['user', 'admin'].includes(req.user.role)) {
    logger.warn('유효하지 않은 사용자 역할:', {
      userId: req.user._id,
      userRole: req.user.role
    })

    return res.status(403).json({
      success: false,
      error: { message: '유효하지 않은 사용자 역할입니다.' }
    })
  }

  next()
}

/**
 * 리소스 소유자 또는 관리자 권한 확인 미들웨어
 * @param {string} resourceUserIdParam - 리소스의 사용자 ID 파라미터명 (기본: 'userId')
 */
const requireOwnerOrAdmin = (resourceUserIdParam = 'userId') => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { message: '인증이 필요합니다.' }
      })
    }

    // 관리자는 모든 리소스에 접근 가능
    if (req.user.role === 'admin') {
      return next()
    }

    // 리소스의 사용자 ID 확인
    const resourceUserId = req.params[resourceUserIdParam] || req.body[resourceUserIdParam]

    if (!resourceUserId) {
      return res.status(400).json({
        success: false,
        error: { message: '리소스 사용자 ID가 필요합니다.' }
      })
    }

    // 리소스 소유자인지 확인
    if (req.user._id.toString() !== resourceUserId.toString()) {
      logger.warn('권한 없는 리소스 접근 시도:', {
        userId: req.user._id,
        resourceUserId,
        path: req.path,
        method: req.method
      })

      return res.status(403).json({
        success: false,
        error: { message: '해당 리소스에 대한 권한이 없습니다.' }
      })
    }

    next()
  }
}

/**
 * 특정 역할들만 허용하는 미들웨어
 * @param {Array<string>} allowedRoles - 허용할 역할 배열
 */
const requireRoles = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { message: '인증이 필요합니다.' }
      })
    }

    if (!allowedRoles.includes(req.user.role)) {
      logger.warn('허용되지 않은 역할로 접근 시도:', {
        userId: req.user._id,
        userRole: req.user.role,
        allowedRoles,
        path: req.path,
        method: req.method
      })

      return res.status(403).json({
        success: false,
        error: { message: `다음 역할이 필요합니다: ${allowedRoles.join(', ')}` }
      })
    }

    next()
  }
}

/**
 * 역할별 접근 제어를 위한 미들웨어 팩토리
 * @param {Object} roleConfig - 역할별 설정
 * @example
 * const roleConfig = {
 *   admin: { canAccess: ['*'] },
 *   user: { canAccess: ['/api/users/me', '/api/products'] },
 *   guest: { canAccess: ['/api/auth/login', '/api/auth/register'] }
 * }
 */
const createRoleBasedMiddleware = (roleConfig) => {
  return (req, res, next) => {
    const userRole = req.user ? req.user.role : 'guest'
    const userConfig = roleConfig[userRole]

    if (!userConfig) {
      return res.status(403).json({
        success: false,
        error: { message: '유효하지 않은 사용자 역할입니다.' }
      })
    }

    const { canAccess } = userConfig
    const currentPath = req.path

    // 관리자는 모든 경로 접근 가능
    if (canAccess.includes('*')) {
      return next()
    }

    // 경로 패턴 매칭
    const hasAccess = canAccess.some(pattern => {
      if (pattern.endsWith('*')) {
        return currentPath.startsWith(pattern.slice(0, -1))
      }
      return currentPath === pattern
    })

    if (!hasAccess) {
      logger.warn('역할 기반 접근 제한:', {
        userId: req.user?._id,
        userRole,
        currentPath,
        allowedPaths: canAccess
      })

      return res.status(403).json({
        success: false,
        error: { message: '해당 경로에 대한 접근 권한이 없습니다.' }
      })
    }

    next()
  }
}

module.exports = {
  requireAdmin,
  requireUserOrAdmin,
  requireOwnerOrAdmin,
  requireRoles,
  createRoleBasedMiddleware
}
