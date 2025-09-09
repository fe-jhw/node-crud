const { createTimestamps, updateTimestamps, createId, baseSchema } = require('@/shared/timestamps')
const { ObjectId } = require('mongodb')

describe('Timestamps Utils', () => {
  describe('createTimestamps', () => {
    it('should return object with createdAt and updatedAt', () => {
      const timestamps = createTimestamps()

      expect(timestamps).toHaveProperty('createdAt')
      expect(timestamps).toHaveProperty('updatedAt')
      expect(timestamps.createdAt).toBeInstanceOf(Date)
      expect(timestamps.updatedAt).toBeInstanceOf(Date)
    })

    it('should set createdAt and updatedAt to current time', () => {
      const before = new Date()
      const timestamps = createTimestamps()
      const after = new Date()

      expect(timestamps.createdAt.getTime()).toBeGreaterThanOrEqual(before.getTime())
      expect(timestamps.createdAt.getTime()).toBeLessThanOrEqual(after.getTime())
      expect(timestamps.updatedAt.getTime()).toBeGreaterThanOrEqual(before.getTime())
      expect(timestamps.updatedAt.getTime()).toBeLessThanOrEqual(after.getTime())
    })

    it('should have same createdAt and updatedAt values', () => {
      const timestamps = createTimestamps()

      expect(timestamps.createdAt.getTime()).toBe(timestamps.updatedAt.getTime())
    })
  })

  describe('updateTimestamps', () => {
    it('should return object with only updatedAt', () => {
      const timestamps = updateTimestamps()

      expect(timestamps).toHaveProperty('updatedAt')
      expect(timestamps).not.toHaveProperty('createdAt')
      expect(timestamps.updatedAt).toBeInstanceOf(Date)
    })

    it('should set updatedAt to current time', () => {
      const before = new Date()
      const timestamps = updateTimestamps()
      const after = new Date()

      expect(timestamps.updatedAt.getTime()).toBeGreaterThanOrEqual(before.getTime())
      expect(timestamps.updatedAt.getTime()).toBeLessThanOrEqual(after.getTime())
    })
  })

  describe('createId', () => {
    it('should return ObjectId instance', () => {
      const id = createId()

      expect(id).toBeInstanceOf(ObjectId)
    })

    it('should return unique ObjectId each time', () => {
      const id1 = createId()
      const id2 = createId()

      expect(id1.toString()).not.toBe(id2.toString())
    })

    it('should return valid ObjectId string', () => {
      const id = createId()

      expect(ObjectId.isValid(id.toString())).toBe(true)
    })
  })

  describe('baseSchema', () => {
    it('should contain required timestamp fields', () => {
      expect(baseSchema).toHaveProperty('_id')
      expect(baseSchema).toHaveProperty('createdAt')
      expect(baseSchema).toHaveProperty('updatedAt')
    })

    it('should have correct field types', () => {
      expect(baseSchema._id).toBe(ObjectId)
      expect(baseSchema.createdAt).toBe(Date)
      expect(baseSchema.updatedAt).toBe(Date)
    })
  })
})
