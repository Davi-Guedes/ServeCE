const { z } = require('zod');

const idSchema = z
  .string()
  .regex(/^[1-9]\d*$/, 'O identificador deve ser um inteiro positivo.')
  .transform(Number)
  .refine(Number.isSafeInteger, 'O identificador é inválido.');

const positiveQueryInteger = (maximum, label, defaultValue) =>
  z
    .string()
    .regex(/^[1-9]\d*$/, `${label} deve ser um inteiro positivo.`)
    .transform(Number)
    .refine(Number.isSafeInteger, `${label} inválido.`)
    .refine((value) => value <= maximum, `${label} excede o limite permitido.`)
    .optional()
    .default(defaultValue);

const createCategorySchema = z
  .object({
    nome: z.string().trim().min(1, 'Informe o nome da categoria.').max(80),
  })
  .strict();

const updateCategorySchema = z
  .object({
    nome: z.string().trim().min(1, 'Informe o nome da categoria.').max(80).optional(),
    ativa: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, 'Informe ao menos um campo para atualizar.');

const usersQuerySchema = z
  .object({
    q: z.string().trim().min(1).max(120).optional(),
    status: z.enum(['todos', 'ativo', 'bloqueado']).default('todos'),
    page: positiveQueryInteger(1000000, 'A página', 1),
    limit: positiveQueryInteger(50, 'O limite', 12),
  })
  .strict();

const servicesQuerySchema = z
  .object({
    q: z.string().trim().min(1).max(120).optional(),
    status: z.enum(['todos', 'ativo', 'pausado', 'removido']).default('todos'),
    page: positiveQueryInteger(1000000, 'A página', 1),
    limit: positiveQueryInteger(50, 'O limite', 12),
  })
  .strict();

const updateUserStatusSchema = z
  .object({
    ativo: z.boolean(),
  })
  .strict();

const updateServiceStatusSchema = z
  .object({
    status: z.enum(['ativo', 'pausado', 'removido']),
  })
  .strict();

module.exports = {
  createCategorySchema,
  idSchema,
  servicesQuerySchema,
  updateCategorySchema,
  updateServiceStatusSchema,
  updateUserStatusSchema,
  usersQuerySchema,
};
