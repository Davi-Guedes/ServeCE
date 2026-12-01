const { z } = require('zod');

const positiveId = z.number().int().positive().safe();

const contractIdSchema = z
  .string()
  .regex(/^[1-9]\d*$/, 'O identificador da contratação deve ser positivo.')
  .transform(Number)
  .refine(Number.isSafeInteger, 'O identificador da contratação é inválido.');

const createContractSchema = z
  .object({
    service_id: positiveId,
  })
  .strict();

const confirmConclusionSchema = z
  .object({
    foi_atendido: z.boolean(),
  })
  .strict();

module.exports = {
  confirmConclusionSchema,
  contractIdSchema,
  createContractSchema,
};
