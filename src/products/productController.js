const BaseController = require('@/core/baseController')
const { createProductSchema } = require('./productSchema')
const { COLLECTION_NAME } = require('./productModel')

class ProductController extends BaseController {
  constructor () {
    super(COLLECTION_NAME, createProductSchema)
  }

  /**
   * @swagger
   * /api/products:
   *   post:
   *     summary: 상품 생성
   *     tags: [Products]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - name
   *               - price
   *               - stock
   *               - category
   *             properties:
   *               name:
   *                 type: string
   *                 example: MacBook Pro
   *               description:
   *                 type: string
   *                 example: Apple의 최신 노트북
   *               price:
   *                 type: number
   *                 example: 2500000
   *               stock:
   *                 type: number
   *                 example: 10
   *               category:
   *                 type: string
   *                 example: electronics
   *     responses:
   *       201:
   *         description: 상품이 성공적으로 생성되었습니다
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiResponse'
   *       400:
   *         description: 잘못된 요청 데이터
   *       500:
   *         description: 서버 오류
   */
  createProduct = async (req, res) => {
    await this.create(req, res)
  }

  /**
   * @swagger
   * /api/products:
   *   get:
   *     summary: 상품 목록 조회
   *     tags: [Products]
   *     parameters:
   *       - in: query
   *         name: category
   *         schema:
   *           type: string
   *         description: 카테고리로 필터링
   *         example: electronics
   *       - in: query
   *         name: search
   *         schema:
   *           type: string
   *         description: 상품명 또는 설명으로 검색
   *         example: MacBook
   *     responses:
   *       200:
   *         description: 상품 목록 조회 성공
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
   *                     $ref: '#/components/schemas/Product'
   */
  getProducts = async (req, res) => {
    try {
      const { category, search } = req.query

      const filter = {}

      // 카테고리 필터
      if (category) {
        filter.category = category
      }

      // 검색 필터
      if (search) {
        filter.$or = [
          { name: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } }
        ]
      }

      await this.getAll(req, res, filter, null, { createdAt: -1 })
    } catch (error) {
      console.error('상품 조회 에러:', error) // 디버깅을 위한 콘솔 로그
      res.status(500).json({
        success: false,
        error: {
          message: '상품 조회 중 오류가 발생했습니다.',
          details: error.message // 에러 상세 정보 추가
        }
      })
    }
  }

  /**
   * @swagger
   * /api/products/{id}:
   *   get:
   *     summary: 상품 조회
   *     tags: [Products]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: 상품 ID
   *     responses:
   *       200:
   *         description: 상품 조회 성공
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiResponse'
   *       404:
   *         description: 상품을 찾을 수 없습니다
   *       500:
   *         description: 서버 오류
   */
  getProductById = async (req, res) => {
    await this.getById(req, res)
  }

  /**
   * @swagger
   * /api/products/{id}:
   *   put:
   *     summary: 상품 수정
   *     tags: [Products]
   *     parameters:
   *       - in: path
   *         name: id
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
   *             properties:
   *               name:
   *                 type: string
   *                 example: MacBook Pro M3
   *               description:
   *                 type: string
   *                 example: Apple의 최신 M3 칩 노트북
   *               price:
   *                 type: number
   *                 example: 2800000
   *               stock:
   *                 type: number
   *                 example: 15
   *               category:
   *                 type: string
   *                 example: electronics
   *     responses:
   *       200:
   *         description: 상품이 성공적으로 수정되었습니다
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiResponse'
   *       404:
   *         description: 상품을 찾을 수 없습니다
   *       500:
   *         description: 서버 오류
   */
  updateProduct = async (req, res) => {
    await this.update(req, res)
  }

  /**
   * @swagger
   * /api/products/{id}:
   *   delete:
   *     summary: 상품 삭제
   *     tags: [Products]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: 상품 ID
   *     responses:
   *       200:
   *         description: 상품이 성공적으로 삭제되었습니다
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiResponse'
   *       404:
   *         description: 상품을 찾을 수 없습니다
   *       500:
   *         description: 서버 오류
   */
  deleteProduct = async (req, res) => {
    await this.delete(req, res)
  }
}

module.exports = ProductController
