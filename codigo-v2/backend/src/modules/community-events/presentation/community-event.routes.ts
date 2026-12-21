import { Router } from 'express'
import { requireAuth } from '../../../shared/middlewares/auth.middleware'
import {
  cancelEvent,
  createEvent,
  listEvents,
  toggleEventInterest,
  updateEvent,
} from './community-event.controller'

export const communityEventRouter = Router({ mergeParams: true })
communityEventRouter.use(requireAuth)

communityEventRouter.get('/', listEvents)
communityEventRouter.post('/', createEvent)
communityEventRouter.patch('/:eventId', updateEvent)
communityEventRouter.post('/:eventId/cancel', cancelEvent)
communityEventRouter.post('/:eventId/interest', toggleEventInterest)
