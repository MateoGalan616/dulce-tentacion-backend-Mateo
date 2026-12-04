import 'dotenv/config';
import jwt from 'jsonwebtoken';
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { getDB, saveDB } from './db.js';

const scrypt = promisify(scryptCallback);
const devAccessSecret = randomBytes(48).toString('hex');
const devRefreshSecret = randomBytes(48).toString('hex');
let warnedAboutDevelopmentSecrets = false;

function secret(name, developmentValue) {
  const value = process.env[name];
  if (value && value.length >= 32) return value;
  if (process.env.NODE_ENV === 'production' || process.env.VERCEL === '1') {
    throw new Error(`${name} debe configurarse con al menos 32 caracteres en producción.`);
  }
  if (!warnedAboutDevelopmentSecrets) {
    console.warn('[AUTH] JWT secrets temporales de desarrollo. Configura JWT_SECRET y REFRESH_SECRET para mantener sesiones entre reinicios.');
    warnedAboutDevelopmentSecrets = true;
  }
  return developmentValue;
}

const accessSecret = () => secret('JWT_SECRET', devAccessSecret);
const refreshSecret = () => secret('REFRESH_SECRET', devRefreshSecret);

export const ACCESS_TOKEN_EXPIRATION = '5m';
export const REFRESH_TOKEN_EXPIRATION = '7d';

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derived = await scrypt(password, salt, 64);
  return `scrypt$${salt}$${Buffer.from(derived).toString('hex')}`;
}

export async function verifyPassword(password, stored) {
  if (typeof stored !== 'string' || !stored.startsWith('scrypt$')) return false;
  const [, salt, expectedHex] = stored.split('$');
  if (!salt || !expectedHex || !/^[a-f0-9]{128}$/i.test(expectedHex)) return false;
  const actual = Buffer.from(await scrypt(password, salt, 64));
  const expected = Buffer.from(expectedHex, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function migrateLegacyPasswords(db) {
  let changed = false;
  for (const user of db.users || []) {
    if (typeof user.password === 'string') {
      user.passwordHash = await hashPassword(user.password);
      delete user.password;
      changed = true;
    }
  }
  if (changed) await saveDB(db);
  return changed;
}

export async function authenticateUser(username, password) {
  if (typeof username !== 'string' || typeof password !== 'string') return null;
  const normalizedUsername = username.trim().toLowerCase();
  if (!normalizedUsername || password.length < 1 || password.length > 256) return null;

  const db = await getDB();
  await migrateLegacyPasswords(db);
  const user = (db.users || []).find(u => u.username.toLowerCase() === normalizedUsername);
  if (!user || user.isActive === false || !user.passwordHash) return null;
  return await verifyPassword(password, user.passwordHash) ? user : null;
}

export function publicUser(user) {
  const { password, passwordHash, tokenVersion, ...safeUser } = user;
  return safeUser;
}

export function generateTokens(user) {
  const payload = {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
    roleName: user.roleName,
    tokenVersion: user.tokenVersion || 1
  };

  const accessToken = jwt.sign(payload, accessSecret(), { expiresIn: ACCESS_TOKEN_EXPIRATION });
  const refreshToken = jwt.sign(
    { id: user.id, username: user.username, tokenVersion: user.tokenVersion || 1 },
    refreshSecret(),
    { expiresIn: REFRESH_TOKEN_EXPIRATION }
  );
  return { accessToken, refreshToken, expiresInSeconds: 300 };
}

export async function verifyAccessToken(token) {
  try {
    const decoded = jwt.verify(token, accessSecret());
    const user = (await getDB()).users.find(u => u.id === decoded.id);
    if (!user || user.isActive === false || (user.tokenVersion || 1) !== decoded.tokenVersion) return null;
    return {
      id: user.id,
      username: user.username,
      name: user.name,
      ci: user.ci,
      role: user.role,
      roleName: user.roleName,
      permissions: user.permissions || {}
    };
  } catch {
    return null;
  }
}

export async function verifyRefreshToken(token) {
  try {
    const decoded = jwt.verify(token, refreshSecret());
    const user = (await getDB()).users.find(u => u.id === decoded.id);
    if (!user || user.isActive === false || (user.tokenVersion || 1) !== decoded.tokenVersion) return null;
    return user;
  } catch {
    return null;
  }
}

export async function extractUserFromRequest(req) {
  const authHeader = req.headers?.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? await verifyAccessToken(match[1]) : null;
}

export function requirePermission(permission) {
  return async (req, res, next) => {
    try {
      const user = await extractUserFromRequest(req);
      if (!user) {
        return res.status(401).json({ error: 'Debe iniciar sesión.' });
      }
      if (permission && user.permissions[permission] !== true) {
        return res.status(403).json({ error: 'No tiene permiso para realizar esta operación.' });
      }
      req.user = user;
      next();
    } catch (err) {
      res.status(500).json({ error: 'Error al validar permisos de sesión.' });
    }
  };
}

export async function revokeUserTokens(userId) {
  const db = await getDB();
  const user = (db.users || []).find(u => u.id === userId);
  if (!user) return false;
  user.tokenVersion = (user.tokenVersion || 1) + 1;
  await saveDB(db);
  return true;
}
