const swaggerJsdoc = require('swagger-jsdoc')
const swaggerUi = require('swagger-ui-express')

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Node CRUD API',
      version: '1.0.0',
      description: '상품 관리와 장바구니 기능을 제공하는 RESTful API 서버',
      contact: {
        name: 'API Support',
        email: 'support@example.com'
      }
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server'
      }
    ],
    components: {
      securitySchemes: {
        sessionAuth: {
          type: 'apiKey',
          in: 'cookie',
          name: 'sessionId',
          description: '세션 기반 인증'
        },
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT 토큰 기반 인증'
        }
      },
      schemas: {
        ApiResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              description: '요청 성공 여부'
            },
            data: {
              type: 'object',
              description: '응답 데이터'
            },
            message: {
              type: 'string',
              description: '응답 메시지'
            },
            error: {
              type: 'object',
              properties: {
                message: {
                  type: 'string',
                  description: '에러 메시지'
                },
                details: {
                  type: 'array',
                  description: '상세 에러 정보'
                }
              }
            }
          }
        },
        LoginRequest: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: {
              type: 'string',
              format: 'email',
              example: 'user@example.com'
            },
            password: {
              type: 'string',
              example: 'Password123!'
            }
          }
        },
        RegisterRequest: {
          type: 'object',
          required: ['username', 'email', 'password', 'name'],
          properties: {
            username: {
              type: 'string',
              example: 'user123'
            },
            email: {
              type: 'string',
              format: 'email',
              example: 'user@example.com'
            },
            password: {
              type: 'string',
              example: 'Password123!'
            },
            name: {
              type: 'string',
              example: '홍길동'
            },
            phone: {
              type: 'string',
              example: '010-1234-5678'
            },
            address: {
              type: 'string',
              example: '서울시 강남구'
            }
          }
        },
        AuthResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: true
            },
            data: {
              type: 'object',
              properties: {
                user: {
                  $ref: '#/components/schemas/User'
                },
                token: {
                  type: 'string',
                  description: 'JWT 토큰'
                }
              }
            },
            message: {
              type: 'string',
              example: '로그인에 성공했습니다.'
            }
          }
        }
      }
    }
  },
  apis: ['./src/routes/*.js', './src/products/*.js', './src/users/*.js', './src/carts/*.js']
}

const specs = swaggerJsdoc(options)

module.exports = {
  swaggerUi,
  specs
}
