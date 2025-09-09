const logger = require('@/shared/logger')

/**
 * 상세한 요청/응답 로깅 미들웨어
 * 요청 헤더, 바디, 응답 상태코드, 응답 바디 등을 로깅
 */
const requestLogger = (req, res, next) => {
  const startTime = Date.now()

  // 요청 정보 수집
  const requestInfo = {
    method: req.method,
    url: req.url,
    originalUrl: req.originalUrl,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    headers: {
      ...req.headers,
      // 민감한 정보는 마스킹
      authorization: req.headers.authorization ? '[REDACTED]' : undefined,
      cookie: req.headers.cookie ? '[REDACTED]' : undefined
    },
    query: req.query,
    params: req.params,
    body: req.body,
    timestamp: new Date().toISOString()
  }

  // 요청 로깅
  logger.info('📥 Incoming Request', requestInfo)

  // 응답을 가로채기 위한 변수들
  const originalSend = res.send
  const originalJson = res.json
  let responseBody = null

  // res.send 가로채기
  res.send = function (body) {
    responseBody = body
    return originalSend.call(this, body)
  }

  // res.json 가로채기
  res.json = function (body) {
    responseBody = body
    return originalJson.call(this, body)
  }

  // 응답 완료 시 로깅
  res.on('finish', () => {
    const duration = Date.now() - startTime

    const responseInfo = {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      statusMessage: res.statusMessage,
      duration: `${duration}ms`,
      responseHeaders: res.getHeaders(),
      responseBody,
      timestamp: new Date().toISOString()
    }

    // 상태코드에 따른 로그 레벨 결정
    if (res.statusCode >= 400) {
      logger.error('📤 Outgoing Response (Error)', responseInfo)
    } else {
      logger.info('📤 Outgoing Response', responseInfo)
    }
  })

  next()
}

module.exports = requestLogger
