const { z } = require('zod');

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Informe um e-mail válido.')
  .max(150, 'O e-mail deve ter no máximo 150 caracteres.');

const profileUpdateSchema = z
  .object({
    nome: z.string().trim().min(1).max(100).optional(),
    email: emailSchema.optional(),
    telefone: z
      .string()
      .regex(/^\d{10,15}$/, 'O telefone deve conter de 10 a 15 dígitos.')
      .optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, 'Informe ao menos um dado para atualizar.');

module.exports = { profileUpdateSchema };
