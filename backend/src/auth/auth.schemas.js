const { z } = require('zod');

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Informe um e-mail válido.')
  .max(150, 'O e-mail deve ter no máximo 150 caracteres.');

const passwordSchema = z
  .string()
  .min(8, 'A senha deve ter pelo menos 8 caracteres.')
  .refine(
    (password) => Buffer.byteLength(password, 'utf8') <= 72,
    'A senha deve ter no máximo 72 bytes em UTF-8.',
  );

const registerSchema = z
  .object({
    nome: z.string().trim().min(1, 'Informe o nome.').max(100),
    email: emailSchema,
    senha: passwordSchema,
  })
  .strict();

const loginSchema = z
  .object({
    email: emailSchema,
    senha: z.string().min(1, 'Informe a senha.').refine(
      (password) => Buffer.byteLength(password, 'utf8') <= 72,
      'A senha excede o limite aceito.',
    ),
  })
  .strict();

module.exports = { registerSchema, loginSchema };
