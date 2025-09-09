const BaseService = require('./baseService')
const logger = require('@/shared/logger')

/**
 * ProductService - 상품 관련 비즈니스 로직
 */
class ProductService extends BaseService {
  constructor () {
    super('products')
  }

  /**
   * 상품 생성
   * @param {Object} productData - 상품 데이터
   * @returns {Promise<Object>} 생성된 상품
   */
  async createProduct (productData) {
    try {
      // 상품명 중복 검사
      const existingProduct = await this.collection.findOne({
        name: productData.name
      })

      if (existingProduct) {
        throw new Error('이미 존재하는 상품명입니다.')
      }

      // 재고가 음수인지 확인
      if (productData.stock < 0) {
        throw new Error('재고는 0 이상이어야 합니다.')
      }

      // 가격이 음수인지 확인
      if (productData.price < 0) {
        throw new Error('가격은 0 이상이어야 합니다.')
      }

      const product = await this.create(productData)
      logger.info('상품 생성 성공:', { productId: product._id, name: product.name })

      return product
    } catch (error) {
      logger.error('상품 생성 실패:', error)
      throw error
    }
  }

  /**
   * 상품 목록 조회 (검색 및 필터링 지원)
   * @param {Object} query - 쿼리 파라미터
   * @returns {Promise<Object>} 상품 목록과 메타데이터
   */
  async getProducts (query = {}) {
    try {
      const {
        page = 1,
        limit = 10,
        search = '',
        category = '',
        minPrice = 0,
        maxPrice = Infinity,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = query

      // 필터 조건 구성
      const filter = {}

      if (search) {
        filter.$or = [
          { name: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } }
        ]
      }

      if (category) {
        filter.category = category
      }

      if (minPrice > 0 || maxPrice < Infinity) {
        filter.price = {}
        if (minPrice > 0) filter.price.$gte = minPrice
        if (maxPrice < Infinity) filter.price.$lte = maxPrice
      }

      // 정렬 조건 구성
      const sort = {}
      sort[sortBy] = sortOrder === 'desc' ? -1 : 1

      // 페이지네이션 계산
      const skip = (page - 1) * limit

      // 상품 조회
      const products = await this.findAll(filter, {
        skip,
        limit: parseInt(limit),
        sort
      })

      // 전체 개수 조회
      const total = await this.count(filter)
      const totalPages = Math.ceil(total / limit)

      logger.info('상품 목록 조회 성공:', {
        count: products.length,
        total,
        page,
        totalPages
      })

      return {
        products,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      }
    } catch (error) {
      logger.error('상품 목록 조회 실패:', error)
      throw error
    }
  }

  /**
   * 상품 조회
   * @param {string} id - 상품 ID
   * @returns {Promise<Object|null>} 상품 정보
   */
  async getProductById (id) {
    try {
      const product = await this.findById(id)

      if (product) {
        logger.info('상품 조회 성공:', { productId: id, name: product.name })
      }

      return product
    } catch (error) {
      logger.error('상품 조회 실패:', error)
      throw error
    }
  }

  /**
   * 상품 업데이트
   * @param {string} id - 상품 ID
   * @param {Object} updateData - 업데이트할 데이터
   * @returns {Promise<Object|null>} 업데이트된 상품
   */
  async updateProduct (id, updateData) {
    try {
      // 재고가 음수인지 확인
      if (updateData.stock !== undefined && updateData.stock < 0) {
        throw new Error('재고는 0 이상이어야 합니다.')
      }

      // 가격이 음수인지 확인
      if (updateData.price !== undefined && updateData.price < 0) {
        throw new Error('가격은 0 이상이어야 합니다.')
      }

      const updatedProduct = await this.update(id, updateData)

      if (updatedProduct) {
        logger.info('상품 업데이트 성공:', { productId: id, name: updatedProduct.name })
      }

      return updatedProduct
    } catch (error) {
      logger.error('상품 업데이트 실패:', error)
      throw error
    }
  }

  /**
   * 재고 업데이트
   * @param {string} id - 상품 ID
   * @param {number} quantity - 변경할 수량 (양수: 증가, 음수: 감소)
   * @returns {Promise<Object|null>} 업데이트된 상품
   */
  async updateStock (id, quantity) {
    try {
      const { ObjectId } = require('mongodb')

      const result = await this.collection.findOneAndUpdate(
        { _id: new ObjectId(id) },
        {
          $inc: { stock: quantity },
          $set: require('@/shared/timestamps').updateTimestamps()
        },
        { returnDocument: 'after' }
      )

      if (result) {
        logger.info('재고 업데이트 성공:', {
          productId: id,
          newStock: result.stock
        })
        return result
      }

      return null
    } catch (error) {
      logger.error('재고 업데이트 실패:', error)
      throw error
    }
  }

  /**
   * 카테고리별 상품 조회
   * @param {string} category - 카테고리
   * @param {Object} options - 옵션
   * @returns {Promise<Array>} 상품 목록
   */
  async getProductsByCategory (category, options = {}) {
    try {
      const products = await this.findAll({ category }, options)
      logger.info('카테고리별 상품 조회 성공:', { category, count: products.length })
      return products
    } catch (error) {
      logger.error('카테고리별 상품 조회 실패:', error)
      throw error
    }
  }

  /**
   * 재고 부족 상품 조회
   * @param {number} threshold - 재고 임계값
   * @returns {Promise<Array>} 재고 부족 상품 목록
   */
  async getLowStockProducts (threshold = 5) {
    try {
      const products = await this.findAll({ stock: { $lte: threshold } })
      logger.info('재고 부족 상품 조회 성공:', { threshold, count: products.length })
      return products
    } catch (error) {
      logger.error('재고 부족 상품 조회 실패:', error)
      throw error
    }
  }
}

module.exports = ProductService
