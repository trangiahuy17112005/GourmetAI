import crypto from "crypto";
import db from "../config/db.js";
import bcrypt from "bcryptjs";

class User {
  /**
   * Create a new user
   */
  static async create({ email, password, name }) {
    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await db.query(
      `INSERT INTO users (email, password_hash, name)
			 VALUES ($1, $2, $3)
			 RETURNING id, email, name, created_at`,
      [email, hashedPassword, name],
    );

    return result.rows[0];
  }

  /**
   * Create a new user from an OAuth provider (no usable password).
   * The random password hash keeps password login disabled until the user
   * resets their password.
   */
  static async createOAuth({ email, name }) {
    const randomPassword = crypto.randomBytes(32).toString("hex");
    const hashedPassword = await bcrypt.hash(randomPassword, 10);

    const result = await db.query(
      `INSERT INTO users (email, password_hash, name)
			 VALUES ($1, $2, $3)
			 RETURNING id, email, name, created_at`,
      [email, hashedPassword, name],
    );

    return result.rows[0];
  }

  /**
   * Find user by email
   */
  static async findByEmail(email) {
    const result = await db.query("SELECT * FROM users WHERE email = $1", [
      email,
    ]);

    return result.rows[0];
  }

  /**
   * Find user by ID
   */
  static async findById(id) {
    const result = await db.query(
      "SELECT id, email, name, bio, created_at, updated_at FROM users WHERE id = $1",
      [id],
    );

    return result.rows[0];
  }

  /**
   * Record an active-session heartbeat at most once every two minutes.
   */
  static async recordPresenceHeartbeat(id) {
    const updated = await db.query(
      `UPDATE users
       SET last_seen_at = NOW()
       WHERE id = $1
         AND (last_seen_at IS NULL OR last_seen_at <= NOW() - INTERVAL '2 minutes')
       RETURNING last_seen_at`,
      [id],
    );

    if (updated.rows[0]) return updated.rows[0];

    const current = await db.query(
      'SELECT last_seen_at FROM users WHERE id = $1',
      [id],
    );

    return current.rows[0] || null;
  }

  /**
   * Update user
   */
  static async update(id, updates) {
    const { name, email, bio } = updates;

    const result = await db.query(
      `UPDATE users
			 SET name = COALESCE($1, name),
				 email = COALESCE($2, email),
				 bio = COALESCE($3, bio)
			 WHERE id = $4
			 RETURNING id, email, name, bio, updated_at`,
      [name, email, bio, id],
    );

    return result.rows[0];
  }

  /**
   * Update password
   */
  static async updatePassword(id, newPassword) {
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await db.query("UPDATE users SET password_hash = $1 WHERE id = $2", [
      hashedPassword,
      id,
    ]);
  }

  /**
   * Store password reset token. The expiry is computed by the database in
   * relative terms because reset_token_expires has no time zone: building the
   * expiry from a JS Date would skew it by the app/DB time zone offset.
   */
  static async storeResetToken(email, token, ttlMs) {
    await db.query(
      `UPDATE users 
       SET reset_token = $1,
           reset_token_expires = NOW() + ($3 * INTERVAL '1 millisecond') 
       WHERE email = $2`,
      [token, email, ttlMs]
    );
  }

  /**
   * Atomically consume a valid reset token: set the new password and clear
   * the token in one statement so the link can only be used once, even when
   * two confirm requests arrive at the same time.
   * @returns {Promise<string|null>} the user id, or null when the token is
   *   unknown, already used or expired.
   */
  static async resetPasswordWithToken(tokenHash, newPassword) {
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const result = await db.query(
      `UPDATE users
       SET password_hash = $1,
           reset_token = NULL,
           reset_token_expires = NULL
       WHERE reset_token = $2
         AND reset_token_expires > NOW()
       RETURNING id`,
      [hashedPassword, tokenHash]
    );

    return result.rows[0]?.id || null;
  }

  /**
   * Clear the reset token, but only when it is still the token identified by
   * tokenHash (so a failed delivery from an older request cannot wipe a newer
   * request's valid token).
   */
  static async clearResetToken(id, tokenHash) {
    await db.query(
      `UPDATE users 
       SET reset_token = NULL, reset_token_expires = NULL 
       WHERE id = $1
         AND reset_token = $2`,
      [id, tokenHash]
    );
  }

  /**
   * Verify password
   */
  static async verifyPassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  /**
   * Delete user
   */
  static async delete(id) {
    await db.query("DELETE FROM users WHERE id = $1", [id]);
  }
}

export default User;
