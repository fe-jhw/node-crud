const { MongoClient } = require('mongodb')
const logger = require('./logger')

let client
let db

const connectDB = async (retries = 5, delay = 2000) => {
  for (let i = 0; i < retries; i++) {
    try {
      client = new MongoClient(process.env.MONGODB_URI)

      await client.connect()
      // MONGODB_URI에서 데이터베이스 이름 추출
      const dbName = process.env.MONGODB_URI.split('/').pop().split('?')[0] || 'node-crud'
      db = client.db(dbName)

      logger.info('MongoDB 연결 성공')

      // 연결 테스트
      await db.command({ ping: 1 })
      logger.info('MongoDB ping 성공')

      // Graceful shutdown
      process.on('SIGINT', async () => {
        await client.close()
        logger.info('MongoDB 연결이 정상적으로 종료되었습니다.')
        process.exit(0)
      })
      return
    } catch (error) {
      logger.error(`MongoDB 연결 실패 (시도 ${i + 1}/${retries}):`, error.message)
      if (i === retries - 1) {
        logger.error('MongoDB 연결 최종 실패:', error)
        process.exit(1)
      }
      logger.info(`${delay}ms 후 재시도...`)
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
}

const getDB = () => {
  if (!db) {
    throw new Error('데이터베이스가 연결되지 않았습니다.')
  }
  return db
}

const setDB = (newDB) => {
  db = newDB
}

const getClient = () => {
  if (!client) {
    throw new Error('MongoDB 클라이언트가 연결되지 않았습니다.')
  }
  return client
}

module.exports = { connectDB, getDB, setDB, getClient }
