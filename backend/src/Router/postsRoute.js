import express from "express";
import { sendLogs } from "../middleware/appLogger.ts";
import authenticateJwt from "../middleware/authenticateJWT.ts";
import { posts } from "../db/posts.js";

export const postsRoute = express.Router();

postsRoute.get("/get/:user", sendLogs, authenticateJwt, (req, res) => {
  const user = req.params.user;
  if (!user) return res.status(400).json({ error: "Expecting the user name" });

  console.log(user);
  const userposts = posts.filter((p) => p.name === user);
  if (userposts.length < 1) {
    return res
      .status(200)
      .json({ message: "No posts found, kindly publish some" });
  }

  return res.status(200).json({ userposts });
});

postsRoute.post("/add/:user", sendLogs, authenticateJwt, (req, res) => {
  const user = req.params.user;
  if (!user) return res.status(400).json({ error: "Expecting the user name" });

  const post = {
    name: req.body.name,
    title: req.body.title,
    price: req.body.price,
  };

  posts.push(post);

  return res.sendStatus(204);
});
