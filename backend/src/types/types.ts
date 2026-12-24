import { JwtPayload } from "jsonwebtoken";
import { Request } from "express";

export interface User {
  UserId: string;
  CreatedAt: string;
  UpdatedAt: string;
  Email: string;
  Username: string;
}
export interface UserWithPassword extends User {
  PasswordHash: string;
}

export interface CustomJWTPayload extends JwtPayload {
  data: Pick<User, "Email" | "UserId">;
}

export interface AuthenticatedRequest extends Request {
  User?: User;
  UserId?: string;
}
