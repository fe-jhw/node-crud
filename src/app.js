require('module-alias/register')

const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const rateLimit = require('express-rate-limit')
const session = require('express-session')
const MongoStore = require('connect-mongo')
require('dotenv').config()

const logger = require('@/shared/logger')
const { connectDB, getDB } = require('@/shared/database')
const errorHandler = require('@/middleware/errorHandler')
const notFound = require('@/middleware/notFound')
const requestLogger = require('@/middleware/requestLogger')
const metricsMiddleware = require('@/middleware/metricsMiddleware')
const { swaggerUi, specs } = require('@/config/swagger')
const { createIndexes } = require('@/users/userModel')

const app = express()
const PORT = process.env.PORT || 3000

// 보안 미들웨어
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
}))

// CORS 설정
app.use(cors())

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15분
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // 최대 100개 요청
  message: '너무 많은 요청이 발생했습니다. 잠시 후 다시 시도해주세요.'
})
app.use('/api/', limiter)

// 상세 로깅 미들웨어
app.use(requestLogger)

// 세션 설정 (보안 강화)
app.use(session({
  secret: process.env.SESSION_SECRET || 'fallback-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI,
    touchAfter: 24 * 3600, // 24시간마다 터치 (성능 최적화)
    ttl: parseInt(process.env.SESSION_MAX_AGE) || 86400000, // 24시간
    autoIndex: false, // 인덱스 자동 생성 비활성화
    crypto: {
      secret: process.env.SESSION_SECRET || 'fallback-secret-key-change-in-production'
    }
  }),
  cookie: {
    secure: process.env.NODE_ENV === 'production', // HTTPS에서만 전송
    httpOnly: true, // XSS 공격 방지
    maxAge: parseInt(process.env.SESSION_MAX_AGE) || 86400000, // 24시간
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax' // CSRF 방지
  },
  name: 'sessionId', // 기본 세션 쿠키명 변경 (보안)
  rolling: true, // 요청할 때마다 세션 만료시간 갱신
  unset: 'destroy' // 세션 삭제 시 완전 제거
}))

// Body parser
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

// 정적 파일 서빙 (CSS, JS, 이미지 등)
app.use('/public', express.static('src/public'))

// 메트릭 수집 미들웨어 (모든 요청에 대해 메트릭 수집)
app.use(metricsMiddleware)

// 기본 라우트
app.get('/', (req, res) => {
  res.json({
    message: '노드 CRUD API 서버에 오신 것을 환영합니다!',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      products: '/api/products',
      cart: '/api/cart',
      docs: '/api-docs',
      health: '/api/health',
      metrics: '/api/metrics',
      dashboard: '/api/dashboard'
    },
    features: {
      authentication: '세션 기반 인증',
      authorization: '역할 기반 접근 제어',
      security: 'Rate limiting, CSRF 보호, XSS 방지'
    }
  })
})

// Swagger API 문서
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, {
  explorer: true,
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'Node CRUD API Documentation'
}))

// API 라우트
const apiRoutes = require('@/routes')
app.use('/api', apiRoutes)

// 404 핸들러
app.use(notFound)

// 에러 핸들러
app.use(errorHandler)

// 서버 시작
const startServer = async () => {
  try {
    // MongoDB 연결
    await connectDB()

    // 사용자 컬렉션 인덱스 생성
    const db = getDB()
    await createIndexes(db)

    app.listen(PORT, () => {
      logger.info(`🚀 서버가 포트 ${PORT}에서 실행 중입니다.`)
      logger.info(`📖 API 문서: http://localhost:${PORT}/api-docs`)
      logger.info('🔐 세션 관리: MongoDB 세션 스토어 활성화')
    })
  } catch (error) {
    logger.error('서버 시작 실패:', error)
    process.exit(1)
  }
}

startServer()
