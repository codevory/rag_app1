import { Response } from "express";
import e from "express";
import { sendLogs } from "../middleware/appLogger.js";
import authenticateJwt from "../middleware/authenticateJwt.js";
import {
  AuthenticatedRequest,
  UserWithPassword,
  User,
} from "../types/types.js";
import { query } from "../db/db.js";
import generateJWTAccessToken, {
  generateJWTRefreshToken,
  hashPasword,
  hashToken,
  isPostgresError,
  verifyPasword,
} from "../helper/auth.js";

export const authRoute = e.Router();
authRoute.get(
  "/login",
  sendLogs,
  async (req: AuthenticatedRequest, res: Response) => {
    const { Username, Password } = req.body;
    if (!Username || !Password) {
      return res
        .status(401)
        .json({ error: "Username and Password are required" });
    }

    const resp = await query<UserWithPassword>(
      `
  SELECT 
    id AS "UserId",
    email AS "Email",
    password_hash AS "PasswordHash",
    username AS "Username",
    created_at AS "CreatedAt",
    updated_at AS "UpdatedAt"
  FROM users 
  WHERE LOWER(username) = $1
  `,
      [Username.toLowerCase().trim()],
    );

    const user = resp.rows[0];
    if (!user) {
      await verifyPasword("37373737737gdhjkj#74744044", "124sfsteh7");
      return res.status(401).json({ error: "Invalid credentials " });
    }
    const isValid = await verifyPasword(user.PasswordHash, Password);
    if (!isValid) {
      return res.status(401).json({ error: "Invalid credentials " });
    }

    const tokenRes = generateJWTAccessToken({
      data: { Email: user.Email, UserId: user.UserId },
      expiry: "3d",
    });

    if (tokenRes.err !== null) {
      res.status(502).json({ error: "Server error to login " });
      return;
    }

    const refreshTokenExpiry = "7d";
    const refreshTokenRes = generateJWTRefreshToken({
      data: { Email: user.Email, UserId: user.UserId },
      expiry: refreshTokenExpiry,
    });

    if (refreshTokenRes.err !== null) {
      res.status(502).json({ error: "server error to login " });
      return;
    }

    const hashedRefreshToken = hashToken(refreshTokenRes.token ?? "null");
    await query(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, NOW() + INTERVAL '7 days')`,
      [user.UserId, hashedRefreshToken],
    );

    res.cookie("refreshToken", hashedRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: Number(refreshTokenExpiry[0]) * 60 * 60 * 1000,
    });

    req.User = user;
    return res.status(201).json({ token: tokenRes.token });
  },
);

authRoute.post("/signup", sendLogs, async (req, res) => {
  let { Username, Email, Password } = req.body;
  if (!Username || !Password || !Email) {
    return res
      .status(401)
      .json({ error: "Username, Password and Email are required" });
  }

  try {
    Username = Username.toLowerCase().trim();
    Email = Email.toLowerCase().trim();
    Password = await hashPasword(Password);

    const resp = await query<UserWithPassword>(
      `
      INSERT INTO users(id,email,username,password_hash,created_at,updated_at)
      VALUES(gen_random_uuid(),$1,$2, $3, Now(), Now())`,
      [Email, Username, Password],
    );

    return res.status(201).json({ user: resp.rows[0] });
  } catch (err: unknown) {
    // Check if PostgreSQL threw a unique constraint violation (23505)
    if (isPostgresError(err) && err.code === "23505") {
      if (
        err.constraint === "users_username_lower_idx" ||
        err.constraint === "users_username_key"
      ) {
        res.status(409).json({ error: "Username is already taken" });
        return;
      }

      if (
        err.constraint === "users_email_key" ||
        err.constraint === "users_email_lower_idx"
      ) {
        res.status(409).json({ error: "Email is already registered" });
        return;
      }

      res.status(409).json({ error: "Account already exists" });
      return;
    }

    console.error("Signup error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

authRoute.get("/logout", sendLogs, authenticateJwt, async (req, res) => {
  const refreshToken = req.cookies?.refreshToken;
  if (!refreshToken) {
    return res.status(402).json({ error: "Missing refresh Token" });
  }

  const hashedToken = hashToken(refreshToken);
  await query(`DELETE FROM refresh_tokens WHERE token_hash = $1`, [
    hashedToken,
  ]);

  res.clearCookie("refreshToken");
  return res.sendStatus(204);
});

authRoute.get("/refresh", sendLogs, authenticateJwt, async (req, res) => {
  const hashed = req.cookies?.refreshToken;

  if (!hashed)
    return res.status(402).json({ error: "missing refreshToken cookie" });

  // 1. Look up token + user in one JOIN query and ensure it hasn't expired
  const result = await query(
    `SELECT rt.token_id, u.user_id, u.username, u.email, u.created_at, u.updated_at
     FROM refresh_tokens rt
     JOIN users u ON rt.user_id = u.user_id
     WHERE rt.token_hash = $1 AND rt.expires_at > NOW()`,
    [hashed],
  );

  const row = result.rows[0];
  if (!row) {
    res.status(403).json({ error: "Invalid or expired refresh token" });
    return;
  }

  // 2. Delete the old refresh token (Token Rotation: prevents replay attacks!)
  await query("DELETE FROM refresh_tokens WHERE token_id = $1", [row.TokenId]);

  // 3. Issue a brand-new Access Token + rotated Refresh Token
  const user: User = {
    UserId: row.UserId,
    Username: row.Username,
    Email: row.Email,
    CreatedAt: row.CreatedAt,
    UpdatedAt: row.UpdatedAt,
  };

  const refreshTokenExpiry = "7d";
  const refreshToken = generateJWTRefreshToken({
    data: user,
    expiry: refreshTokenExpiry,
  });
  if (refreshToken.err !== null) {
    return res
      .status(500)
      .json({ error: "failed to create refresh Token on server" });
  }

  const token = hashToken(refreshToken.token ?? "null");
  res.cookie("refreshToken", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: Number(refreshTokenExpiry[0]) * 60 * 60 * 1000,
  });

  res.sendStatus(201);
});
