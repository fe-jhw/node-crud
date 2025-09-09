const { TestSetup, generateObjectId, invalidId } = require('../../helpers/testSetup')
const BaseController = require('@/core/baseController')

describe('BaseController', () => {
  let testSetup
  let baseController

  beforeAll(async () => {
    testSetup = new TestSetup()
    await testSetup.setup()
  })

  afterAll(async () => {
    await testSetup.teardown()
  })

  beforeEach(async () => {
    await testSetup.cleanup()

    // Mock 스키마 (간단한 Zod 스키마)
    const mockSchema = {
      parse: jest.fn((data) => data) // 검증 통과
    }

    baseController = new BaseController('test-collection', mockSchema)
  })

  describe('validateAndConvertId', () => {
    it('should convert valid ObjectId string to ObjectId', () => {
      const validId = generateObjectId()
      const result = baseController.validateAndConvertId(validId)
      expect(result).toBeDefined()
      expect(result.toString()).toBe(validId)
    })

    it('should throw error for invalid ObjectId format', () => {
      expect(() => {
        baseController.validateAndConvertId(invalidId)
      }).toThrow('유효하지 않은 ID 형식입니다.')
    })

    it('should throw error for empty string', () => {
      expect(() => {
        baseController.validateAndConvertId('')
      }).toThrow('유효하지 않은 ID 형식입니다.')
    })
  })

  describe('create', () => {
    const validData = {
      name: 'Test Item',
      description: 'Test Description'
    }

    it('should create item successfully with real data verification', async () => {
      const { req, res } = testSetup.getMocks()
      req.body = validData

      await baseController.create(req, res)

      // 응답 검증
      testSetup.expectSuccessResponse(201, {
        name: validData.name,
        description: validData.description
      })

      // 실제 DB에서 데이터 확인
      await testSetup.expectDataInCollection('test-collection', 1, {
        name: validData.name,
        description: validData.description
      })
    })

    it('should handle validation error', async () => {
      // Mock 스키마가 에러를 던지도록 설정
      const mockSchema = {
        parse: jest.fn(() => {
          const error = new Error('Validation failed')
          error.name = 'ZodError'
          error.errors = [{ message: 'Invalid data' }]
          throw error
        })
      }

      const controllerWithErrorSchema = new BaseController('test-collection', mockSchema)
      const { req, res } = testSetup.getMocks()
      req.body = validData

      await controllerWithErrorSchema.create(req, res)

      testSetup.expectErrorResponse(400, '입력 데이터가 올바르지 않습니다.')

      // DB에 데이터가 생성되지 않았는지 확인
      await testSetup.expectDataInCollection('test-collection', 0)
    })
  })

  describe('getAll', () => {
    it('should return all items with real data verification', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('test-collection')
      const testItems = [
        { name: 'Item 1', description: 'Description 1' },
        { name: 'Item 2', description: 'Description 2' }
      ]
      await collection.insertMany(testItems)

      const { req, res } = testSetup.getMocks()
      await baseController.getAll(req, res)

      // 응답 검증
      const response = res.json.mock.calls[0][0]
      expect(response.success).toBe(true)
      expect(response.data).toHaveLength(2)
      expect(response.data[0].name).toBe('Item 1')
      expect(response.data[1].name).toBe('Item 2')
    })

    it('should apply filter and sort options with real data', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('test-collection')
      const testItems = [
        { name: 'Item A', category: 'test' },
        { name: 'Item B', category: 'test' },
        { name: 'Item C', category: 'other' }
      ]
      await collection.insertMany(testItems)

      const filter = { category: 'test' }
      const sort = { name: 1 }

      const { req, res } = testSetup.getMocks()
      await baseController.getAll(req, res, filter, null, sort)

      // 응답 검증
      const response = res.json.mock.calls[0][0]
      expect(response.success).toBe(true)
      expect(response.data).toHaveLength(2)
      expect(response.data[0].name).toBe('Item A')
      expect(response.data[1].name).toBe('Item B')
    })
  })

  describe('getById', () => {
    it('should return item when found with real data verification', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('test-collection')
      const testItem = { name: 'Test Item', description: 'Test Description' }
      const result = await collection.insertOne(testItem)
      const itemId = result.insertedId

      const { req, res } = testSetup.getMocks()
      req.params = { id: itemId.toString() }

      await baseController.getById(req, res)

      // 응답 검증
      const response = res.json.mock.calls[0][0]
      expect(response.success).toBe(true)
      expect(response.data._id.toString()).toBe(itemId.toString())
      expect(response.data.name).toBe('Test Item')
    })

    it('should return 404 when item not found', async () => {
      const { req, res } = testSetup.getMocks()
      req.params = { id: generateObjectId() }

      await baseController.getById(req, res)

      testSetup.expectErrorResponse(404, '데이터를 찾을 수 없습니다.')
    })

    it('should return 400 for invalid ID format', async () => {
      const { req, res } = testSetup.getMocks()
      req.params = { id: invalidId }

      await baseController.getById(req, res)

      testSetup.expectErrorResponse(400, '유효하지 않은 ID 형식입니다.')
    })
  })

  describe('update', () => {
    it('should update item successfully with real data verification', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('test-collection')
      const testItem = { name: 'Original Item', description: 'Original Description' }
      const result = await collection.insertOne(testItem)
      const itemId = result.insertedId

      const { req, res } = testSetup.getMocks()
      req.params = { id: itemId.toString() }
      req.body = { name: 'Updated Item' }

      await baseController.update(req, res)

      // 응답 검증
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: '데이터가 수정되었습니다.'
      })

      // 실제 DB에서 업데이트 확인
      const updatedItem = await collection.findOne({ _id: itemId })
      expect(updatedItem.name).toBe('Updated Item')
      expect(updatedItem.description).toBe('Original Description') // 변경되지 않은 필드
      expect(updatedItem.updatedAt).toBeDefined()
    })

    it('should return 404 when item not found', async () => {
      const { req, res } = testSetup.getMocks()
      req.params = { id: generateObjectId() }
      req.body = { name: 'Updated Item' }

      await baseController.update(req, res)

      testSetup.expectErrorResponse(404, '데이터를 찾을 수 없습니다.')
    })
  })

  describe('delete', () => {
    it('should delete item successfully with real data verification', async () => {
      // 실제 데이터 삽입
      const collection = testSetup.getCollection('test-collection')
      const testItems = [
        { name: 'Item 1', description: 'Description 1' },
        { name: 'Item 2', description: 'Description 2' }
      ]
      const result = await collection.insertMany(testItems)
      const itemId = result.insertedIds[0]

      const { req, res } = testSetup.getMocks()
      req.params = { id: itemId.toString() }

      await baseController.delete(req, res)

      // 응답 검증
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: '데이터가 삭제되었습니다.'
      })

      // 실제 DB에서 삭제 확인
      const remainingItems = await collection.find({}).toArray()
      expect(remainingItems).toHaveLength(1)
      expect(remainingItems[0].name).toBe('Item 2')

      // 삭제된 아이템이 없는지 확인
      const deletedItem = await collection.findOne({ _id: itemId })
      expect(deletedItem).toBeNull()
    })

    it('should return 404 when item not found', async () => {
      const { req, res } = testSetup.getMocks()
      req.params = { id: generateObjectId() }

      await baseController.delete(req, res)

      testSetup.expectErrorResponse(404, '데이터를 찾을 수 없습니다.')
    })

    it('should return 400 for invalid ID format', async () => {
      const { req, res } = testSetup.getMocks()
      req.params = { id: invalidId }

      await baseController.delete(req, res)

      testSetup.expectErrorResponse(400, '유효하지 않은 ID 형식입니다.')
    })
  })
})
