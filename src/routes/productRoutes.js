const express = require('express')
const rateLimit = require('express-rate-limit')
const ProductController = require('@/products/productController')
const { authMiddleware, optionalAuthMiddleware } = require('@/middleware/authMiddleware')
const { requireAdmin } = require('@/middleware/roleMiddleware')

const router = express.Router()
const productController = new ProductController()

// 상품 조회 제한
const productListLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1분
  max: 30, // 최대 30번 요청
  message: {
    success: false,
    error: { message: '상품 조회 요청이 너무 많습니다.' }
  }
})

// 상품 CRUD 라우트 (보안 적용)
router.post('/', authMiddleware, requireAdmin, productController.createProduct) // POST /api/products - 상품 생성 (관리자만)
router.get('/', productListLimiter, optionalAuthMiddleware, productController.getProducts) // GET 목록 조회 (공개)
router.get('/:id', optionalAuthMiddleware, productController.getProductById) // GET /api/products/:id - 상품 조회 (공개)
router.put('/:id', authMiddleware, requireAdmin, productController.updateProduct) // PUT /api/products/:id - 수정 (관리자만)
router.delete('/:id', authMiddleware, requireAdmin, productController.deleteProduct) // DELETE 삭제 (관리자만)

module.exports = router
