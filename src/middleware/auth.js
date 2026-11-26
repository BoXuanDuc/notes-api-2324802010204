const jwt = require('jsonwebtoken');

module.exports = function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';

  // Chi chap nhan Bearer token
  const token = header.startsWith('Bearer ')
    ? header.slice(7)
    : null;

  if (!token) {
    return res.status(401).json({
      error: 'Thieu token'
    });
  }

  // Dam bao JWT_SECRET da duoc cau hinh
  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET chua duoc cau hinh');

    return res.status(500).json({
      error: 'Server chua cau hinh JWT'
    });
  }

  try {
    // req.user chua payload JWT, bao gom sub
    req.user = jwt.verify(token, process.env.JWT_SECRET);

    next();
  } catch (err) {
    return res.status(401).json({
      error: 'Token khong hop le hoac da het han'
    });
  }
};