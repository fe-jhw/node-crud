const {
  createProductSchema,
  updateProductSchema,
  productIdSchema,
  productQuerySchema
} = require('@/products/productSchema')

describe('Product Schema Validation', () => {
  describe('createProductSchema', () => {
    const validProductData = {
      name: 'Test Product',
      price: 10000,
      description: 'Test Description',
      category: 'electronics',
      stock: 10,
      imageUrl: 'https://example.com/image.jpg'
    }

    it('should validate correct product data', () => {
      const result = createProductSchema.safeParse(validProductData)

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data).toEqual(validProductData)
      }
    })

    it('should validate product data with minimal required fields', () => {
      const minimalData = {
        name: 'Test',
        price: 1000,
        category: 'test',
        stock: 1
      }

      const result = createProductSchema.safeParse(minimalData)

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.description).toBe('')
        expect(result.data.imageUrl).toBe('')
      }
    })

    it('should reject product with invalid name', () => {
      const invalidData = { ...validProductData, name: 'A' } // too short

      const result = createProductSchema.safeParse(invalidData)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('상품명은 최소 2자 이상')
      }
    })

    it('should reject product with negative price', () => {
      const invalidData = { ...validProductData, price: -100 }

      const result = createProductSchema.safeParse(invalidData)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('가격은 양수여야 합니다')
      }
    })

    it('should reject product with invalid stock', () => {
      const invalidData = { ...validProductData, stock: -5 }

      const result = createProductSchema.safeParse(invalidData)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('재고는 0 이상이어야 합니다')
      }
    })

    it('should reject product with invalid URL', () => {
      const invalidData = { ...validProductData, imageUrl: 'not-a-url' }

      const result = createProductSchema.safeParse(invalidData)

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('올바른 URL 형식이 아닙니다')
      }
    })

    it('should reject product with missing required fields', () => {
      const invalidData = { name: 'Test' } // missing required fields

      const result = createProductSchema.safeParse(invalidData)

      expect(result.success).toBe(false)
    })
  })

  describe('updateProductSchema', () => {
    it('should validate partial update data', () => {
      const updateData = { name: 'Updated Product', price: 15000 }

      const result = updateProductSchema.safeParse(updateData)

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data).toEqual(updateData)
      }
    })

    it('should validate empty update data', () => {
      const result = updateProductSchema.safeParse({})

      expect(result.success).toBe(true)
    })

    it('should reject invalid update data', () => {
      const invalidData = { price: -100 }

      const result = updateProductSchema.safeParse(invalidData)

      expect(result.success).toBe(false)
    })
  })

  describe('productIdSchema', () => {
    it('should validate correct ObjectId format', () => {
      const validId = '507f1f77bcf86cd799439011'

      const result = productIdSchema.safeParse({ id: validId })

      expect(result.success).toBe(true)
    })

    it('should reject invalid ObjectId format', () => {
      const invalidId = 'invalid-id'

      const result = productIdSchema.safeParse({ id: invalidId })

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('올바른 상품 ID 형식이 아닙니다')
      }
    })

    it('should reject empty id', () => {
      const result = productIdSchema.safeParse({ id: '' })

      expect(result.success).toBe(false)
    })
  })

  describe('productQuerySchema', () => {
    it('should validate query with category', () => {
      const query = { category: 'electronics' }

      const result = productQuerySchema.safeParse(query)

      expect(result.success).toBe(true)
    })

    it('should validate query with search', () => {
      const query = { search: 'laptop' }

      const result = productQuerySchema.safeParse(query)

      expect(result.success).toBe(true)
    })

    it('should validate query with both category and search', () => {
      const query = { category: 'electronics', search: 'laptop' }

      const result = productQuerySchema.safeParse(query)

      expect(result.success).toBe(true)
    })

    it('should validate empty query', () => {
      const result = productQuerySchema.safeParse({})

      expect(result.success).toBe(true)
    })
  })
})
