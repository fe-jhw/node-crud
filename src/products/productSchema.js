const { z } = require('zod')

// 상품 생성 스키마
const createProductSchema = z.object({
  name: z.string()
    .min(2, '상품명은 최소 2자 이상이어야 합니다.')
    .max(100, '상품명은 최대 100자까지 가능합니다.'),
  price: z.number()
    .positive('가격은 양수여야 합니다.')
    .min(0, '가격은 0 이상이어야 합니다.'),
  description: z.string()
    .max(1000, '상품 설명은 최대 1000자까지 가능합니다.')
    .optional()
    .default(''),
  category: z.string()
    .min(2, '카테고리는 최소 2자 이상이어야 합니다.')
    .max(50, '카테고리는 최대 50자까지 가능합니다.'),
  stock: z.number()
    .int('재고는 정수여야 합니다.')
    .min(0, '재고는 0 이상이어야 합니다.'),
  imageUrl: z.string()
    .refine((val) => val === '' || z.string().url().safeParse(val).success, {
      message: '올바른 URL 형식이 아닙니다.'
    })
    .optional()
    .default('')
})

// 상품 수정 스키마
const updateProductSchema = z.object({
  name: z.string()
    .min(2, '상품명은 최소 2자 이상이어야 합니다.')
    .max(100, '상품명은 최대 100자까지 가능합니다.')
    .optional(),
  price: z.number()
    .positive('가격은 양수여야 합니다.')
    .min(0, '가격은 0 이상이어야 합니다.')
    .optional(),
  description: z.string()
    .max(1000, '상품 설명은 최대 1000자까지 가능합니다.')
    .optional(),
  category: z.string()
    .min(2, '카테고리는 최소 2자 이상이어야 합니다.')
    .max(50, '카테고리는 최대 50자까지 가능합니다.')
    .optional(),
  stock: z.number()
    .int('재고는 정수여야 합니다.')
    .min(0, '재고는 0 이상이어야 합니다.')
    .optional(),
  imageUrl: z.string()
    .url('올바른 URL 형식이 아닙니다.')
    .optional()
})

// 상품 ID 검증 스키마
const productIdSchema = z.object({
  id: z.string()
    .regex(/^[0-9a-fA-F]{24}$/, '올바른 상품 ID 형식이 아닙니다.')
})

// 상품 조회 쿼리 스키마
const productQuerySchema = z.object({
  category: z.string().optional(),
  search: z.string().optional()
})

module.exports = {
  createProductSchema,
  updateProductSchema,
  productIdSchema,
  productQuerySchema
}
