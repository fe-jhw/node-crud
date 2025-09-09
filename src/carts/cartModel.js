const { ObjectId, baseSchema } = require('@/shared/timestamps')

/**
 * @swagger
 * components:
 *   schemas:
 *     CartItem:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *           description: 장바구니 항목 고유 ID
 *           example: 507f1f77bcf86cd799439011
 *         userId:
 *           type: string
 *           description: 사용자 ID
 *           example: 507f1f77bcf86cd799439012
 *         productId:
 *           type: string
 *           description: 상품 ID
 *           example: 507f1f77bcf86cd799439013
 *         quantity:
 *           type: number
 *           description: 수량
 *           example: 2
 *         product:
 *           $ref: '#/components/schemas/Product'
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: 생성일시
 *         updatedAt:
 *           type: string
 *           format: date-time
 *           description: 수정일시
 */

// Cart 스키마 정의
const cartSchema = {
  ...baseSchema,
  userId: ObjectId, // 사용자 ID (User와 연결)
  productId: ObjectId, // 상품 ID (Product와 연결)
  quantity: Number // 수량
}

// Cart 컬렉션 이름
const COLLECTION_NAME = 'carts'

module.exports = { cartSchema, COLLECTION_NAME }
