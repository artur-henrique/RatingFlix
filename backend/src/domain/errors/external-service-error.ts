export class ExternalServiceError extends Error {
  constructor(service: string, cause: unknown) {
    super(`${service} is unavailable.`, { cause });
    this.name = "ExternalServiceError";
  }
}
