import e from "express";
import authenticateJwt from "../middleware/authenticateJwt.js";
import { sendLogs } from "../middleware/appLogger.js";
import { HandleGetRouteStatus } from "../helper/navigation.js";

export const navigationRoute = e.Router();

navigationRoute.get(
  "/route-status",
  sendLogs,
  authenticateJwt,
  HandleGetRouteStatus,
);
