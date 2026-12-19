const crypto = require('node:crypto');

class AuthError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

function createAuthService(dependencies = {}) {
  const randomBytes = dependencies.randomBytes || crypto.randomBytes;
  const scryptSync = dependencies.scryptSync || crypto.scryptSync;
  const timingSafeEqual = dependencies.timingSafeEqual || crypto.timingSafeEqual;
  const secret = dependencies.secret || randomBytes(32);
  const createHmac =
    dependencies.createHmac ||
    ((signingSecret) => (value) =>
      crypto.createHmac('sha256', signingSecret).update(value).digest('base64url'));
  const sign = createHmac(secret);

  function hashPassword(password) {
    const salt = randomBytes(16).toString('hex');
    return `${salt}:${scryptSync(password, Buffer.from(salt, 'hex'), 64).toString('hex')}`;
  }

  function verifyPassword(password, hash) {
    const parts = hash.split(':');
    if (parts.length !== 2) return false;
    const [salt, value] = parts;
    if (!/^[0-9a-f]{32}$/.test(salt) || !/^[0-9a-f]{128}$/.test(value)) return false;
    const expected = Buffer.from(value, 'hex');
    const actual = scryptSync(password, Buffer.from(salt, 'hex'), 64);
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }

  function issueToken(user) {
    const payload = Buffer.from(String(user.id)).toString('base64url');
    return `${payload}.${sign(payload)}`;
  }

  function authenticate(context, header) {
    const [payload, signature, extra] = (
      header?.startsWith('Bearer ') ? header.slice(7) : ''
    ).split('.');
    if (!payload || !signature || extra) throw new AuthError(401, 'Необхідно увійти.');
    const expected = Buffer.from(sign(payload));
    const actual = Buffer.from(signature);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
      throw new AuthError(401, 'Необхідно увійти.');
    const user = context.store.findUserById(
      context,
      Number(Buffer.from(payload, 'base64url').toString()),
    );
    if (!user) throw new AuthError(401, 'Необхідно увійти.');
    return user;
  }

  return { hashPassword, verifyPassword, issueToken, authenticate };
}

const authService = createAuthService();

module.exports = { AuthError, createAuthService, authService };
