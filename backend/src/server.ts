import express from "express";
import { authRoute } from "./Router/authRoute.js";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";

dotenv.config();
export const app = express();
app.use(express.json());
app.use(cookieParser());

app.use("/hello", async (req, res) => {
  console.log("req received for /hello route \n");
  return res.json({ message: "Hello iam alive", status: 200 });
});
app.use("/auth", authRoute);
app.use("/", async (req, res) => {
  console.log("req received for / route \n");
  return res.json({ message: "Welcome to rag application", status: 200 });
});
