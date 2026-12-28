import { Logger } from "../../domain/services/logger.js";

export class SilentLogger implements Logger {
  public warnings: string[] = [];
  public errors: { message: string; error: unknown }[] = [];

  warn(message: string): void {
    this.warnings.push(message);
  }

  error(message: string, error: unknown): void {
    this.errors.push({ message, error });
  }
}
