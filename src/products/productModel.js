const { baseSchema } = require('@/shared/timestamps')

/**
 * @swagger
 * components:
 *   schemas:
 *     Product:
 *       type: object
 *       required:
 *         - name
 *         - price
 *         - stock
 *         - category
 *       properties:
 *         _id:
 *           type: string
 *           description: 상품 고유 ID
 *           example: 507f1f77bcf86cd799439011
 *         name:
 *           type: string
 *           description: 상품명
 *           example: MacBook Pro
 *         description:
 *           type: string
 *           description: 상품 설명
 *           example: Apple의 최신 노트북
 *         price:
 *           type: number
 *           description: 상품 가격
 *           example: 2500000
 *         stock:
 *           type: number
 *           description: 재고 수량
 *           example: 10
 *         category:
 *           type: string
 *           description: 상품 카테고리
 *           example: electronics
 *         imageUrl:
 *           type: string
 *           description: 이미지 URL
 *           example: https://example.com/image.jpg
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: 생성일시
 *         updatedAt:
 *           type: string
 *           format: date-time
 *           description: 수정일시
 */

// Product 스키마 정의
const productSchema = {
  ...baseSchema,
  name: String, // 상품명
  price: Number, // 가격
  description: String, // 상품 설명
  category: String, // 카테고리
  stock: Number, // 재고 수량
  imageUrl: String // 이미지 URL
}

// Product 컬렉션 이름
const COLLECTION_NAME = 'products'

module.exports = { productSchema, COLLECTION_NAME }
