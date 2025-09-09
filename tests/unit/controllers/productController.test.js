const { TestSetup, generateObjectId, invalidId } = require('../../helpers/testSetup')
const ProductController = require('@/products/productController')

describe('ProductController', () => {
  let testSetup
  let productController

  beforeAll(async () => {
    testSetup = new TestSetup()
    await testSetup.setup()
  })

  afterAll(async () => {
    await testSetup.teardown()
  })

  beforeEach(async () => {
    await testSetup.cleanup()
    productController = new ProductController()
  })

  describe('createProduct', () => {
    const validProductData = {
      name: 'Test Product',
      description: 'Test Description',
      price: 10000,
      stock: 10,
      category: 'electronics',
      imageUrl: 'https://example.com/image.jpg'
    }

    it('should create product successfully with real data verification', async () => {
      const { req, res } = testSetup.getMocks()
      req.body = validProductData

      await productController.createProduct(req, res)

      // 응답 검증
      testSetup.expectSuccessResponse(201, {
        name: validProductData.name,
        price: validProductData.price
      })

      // 실제 DB에서 데이터 확인
      await testSetup.expectDataInCollection('products', 1, {
        name: validProductData.name,
        price: validProductData.price,
        stock: validProductData.stock
      })
    })

    it('should handle validation error', async () => {
      const { req, res } = testSetup.getMocks()
      req.body = { name: 'A' } // too short

      await productController.createProduct(req, res)

      testSetup.expectErrorResponse(400, '입력 데이터가 올바르지 않습니다.')
      
      // DB에 데이터가 생성되지 않았는지 확인
      await testSetup.expectDataInCollection('products', 0)
    })
  })

  describe('getProducts', () => {
    it('should return products list with real data verification', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('products')
      const testProducts = [
        { name: 'Product 1', price: 10000, category: 'electronics' },
        { name: 'Product 2', price: 20000, category: 'clothing' }
      ]
      await collection.insertMany(testProducts)

      const { req, res } = testSetup.getMocks()
      await productController.getProducts(req, res)

      // 응답 검증
      const response = res.json.mock.calls[0][0]
      expect(response.success).toBe(true)
      expect(response.data).toHaveLength(2)
    })

    it('should filter by category with real data', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('products')
      const testProducts = [
        { name: 'Electronics 1', category: 'electronics' },
        { name: 'Electronics 2', category: 'electronics' },
        { name: 'Clothing 1', category: 'clothing' }
      ]
      await collection.insertMany(testProducts)

      const { req, res } = testSetup.getMocks()
      req.query = { category: 'electronics' }

      await productController.getProducts(req, res)

      // 응답 검증
      const response = res.json.mock.calls[0][0]
      expect(response.success).toBe(true)
      expect(response.data).toHaveLength(2)
      expect(response.data[0].category).toBe('electronics')
      expect(response.data[1].category).toBe('electronics')
    })

    it('should search by name and description with real data', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('products')
      const testProducts = [
        { name: 'Laptop Computer', description: 'High performance laptop' },
        { name: 'Desktop PC', description: 'Gaming desktop computer' },
        { name: 'Smartphone', description: 'Mobile phone device' }
      ]
      await collection.insertMany(testProducts)

      const { req, res } = testSetup.getMocks()
      req.query = { search: 'laptop' }

      await productController.getProducts(req, res)

      // 응답 검증
      const response = res.json.mock.calls[0][0]
      expect(response.success).toBe(true)
      expect(response.data).toHaveLength(1)
      expect(response.data[0].name).toBe('Laptop Computer')
    })

    it('should combine category and search filters with real data', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('products')
      const testProducts = [
        { name: 'Electronics Laptop', category: 'electronics' },
        { name: 'Electronics Phone', category: 'electronics' },
        { name: 'Clothing Laptop', category: 'clothing' }
      ]
      await collection.insertMany(testProducts)

      const { req, res } = testSetup.getMocks()
      req.query = { category: 'electronics', search: 'laptop' }

      await productController.getProducts(req, res)

      // 응답 검증
      const response = res.json.mock.calls[0][0]
      expect(response.success).toBe(true)
      expect(response.data).toHaveLength(1)
      expect(response.data[0].name).toBe('Electronics Laptop')
    })
  })

  describe('getProductById', () => {
    it('should return product when found with real data verification', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('products')
      const testProduct = { name: 'Test Product', price: 10000 }
      const result = await collection.insertOne(testProduct)
      const productId = result.insertedId

      const { req, res } = testSetup.getMocks()
      req.params = { id: productId.toString() }

      await productController.getProductById(req, res)

      // 응답 검증
      const response = res.json.mock.calls[0][0]
      expect(response.success).toBe(true)
      expect(response.data._id.toString()).toBe(productId.toString())
      expect(response.data.name).toBe('Test Product')
    })

    it('should return 404 when product not found', async () => {
      const { req, res } = testSetup.getMocks()
      req.params = { id: generateObjectId() }

      await productController.getProductById(req, res)

      testSetup.expectErrorResponse(404, '데이터를 찾을 수 없습니다.')
    })

    it('should return 400 for invalid ID format', async () => {
      const { req, res } = testSetup.getMocks()
      req.params = { id: invalidId }

      await productController.getProductById(req, res)

      testSetup.expectErrorResponse(400, '유효하지 않은 ID 형식입니다.')
    })
  })

  describe('updateProduct', () => {
    it('should update product successfully with real data verification', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('products')
      const testProduct = { name: 'Original Product', price: 10000 }
      const result = await collection.insertOne(testProduct)
      const productId = result.insertedId

      const { req, res } = testSetup.getMocks()
      req.params = { id: productId.toString() }
      req.body = { name: 'Updated Product' }

      await productController.updateProduct(req, res)

      // 응답 검증
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: '데이터가 수정되었습니다.'
      })

      // 실제 DB에서 업데이트 확인
      const updatedProduct = await collection.findOne({ _id: productId })
      expect(updatedProduct.name).toBe('Updated Product')
      expect(updatedProduct.price).toBe(10000) // 변경되지 않은 필드
    })

    it('should return 404 when product not found', async () => {
      const { req, res } = testSetup.getMocks()
      req.params = { id: generateObjectId() }
      req.body = { name: 'Updated Product' }

      await productController.updateProduct(req, res)

      testSetup.expectErrorResponse(404, '데이터를 찾을 수 없습니다.')
    })

    it('should return 400 for invalid ID format', async () => {
      const { req, res } = testSetup.getMocks()
      req.params = { id: invalidId }
      req.body = { name: 'Updated Product' }

      await productController.updateProduct(req, res)

      testSetup.expectErrorResponse(400, '유효하지 않은 ID 형식입니다.')
    })
  })

  describe('deleteProduct', () => {
    it('should delete product successfully with real data verification', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('products')
      const testProducts = [
        { name: 'Product 1', price: 10000 },
        { name: 'Product 2', price: 20000 }
      ]
      const result = await collection.insertMany(testProducts)
      const productId = result.insertedIds[0]

      const { req, res } = testSetup.getMocks()
      req.params = { id: productId.toString() }

      await productController.deleteProduct(req, res)

      // 응답 검증
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: '데이터가 삭제되었습니다.'
      })

      // 실제 DB에서 삭제 확인
      const remainingProducts = await collection.find({}).toArray()
      expect(remainingProducts).toHaveLength(1)
      expect(remainingProducts[0].name).toBe('Product 2')
      
      // 삭제된 상품이 없는지 확인
      const deletedProduct = await collection.findOne({ _id: productId })
      expect(deletedProduct).toBeNull()
    })

    it('should return 404 when product not found', async () => {
      const { req, res } = testSetup.getMocks()
      req.params = { id: generateObjectId() }

      await productController.deleteProduct(req, res)

      testSetup.expectErrorResponse(404, '데이터를 찾을 수 없습니다.')
    })

    it('should return 400 for invalid ID format', async () => {
      const { req, res } = testSetup.getMocks()
      req.params = { id: invalidId }

      await productController.deleteProduct(req, res)

      testSetup.expectErrorResponse(400, '유효하지 않은 ID 형식입니다.')
    })
  })
})