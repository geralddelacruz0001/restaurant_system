import { AppError } from "./AppError";

export class AuthorizationError extends AppError {
  constructor(message = "You are not authorized to perform this action.") {
    super(message, 403, "FORBIDDEN");
    this.name = "AuthorizationError";
  }
}
