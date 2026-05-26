"""
JobRadar AI — Start Script
Run this to start the backend: python start.py
Run frontend separately:  cd frontend && npm run dev
"""
import subprocess, sys, os, shutil

os.chdir(os.path.dirname(os.path.abspath(__file__)))

if not os.path.exists(".env"):
    shutil.copy(".env.example", ".env")
    print("Created .env from .env.example")

print("Starting JobRadar backend on http://localhost:8001")
subprocess.run([
    sys.executable, "-m", "uvicorn",
    "backend.main:app",
    "--host", "0.0.0.0",
    "--port", "8001",
    "--reload",
    "--log-level", "info",
], check=True)
