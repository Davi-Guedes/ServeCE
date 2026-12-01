const { z } = require('zod');

const createContractSchema = z
  .object({
    service_id: z.number().int().positive().safe(),
  })
  .strict();

module.exports = { createContractSchema };
