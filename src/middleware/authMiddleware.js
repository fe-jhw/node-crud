const UserService = require('@/services/userService')
const logger = require('@/shared/logger')

/**
 * 인증 미들웨어 - 세션 기반 인증 확인
 */
const authMiddleware = async (req, res, next) => {
  try {
    // 세션에서 사용자 정보 확인
    if (!req.session || !req.session.userId) {
      return res.status(401).json({
        success: false,
        error: { message: '인증이 필요합니다. 로그인해주세요.' }
      })
    }

    // 사용자 정보 조회
    const userService = new UserService()
    const user = await userService.getUserById(req.session.userId)

    if (!user) {
      // 세션에 사용자 ID가 있지만 실제 사용자가 없는 경우
      req.session.destroy((err) => {
        if (err) {
          logger.error('세션 삭제 실패:', err)
        }
      })

      return res.status(401).json({
        success: false,
        error: { message: '유효하지 않은 세션입니다. 다시 로그인해주세요.' }
      })
    }

    // 요청 객체에 사용자 정보 추가
    req.user = user
    next()
  } catch (error) {
    logger.error('인증 미들웨어 오류:', error)
    res.status(500).json({
      success: false,
      error: { message: '인증 처리 중 오류가 발생했습니다.' }
    })
  }
}

/**
 * 선택적 인증 미들웨어 - 로그인하지 않아도 접근 가능하지만 로그인 시 사용자 정보 제공
 */
const optionalAuthMiddleware = async (req, res, next) => {
  try {
    if (req.session && req.session.userId) {
      const userService = new UserService()
      const user = await userService.getUserById(req.session.userId)

      if (user) {
        req.user = user
      } else {
        // 유효하지 않은 세션 정리
        req.session.destroy((err) => {
          if (err) {
            logger.error('세션 삭제 실패:', err)
          }
        })
      }
    }

    next()
  } catch (error) {
    logger.error('선택적 인증 미들웨어 오류:', error)
    // 선택적 인증이므로 오류가 발생해도 계속 진행
    next()
  }
}

/**
 * JWT 토큰 기반 인증 미들웨어 (API용)
 */
const jwtAuthMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: { message: '인증 토큰이 필요합니다.' }
      })
    }

    const token = authHeader.substring(7) // 'Bearer ' 제거
    const userService = new UserService()

    // 토큰 검증
    const decoded = await userService.verifyToken(token)

    // 사용자 정보 조회
    const user = await userService.getUserById(decoded.userId)

    if (!user) {
      return res.status(401).json({
        success: false,
        error: { message: '유효하지 않은 토큰입니다.' }
      })
    }

    req.user = user
    req.token = decoded
    next()
  } catch (error) {
    logger.error('JWT 인증 미들웨어 오류:', error)
    res.status(401).json({
      success: false,
      error: { message: '유효하지 않은 토큰입니다.' }
    })
  }
}

/**
 * 로그인 상태 확인 미들웨어 (이미 로그인한 사용자 접근 차단)
 */
const guestMiddleware = (req, res, next) => {
  if (req.session && req.session.userId) {
    return res.status(400).json({
      success: false,
      error: { message: '이미 로그인되어 있습니다.' }
    })
  }
  next()
}

module.exports = {
  authMiddleware,
  optionalAuthMiddleware,
  jwtAuthMiddleware,
  guestMiddleware
}
