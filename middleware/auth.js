import jwt from 'jsonwebtoken';

export function authRequired(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ success:false, message: 'Missing token' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    next();
  } catch (e) {
    return res.status(401).json({ success:false, message: 'Invalid token' });
  }
}

export function requireRole(role) {
  return function(req, res, next) {
    if (!req.user) return res.status(401).json({ success:false, message: 'Unauthenticated' });
    if (req.user.role !== role) return res.status(403).json({ success:false, message: 'Forbidden' });
    next();
  }
}
