const { TestSetup, generateObjectId } = require('../../helpers/testSetup')
const ProductService = require('@/services/productService')

describe('ProductService', () => {
  let testSetup
  let productService

  beforeAll(async () => {
    testSetup = new TestSetup()
    await testSetup.setup()
  })

  afterAll(async () => {
    await testSetup.teardown()
  })

  beforeEach(async () => {
    await testSetup.cleanup()
    productService = new ProductService()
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

    it('should create product with valid data and real verification', async () => {
      const result = await productService.createProduct(validProductData)

      expect(result).toBeDefined()
      expect(result.name).toBe(validProductData.name)
      expect(result.price).toBe(validProductData.price)

      // 실제 DB에서 데이터 확인
      await testSetup.expectDataInCollection('products', 1, {
        name: validProductData.name,
        price: validProductData.price
      })
    })

    it('should throw error when product name already exists', async () => {
      // 첫 번째 상품 생성
      await productService.createProduct(validProductData)

      // 같은 이름의 상품 생성 시도
      await expect(productService.createProduct(validProductData))
        .rejects.toThrow('이미 존재하는 상품명입니다.')

      // DB에 상품이 하나만 있는지 확인
      await testSetup.expectDataInCollection('products', 1)
    })

    it('should throw error when stock is negative', async () => {
      const invalidData = { ...validProductData, stock: -5 }

      await expect(productService.createProduct(invalidData))
        .rejects.toThrow('재고는 0 이상이어야 합니다.')

      // DB에 데이터가 생성되지 않았는지 확인
      await testSetup.expectDataInCollection('products', 0)
    })

    it('should throw error when price is negative', async () => {
      const invalidData = { ...validProductData, price: -100 }

      await expect(productService.createProduct(invalidData))
        .rejects.toThrow('가격은 0 이상이어야 합니다.')

      // DB에 데이터가 생성되지 않았는지 확인
      await testSetup.expectDataInCollection('products', 0)
    })
  })

  describe('getProducts', () => {
    it('should return products with pagination and real data', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('products')
      const testProducts = [
        { name: 'Product 1', price: 10000, category: 'electronics' },
        { name: 'Product 2', price: 20000, category: 'clothing' },
        { name: 'Product 3', price: 30000, category: 'electronics' }
      ]
      await collection.insertMany(testProducts)

      const result = await productService.getProducts({ page: 1, limit: 2 })

      expect(result.products).toHaveLength(2)
      expect(result.products[0].name).toBe('Product 1')
      expect(result.products[1].name).toBe('Product 2')
      expect(result.pagination.total).toBe(3)
    })

    it('should filter products by search term with real data', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('products')
      const testProducts = [
        { name: 'Laptop Computer', description: 'High performance laptop' },
        { name: 'Desktop PC', description: 'Gaming desktop' },
        { name: 'Smartphone', description: 'Mobile device' }
      ]
      await collection.insertMany(testProducts)

      const result = await productService.getProducts({ search: 'laptop' })

      expect(result.products).toHaveLength(1)
      expect(result.products[0].name).toBe('Laptop Computer')
    })

    it('should filter products by category with real data', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('products')
      const testProducts = [
        { name: 'Electronics 1', category: 'electronics' },
        { name: 'Electronics 2', category: 'electronics' },
        { name: 'Clothing 1', category: 'clothing' }
      ]
      await collection.insertMany(testProducts)

      const result = await productService.getProducts({ category: 'electronics' })

      expect(result.products).toHaveLength(2)
      expect(result.products[0].category).toBe('electronics')
      expect(result.products[1].category).toBe('electronics')
    })

    it('should filter products by price range with real data', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('products')
      const testProducts = [
        { name: 'Cheap Product', price: 5000 },
        { name: 'Mid Product', price: 15000 },
        { name: 'Expensive Product', price: 25000 }
      ]
      await collection.insertMany(testProducts)

      const result = await productService.getProducts({ minPrice: 10000, maxPrice: 20000 })

      expect(result.products).toHaveLength(1)
      expect(result.products[0].name).toBe('Mid Product')
    })
  })

  describe('getProductById', () => {
    it('should return product when found with real data', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('products')
      const testProduct = { name: 'Test Product', price: 10000 }
      const result = await collection.insertOne(testProduct)
      const productId = result.insertedId

      const product = await productService.getProductById(productId.toString())

      expect(product).toBeDefined()
      expect(product.name).toBe('Test Product')
      expect(product.price).toBe(10000)
    })

    it('should return null when product not found', async () => {
      const product = await productService.getProductById(generateObjectId())

      expect(product).toBeNull()
    })
  })

  describe('updateProduct', () => {
    it('should update product with valid data and real verification', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('products')
      const testProduct = { name: 'Original Product', price: 10000, stock: 5 }
      const result = await collection.insertOne(testProduct)
      const productId = result.insertedId

      const updateData = { name: 'Updated Product', price: 15000 }
      const updatedProduct = await productService.updateProduct(productId.toString(), updateData)

      expect(updatedProduct.name).toBe('Updated Product')
      expect(updatedProduct.price).toBe(15000)
      expect(updatedProduct.stock).toBe(5) // 변경되지 않은 필드

      // 실제 DB에서 업데이트 확인
      const dbProduct = await collection.findOne({ _id: productId })
      expect(dbProduct.name).toBe('Updated Product')
      expect(dbProduct.price).toBe(15000)
    })

    it('should throw error when stock is negative', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('products')
      const testProduct = { name: 'Test Product', price: 10000, stock: 5 }
      const result = await collection.insertOne(testProduct)
      const productId = result.insertedId

      await expect(productService.updateProduct(productId.toString(), { stock: -1 }))
        .rejects.toThrow('재고는 0 이상이어야 합니다.')
    })

    it('should throw error when price is negative', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('products')
      const testProduct = { name: 'Test Product', price: 10000, stock: 5 }
      const result = await collection.insertOne(testProduct)
      const productId = result.insertedId

      await expect(productService.updateProduct(productId.toString(), { price: -100 }))
        .rejects.toThrow('가격은 0 이상이어야 합니다.')
    })
  })

  describe('updateStock', () => {
    it('should update stock successfully with real verification', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('products')
      const testProduct = { name: 'Test Product', price: 10000, stock: 10 }
      const result = await collection.insertOne(testProduct)
      const productId = result.insertedId

      // stock을 5만큼 증가 (10 + 5 = 15)
      const updatedProduct = await productService.updateStock(productId.toString(), 5)

      expect(updatedProduct.stock).toBe(15)

      // 실제 DB에서 업데이트 확인
      const dbProduct = await collection.findOne({ _id: productId })
      expect(dbProduct.stock).toBe(15)
    })

    it('should return null when product not found', async () => {
      const result = await productService.updateStock(generateObjectId(), 5)

      expect(result).toBeNull()
    })
  })

  describe('getProductsByCategory', () => {
    it('should return products by category with real data', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('products')
      const testProducts = [
        { name: 'Electronics 1', category: 'electronics' },
        { name: 'Electronics 2', category: 'electronics' },
        { name: 'Clothing 1', category: 'clothing' }
      ]
      await collection.insertMany(testProducts)

      const result = await productService.getProductsByCategory('electronics')

      expect(result).toHaveLength(2)
      expect(result[0].category).toBe('electronics')
      expect(result[1].category).toBe('electronics')
    })
  })

  describe('getLowStockProducts', () => {
    it('should return products with low stock with real data', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('products')
      const testProducts = [
        { name: 'Low Stock 1', stock: 2 },
        { name: 'Low Stock 2', stock: 4 },
        { name: 'Normal Stock', stock: 10 }
      ]
      await collection.insertMany(testProducts)

      const result = await productService.getLowStockProducts(5)

      expect(result).toHaveLength(2)
      expect(result[0].stock).toBeLessThanOrEqual(5)
      expect(result[1].stock).toBeLessThanOrEqual(5)
    })

    it('should use default threshold of 5', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('products')
      const testProducts = [
        { name: 'Low Stock 1', stock: 2 },
        { name: 'Low Stock 2', stock: 4 },
        { name: 'Normal Stock', stock: 10 }
      ]
      await collection.insertMany(testProducts)

      const result = await productService.getLowStockProducts()

      expect(result).toHaveLength(2)
    })
  })
})
