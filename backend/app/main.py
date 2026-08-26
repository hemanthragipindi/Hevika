from fastapi import FastAPI
import app.db.models # Ensure all models are loaded
from app.api.router import api_router
from app.core.exception_handlers import add_exception_handlers

app = FastAPI(
    title="Fintech Backend API",
    version="1.0.0",
)

add_exception_handlers(app)

app.include_router(api_router, prefix="/api/v1")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
