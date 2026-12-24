import { app } from "./server.js";

const PORT = 2122;

app.listen(PORT, () => {
  try {
    console.log("app is live at port: ", PORT);
  } catch (err: any) {
    console.error("Error listening to port ", err.message);
  }
});
