from app.main import app
from app.api.router import api_router

print("API ROUTER ROUTES:", len(api_router.routes))
for r in api_router.routes:
    print("  ", getattr(r, "path", r))

for route in app.routes:
    print("APP ROUTE:", getattr(route, "path", route))
