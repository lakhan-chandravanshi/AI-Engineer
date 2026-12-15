export class NotFoundError extends Error {
  readonly statusCode = 404;

  constructor(message: string, readonly details?: unknown) {
    super(message);
    this.name = "NotFoundError";
  }
}
