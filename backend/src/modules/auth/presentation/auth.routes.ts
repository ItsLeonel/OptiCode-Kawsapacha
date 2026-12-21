import { Router } from 'express'
import { register, login, me } from './auth.controller'
import { requireAuth } from '../../../shared/middlewares/auth.middleware'
import { authRateLimiter } from '../../../shared/middlewares/rate-limit.middleware'

const router = Router()

router.post('/register', authRateLimiter, register)
router.post('/login', authRateLimiter, login)
router.get('/me', requireAuth, me)

export default router

