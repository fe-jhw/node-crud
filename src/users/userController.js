const BaseController = require('@/core/baseController')
const { createUserSchema, registerUserSchema, loginUserSchema, changePasswordSchema } = require('./userSchema')
const { COLLECTION_NAME } = require('./userModel')
const UserService = require('@/services/userService')
const logger = require('@/shared/logger')

class UserController extends BaseController {
  constructor () {
    super(COLLECTION_NAME, createUserSchema)
    this.userService = new UserService()
  }

  /**
   * @swagger
   * /api/users:
   *   post:
   *     summary: 사용자 생성
   *     tags: [Users]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - name
   *               - email
   *             properties:
   *               name:
   *                 type: string
   *                 example: 홍길동
   *               email:
   *                 type: string
   *                 format: email
   *                 example: hong@example.com
   *               phone:
   *                 type: string
   *                 example: 010-1234-5678
   *               address:
   *                 type: string
   *                 example: 서울시 강남구
   *     responses:
   *       201:
   *         description: 사용자가 성공적으로 생성되었습니다
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiResponse'
   *       400:
   *         description: 잘못된 요청 데이터
   *       500:
   *         description: 서버 오류
   */
  createUser = async (req, res) => {
    try {
      // Zod 검증
      const validatedData = createUserSchema.parse(req.body)

      // Service를 통한 사용자 생성
      const user = await this.userService.createUser(validatedData)

      res.status(201).json({
        success: true,
        data: user
      })
    } catch (error) {
      if (error.name === 'ZodError') {
        return res.status(400).json({
          success: false,
          error: { message: '입력 데이터가 올바르지 않습니다.', details: error.errors }
        })
      }

      res.status(500).json({
        success: false,
        error: { message: error.message || '사용자 생성 중 오류가 발생했습니다.' }
      })
    }
  }

  /**
   * @swagger
   * /api/users:
   *   get:
   *     summary: 사용자 목록 조회
   *     tags: [Users]
   *     responses:
   *       200:
   *         description: 사용자 목록 조회 성공
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                   example: true
   *                 data:
   *                   type: array
   *                   items:
   *                     $ref: '#/components/schemas/User'
   */
  getUsers = async (req, res) => {
    try {
      const users = await this.userService.getUsers()

      res.json({
        success: true,
        data: users
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: { message: '사용자 목록 조회 중 오류가 발생했습니다.' }
      })
    }
  }

  /**
   * @swagger
   * /api/users/{id}:
   *   get:
   *     summary: 사용자 조회
   *     tags: [Users]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: 사용자 ID
   *     responses:
   *       200:
   *         description: 사용자 조회 성공
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiResponse'
   *       404:
   *         description: 사용자를 찾을 수 없습니다
   *       500:
   *         description: 서버 오류
   */
  getUserById = async (req, res) => {
    try {
      const { id } = req.params
      const user = await this.userService.getUserById(id)

      if (!user) {
        return res.status(404).json({
          success: false,
          error: { message: '사용자를 찾을 수 없습니다.' }
        })
      }

      res.json({
        success: true,
        data: user
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: { message: '사용자 조회 중 오류가 발생했습니다.' }
      })
    }
  }

  /**
   * @swagger
   * /api/users/{id}:
   *   put:
   *     summary: 사용자 수정
   *     tags: [Users]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: 사용자 ID
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               name:
   *                 type: string
   *                 example: 김철수
   *               email:
   *                 type: string
   *                 format: email
   *                 example: kim@example.com
   *               phone:
   *                 type: string
   *                 example: 010-9876-5432
   *               address:
   *                 type: string
   *                 example: 부산시 해운대구
   *     responses:
   *       200:
   *         description: 사용자가 성공적으로 수정되었습니다
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiResponse'
   *       404:
   *         description: 사용자를 찾을 수 없습니다
   *       500:
   *         description: 서버 오류
   */
  updateUser = async (req, res) => {
    try {
      const { id } = req.params
      const updateData = req.body

      const updatedUser = await this.userService.updateUser(id, updateData)

      if (!updatedUser) {
        return res.status(404).json({
          success: false,
          error: { message: '사용자를 찾을 수 없습니다.' }
        })
      }

      res.json({
        success: true,
        data: updatedUser
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: { message: error.message || '사용자 수정 중 오류가 발생했습니다.' }
      })
    }
  }

  /**
   * @swagger
   * /api/users/{id}:
   *   delete:
   *     summary: 사용자 삭제
   *     tags: [Users]
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *         description: 사용자 ID
   *     responses:
   *       200:
   *         description: 사용자가 성공적으로 삭제되었습니다
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ApiResponse'
   *       404:
   *         description: 사용자를 찾을 수 없습니다
   *       500:
   *         description: 서버 오류
   */
  deleteUser = async (req, res) => {
    try {
      const { id } = req.params
      const deleted = await this.userService.delete(id)

      if (!deleted) {
        return res.status(404).json({
          success: false,
          error: { message: '사용자를 찾을 수 없습니다.' }
        })
      }

      res.json({
        success: true,
        message: '사용자가 성공적으로 삭제되었습니다.'
      })
    } catch (error) {
      res.status(500).json({
        success: false,
        error: { message: '사용자 삭제 중 오류가 발생했습니다.' }
      })
    }
  }

  /**
   * @swagger
   * /api/auth/register:
   *   post:
   *     summary: 사용자 회원가입
   *     tags: [Auth]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - username
   *               - email
   *               - password
   *               - name
   *             properties:
   *               username:
   *                 type: string
   *                 example: hong123
   *               email:
   *                 type: string
   *                 format: email
   *                 example: hong@example.com
   *               password:
   *                 type: string
   *                 example: Password123!
   *               name:
   *                 type: string
   *                 example: 홍길동
   *               phone:
   *                 type: string
   *                 example: 010-1234-5678
   *               address:
   *                 type: string
   *                 example: 서울시 강남구
   *     responses:
   *       201:
   *         description: 회원가입 성공
   *       400:
   *         description: 잘못된 요청 데이터
   *       409:
   *         description: 이미 존재하는 사용자
   */
  registerUser = async (req, res) => {
    try {
      // Zod 검증
      const validatedData = registerUserSchema.parse(req.body)

      // Service를 통한 사용자 생성
      const user = await this.userService.createUser(validatedData)

      res.status(201).json({
        success: true,
        data: user,
        message: '회원가입이 완료되었습니다.'
      })
    } catch (error) {
      if (error.name === 'ZodError') {
        return res.status(400).json({
          success: false,
          error: { message: '입력 데이터가 올바르지 않습니다.', details: error.errors }
        })
      }

      if (error.message.includes('이미 사용 중인')) {
        return res.status(409).json({
          success: false,
          error: { message: error.message }
        })
      }

      logger.error('회원가입 실패:', error)
      res.status(500).json({
        success: false,
        error: { message: '회원가입 중 오류가 발생했습니다.' }
      })
    }
  }

  /**
   * @swagger
   * /api/auth/login:
   *   post:
   *     summary: 사용자 로그인
   *     tags: [Auth]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - email
   *               - password
   *             properties:
   *               email:
   *                 type: string
   *                 format: email
   *                 example: hong@example.com
   *               password:
   *                 type: string
   *                 example: Password123!
   *     responses:
   *       200:
   *         description: 로그인 성공
   *       400:
   *         description: 잘못된 요청 데이터
   *       401:
   *         description: 인증 실패
   *       423:
   *         description: 계정 잠금
   */
  loginUser = async (req, res) => {
    try {
      // Zod 검증
      const { email, password } = loginUserSchema.parse(req.body)

      // Service를 통한 로그인 처리
      const result = await this.userService.loginUser(email, password)

      // 세션에 사용자 정보 저장
      req.session.userId = result.user._id
      req.session.userRole = result.user.role
      req.session.isAuthenticated = true

      // 세션 저장
      req.session.save((err) => {
        if (err) {
          logger.error('세션 저장 실패:', err)
          return res.status(500).json({
            success: false,
            error: { message: '로그인 처리 중 오류가 발생했습니다.' }
          })
        }

        res.json({
          success: true,
          data: {
            user: result.user,
            token: result.token
          },
          message: '로그인에 성공했습니다.'
        })
      })
    } catch (error) {
      if (error.name === 'ZodError') {
        return res.status(400).json({
          success: false,
          error: { message: '입력 데이터가 올바르지 않습니다.', details: error.errors }
        })
      }

      if (error.message.includes('계정이 잠겼습니다')) {
        return res.status(423).json({
          success: false,
          error: { message: error.message }
        })
      }

      if (error.message.includes('이메일 또는 비밀번호')) {
        return res.status(401).json({
          success: false,
          error: { message: error.message }
        })
      }

      logger.error('로그인 실패:', error)
      res.status(500).json({
        success: false,
        error: { message: '로그인 중 오류가 발생했습니다.' }
      })
    }
  }

  /**
   * @swagger
   * /api/auth/logout:
   *   post:
   *     summary: 사용자 로그아웃
   *     tags: [Auth]
   *     responses:
   *       200:
   *         description: 로그아웃 성공
   *       401:
   *         description: 인증되지 않은 사용자
   */
  logoutUser = async (req, res) => {
    try {
      if (!req.session || !req.session.userId) {
        return res.status(401).json({
          success: false,
          error: { message: '로그인되어 있지 않습니다.' }
        })
      }

      const userId = req.session.userId

      // 세션 삭제
      req.session.destroy(async (err) => {
        if (err) {
          logger.error('세션 삭제 실패:', err)
          return res.status(500).json({
            success: false,
            error: { message: '로그아웃 처리 중 오류가 발생했습니다.' }
          })
        }

        // 로그아웃 로그 기록
        await this.userService.logoutUser(userId)

        res.json({
          success: true,
          message: '로그아웃되었습니다.'
        })
      })
    } catch (error) {
      logger.error('로그아웃 실패:', error)
      res.status(500).json({
        success: false,
        error: { message: '로그아웃 중 오류가 발생했습니다.' }
      })
    }
  }

  /**
   * @swagger
   * /api/auth/me:
   *   get:
   *     summary: 현재 로그인된 사용자 정보 조회
   *     tags: [Auth]
   *     responses:
   *       200:
   *         description: 사용자 정보 조회 성공
   *       401:
   *         description: 인증되지 않은 사용자
   */
  getCurrentUser = async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: '인증이 필요합니다.' }
        })
      }

      res.json({
        success: true,
        data: req.user
      })
    } catch (error) {
      logger.error('현재 사용자 정보 조회 실패:', error)
      res.status(500).json({
        success: false,
        error: { message: '사용자 정보 조회 중 오류가 발생했습니다.' }
      })
    }
  }

  /**
   * @swagger
   * /api/auth/change-password:
   *   post:
   *     summary: 비밀번호 변경
   *     tags: [Auth]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - currentPassword
   *               - newPassword
   *             properties:
   *               currentPassword:
   *                 type: string
   *                 example: OldPassword123!
   *               newPassword:
   *                 type: string
   *                 example: NewPassword123!
   *     responses:
   *       200:
   *         description: 비밀번호 변경 성공
   *       400:
   *         description: 잘못된 요청 데이터
   *       401:
   *         description: 인증되지 않은 사용자 또는 현재 비밀번호 불일치
   */
  changePassword = async (req, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: { message: '인증이 필요합니다.' }
        })
      }

      // Zod 검증
      const { currentPassword, newPassword } = changePasswordSchema.parse(req.body)

      // Service를 통한 비밀번호 변경
      await this.userService.changePassword(req.user._id, currentPassword, newPassword)

      res.json({
        success: true,
        message: '비밀번호가 성공적으로 변경되었습니다.'
      })
    } catch (error) {
      if (error.name === 'ZodError') {
        return res.status(400).json({
          success: false,
          error: { message: '입력 데이터가 올바르지 않습니다.', details: error.errors }
        })
      }

      if (error.message.includes('현재 비밀번호')) {
        return res.status(401).json({
          success: false,
          error: { message: error.message }
        })
      }

      logger.error('비밀번호 변경 실패:', error)
      res.status(500).json({
        success: false,
        error: { message: '비밀번호 변경 중 오류가 발생했습니다.' }
      })
    }
  }

  // Base Controller의 getDB 메서드 접근을 위한 헬퍼
  getDB () {
    const { getDB } = require('@/shared/database')
    return getDB()
  }
}

module.exports = UserController
