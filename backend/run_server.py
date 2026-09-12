import os
import sys
import time
import subprocess

def get_mtime():
    mtime = 0
    for root, dirs, files in os.walk("app"):
        for f in files:
            if f.endswith(".py"):
                mtime = max(mtime, os.path.getmtime(os.path.join(root, f)))
    return mtime

if __name__ == "__main__":
    if "--run-worker" in sys.argv:
        import asyncio
        if sys.platform == 'win32':
            asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
        import uvicorn
        # Run standard uvicorn, the loop policy is already successfully applied!
        uvicorn.run("app.main:app", host="127.0.0.1", port=8000, loop="none")
    else:
        print("Starting custom reloader for psycopg3 Windows compatibility...")
        process = subprocess.Popen([sys.executable, "run_server.py", "--run-worker"])
        last_mtime = get_mtime()
        
        try:
            while True:
                time.sleep(1)
                current_mtime = get_mtime()
                if current_mtime > last_mtime:
                    print("Changes detected, restarting server...")
                    process.terminate()
                    process.wait()
                    process = subprocess.Popen([sys.executable, "run_server.py", "--run-worker"])
                    last_mtime = current_mtime
        except KeyboardInterrupt:
            print("Stopping server...")
            process.terminate()
            process.wait()
