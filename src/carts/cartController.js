const { getDB } = require('@/shared/database')
const { createTimestamps, createId, updateTimestamps } = require('@/shared/timestamps')
const { addToCartSchema, updateCartSchema } = require('./cartSchema')
const { COLLECTION_NAME } = require('./cartModel')

class CartController {
  /**
   * @swagger
   * /api/cart:
   *   post:
   *     summary: 장바구니에 상품 담기
   *     tags: [Cart]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - productId
   *               - quantity
   *             properties:
   *               productId:
   *                 type: string
   *                 description: 상품 ID
   *                 example: 507f1f77bcf86cd799439011
   *               quantity:
   *                 type: number
   *                 description: 수량
   *                 example: 2
   *     responses:
   *       201:
   *         description: 상품이 장바구니에 추가되었습니다
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiResponse'
   *       400:
   *         description: 잘못된 요청 데이터
   *       500:
   *         description: 서버 오류
   */
  addToCart = async (req, res) => {
    try {
      const db = getDB()
      const { productId, quantity } = req.body
      const userId = req.user?.id || 'temp-user-id' // TODO: 인증 미들웨어에서 가져오기

      // 스키마 검증
      const validatedData = addToCartSchema.parse({ productId, quantity })

      // 상품 존재 여부 확인
      const product = await db.collection('products').findOne({ _id: validatedData.productId })
      if (!product) {
        return res.status(404).json({
          success: false,
          error: { message: '상품을 찾을 수 없습니다.' }
        })
      }

      // 재고 확인
      if (product.stock < validatedData.quantity) {
        return res.status(400).json({
          success: false,
          error: { message: '재고가 부족합니다.' }
        })
      }

      // 기존 장바구니 항목 확인
      const existingCart = await db.collection(COLLECTION_NAME).findOne({
        userId,
        productId: validatedData.productId
      })

      if (existingCart) {
        // 기존 항목이 있으면 수량 추가
        const newQuantity = existingCart.quantity + validatedData.quantity
        await db.collection(COLLECTION_NAME).updateOne(
          { _id: existingCart._id },
          { $set: { quantity: newQuantity, ...updateTimestamps() } }
        )

        return res.json({
          success: true,
          message: '장바구니 수량이 업데이트되었습니다.',
          data: { quantity: newQuantity }
        })
      }

      // 새 항목 추가
      const newCartItem = {
        _id: createId(),
        userId,
        productId: validatedData.productId,
        quantity: validatedData.quantity,
        ...createTimestamps()
      }

      const result = await db.collection(COLLECTION_NAME).insertOne(newCartItem)

      res.status(201).json({
        success: true,
        message: '장바구니에 상품이 추가되었습니다.',
        data: {
          _id: result.insertedId,
          ...newCartItem
        }
      })
    } catch (error) {
      if (error.name === 'ZodError') {
        return res.status(400).json({
          success: false,
          error: {
            message: '입력 데이터가 올바르지 않습니다.',
            details: error.errors
          }
        })
      }

      res.status(500).json({
        success: false,
        error: { message: '장바구니 추가 중 오류가 발생했습니다.' }
      })
    }
  }

  /**
   * @swagger
   * /api/cart:
   *   get:
   *     summary: 장바구니 조회
   *     tags: [Cart]
   *     responses:
   *       200:
   *         description: 장바구니 조회 성공
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                   example: true
   *                 data:
   *                   type: array
   *                   items:
   *                     $ref: '#/components/schemas/CartItem'
   */
  getCart = async (req, res) => {
    try {
      const db = getDB()
      const userId = req.user?.id || 'temp-user-id' // TODO: 인증 미들웨어에서 가져오기

      // 장바구니 항목과 상품 정보를 함께 조회
      const cartItems = await db.collection(COLLECTION_NAME).aggregate([
        { $match: { userId } },
        {
          $lookup: {
            from: 'products',
            localField: 'productId',
            foreignField: '_id',
            as: 'product'
          }
        },
        { $unwind: '$product' },
        {
          $project: {
            _id: 1,
            quantity: 1,
            createdAt: 1,
            'product._id': 1,
            'product.name': 1,
            'product.price': 1,
            'product.imageUrl': 1
          }
        }
      ]).toArray()

      res.json({
        success: true,
        data: cartItems
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: { message: '장바구니 조회 중 오류가 발생했습니다.' }
      })
    }
  }

  /**
   * @swagger
   * /api/cart/{productId}:
   *   put:
   *     summary: 장바구니 수량 수정
   *     tags: [Cart]
   *     parameters:
   *       - in: path
   *         name: productId
   *         required: true
   *         schema:
   *           type: string
   *         description: 상품 ID
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - quantity
   *             properties:
   *               quantity:
   *                 type: number
   *                 description: 새로운 수량
   *                 example: 3
   *     responses:
   *       200:
   *         description: 장바구니 수량이 수정되었습니다
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiResponse'
   *       404:
   *         description: 장바구니 항목을 찾을 수 없습니다
   *       500:
   *         description: 서버 오류
   */
  updateCartQuantity = async (req, res) => {
    try {
      const db = getDB()
      const { productId } = req.params
      const { quantity } = req.body
      const userId = req.user?.id || 'temp-user-id'

      // 스키마 검증
      const validatedData = updateCartSchema.parse({ quantity })

      // 상품 존재 여부 및 재고 확인
      const product = await db.collection('products').findOne({ _id: productId })
      if (!product) {
        return res.status(404).json({
          success: false,
          error: { message: '상품을 찾을 수 없습니다.' }
        })
      }

      if (product.stock < validatedData.quantity) {
        return res.status(400).json({
          success: false,
          error: { message: '재고가 부족합니다.' }
        })
      }

      // 장바구니 항목 수정
      const result = await db.collection(COLLECTION_NAME).updateOne(
        { userId, productId },
        { $set: { quantity: validatedData.quantity, ...updateTimestamps() } }
      )

      if (result.matchedCount === 0) {
        return res.status(404).json({
          success: false,
          error: { message: '장바구니 항목을 찾을 수 없습니다.' }
        })
      }

      res.json({
        success: true,
        message: '장바구니 수량이 수정되었습니다.'
      })
    } catch (error) {
      if (error.name === 'ZodError') {
        return res.status(400).json({
          success: false,
          error: {
            message: '입력 데이터가 올바르지 않습니다.',
            details: error.errors
          }
        })
      }

      res.status(500).json({
        success: false,
        error: { message: '장바구니 수정 중 오류가 발생했습니다.' }
      })
    }
  }

  /**
   * @swagger
   * /api/cart/{productId}:
   *   delete:
   *     summary: 장바구니에서 상품 제거
   *     tags: [Cart]
   *     parameters:
   *       - in: path
   *         name: productId
   *         required: true
   *         schema:
   *           type: string
   *         description: 상품 ID
   *     responses:
   *       200:
   *         description: 상품이 장바구니에서 제거되었습니다
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiResponse'
   *       404:
   *         description: 장바구니 항목을 찾을 수 없습니다
   *       500:
   *         description: 서버 오류
   */
  removeFromCart = async (req, res) => {
    try {
      const db = getDB()
      const { productId } = req.params
      const userId = req.user?.id || 'temp-user-id'

      const result = await db.collection(COLLECTION_NAME).deleteOne({
        userId,
        productId
      })

      if (result.deletedCount === 0) {
        return res.status(404).json({
          success: false,
          error: { message: '장바구니 항목을 찾을 수 없습니다.' }
        })
      }

      res.json({
        success: true,
        message: '장바구니에서 상품이 제거되었습니다.'
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: { message: '장바구니 제거 중 오류가 발생했습니다.' }
      })
    }
  }

  /**
   * @swagger
   * /api/cart:
   *   delete:
   *     summary: 장바구니 비우기
   *     tags: [Cart]
   *     responses:
   *       200:
   *         description: 장바구니가 비워졌습니다
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiResponse'
   *       500:
   *         description: 서버 오류
   */
  clearCart = async (req, res) => {
    try {
      const db = getDB()
      const userId = req.user?.id || 'temp-user-id'

      const result = await db.collection(COLLECTION_NAME).deleteMany({ userId })

      res.json({
        success: true,
        message: `장바구니에서 ${result.deletedCount}개 항목이 제거되었습니다.`
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: { message: '장바구니 비우기 중 오류가 발생했습니다.' }
      })
    }
  }
}

module.exports = CartController
