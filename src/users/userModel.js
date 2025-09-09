const { baseSchema } = require('@/shared/timestamps')

/**
 * @swagger
 * components:
 *   schemas:
 *     User:
 *       type: object
 *       required:
 *         - name
 *         - email
 *       properties:
 *         _id:
 *           type: string
 *           description: 사용자 고유 ID
 *           example: 507f1f77bcf86cd799439011
 *         name:
 *           type: string
 *           description: 사용자 이름
 *           example: 홍길동
 *         email:
 *           type: string
 *           format: email
 *           description: 이메일 주소
 *           example: hong@example.com
 *         phone:
 *           type: string
 *           description: 전화번호
 *           example: 010-1234-5678
 *         address:
 *           type: string
 *           description: 주소
 *           example: 서울시 강남구
 *         role:
 *           type: string
 *           enum: [user, admin]
 *           description: 사용자 권한
 *           example: user
 *         loginAttempts:
 *           type: number
 *           description: 로그인 시도 횟수
 *           example: 0
 *         lockUntil:
 *           type: string
 *           format: date-time
 *           description: 계정 잠금 해제 시간
 *         lastLogin:
 *           type: string
 *           format: date-time
 *           description: 마지막 로그인 시간
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: 생성일시
 *         updatedAt:
 *           type: string
 *           format: date-time
 *           description: 수정일시
 */

// User 스키마 정의
const userSchema = {
  ...baseSchema,
  username: String, // 사용자명 (고유)
  email: String, // 이메일 (고유)
  password: String, // 비밀번호 (해시화)
  name: String, // 실명
  phone: String, // 전화번호
  address: String, // 주소
  role: { type: String, default: 'user', enum: ['user', 'admin'] }, // 사용자 권한
  loginAttempts: { type: Number, default: 0 }, // 로그인 시도 횟수
  lockUntil: Date, // 계정 잠금 해제 시간
  lastLogin: Date // 마지막 로그인 시간
}

// User 컬렉션 이름
const COLLECTION_NAME = 'users'

// 인덱스 설정 (보안 및 성능 최적화)
const createIndexes = async (db) => {
  const collection = db.collection(COLLECTION_NAME)

  try {
    // 이메일 고유 인덱스
    await collection.createIndex({ email: 1 }, { unique: true })
  } catch (error) {
    if (error.code !== 86) { // IndexKeySpecsConflict가 아닌 경우만 에러 처리
      throw error
    }
  }

  try {
    // 사용자명 고유 인덱스 (선택사항)
    await collection.createIndex({ username: 1 }, { unique: true, sparse: true })
  } catch (error) {
    if (error.code !== 86) { // IndexKeySpecsConflict가 아닌 경우만 에러 처리
      throw error
    }
  }

  try {
    // 계정 잠금 관련 인덱스
    await collection.createIndex({ lockUntil: 1 })
  } catch (error) {
    if (error.code !== 86) { // IndexKeySpecsConflict가 아닌 경우만 에러 처리
      throw error
    }
  }

  try {
    // 마지막 로그인 시간 인덱스
    await collection.createIndex({ lastLogin: 1 })
  } catch (error) {
    if (error.code !== 86) { // IndexKeySpecsConflict가 아닌 경우만 에러 처리
      throw error
    }
  }

  console.log('User collection indexes created successfully')
}

// 계정 잠금 상태 확인
const isAccountLocked = (user) => {
  return !!(user.lockUntil && user.lockUntil > Date.now())
}

// 로그인 시도 증가
const incLoginAttempts = async (db, userId) => {
  const collection = db.collection(COLLECTION_NAME)
  const user = await collection.findOne({ _id: userId })

  if (!user) return null

  // 계정이 이미 잠겨있고 잠금 시간이 지나지 않았다면
  if (user.lockUntil && user.lockUntil < Date.now()) {
    return await collection.updateOne(
      { _id: userId },
      {
        $unset: { lockUntil: 1 },
        $set: { loginAttempts: 1 }
      }
    )
  }

  const updates = { $inc: { loginAttempts: 1 } }

  // 로그인 시도 횟수가 제한에 도달하면 계정 잠금
  if (user.loginAttempts + 1 >= parseInt(process.env.LOGIN_ATTEMPTS_LIMIT || 5) && !isAccountLocked(user)) {
    updates.$set = {
      lockUntil: Date.now() + parseInt(process.env.LOGIN_LOCKOUT_TIME || 900000) // 15분
    }
  }

  return await collection.updateOne({ _id: userId }, updates)
}

// 로그인 성공 시 리셋
const resetLoginAttempts = async (db, userId) => {
  const collection = db.collection(COLLECTION_NAME)
  return await collection.updateOne(
    { _id: userId },
    {
      $unset: { loginAttempts: 1, lockUntil: 1 },
      $set: { lastLogin: new Date() }
    }
  )
}

module.exports = {
  userSchema,
  COLLECTION_NAME,
  createIndexes,
  isAccountLocked,
  incLoginAttempts,
  resetLoginAttempts
}
