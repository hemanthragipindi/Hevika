"""Launcher that forces SelectorEventLoop for psycopg3 compatibility on Windows."""
import sys
import selectors
import asyncio

# MUST be set before any event loop is created
if sys.platform == 'win32':
    selector = selectors.SelectSelector()
    loop = asyncio.SelectorEventLoop(selector)
    asyncio.set_event_loop(loop)

import uvicorn

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="127.0.0.1",
        port=8000,
        loop="none",  # Tell uvicorn NOT to set its own event loop
    )
