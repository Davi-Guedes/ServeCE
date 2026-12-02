const { z } = require('zod');

const createReviewSchema = z
  .object({
    contract_id: z.number().int().positive().refine(Number.isSafeInteger, 'Identificador da contratação inválido.'),
    nota: z.number().int().min(1).max(5),
    comentario: z
      .string()
      .trim()
      .max(2000, 'O comentário deve ter no máximo 2000 caracteres.')
      .nullable()
      .optional()
      .transform((value) => value || null),
  })
  .strict();

module.exports = { createReviewSchema };
