const { z } = require('zod')

// 회원가입 스키마 (강화된 보안)
const registerUserSchema = z.object({
  username: z.string()
    .min(3, '사용자명은 최소 3자 이상이어야 합니다.')
    .max(20, '사용자명은 최대 20자까지 가능합니다.')
    .regex(/^[a-zA-Z0-9_]+$/, '사용자명은 영문, 숫자, 언더스코어만 사용 가능합니다.'),
  email: z.string()
    .email('올바른 이메일 형식이 아닙니다.')
    .toLowerCase(), // 이메일 소문자 변환
  password: z.string()
    .min(8, '비밀번호는 최소 8자 이상이어야 합니다.')
    .max(128, '비밀번호는 최대 128자까지 가능합니다.')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
      '비밀번호는 대문자, 소문자, 숫자, 특수문자를 포함해야 합니다.'),
  name: z.string()
    .min(2, '이름은 최소 2자 이상이어야 합니다.')
    .max(50, '이름은 최대 50자까지 가능합니다.')
    .regex(/^[가-힣a-zA-Z\s]+$/, '이름은 한글, 영문, 공백만 사용 가능합니다.'),
  phone: z.string()
    .regex(/^01[0-9]-?[0-9]{4}-?[0-9]{4}$/, '올바른 전화번호 형식이 아닙니다.')
    .optional(),
  address: z.string()
    .max(200, '주소는 최대 200자까지 가능합니다.')
    .optional()
})

// 로그인 스키마
const loginUserSchema = z.object({
  email: z.string()
    .email('올바른 이메일 형식이 아닙니다.')
    .toLowerCase(),
  password: z.string()
    .min(1, '비밀번호를 입력해주세요.')
})

// 사용자 생성 스키마 (기존 호환성 유지)
const createUserSchema = registerUserSchema

// 사용자 수정 스키마 (비밀번호 제외)
const updateUserSchema = z.object({
  username: z.string()
    .min(3, '사용자명은 최소 3자 이상이어야 합니다.')
    .max(20, '사용자명은 최대 20자까지 가능합니다.')
    .regex(/^[a-zA-Z0-9_]+$/, '사용자명은 영문, 숫자, 언더스코어만 사용 가능합니다.')
    .optional(),
  email: z.string()
    .email('올바른 이메일 형식이 아닙니다.')
    .toLowerCase()
    .optional(),
  name: z.string()
    .min(2, '이름은 최소 2자 이상이어야 합니다.')
    .max(50, '이름은 최대 50자까지 가능합니다.')
    .regex(/^[가-힣a-zA-Z\s]+$/, '이름은 한글, 영문, 공백만 사용 가능합니다.')
    .optional(),
  phone: z.string()
    .regex(/^01[0-9]-?[0-9]{4}-?[0-9]{4}$/, '올바른 전화번호 형식이 아닙니다.')
    .optional(),
  address: z.string()
    .max(200, '주소는 최대 200자까지 가능합니다.')
    .optional()
})

// 비밀번호 변경 스키마
const changePasswordSchema = z.object({
  currentPassword: z.string()
    .min(1, '현재 비밀번호를 입력해주세요.'),
  newPassword: z.string()
    .min(8, '새 비밀번호는 최소 8자 이상이어야 합니다.')
    .max(128, '새 비밀번호는 최대 128자까지 가능합니다.')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
      '새 비밀번호는 대문자, 소문자, 숫자, 특수문자를 포함해야 합니다.')
})

// 사용자 ID 검증 스키마
const userIdSchema = z.object({
  id: z.string()
    .regex(/^[0-9a-fA-F]{24}$/, '올바른 사용자 ID 형식이 아닙니다.')
})

module.exports = {
  registerUserSchema,
  loginUserSchema,
  createUserSchema,
  updateUserSchema,
  changePasswordSchema,
  userIdSchema
}
