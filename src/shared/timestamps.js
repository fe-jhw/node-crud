const { ObjectId } = require('mongodb')

// 공통 타임스탬프 필드 생성
const createTimestamps = () => ({
  createdAt: new Date(),
  updatedAt: new Date()
})

// 업데이트 시 타임스탬프 업데이트
const updateTimestamps = () => ({
  updatedAt: new Date()
})

// ObjectId 생성
const createId = () => new ObjectId()

// 기본 스키마 필드 (타임스탬프 포함)
const baseSchema = {
  _id: ObjectId,
  createdAt: Date,
  updatedAt: Date
}

module.exports = {
  createTimestamps,
  updateTimestamps,
  createId,
  baseSchema
}
