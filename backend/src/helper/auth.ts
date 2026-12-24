import jwt from "jsonwebtoken";
import { CustomJWTPayload, User } from "../types/types.js";
import { hash, verify } from "@node-rs/argon2";
import { DatabaseError } from "pg";
import crypto from "node:crypto";

interface JWTUserPayload {
  data: Pick<User, "Email" | "UserId">;
  expiry: "10min" | "20min" | "30min" | "3d" | "7d" | "10d" | "20d";
}

interface JWTReturnType {
  token?: string;
  err: null | Error | string;
}

export default function generateJWTAccessToken(
  user: JWTUserPayload,
): JWTReturnType {
  if (!user.data.Email || !user.data.UserId)
    return { token: "", err: new Error("expecting user object") };

  try {
    const accessToken = jwt.sign(user, process.env.JWT_ACCESS_TOKEN_SECRET!, {
      expiresIn: user.expiry || "3d",
    });

    return { token: accessToken, err: null };
  } catch (err: any) {
    return { token: "", err: err };
  }

  //gets never executed here, early return
  return { err: null };
}

export function generateJWTRefreshToken(user: JWTUserPayload): JWTReturnType {
  if (!user.data.Email || !user.data.UserId) {
    return { err: new Error("missing user to generate JWTRefresh token") };
  }

  try {
    const refreshToken = jwt.sign(user, process.env.JWT_REFRESH_TOKEN_SECRET!, {
      expiresIn: user.expiry || "3d",
    });

    return { token: refreshToken, err: null };
  } catch (err: any) {
    return { err: err };
  }

  // never reaches here, early return
  return { err: null };
}

export const verifyJWTToken = (token: string): CustomJWTPayload => {
  const payload = jwt.verify(token, process.env.JWT_ACCESS_TOKEN_SECRET!);
  if (
    typeof payload === "string" ||
    typeof payload.data !== "object" ||
    payload.data === null ||
    typeof payload.data.UserId !== "string" ||
    typeof payload.data.Email !== "string"
  ) {
    throw new Error("Invalid access token payload");
  }

  return payload as CustomJWTPayload;
};

export const hashPasword = async (password: string): Promise<string> => {
  return await hash(password);
};

export const verifyPasword = async (
  passwordHash: string,
  pasword: string,
): Promise<boolean> => {
  try {
    return await verify(passwordHash, pasword);
  } catch (err) {
    console.error("Error verifying password ", err);
    return Promise.resolve(false);
  }

  return Promise.resolve(false);
};

export const isPostgresError = (err: unknown): err is DatabaseError => {
  return err instanceof DatabaseError;
};

export const hashToken = (token: string) =>
  crypto.createHash("sha256").update(token).digest("hex");
