const express = require('express')
const rateLimit = require('express-rate-limit')
const UserController = require('@/users/userController')
const { authMiddleware, optionalAuthMiddleware } = require('@/middleware/authMiddleware')
const { requireAdmin, requireOwnerOrAdmin } = require('@/middleware/roleMiddleware')

const router = express.Router()
const userController = new UserController()

// 사용자 목록 조회 제한 (관리자만)
const userListLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1분
  max: 10, // 최대 10번 요청
  message: {
    success: false,
    error: { message: '사용자 목록 조회 요청이 너무 많습니다.' }
  }
})

// 사용자 CRUD 라우트 (보안 적용)
router.post('/', authMiddleware, requireAdmin, userController.createUser) // POST /api/users - 사용자 생성 (관리자만)
router.get('/', userListLimiter, authMiddleware, requireAdmin, userController.getUsers) // GET /api/users - 목록 조회 (관리자만)
router.get('/:id', optionalAuthMiddleware, userController.getUserById) // GET /api/users/:id - 사용자 조회 (공개)
router.put('/:id', authMiddleware, requireOwnerOrAdmin('id'), userController.updateUser) // PUT 수정 (본인 또는 관리자)
router.delete('/:id', authMiddleware, requireOwnerOrAdmin('id'), userController.deleteUser) // DELETE 삭제 (본인 또는 관리자)

module.exports = router
