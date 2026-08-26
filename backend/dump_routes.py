from app.main import app

for route in app.routes:
    if hasattr(route, "routes"):
        # APIRouter
        for subroute in route.routes:
            if hasattr(subroute, "path"):
                print("SUBROUTE:", subroute.path)
    elif hasattr(route, "path"):
        print("ROUTE:", route.path)
