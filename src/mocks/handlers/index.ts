import { authHandlers } from './auth'
import { catalogHandlers } from './catalog'
import { commerceHandlers } from './commerce'
export const handlers = [...authHandlers, ...catalogHandlers, ...commerceHandlers]
