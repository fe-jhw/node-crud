const { getDB } = require('@/shared/database')
const { createTimestamps, updateTimestamps } = require('@/shared/timestamps')
const logger = require('@/shared/logger')

/**
 * BaseService - 모든 Service의 기본 클래스
 * 공통 CRUD 로직과 비즈니스 로직을 제공
 */
class BaseService {
  constructor (collectionName) {
    this.collectionName = collectionName
    this._db = null
    this._collection = null
  }

  get db () {
    if (!this._db) {
      this._db = getDB()
    }
    return this._db
  }

  get collection () {
    if (!this._collection) {
      this._collection = this.db.collection(this.collectionName)
    }
    return this._collection
  }

  /**
   * 문서 생성
   * @param {Object} data - 생성할 데이터
   * @returns {Promise<Object>} 생성된 문서
   */
  async create (data) {
    try {
      const document = {
        ...data,
        ...createTimestamps()
      }

      const result = await this.collection.insertOne(document)
      logger.info(`${this.collectionName} 생성 성공:`, { id: result.insertedId })

      return {
        _id: result.insertedId,
        ...document
      }
    } catch (error) {
      logger.error(`${this.collectionName} 생성 실패:`, error)
      throw error
    }
  }

  /**
   * 모든 문서 조회 (페이지네이션 지원)
   * @param {Object} filter - 필터 조건
   * @param {Object} options - 옵션 (skip, limit, sort)
   * @returns {Promise<Array>} 문서 배열
   */
  async findAll (filter = {}, options = {}) {
    try {
      const { skip = 0, limit = 0, sort = {} } = options

      const cursor = this.collection
        .find(filter)
        .skip(skip)
        .limit(limit)
        .sort(sort)

      const documents = await cursor.toArray()
      logger.info(`${this.collectionName} 조회 성공:`, { count: documents.length })

      return documents
    } catch (error) {
      logger.error(`${this.collectionName} 조회 실패:`, error)
      throw error
    }
  }

  /**
   * ID로 문서 조회
   * @param {string} id - 문서 ID
   * @returns {Promise<Object|null>} 문서 또는 null
   */
  async findById (id) {
    try {
      const { ObjectId } = require('mongodb')
      const document = await this.collection.findOne({ _id: new ObjectId(id) })

      if (document) {
        logger.info(`${this.collectionName} ID 조회 성공:`, { id })
      } else {
        logger.warn(`${this.collectionName} ID 조회 실패 - 문서 없음:`, { id })
      }

      return document
    } catch (error) {
      logger.error(`${this.collectionName} ID 조회 실패:`, error)
      throw error
    }
  }

  /**
   * 문서 업데이트
   * @param {string} id - 문서 ID
   * @param {Object} data - 업데이트할 데이터
   * @returns {Promise<Object|null>} 업데이트된 문서 또는 null
   */
  async update (id, data) {
    try {
      const { ObjectId } = require('mongodb')
      const updateData = {
        ...data,
        ...updateTimestamps()
      }

      const result = await this.collection.findOneAndUpdate(
        { _id: new ObjectId(id) },
        { $set: updateData },
        { returnDocument: 'after' }
      )

      if (result) {
        logger.info(`${this.collectionName} 업데이트 성공:`, { id })
        return result
      } else {
        logger.warn(`${this.collectionName} 업데이트 실패 - 문서 없음:`, { id })
        return null
      }
    } catch (error) {
      logger.error(`${this.collectionName} 업데이트 실패:`, error)
      throw error
    }
  }

  /**
   * 문서 삭제
   * @param {string} id - 문서 ID
   * @returns {Promise<boolean>} 삭제 성공 여부
   */
  async delete (id) {
    try {
      const { ObjectId } = require('mongodb')
      const result = await this.collection.deleteOne({ _id: new ObjectId(id) })

      if (result.deletedCount > 0) {
        logger.info(`${this.collectionName} 삭제 성공:`, { id })
        return true
      } else {
        logger.warn(`${this.collectionName} 삭제 실패 - 문서 없음:`, { id })
        return false
      }
    } catch (error) {
      logger.error(`${this.collectionName} 삭제 실패:`, error)
      throw error
    }
  }

  /**
   * 문서 개수 조회
   * @param {Object} filter - 필터 조건
   * @returns {Promise<number>} 문서 개수
   */
  async count (filter = {}) {
    try {
      const count = await this.collection.countDocuments(filter)
      logger.info(`${this.collectionName} 개수 조회 성공:`, { count })
      return count
    } catch (error) {
      logger.error(`${this.collectionName} 개수 조회 실패:`, error)
      throw error
    }
  }

  /**
   * 문서 존재 여부 확인
   * @param {Object} filter - 필터 조건
   * @returns {Promise<boolean>} 존재 여부
   */
  async exists (filter) {
    try {
      const document = await this.collection.findOne(filter, { projection: { _id: 1 } })
      return !!document
    } catch (error) {
      logger.error(`${this.collectionName} 존재 확인 실패:`, error)
      throw error
    }
  }
}

module.exports = BaseService
