from typing import Any


class DomainException(Exception):
    """Base exception for all domain-related errors."""
    def __init__(self, message: str, status_code: int = 400, detail: Any = None):
        self.message = message
        self.status_code = status_code
        self.detail = detail
        super().__init__(self.message)


class NotFoundException(DomainException):
    """Exception raised when a requested resource is not found."""
    def __init__(self, message: str = "Resource not found", detail: Any = None):
        super().__init__(message=message, status_code=404, detail=detail)


class ConflictException(DomainException):
    """Exception raised when a conflict occurs (e.g., unique constraint violation)."""
    def __init__(self, message: str = "Resource conflict", detail: Any = None):
        super().__init__(message=message, status_code=409, detail=detail)


class ValidationException(DomainException):
    """Exception raised for business rule validation failures."""
    def __init__(self, message: str = "Validation failed", detail: Any = None):
        super().__init__(message=message, status_code=400, detail=detail)


class AuthorizationException(DomainException):
    """Exception raised when a user is not authorized to perform an action."""
    def __init__(self, message: str = "Not authorized", status_code: int = 403, detail: Any = None):
        super().__init__(message=message, status_code=status_code, detail=detail)


class StaleDataException(ConflictException):
    """Exception raised when optimistic locking fails (concurrent modification)."""
    def __init__(self, message: str = "The resource was modified by another transaction", detail: Any = None):
        super().__init__(message=message, detail=detail)


class IdempotencyConflictException(ConflictException):
    """Exception raised when an idempotency key is reused with a different payload."""
    def __init__(self, message: str = "Idempotency key mismatch", detail: Any = None):
        super().__init__(message=message, detail=detail)

class ServiceUnavailableException(DomainException):
    """Exception raised when an external service or integration is unavailable."""
    def __init__(self, message: str = "Service unavailable", detail: Any = None):
        super().__init__(message=message, status_code=503, detail=detail)
