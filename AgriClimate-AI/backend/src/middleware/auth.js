import jwt from 'jsonwebtoken';

const getSecret = () => process.env.JWT_SECRET || 'agriclimate_dev_secret_change_me';

export function signToken(user) {
  return jwt.sign(
    { id: String(user._id), email: user.email, role: user.role || 'farmer' },
    getSecret(),
    { expiresIn: '7d' }
  );
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }
  try {
    req.user = jwt.verify(token, getSecret());
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

export function requireIotKey(req, res, next) {
  const expected = process.env.IOT_DEVICE_KEY || 'agriclimate-esp32-dev-key';
  const provided = req.headers['x-iot-key'] || req.query.key;
  if (provided && provided !== expected) {
    return res.status(403).json({ message: 'Invalid IoT device key' });
  }
  next();
}
