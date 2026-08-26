from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.core.exceptions import DomainException

def add_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(DomainException)
    async def domain_exception_handler(request: Request, exc: DomainException):
        response_content = {
            "error": exc.__class__.__name__,
            "message": exc.message,
        }
        if exc.detail:
            response_content["detail"] = exc.detail
            
        return JSONResponse(
            status_code=exc.status_code,
            content=response_content
        )
