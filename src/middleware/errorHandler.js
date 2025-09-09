const logger = require('@/shared/logger')

const errorHandler = (err, req, res, next) => {
  // 에러 로깅
  logger.error('에러 발생:', {
    error: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent')
  })

  // 개발 환경에서는 스택 트레이스 포함
  const error = {
    message: err.message || '서버 내부 오류가 발생했습니다.',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  }

  // HTTP 상태 코드 설정
  const statusCode = err.statusCode || err.status || 500

  res.status(statusCode).json({
    success: false,
    error
  })
}

module.exports = errorHandler
