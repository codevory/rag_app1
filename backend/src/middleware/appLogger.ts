import { NextFunction, Request, Response } from "express";

export async function sendLogs(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    console.log(`got req from ip: ${req.ip} at route: ${req.baseUrl}`);
    next();
    return;
  } catch (err) {
    console.error("error caught in sendLogs middleware: ", err);
    return;
  }
}
