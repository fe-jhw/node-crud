const BaseService = require('./baseService')
const logger = require('@/shared/logger')

/**
 * CartService - 장바구니 관련 비즈니스 로직
 */
class CartService extends BaseService {
  constructor () {
    super('carts')
  }

  /**
   * 장바구니에 상품 추가
   * @param {Object} cartData - 장바구니 데이터
   * @returns {Promise<Object>} 추가된 장바구니 아이템
   */
  async addToCart (cartData) {
    try {
      const { userId, productId, quantity } = cartData

      // 상품 존재 여부 확인
      const productService = new (require('./productService'))()
      const product = await productService.getProductById(productId)

      if (!product) {
        throw new Error('존재하지 않는 상품입니다.')
      }

      // 재고 확인
      if (product.stock < quantity) {
        throw new Error('재고가 부족합니다.')
      }

      // 기존 장바구니 아이템 확인
      const existingItem = await this.collection.findOne({
        userId: require('mongodb').ObjectId(userId),
        productId: require('mongodb').ObjectId(productId)
      })

      if (existingItem) {
        // 기존 아이템 수량 업데이트
        const newQuantity = existingItem.quantity + quantity

        // 재고 재확인
        if (product.stock < newQuantity) {
          throw new Error('재고가 부족합니다.')
        }

        const updatedItem = await this.update(existingItem._id.toString(), {
          quantity: newQuantity
        })

        logger.info('장바구니 수량 업데이트 성공:', {
          cartId: updatedItem._id,
          productId,
          newQuantity
        })

        return updatedItem
      } else {
        // 새 아이템 추가
        const cartItem = await this.create({
          userId: require('mongodb').ObjectId(userId),
          productId: require('mongodb').ObjectId(productId),
          quantity
        })

        logger.info('장바구니에 상품 추가 성공:', {
          cartId: cartItem._id,
          productId,
          quantity
        })

        return cartItem
      }
    } catch (error) {
      logger.error('장바구니에 상품 추가 실패:', error)
      throw error
    }
  }

  /**
   * 사용자 장바구니 조회 (상품 정보 포함)
   * @param {string} userId - 사용자 ID
   * @returns {Promise<Array>} 장바구니 아이템 목록
   */
  async getCart (userId) {
    try {
      const { ObjectId } = require('mongodb')

      // MongoDB Aggregation을 사용하여 상품 정보와 조인
      const pipeline = [
        {
          $match: { userId: new ObjectId(userId) }
        },
        {
          $lookup: {
            from: 'products',
            localField: 'productId',
            foreignField: '_id',
            as: 'product'
          }
        },
        {
          $unwind: '$product'
        },
        {
          $project: {
            _id: 1,
            userId: 1,
            productId: 1,
            quantity: 1,
            createdAt: 1,
            updatedAt: 1,
            product: {
              _id: 1,
              name: 1,
              price: 1,
              description: 1,
              category: 1,
              stock: 1,
              imageUrl: 1
            }
          }
        },
        {
          $addFields: {
            totalPrice: { $multiply: ['$product.price', '$quantity'] }
          }
        }
      ]

      const cartItems = await this.collection.aggregate(pipeline).toArray()

      logger.info('장바구니 조회 성공:', {
        userId,
        itemCount: cartItems.length
      })

      return cartItems
    } catch (error) {
      logger.error('장바구니 조회 실패:', error)
      throw error
    }
  }

  /**
   * 장바구니 수량 업데이트
   * @param {string} userId - 사용자 ID
   * @param {string} productId - 상품 ID
   * @param {number} quantity - 새로운 수량
   * @returns {Promise<Object|null>} 업데이트된 장바구니 아이템
   */
  async updateCartQuantity (userId, productId, quantity) {
    try {
      const { ObjectId } = require('mongodb')

      if (quantity <= 0) {
        throw new Error('수량은 1 이상이어야 합니다.')
      }

      // 상품 재고 확인
      const productService = new (require('./productService'))()
      const product = await productService.getProductById(productId)

      if (!product) {
        throw new Error('존재하지 않는 상품입니다.')
      }

      if (product.stock < quantity) {
        throw new Error('재고가 부족합니다.')
      }

      const result = await this.collection.findOneAndUpdate(
        {
          userId: new ObjectId(userId),
          productId: new ObjectId(productId)
        },
        {
          $set: {
            quantity,
            ...require('@/shared/timestamps').updateTimestamps()
          }
        },
        { returnDocument: 'after' }
      )

      if (result.value) {
        logger.info('장바구니 수량 업데이트 성공:', {
          userId,
          productId,
          newQuantity: quantity
        })
        return result.value
      } else {
        throw new Error('장바구니에서 해당 상품을 찾을 수 없습니다.')
      }
    } catch (error) {
      logger.error('장바구니 수량 업데이트 실패:', error)
      throw error
    }
  }

  /**
   * 장바구니에서 상품 제거
   * @param {string} userId - 사용자 ID
   * @param {string} productId - 상품 ID
   * @returns {Promise<boolean>} 제거 성공 여부
   */
  async removeFromCart (userId, productId) {
    try {
      const { ObjectId } = require('mongodb')

      const result = await this.collection.deleteOne({
        userId: new ObjectId(userId),
        productId: new ObjectId(productId)
      })

      if (result.deletedCount > 0) {
        logger.info('장바구니에서 상품 제거 성공:', { userId, productId })
        return true
      } else {
        throw new Error('장바구니에서 해당 상품을 찾을 수 없습니다.')
      }
    } catch (error) {
      logger.error('장바구니에서 상품 제거 실패:', error)
      throw error
    }
  }

  /**
   * 장바구니 비우기
   * @param {string} userId - 사용자 ID
   * @returns {Promise<number>} 제거된 아이템 수
   */
  async clearCart (userId) {
    try {
      const { ObjectId } = require('mongodb')

      const result = await this.collection.deleteMany({
        userId: new ObjectId(userId)
      })

      logger.info('장바구니 비우기 성공:', {
        userId,
        removedCount: result.deletedCount
      })

      return result.deletedCount
    } catch (error) {
      logger.error('장바구니 비우기 실패:', error)
      throw error
    }
  }

  /**
   * 장바구니 총 금액 계산
   * @param {string} userId - 사용자 ID
   * @returns {Promise<number>} 총 금액
   */
  async getCartTotal (userId) {
    try {
      const cartItems = await this.getCart(userId)
      const total = cartItems.reduce((sum, item) => sum + item.totalPrice, 0)

      logger.info('장바구니 총 금액 계산 성공:', { userId, total })
      return total
    } catch (error) {
      logger.error('장바구니 총 금액 계산 실패:', error)
      throw error
    }
  }

  /**
   * 장바구니 아이템 개수 조회
   * @param {string} userId - 사용자 ID
   * @returns {Promise<number>} 아이템 개수
   */
  async getCartItemCount (userId) {
    try {
      const { ObjectId } = require('mongodb')
      const count = await this.collection.countDocuments({
        userId: new ObjectId(userId)
      })

      return count
    } catch (error) {
      logger.error('장바구니 아이템 개수 조회 실패:', error)
      throw error
    }
  }
}

module.exports = CartService
