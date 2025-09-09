const { getDB } = require('@/shared/database')
const { createTimestamps, createId, updateTimestamps } = require('@/shared/timestamps')
const { ObjectId } = require('mongodb')

class BaseController {
  constructor (collectionName, schema) {
    this.collectionName = collectionName
    this.schema = schema
  }

  // ObjectId 변환 및 유효성 검사 헬퍼 함수
  validateAndConvertId (id) {
    try {
      return new ObjectId(id)
    } catch (error) {
      throw new Error('유효하지 않은 ID 형식입니다.')
    }
  }

  // 공통 생성 로직
  async create (req, res, transformData = null) {
    try {
      const db = getDB()
      const data = req.body

      // 스키마 검증
      const validatedData = this.schema.parse(data)

      // 데이터 변환 (필요시)
      const finalData = transformData ? transformData(validatedData) : validatedData

      const newItem = {
        _id: createId(),
        ...finalData,
        ...createTimestamps()
      }

      const result = await db.collection(this.collectionName).insertOne(newItem)

      res.status(201).json({
        success: true,
        data: {
          _id: result.insertedId,
          ...newItem
        }
      })
    } catch (error) {
      if (error.name === 'ZodError') {
        return res.status(400).json({
          success: false,
          error: {
            message: '입력 데이터가 올바르지 않습니다.',
            details: error.errors
          }
        })
      }

      res.status(500).json({
        success: false,
        error: { message: '생성 중 오류가 발생했습니다.' }
      })
    }
  }

  // 공통 조회 로직 (전체)
  async getAll (req, res, filter = {}, projection = null, sort = { createdAt: -1 }) {
    try {
      const db = getDB()
      const items = await db.collection(this.collectionName)
        .find(filter, projection)
        .sort(sort)
        .toArray()

      res.json({
        success: true,
        data: items
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: { message: '조회 중 오류가 발생했습니다.' }
      })
    }
  }

  // 공통 조회 로직 (단일)
  async getById (req, res, projection = null) {
    try {
      const db = getDB()
      const { id } = req.params

      const objectId = this.validateAndConvertId(id)

      const item = await db.collection(this.collectionName).findOne(
        { _id: objectId },
        projection || {}
      )

      if (!item) {
        return res.status(404).json({
          success: false,
          error: { message: '데이터를 찾을 수 없습니다.' }
        })
      }

      res.json({
        success: true,
        data: item
      })
    } catch (error) {
      if (error.message === '유효하지 않은 ID 형식입니다.') {
        return res.status(400).json({
          success: false,
          error: { message: error.message }
        })
      }

      res.status(500).json({
        success: false,
        error: { message: '조회 중 오류가 발생했습니다.' }
      })
    }
  }

  // 공통 수정 로직
  async update (req, res, transformData = null) {
    try {
      const db = getDB()
      const { id } = req.params
      const updateData = req.body

      const objectId = this.validateAndConvertId(id)

      // 데이터 변환 (필요시)
      const finalData = transformData ? transformData(updateData) : updateData

      const result = await db.collection(this.collectionName).updateOne(
        { _id: objectId },
        { $set: { ...finalData, ...updateTimestamps() } }
      )

      if (result.matchedCount === 0) {
        return res.status(404).json({
          success: false,
          error: { message: '데이터를 찾을 수 없습니다.' }
        })
      }

      res.json({
        success: true,
        message: '데이터가 수정되었습니다.'
      })
    } catch (error) {
      if (error.message === '유효하지 않은 ID 형식입니다.') {
        return res.status(400).json({
          success: false,
          error: { message: error.message }
        })
      }

      res.status(500).json({
        success: false,
        error: { message: '수정 중 오류가 발생했습니다.' }
      })
    }
  }

  // 공통 삭제 로직
  async delete (req, res) {
    try {
      const db = getDB()
      const { id } = req.params

      const objectId = this.validateAndConvertId(id)

      const result = await db.collection(this.collectionName).deleteOne({ _id: objectId })

      if (result.deletedCount === 0) {
        return res.status(404).json({
          success: false,
          error: { message: '데이터를 찾을 수 없습니다.' }
        })
      }

      res.json({
        success: true,
        message: '데이터가 삭제되었습니다.'
      })
    } catch (error) {
      if (error.message === '유효하지 않은 ID 형식입니다.') {
        return res.status(400).json({
          success: false,
          error: { message: error.message }
        })
      }

      res.status(500).json({
        success: false,
        error: { message: '삭제 중 오류가 발생했습니다.' }
      })
    }
  }
}

module.exports = BaseController
