const express = require('express')
const userRoutes = require('./userRoutes')
const productRoutes = require('./productRoutes')
const cartRoutes = require('./cartRoutes')
const authRoutes = require('./authRoutes')
const monitoringRoutes = require('./monitoringRoutes')

const router = express.Router()

// API 라우트 등록
router.use('/auth', authRoutes)       // /api/auth/* (인증 관련)
router.use('/users', userRoutes)      // /api/users/* (사용자 관리)
router.use('/products', productRoutes) // /api/products/* (상품 관리)
router.use('/cart', cartRoutes)       // /api/cart/* (장바구니)
router.use('/', monitoringRoutes)     // /api/health, /api/metrics, /api/dashboard

module.exports = router
