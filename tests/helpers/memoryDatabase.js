const { MongoMemoryServer } = require('mongodb-memory-server')
const { MongoClient } = require('mongodb')
const { setDB } = require('@/shared/database')

let mongoServer
let client
let db

const connectMemoryDB = async () => {
  // MongoDB Memory Server 시작
  mongoServer = await MongoMemoryServer.create()
  const uri = mongoServer.getUri()

  // 실제 MongoDB 클라이언트 연결
  client = new MongoClient(uri)
  await client.connect()
  db = client.db('testdb')

  // 전역 DB 설정 (BaseController에서 사용)
  setDB(db)

  return db
}

const disconnectMemoryDB = async () => {
  if (client) {
    await client.close()
  }
  if (mongoServer) {
    await mongoServer.stop()
  }
}

const clearMemoryDB = async () => {
  if (db) {
    const collections = await db.collections()
    for (const collection of collections) {
      await collection.deleteMany({})
    }
  }
}

const getMemoryDB = () => db

module.exports = {
  connectMemoryDB,
  disconnectMemoryDB,
  clearMemoryDB,
  getMemoryDB
}
