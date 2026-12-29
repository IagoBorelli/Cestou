const { z } = require('zod');

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Informe seu nome completo.').max(100),
    email: z.string().trim().toLowerCase().email('Informe um e-mail válido.'),
    password: z.string().min(6, 'A senha deve ter no mínimo 6 caracteres.').max(100),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'As senhas não conferem.',
    path: ['confirmPassword'],
  });

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Informe um e-mail válido.'),
  password: z.string().min(1, 'Informe sua senha.'),
});

module.exports = { registerSchema, loginSchema };