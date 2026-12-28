import { BaseLogger } from "pino";
import { Logger } from "../../domain/services/logger.js";
import { requestContext } from "../http/request-context.js";

export class PinoLogger implements Logger {
  constructor(private pino: BaseLogger) {}

  warn(message: string): void {
    this.pino.warn({ ...requestContext.getStore() }, message);
  }

  error(message: string, error: unknown): void {
    this.pino.error({ ...requestContext.getStore(), err: error }, message);
  }
}
