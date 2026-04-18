import crypto from 'crypto';
import db from '../config/db.js';

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

class RefreshToken {
  static hash(token) {
    return hashToken(token);
  }

  static async create({ userId, token, expiresAt, userAgent = null, ipAddress = null }) {
    const tokenHash = hashToken(token);

    await db.query(
      `INSERT INTO user_refresh_tokens (user_id, token_hash, expires_at, user_agent, ip_address)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, tokenHash, expiresAt, userAgent, ipAddress]
    );

    return tokenHash;
  }

  static async findValidToken(userId, token) {
    const tokenHash = hashToken(token);

    const result = await db.query(
      `SELECT *
       FROM user_refresh_tokens
       WHERE user_id = $1
         AND token_hash = $2
         AND revoked_at IS NULL
         AND expires_at > NOW()
       LIMIT 1`,
      [userId, tokenHash]
    );

    return result.rows[0] || null;
  }

  static async revokeByToken(userId, token) {
    const tokenHash = hashToken(token);

    await db.query(
      `UPDATE user_refresh_tokens
       SET revoked_at = NOW()
       WHERE user_id = $1
         AND token_hash = $2
         AND revoked_at IS NULL`,
      [userId, tokenHash]
    );
  }

  static async revokeAllForUser(userId) {
    await db.query(
      `UPDATE user_refresh_tokens
       SET revoked_at = NOW()
       WHERE user_id = $1
         AND revoked_at IS NULL`,
      [userId]
    );
  }
}

export default RefreshToken;
