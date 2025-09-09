const express = require('express')
const rateLimit = require('express-rate-limit')
const UserController = require('@/users/userController')
const { authMiddleware, guestMiddleware } = require('@/middleware/authMiddleware')

const router = express.Router()
const userController = new UserController()

// 로그인 시도 제한 (보안 강화)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15분
  max: 5, // 최대 5번 시도
  message: {
    success: false,
    error: { message: '로그인 시도가 너무 많습니다. 15분 후에 다시 시도해주세요.' }
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true // 성공한 요청은 카운트에서 제외
})

// 회원가입 시도 제한
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1시간
  max: 3, // 최대 3번 시도
  message: {
    success: false,
    error: { message: '회원가입 시도가 너무 많습니다. 1시간 후에 다시 시도해주세요.' }
  },
  standardHeaders: true,
  legacyHeaders: false
})

// 비밀번호 변경 시도 제한
const passwordChangeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15분
  max: 3, // 최대 3번 시도
  message: {
    success: false,
    error: { message: '비밀번호 변경 시도가 너무 많습니다. 15분 후에 다시 시도해주세요.' }
  },
  standardHeaders: true,
  legacyHeaders: false
})

// 인증 라우트
router.post('/register', registerLimiter, guestMiddleware, userController.registerUser)
router.post('/login', loginLimiter, guestMiddleware, userController.loginUser)
router.post('/logout', authMiddleware, userController.logoutUser)
router.get('/me', authMiddleware, userController.getCurrentUser)
router.post('/change-password', passwordChangeLimiter, authMiddleware, userController.changePassword)

module.exports = router
