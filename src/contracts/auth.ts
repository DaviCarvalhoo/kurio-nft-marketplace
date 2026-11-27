import { z } from 'zod'

export const profileSchema = z.object({
  id: z.string(),
  name: z.string().trim().min(2).max(100),
  email: z.email(),
  bio: z.string().max(500),
  avatar: z.string().max(1_500_000),
  username: z.string().trim().min(2).max(60).optional(),
  ens: z.string().max(100).optional(),
  walletAlias: z.string().max(60).optional(),
  version: z.number().int().positive(),
})
export const loginSchema = z.object({
  email: z.email('Informe um e-mail válido').transform((value) => value.toLowerCase()),
  password: z.string().min(1, 'Informe a senha'),
  guestCartId: z.string().optional(),
})
export const passwordSchema = z
  .string()
  .min(8, 'Use pelo menos 8 caracteres')
  .max(128)
  .regex(/[A-Z]/, 'Inclua uma letra maiúscula')
  .regex(/[a-z]/, 'Inclua uma letra minúscula')
  .regex(/\d/, 'Inclua um número')
  .regex(/[^a-zA-Z0-9]/, 'Inclua um símbolo')
export const signupSchema = loginSchema.extend({
  name: z.string().trim().min(2, 'Informe seu nome').max(100),
  password: passwordSchema,
  username: z
    .string()
    .trim()
    .min(2)
    .max(60, 'Use até 60 caracteres no nome de usuário.')
    .optional(),
})
export const sessionSchema = z.object({
  token: z.string(),
  user: profileSchema,
  expiresAt: z.iso.datetime(),
})
export const profileUpdateSchema = profileSchema
  .pick({
    name: true,
    email: true,
    bio: true,
    avatar: true,
    username: true,
    ens: true,
    walletAlias: true,
  })
  .extend({
    ens: z
      .string()
      .max(100)
      .optional()
      .refine((value) => !value || /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.eth$/i.test(value), {
        message: 'Use letras, números ou hífen no nome ENS.',
      }),
  })
export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
})
export type Profile = z.infer<typeof profileSchema>
export type Session = z.infer<typeof sessionSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type SignupInput = z.infer<typeof signupSchema>
