const { ObjectId } = require('mongodb')

// 테스트용 Mock 데이터 생성 헬퍼
const createMockUser = (overrides = {}) => ({
  _id: new ObjectId(),
  username: 'testuser',
  email: 'test@example.com',
  password: 'hashedpassword',
  role: 'user',
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides
})

const createMockProduct = (overrides = {}) => ({
  _id: new ObjectId(),
  name: 'Test Product',
  price: 10000,
  description: 'Test Description',
  category: 'test',
  stock: 10,
  imageUrl: 'https://example.com/image.jpg',
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides
})

const createMockCart = (overrides = {}) => ({
  _id: new ObjectId(),
  userId: new ObjectId(),
  items: [
    {
      productId: new ObjectId(),
      quantity: 2,
      price: 10000
    }
  ],
  totalAmount: 20000,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides
})

// Mock Request/Response 객체 생성
const createMockRequest = (overrides = {}) => ({
  body: {},
  params: {},
  query: {},
  user: null,
  ...overrides
})

const createMockResponse = () => {
  const res = {}
  res.status = jest.fn().mockReturnValue(res)
  res.json = jest.fn().mockReturnValue(res)
  res.send = jest.fn().mockReturnValue(res)
  return res
}

// Mock Next 함수
const createMockNext = () => jest.fn()

// 유효한 ObjectId 문자열 생성
const generateObjectId = () => new ObjectId().toString()

// 잘못된 ID 형식
const invalidId = 'invalid-id-format'

module.exports = {
  createMockUser,
  createMockProduct,
  createMockCart,
  createMockRequest,
  createMockResponse,
  createMockNext,
  generateObjectId,
  invalidId
}
