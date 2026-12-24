import { NextFunction, Response } from "express";
import { AuthenticatedRequest } from "../types/types.js";
import { verifyJWTToken } from "../helper/auth.js";

export default function authenticateJwt(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) {
    return res.status(401).json({ error: "Access token missing" });
  }

  try {
    const decoded = verifyJWTToken(token);
    req.User = decoded.User;
    next();
  } catch (err: any) {
    res.status(401).json({ error: "Invalid token" });
    return;
  }
}
