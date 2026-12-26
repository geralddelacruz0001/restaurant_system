import app from "./app";
import { env } from "./config/env";

app.listen(env.PORT, "0.0.0.0", () => {
  console.log("-----------------------------------");
  console.log("GERALDZONE BACKEND");
  console.log(`Server running on port ${env.PORT}`);
  console.log(`Health: http://localhost:${env.PORT}/api/health`);
  console.log("-----------------------------------");
});
