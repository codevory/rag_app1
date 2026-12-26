import express from "express";
import cors from "cors";
import { authRoute } from "./Router/authRoute.js";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import { navigationRoute } from "./Router/navigationRoute.js";

dotenv.config();

const allowedOrigins = new Set(
  ["http://localhost:3000", process.env.CLIENT_URL].filter(Boolean),
);

export const app = express();
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true, // Required so browsers send/receive cookies
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.use(express.json());
app.use(cookieParser());

app.use("/hello", async (req, res) => {
  console.log("req received for /hello route \n");
  return res.json({ message: "Hello iam alive", status: 200 });
});
app.use("/auth", authRoute);
app.use("/routes", navigationRoute);
app.use("/", async (req, res) => {
  console.log("req received for / route \n");
  return res.json({ message: "Welcome to rag application", status: 200 });
});
