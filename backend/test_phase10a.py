import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.exceptions import StaleDataException
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.core.exceptions import NotFoundException

def test_health_check():
    client = TestClient(app)
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "message": "API is healthy"}

# Let's add a temporary endpoint to test exceptions
from fastapi import APIRouter
from app.core.exceptions import ConflictException

test_router = APIRouter()

@test_router.get("/test-404")
async def get_404():
    raise NotFoundException("User not found")

@test_router.get("/test-409")
async def get_409():
    raise ConflictException("User already exists")

app.include_router(test_router, prefix="/api/v1/test")

def test_exception_handlers():
    client = TestClient(app)
    
    response = client.get("/api/v1/test/test-404")
    assert response.status_code == 404
    assert response.json() == {"error": "NotFoundException", "message": "User not found"}
    
    response = client.get("/api/v1/test/test-409")
    assert response.status_code == 409
    assert response.json() == {"error": "ConflictException", "message": "User already exists"}

if __name__ == "__main__":
    test_health_check()
    test_exception_handlers()
    print("FastAPI structure and exception handlers verified!")
