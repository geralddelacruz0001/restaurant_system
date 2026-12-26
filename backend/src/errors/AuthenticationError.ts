import { AppError } from "./AppError";

export class AuthenticationError extends AppError {
  constructor(message = "Authentication is required.") {
    super(message, 401, "UNAUTHORIZED");
    this.name = "AuthenticationError";
  }
}
