import { Logger } from "../../domain/services/logger.js";

export class ConsoleLogger implements Logger {
  warn(message: string): void {
    console.warn(message);
  }

  error(message: string, error: unknown): void {
    console.error(message, error);
  }
}
