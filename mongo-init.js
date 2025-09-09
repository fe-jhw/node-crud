// MongoDB 초기화 스크립트
// 컨테이너 시작 시 자동으로 실행됩니다

// node-crud 데이터베이스 선택
db = db.getSiblingDB('node-crud')

// 컬렉션 생성
db.createCollection('users')
db.createCollection('products')
db.createCollection('carts')

// 사용자 생성 (애플리케이션용)
db.createUser({
  user: 'app-user',
  pwd: 'app-password',
  roles: [
    {
      role: 'readWrite',
      db: 'node-crud'
    }
  ]
})

// 사용자 컬렉션 인덱스
db.users.createIndex({ email: 1 }, { unique: true })
db.users.createIndex({ username: 1 }, { unique: true })

// 상품 컬렉션 인덱스
db.products.createIndex({ name: 1 })
db.products.createIndex({ category: 1 })
db.products.createIndex({ price: 1 })
db.products.createIndex({ createdAt: -1 })

// 장바구니 컬렉션 인덱스
db.carts.createIndex({ userId: 1 }, { unique: true })

// 초기 데이터 삽입
db.products.insertMany([
  {
    name: '샘플 상품 1',
    description: '테스트용 상품입니다',
    price: 10000,
    stock: 50,
    category: 'electronics',
    imageUrl: '',
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: '샘플 상품 2',
    description: '또 다른 테스트용 상품입니다',
    price: 20000,
    stock: 30,
    category: 'clothing',
    imageUrl: '',
    createdAt: new Date(),
    updatedAt: new Date()
  }
])
