import { z } from 'zod'
import type { ApiError } from '@/contracts'

export class MockError extends Error {
  constructor(
    public status: number,
    public detail: ApiError,
  ) {
    super(detail.message)
  }
}
export function fail(
  status: number,
  code: ApiError['code'],
  message: string,
  fieldErrors?: ApiError['fieldErrors'],
): never {
  throw new MockError(status, { code, message, ...(fieldErrors ? { fieldErrors } : {}) })
}
export function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (!result.success)
    fail(
      422,
      'VALIDATION',
      'Revise os campos informados.',
      z.flattenError(result.error).fieldErrors as Record<string, string[]>,
    )
  return result.data
}
