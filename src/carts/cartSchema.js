const { z } = require('zod')

// 장바구니 상품 담기 스키마
const addToCartSchema = z.object({
  productId: z.string()
    .regex(/^[0-9a-fA-F]{24}$/, '올바른 상품 ID 형식이 아닙니다.'),
  quantity: z.number()
    .int('수량은 정수여야 합니다.')
    .positive('수량은 양수여야 합니다.')
    .min(1, '수량은 최소 1개 이상이어야 합니다.')
})

// 장바구니 수량 수정 스키마
const updateCartSchema = z.object({
  quantity: z.number()
    .int('수량은 정수여야 합니다.')
    .positive('수량은 양수여야 합니다.')
    .min(1, '수량은 최소 1개 이상이어야 합니다.')
})

// 장바구니 ID 검증 스키마
const cartIdSchema = z.object({
  id: z.string()
    .regex(/^[0-9a-fA-F]{24}$/, '올바른 장바구니 ID 형식이 아닙니다.')
})

// 상품 ID 검증 스키마
const productIdSchema = z.object({
  productId: z.string()
    .regex(/^[0-9a-fA-F]{24}$/, '올바른 상품 ID 형식이 아닙니다.')
})

module.exports = {
  addToCartSchema,
  updateCartSchema,
  cartIdSchema,
  productIdSchema
}
