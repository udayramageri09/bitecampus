import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./platform/logger.js";

const app = createApp();

app.listen(env.PORT, () => {
  logger.info(`BiteCampus API listening on port ${env.PORT} (${env.NODE_ENV})`);
});
