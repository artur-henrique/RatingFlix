export class UnauthorizedError extends Error {
  constructor() {
    super("Unauthorized. Missing or invalid token.");
    this.name = "UnauthorizedError";
  }
}
