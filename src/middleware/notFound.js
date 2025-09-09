const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    error: {
      message: `경로 ${req.originalUrl}을(를) 찾을 수 없습니다.`
    }
  })
}

module.exports = notFound
