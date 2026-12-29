const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');

async function authMiddleware(req, res, next) {
  try {
    const token = req.cookies?.smartbuy_token;
    if (!token) {
      return res.status(401).json({ success: false, message: 'Não autenticado.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: { id: true, name: true, email: true, createdAt: true },
    });

    if (!user) {
      return res.status(401).json({ success: false, message: 'Sessão inválida.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Token expirado ou inválido.' });
  }
}

module.exports = authMiddleware;