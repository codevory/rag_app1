import { NextFunction, Response } from "express";
import { AuthenticatedRequest } from "../types/types.js";
import { verifyJWTToken } from "../helper/auth.js";

export default function authenticateJwt(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  const authorization = req.headers.authorization;
  const bearerToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  const token = req.cookies?.session || bearerToken;
  if (!token) {
    return res.status(401).json({ error: "Access token missing" });
  }

  try {
    const decoded = verifyJWTToken(token);
    req.UserId = decoded.data.UserId;
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
    return;
  }
}
