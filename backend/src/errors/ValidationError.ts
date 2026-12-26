import { AppError } from "./AppError";

export class ValidationError extends AppError {
  constructor(message = "The submitted data is invalid.") {
    super(message, 422, "VALIDATION_ERROR");
    this.name = "ValidationError";
  }
}
