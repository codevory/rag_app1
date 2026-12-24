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
const isProd = process.env.NODE_ENV === "production";
const refreshTokenExpiry = "7d";
const sessionTokenExpiry = "3d";
const authCookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: "lax" as const,
  path: "/",
};

authRoute.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

authRoute.post(
  "/signin",
  sendLogs,
  async (req: AuthenticatedRequest, res: Response) => {
    const { username, password } = req.body;
    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !password
    ) {
      return res
        .status(400)
        .json({ error: "username and password are required" });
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
      [username.toLowerCase().trim()],
    );

    const user = resp.rows[0];
    if (!user) {
      return res.status(401).json({ error: "Invalid username or password" });
    }
    const isValid = await verifyPasword(user.PasswordHash, password);
    if (!isValid) {
      return res.status(401).json({ error: "Invalid username or password" });
    }

    const tokenRes = generateJWTAccessToken({
      data: { Email: user.Email, UserId: user.UserId },
      expiry: sessionTokenExpiry,
    });

    if (tokenRes.err !== null || !tokenRes.token) {
      return res.status(500).json({ error: "Could not create session" });
    }

    const refreshTokenRes = generateJWTRefreshToken({
      data: { Email: user.Email, UserId: user.UserId },
      expiry: refreshTokenExpiry,
    });

    if (refreshTokenRes.err !== null || !refreshTokenRes.token) {
      return res.status(500).json({ error: "Could not create session" });
    }

    const hashedRefreshToken = hashToken(refreshTokenRes.token);
    await query(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, NOW() + INTERVAL '7 days')`,
      [user.UserId, hashedRefreshToken],
    );
    res.cookie("session", tokenRes.token, {
      ...authCookieOptions,
      maxAge: 3 * 24 * 60 * 60 * 1000,
    });
    res.cookie("refreshToken", refreshTokenRes.token, {
      ...authCookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    return res.status(200).json({ message: "Signed in" });
  },
);

authRoute.post("/signup", sendLogs, async (req, res) => {
  let { username, email, password } = req.body;
  if (
    typeof username !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    !/^[a-zA-Z0-9_]{3,15}$/.test(username.trim()) ||
    email.trim().length > 255 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    password.length < 8 ||
    password.length > 128
  ) {
    return res
      .status(400)
      .json({
        error: "Enter a valid username, email, and password (8-128 characters)",
      });
  }

  try {
    username = username.toLowerCase().trim();
    email = email.toLowerCase().trim();
    password = await hashPasword(password);

    const resp = await query<User>(
      `
      INSERT INTO users(id,email,username,password_hash,created_at,updated_at)
      VALUES(gen_random_uuid(),$1,$2, $3, Now(), Now())
      RETURNING id AS "UserId", email AS "Email", username AS "Username",
                created_at AS "CreatedAt", updated_at AS "UpdatedAt"`,
      [email, username, password],
    );

    const user = resp.rows[0];
    return res.status(201).json({ user });
  } catch (err: unknown) {
    // Check if PostgreSQL threw a unique constraint violation (23505)
    if (isPostgresError(err) && err.code === "23505") {
      if (
        err.constraint === "users_username_lower_idx" ||
        err.constraint === "users_username_key"
      ) {
        return res.status(409).json({ error: "username is already taken" });
      }

      if (
        err.constraint === "users_email_key" ||
        err.constraint === "users_email_lower_idx"
      ) {
        return res.status(409).json({ error: "email is already registered" });
      }

      return res.status(409).json({ error: "Account already exists" });
    }

    console.error("Signup error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

authRoute.get("/me", authenticateJwt, async (req: AuthenticatedRequest, res) => {
  if (!req.UserId) {
    return res.status(401).json({ error: "Invalid session" });
  }

  const result = await query(
    `SELECT id AS "id", username AS "username", email AS "email",
            created_at AS "createdAt", updated_at AS "updatedAt"
     FROM users WHERE id = $1`,
    [req.UserId],
  );
  const user = result.rows[0];
  if (!user) {
    return res.status(401).json({ error: "Invalid session" });
  }

  return res.json({ user });
});

authRoute.post("/logout", sendLogs, async (req, res) => {
  const refreshToken = req.cookies?.refreshToken;
  if (refreshToken) {
    await query(`DELETE FROM refresh_tokens WHERE token_hash = $1`, [
      hashToken(refreshToken),
    ]);
  }

  res.clearCookie("session", authCookieOptions);
  res.clearCookie("refreshToken", authCookieOptions);
  return res.sendStatus(204);
});

authRoute.post("/refresh", sendLogs, async (req, res) => {
  const refreshToken = req.cookies?.refreshToken;

  if (!refreshToken) {
    return res.status(401).json({ error: "Refresh token missing" });
  }

  // Consume a refresh token once, so concurrent refreshes cannot replay it.
  const result = await query(
    `WITH consumed AS (
       DELETE FROM refresh_tokens
       WHERE token_hash = $1 AND expires_at > NOW()
       RETURNING user_id
     )
     SELECT u.id AS "UserId", u.username AS "Username", u.email AS "Email",
            u.created_at AS "CreatedAt", u.updated_at AS "UpdatedAt"
     FROM consumed c JOIN users u ON u.id = c.user_id`,
    [hashToken(refreshToken)],
  );

  const row = result.rows[0];
  if (!row) {
    res.clearCookie("session", authCookieOptions);
    res.clearCookie("refreshToken", authCookieOptions);
    return res.status(401).json({ error: "Invalid or expired refresh token" });
  }

  const user: User = {
    UserId: row.UserId,
    Username: row.Username,
    Email: row.Email,
    CreatedAt: row.CreatedAt,
    UpdatedAt: row.UpdatedAt,
  };

  const accessToken = generateJWTAccessToken({
    data: { Email: user.Email, UserId: user.UserId },
    expiry: sessionTokenExpiry,
  });
  const rotatedRefreshToken = generateJWTRefreshToken({
    data: user,
    expiry: refreshTokenExpiry,
  });
  if (
    accessToken.err !== null ||
    !accessToken.token ||
    rotatedRefreshToken.err !== null ||
    !rotatedRefreshToken.token
  ) {
    return res.status(500).json({ error: "Could not refresh session" });
  }

  await query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, NOW() + INTERVAL '7 days')`,
    [user.UserId, hashToken(rotatedRefreshToken.token)],
  );
  res.cookie("session", accessToken.token, {
    ...authCookieOptions,
    maxAge: 3 * 24 * 60 * 60 * 1000,
  });
  res.cookie("refreshToken", rotatedRefreshToken.token, {
    ...authCookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return res.json({
    user: {
      id: user.UserId,
      username: user.Username,
      email: user.Email,
    },
  });
});
