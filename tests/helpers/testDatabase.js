const { MongoClient } = require('mongodb')

// 테스트용 MongoDB 연결 설정 (실제 DB)
const TEST_MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/crud-app-test'

class TestDatabase {
  constructor () {
    this.client = null
    this.db = null
  }

  async connect () {
    this.client = new MongoClient(TEST_MONGODB_URI)
    await this.client.connect()
    this.db = this.client.db()
  }

  async disconnect () {
    if (this.client) {
      await this.client.close()
    }
  }

  async clearCollections () {
    if (!this.db) return

    const collections = ['users', 'products', 'carts']
    for (const collectionName of collections) {
      try {
        await this.db.collection(collectionName).deleteMany({})
      } catch (error) {
        // 컬렉션이 없어도 무시
      }
    }
  }

  getCollection (name) {
    return this.db.collection(name)
  }

  getDB () {
    return this.db
  }
}

// 싱글톤 인스턴스
const testDB = new TestDatabase()

module.exports = testDB
