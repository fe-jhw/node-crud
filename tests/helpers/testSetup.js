const { connectMemoryDB, disconnectMemoryDB, clearMemoryDB, getMemoryDB } = require('./memoryDatabase')
const { createMockRequest, createMockResponse, createMockNext, generateObjectId, invalidId } = require('./testUtils')

// Logger 모킹
jest.mock('@/shared/logger', () => ({
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn()
}))

/**
 * 테스트 설정 헬퍼
 */
class TestSetup {
  constructor () {
    this.db = null
    this.mockReq = null
    this.mockRes = null
    this.mockNext = null
  }

  async setup () {
    // 메모리 DB 연결
    this.db = await connectMemoryDB()

    // Mock 객체 생성
    this.mockReq = createMockRequest()
    this.mockRes = createMockResponse()
    this.mockNext = createMockNext()

    return this
  }

  async cleanup () {
    // 각 테스트 후 DB 초기화
    await clearMemoryDB()
    jest.clearAllMocks()
  }

  async teardown () {
    // 모든 테스트 후 DB 연결 해제
    await disconnectMemoryDB()
  }

  getDB () {
    return this.db
  }

  getCollection (name) {
    return this.db.collection(name)
  }

  getMocks () {
    return {
      req: this.mockReq,
      res: this.mockRes,
      next: this.mockNext
    }
  }

  // 공통 테스트 데이터 생성
  createTestData (type, options = {}) {
    const baseData = {
      user: {
        _id: generateObjectId(),
        username: 'testuser',
        email: 'test@example.com',
        role: 'user',
        ...options
      },
      product: {
        _id: generateObjectId(),
        name: 'Test Product',
        description: 'Test Description',
        price: 10000,
        stock: 10,
        category: 'electronics',
        imageUrl: 'https://example.com/image.jpg',
        ...options
      },
      cart: {
        _id: generateObjectId(),
        userId: generateObjectId(),
        items: [],
        ...options
      }
    }

    return baseData[type] || options
  }

  // 공통 응답 검증
  expectSuccessResponse (statusCode = 200, expectedData = null) {
    expect(this.mockRes.status).toHaveBeenCalledWith(statusCode)

    if (expectedData) {
      const response = this.mockRes.json.mock.calls[0][0]
      expect(response.success).toBe(true)
      expect(response.data).toEqual(expect.objectContaining(expectedData))
    }
  }

  expectErrorResponse (statusCode, expectedMessage) {
    expect(this.mockRes.status).toHaveBeenCalledWith(statusCode)
    const response = this.mockRes.json.mock.calls[0][0]
    expect(response.success).toBe(false)
    expect(response.error.message).toBe(expectedMessage)
  }

  // 공통 데이터 검증
  async expectDataInCollection (collectionName, expectedCount, expectedData = null) {
    const collection = this.getCollection(collectionName)
    const items = await collection.find({}).toArray()

    expect(items).toHaveLength(expectedCount)

    if (expectedData) {
      expect(items[0]).toEqual(expect.objectContaining(expectedData))
    }

    return items
  }
}

module.exports = {
  TestSetup,
  generateObjectId,
  invalidId
}
