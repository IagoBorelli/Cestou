const { ZodError } = require('zod');

function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: err.errors[0]?.message || 'Dados inválidos.',
      errors: err.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
    });
  }

  // Erro de chave única do Prisma
  if (err.code === 'P2002') {
    return res.status(409).json({
      success: false,
      message: 'Registro duplicado. Este dado já está cadastrado.',
    });
  }

  if (err.statusCode) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  console.error('[Internal Error]:', err);
  return res.status(500).json({
    success: false,
    message: 'Erro interno no servidor.',
  });
}

module.exports = errorHandler;