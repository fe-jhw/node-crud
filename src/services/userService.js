const BaseService = require('./baseService')
const logger = require('@/shared/logger')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { isAccountLocked, incLoginAttempts, resetLoginAttempts } = require('@/users/userModel')

/**
 * UserService - 사용자 관련 비즈니스 로직
 */
class UserService extends BaseService {
  constructor () {
    super('users')
  }

  /**
   * 사용자 생성 (중복 검사 포함)
   * @param {Object} userData - 사용자 데이터
   * @returns {Promise<Object>} 생성된 사용자
   */
  async createUser (userData) {
    try {
      // 이메일 중복 검사
      const existingUser = await this.collection.findOne({
        $or: [
          { email: userData.email },
          { username: userData.username }
        ]
      })

      if (existingUser) {
        if (existingUser.email === userData.email) {
          throw new Error('이미 사용 중인 이메일입니다.')
        }
        if (existingUser.username === userData.username) {
          throw new Error('이미 사용 중인 사용자명입니다.')
        }
      }

      // 비밀번호 해시화
      const hashedPassword = await this.hashPassword(userData.password)
      const userWithHashedPassword = {
        ...userData,
        password: hashedPassword
      }

      const user = await this.create(userWithHashedPassword)
      logger.info('사용자 생성 성공:', { userId: user._id, username: user.username })

      // 비밀번호 제외하고 반환
      const { password, ...userWithoutPassword } = user
      return userWithoutPassword
    } catch (error) {
      logger.error('사용자 생성 실패:', error)
      throw error
    }
  }

  /**
   * 사용자 목록 조회 (비밀번호 제외)
   * @param {Object} filter - 필터 조건
   * @param {Object} options - 옵션
   * @returns {Promise<Array>} 사용자 목록
   */
  async getUsers (filter = {}, options = {}) {
    try {
      const users = await this.findAll(filter, options)

      // 비밀번호 제외하고 반환
      return users.map(user => {
        const { password, ...userWithoutPassword } = user
        return userWithoutPassword
      })
    } catch (error) {
      logger.error('사용자 목록 조회 실패:', error)
      throw error
    }
  }

  /**
   * 사용자 조회 (비밀번호 제외)
   * @param {string} id - 사용자 ID
   * @returns {Promise<Object|null>} 사용자 정보
   */
  async getUserById (id) {
    try {
      const user = await this.findById(id)

      if (user) {
        const { password, ...userWithoutPassword } = user
        return userWithoutPassword
      }

      return null
    } catch (error) {
      logger.error('사용자 조회 실패:', error)
      throw error
    }
  }

  /**
   * 사용자 업데이트
   * @param {string} id - 사용자 ID
   * @param {Object} updateData - 업데이트할 데이터
   * @returns {Promise<Object|null>} 업데이트된 사용자
   */
  async updateUser (id, updateData) {
    try {
      // 비밀번호가 포함된 경우 해시화
      if (updateData.password) {
        updateData.password = await this.hashPassword(updateData.password)
      }

      const updatedUser = await this.update(id, updateData)

      if (updatedUser) {
        const { password, ...userWithoutPassword } = updatedUser
        return userWithoutPassword
      }

      return null
    } catch (error) {
      logger.error('사용자 업데이트 실패:', error)
      throw error
    }
  }

  /**
   * 이메일로 사용자 조회
   * @param {string} email - 이메일
   * @returns {Promise<Object|null>} 사용자 정보
   */
  async getUserByEmail (email) {
    try {
      const user = await this.collection.findOne({ email })
      return user
    } catch (error) {
      logger.error('이메일로 사용자 조회 실패:', error)
      throw error
    }
  }

  /**
   * 사용자명으로 사용자 조회
   * @param {string} username - 사용자명
   * @returns {Promise<Object|null>} 사용자 정보
   */
  async getUserByUsername (username) {
    try {
      const user = await this.collection.findOne({ username })
      return user
    } catch (error) {
      logger.error('사용자명으로 사용자 조회 실패:', error)
      throw error
    }
  }

  /**
   * 비밀번호 해시화 (bcrypt 사용)
   * @param {string} password - 원본 비밀번호
   * @returns {Promise<string>} 해시된 비밀번호
   */
  async hashPassword (password) {
    const saltRounds = parseInt(process.env.BCRYPT_ROUNDS) || 12
    return await bcrypt.hash(password, saltRounds)
  }

  /**
   * 비밀번호 검증 (bcrypt 사용)
   * @param {string} password - 원본 비밀번호
   * @param {string} hashedPassword - 해시된 비밀번호
   * @returns {Promise<boolean>} 검증 결과
   */
  async verifyPassword (password, hashedPassword) {
    return await bcrypt.compare(password, hashedPassword)
  }

  /**
   * 사용자 로그인
   * @param {string} email - 이메일
   * @param {string} password - 비밀번호
   * @returns {Promise<Object>} 로그인 결과
   */
  async loginUser (email, password) {
    try {
      // 이메일로 사용자 조회
      const user = await this.getUserByEmail(email.toLowerCase())

      if (!user) {
        throw new Error('이메일 또는 비밀번호가 올바르지 않습니다.')
      }

      // 계정 잠금 상태 확인
      if (isAccountLocked(user)) {
        const lockTime = Math.ceil((user.lockUntil - Date.now()) / 60000) // 분 단위
        throw new Error(`계정이 잠겼습니다. ${lockTime}분 후에 다시 시도해주세요.`)
      }

      // 비밀번호 검증
      const isPasswordValid = await this.verifyPassword(password, user.password)

      if (!isPasswordValid) {
        // 로그인 실패 시도 증가
        await incLoginAttempts(this.db, user._id)
        throw new Error('이메일 또는 비밀번호가 올바르지 않습니다.')
      }

      // 로그인 성공 시 시도 횟수 리셋
      await resetLoginAttempts(this.db, user._id)

      // JWT 토큰 생성
      const token = this.generateToken(user)

      // 비밀번호 제외하고 사용자 정보 반환
      const { password: _, ...userWithoutPassword } = user

      logger.info('사용자 로그인 성공:', { userId: user._id, email: user.email })

      return {
        user: userWithoutPassword,
        token
      }
    } catch (error) {
      logger.error('사용자 로그인 실패:', { email, error: error.message })
      throw error
    }
  }

  /**
   * JWT 토큰 생성
   * @param {Object} user - 사용자 정보
   * @returns {string} JWT 토큰
   */
  generateToken (user) {
    const payload = {
      userId: user._id,
      email: user.email,
      role: user.role
    }

    const options = {
      expiresIn: process.env.SESSION_MAX_AGE || '24h',
      issuer: 'node-crud-app',
      audience: 'node-crud-users'
    }

    return jwt.sign(payload, process.env.JWT_SECRET, options)
  }

  /**
   * JWT 토큰 검증
   * @param {string} token - JWT 토큰
   * @returns {Promise<Object>} 검증된 토큰 페이로드
   */
  async verifyToken (token) {
    try {
      return jwt.verify(token, process.env.JWT_SECRET, {
        issuer: 'node-crud-app',
        audience: 'node-crud-users'
      })
    } catch (error) {
      throw new Error('유효하지 않은 토큰입니다.')
    }
  }

  /**
   * 비밀번호 변경
   * @param {string} userId - 사용자 ID
   * @param {string} currentPassword - 현재 비밀번호
   * @param {string} newPassword - 새 비밀번호
   * @returns {Promise<boolean>} 변경 성공 여부
   */
  async changePassword (userId, currentPassword, newPassword) {
    try {
      const user = await this.findById(userId)

      if (!user) {
        throw new Error('사용자를 찾을 수 없습니다.')
      }

      // 현재 비밀번호 검증
      const isCurrentPasswordValid = await this.verifyPassword(currentPassword, user.password)

      if (!isCurrentPasswordValid) {
        throw new Error('현재 비밀번호가 올바르지 않습니다.')
      }

      // 새 비밀번호 해시화
      const hashedNewPassword = await this.hashPassword(newPassword)

      // 비밀번호 업데이트
      await this.update(userId, { password: hashedNewPassword })

      logger.info('비밀번호 변경 성공:', { userId })

      return true
    } catch (error) {
      logger.error('비밀번호 변경 실패:', { userId, error: error.message })
      throw error
    }
  }

  /**
   * 사용자 로그아웃 (세션 무효화)
   * @param {string} userId - 사용자 ID
   * @returns {Promise<boolean>} 로그아웃 성공 여부
   */
  async logoutUser (userId) {
    try {
      // 실제로는 세션 스토어에서 세션을 삭제하거나 무효화
      // 여기서는 로그만 기록
      logger.info('사용자 로그아웃:', { userId })
      return true
    } catch (error) {
      logger.error('사용자 로그아웃 실패:', { userId, error: error.message })
      throw error
    }
  }
}

module.exports = UserService
