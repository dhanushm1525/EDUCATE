
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import type { IncomingMessage } from "http";

import { env } from "./infrastructure/config/env";
import cookieParser from "cookie-parser";

import { notFoundMiddleware } from "./presentation/middlewares/notFoundMiddleware";
import { errorMiddleware } from "./presentation/middlewares/errorMiddleware";
import { requestLoggerMiddleware } from "./presentation/middlewares/requestLoggerMiddleware";

import { apiRoutes } from "./infrastructure/DI/apiRoutes";
import { logger } from "./infrastructure/services/logger";

const app = express();

app.disable("x-powered-by");

app.use(helmet());

app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  }),
);

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: (req) => req.path === "/api/payments/webhook",
  }),
);

app.use(
  express.json({
    limit: "1mb",
    verify: (req: IncomingMessage, _res, buffer) => {
      const requestPath = req.url?.split("?")[0];

      if (requestPath === "/api/payments/webhook") {
        (
          req as IncomingMessage & { rawBody?: Buffer }
        ).rawBody = Buffer.from(buffer);
      }
    },
  }),
);

app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb",
  }),
);

app.use(cookieParser());

app.use(requestLoggerMiddleware(logger));
app.use("/api", apiRoutes);

app.use(notFoundMiddleware);

app.use(errorMiddleware(logger));

export default app;
