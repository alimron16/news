export class AppError extends Error {
  public readonly statusCode: number;
  public readonly fieldErrors?: Record<string, string[] | undefined>;

  constructor(
    message: string,
    statusCode = 400,
    fieldErrors?: Record<string, string[] | undefined>
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.fieldErrors = fieldErrors;
  }
}

export class ValidationError extends AppError {
  constructor(
    message: string,
    fieldErrors?: Record<string, string[] | undefined>
  ) {
    super(message, 400, fieldErrors);
    this.name = "ValidationError";
  }
}

export class NotFoundError extends AppError {
  constructor(message: string) {
    super(message, 404);
    this.name = "NotFoundError";
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409);
    this.name = "ConflictError";
  }
}
