const { z } = require('zod');

const descriptionSchema = z
  .string()
  .trim()
  .max(2000, 'A descrição deve ter no máximo 2000 caracteres.')
  .transform((value) => (value === '' ? null : value));

const createProfileSchema = z
  .object({
    nome_perfil: z.string().trim().min(1, 'Informe o nome do perfil.').max(100),
    descricao: descriptionSchema.nullable().optional(),
  })
  .strict();

const updateProfileSchema = z
  .object({
    nome_perfil: z.string().trim().min(1, 'Informe o nome do perfil.').max(100).optional(),
    descricao: descriptionSchema.nullable().optional(),
    status: z.enum(['ativo', 'inativo']).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, 'Informe ao menos um campo para atualizar.');

const profileIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/, 'O identificador do perfil deve ser um inteiro positivo.')
  .transform(Number)
  .refine(Number.isSafeInteger, 'O identificador do perfil é inválido.');

module.exports = { createProfileSchema, profileIdSchema, updateProfileSchema };
