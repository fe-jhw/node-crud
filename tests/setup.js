// Jest 테스트 환경 설정
process.env.NODE_ENV = 'test'
process.env.PORT = 3001
process.env.MONGODB_URI = 'mongodb://localhost:27017/crud-app-test'

// 글로벌 테스트 타임아웃 설정
jest.setTimeout(10000)
