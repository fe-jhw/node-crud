const express = require('express')
const rateLimit = require('express-rate-limit')
const CartController = require('@/carts/cartController')
const { authMiddleware } = require('@/middleware/authMiddleware')

const router = express.Router()
const cartController = new CartController()

// 장바구니 조작 제한
const cartLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1분
  max: 20, // 최대 20번 요청
  message: {
    success: false,
    error: { message: '장바구니 조작 요청이 너무 많습니다.' }
  }
})

// 장바구니 라우트 (인증 필요)
router.post('/', cartLimiter, authMiddleware, cartController.addToCart) // POST /api/cart - 장바구니에 상품 담기
router.get('/', authMiddleware, cartController.getCart) // GET /api/cart - 장바구니 조회
router.put('/:productId', cartLimiter, authMiddleware, cartController.updateCartQuantity) // PUT 수량 수정
router.delete('/:productId', cartLimiter, authMiddleware, cartController.removeFromCart) // DELETE 상품 제거
router.delete('/', cartLimiter, authMiddleware, cartController.clearCart) // DELETE /api/cart - 장바구니 비우기

module.exports = router
