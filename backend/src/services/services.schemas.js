const { z } = require('zod');

const optionalText = (max, label) =>
  z
    .string()
    .trim()
    .max(max, `${label} deve ter no máximo ${max} caracteres.`)
    .nullable()
    .optional()
    .transform((value) => (value === '' ? null : value));

const positiveId = z.number().int().positive().safe();
const positiveIdFromPath = z
  .string()
  .regex(/^[1-9]\d*$/, 'O identificador deve ser um inteiro positivo.')
  .transform(Number)
  .refine(Number.isSafeInteger, 'O identificador é inválido.');
const priceSchema = z
  .number()
  .finite()
  .min(0)
  .max(99999999.99, 'O valor mínimo excede o limite permitido.')
  .refine(
    (value) => Number(value.toFixed(2)) === value,
    'O valor aceita no máximo duas casas decimais.',
  );

const createServiceSchema = z
  .object({
    nome: z.string().trim().min(1, 'Informe o nome do serviço.').max(120),
    categoria_id: positiveId,
    telefone_id: positiveId.nullable().optional(),
    descricao: optionalText(5000, 'A descrição'),
    valor_min: priceSchema.nullable().optional(),
    bairro: optionalText(80, 'O bairro'),
    cidade: z.string().trim().min(1).max(80).default('Sobral'),
  })
  .strict();

const updateServiceSchema = z
  .object({
    nome: z.string().trim().min(1, 'Informe o nome do serviço.').max(120).optional(),
    categoria_id: positiveId.optional(),
    telefone_id: positiveId.nullable().optional(),
    descricao: optionalText(5000, 'A descrição'),
    valor_min: priceSchema.nullable().optional(),
    bairro: optionalText(80, 'O bairro'),
    cidade: z.string().trim().min(1).max(80).optional(),
    status: z.enum(['ativo', 'pausado']).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, 'Informe ao menos um campo para atualizar.');

const positiveQueryInteger = (maximum, label, defaultValue) =>
  z
    .string()
    .regex(/^[1-9]\d*$/, `${label} deve ser um inteiro positivo.`)
    .transform(Number)
    .refine(Number.isSafeInteger, `${label} inválido.`)
    .refine((value) => value <= maximum, `${label} excede o limite permitido.`)
    .optional()
    .default(defaultValue);

const priceQuerySchema = (label) =>
  z
    .string()
    .regex(/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/, `${label} deve ser um valor monetário válido com até duas casas decimais.`)
    .transform(Number)
    .optional();

const serviceSearchSchema = z
  .object({
    ordem: z.enum(['recentes', 'menor-preco', 'maior-preco', 'avaliacao']).optional(),
    q: z.string().trim().min(1).max(120).optional(),
    categoria_id: positiveIdFromPath.optional(),
    cidade: z.string().trim().min(1).max(80).optional(),
    bairro: z.string().trim().min(1).max(80).optional(),
    preco_min: priceQuerySchema('O preço mínimo'),
    preco_max: priceQuerySchema('O preço máximo'),
    page: positiveQueryInteger(1000000, 'A página', 1),
    limit: positiveQueryInteger(50, 'O limite', 12),
  })
  .strict()
  .refine(
    (filters) =>
      filters.preco_min === undefined ||
      filters.preco_max === undefined ||
      filters.preco_min <= filters.preco_max,
    {
      message: 'O preço máximo deve ser maior ou igual ao preço mínimo.',
      path: ['preco_max'],
    },
  );

const serviceIdSchema = positiveIdFromPath;

module.exports = {
  createServiceSchema,
  serviceIdSchema,
  serviceSearchSchema,
  updateServiceSchema,
};
