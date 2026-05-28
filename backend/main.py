#!/usr/bin/env python3
"""
Server Resource Monitor - Backend
Install: pip install fastapi uvicorn psutil requests
Run: python monitor.py
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import psutil
import time
import requests
from datetime import datetime
import uvicorn
from fastapi.middleware.cors import CORSMiddleware
app = FastAPI()

# CORS setup - add your frontend domain
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Change to your frontend URL in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration
ALERT_THRESHOLD = 80  # Alert when usage exceeds 80%
CHECK_INTERVAL = 5  # Check every 5 seconds

# Notification settings (optional)
TELEGRAM_BOT_TOKEN = "8206014137:AAGSIlxsSDBy_SRzpeEf_CzRtvHGnk3gFTY"
TELEGRAM_CHAT_ID = "7227221433"

# Track last alert time to avoid spam
last_alert = {"cpu": 0, "memory": 0, "disk": 0}
ALERT_COOLDOWN = 300  # 5 minutes between same alerts

def get_metrics():
    """Get current system metrics"""
    cpu_percent = psutil.cpu_percent(interval=1)
    memory = psutil.virtual_memory()
    disk = psutil.disk_usage('/')
    
    return {
        "cpu": round(cpu_percent, 2),
        "memory": round(memory.percent, 2),
        "disk": round(disk.percent, 2),
        "timestamp": datetime.now().isoformat()
    }


def send_telegram_alert(message):
    """Send alert to Telegram"""
    if not TELEGRAM_BOT_TOKEN or not TELEGRAM_CHAT_ID:
        return
    
    url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage"
    data = {
        "chat_id": TELEGRAM_CHAT_ID,
        "text": f"🚨 *Server Alert*\n{message}",
        "parse_mode": "Markdown"
    }
    
    try:
        requests.post(url, json=data)
    except Exception as e:
        print(f"Telegram alert failed: {e}")

def check_and_alert(metrics):
    """Check metrics and send alerts if needed"""
    current_time = time.time()
    
    for resource, value in metrics.items():
        if resource == "timestamp":
            continue
            
        if value > ALERT_THRESHOLD:
            # Check cooldown
            if current_time - last_alert[resource] > ALERT_COOLDOWN:
                message = f"{resource.upper()} usage is at {value}%!"
                print(f"⚠️  ALERT: {message}")
                
                # Send notifications
                send_telegram_alert(message)
                
                last_alert[resource] = current_time

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8009"],  # Frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def root():
    return {"status": "Server Monitor is running"}

@app.get("/metrics")
def metrics():
    """API endpoint to get current metrics"""
    data = get_metrics()
    check_and_alert(data)
    return data

@app.get("/health")
def health():
    """Health check endpoint"""
    metrics = get_metrics()
    all_ok = all(v < ALERT_THRESHOLD for k, v in metrics.items() if k != "timestamp")
    
    return {
        "status": "healthy" if all_ok else "warning",
        "metrics": metrics
    }

import asyncio
import threading

def monitor_loop():
    """Continuously monitor system resources"""
    print("🔄 Starting continuous monitoring...")
    while True:
        try:
            metrics = get_metrics()
            check_and_alert(metrics)
            time.sleep(CHECK_INTERVAL)
        except Exception as e:
            print(f"Monitoring error: {e}")
            time.sleep(CHECK_INTERVAL)

@app.on_event("startup")
async def startup_event():
    """Start monitoring thread when app starts"""
    monitor_thread = threading.Thread(target=monitor_loop, daemon=True)
    monitor_thread.start()
    send_telegram_alert("✅ Server Monitor Bot has started.")
    print("✅ Background monitoring started")

if __name__ == "__main__":
    print("🚀 Server Monitor Backend Starting...")
    print(f"📊 Alert threshold: {ALERT_THRESHOLD}%")
    print(f"⏱️  Check interval: {CHECK_INTERVAL}s")
    print(f"🌐 API available at: http://0.0.0.0:8008")
    print(f"📈 Metrics endpoint: http://0.0.0.0:8008/metrics")
    
    uvicorn.run(app, host="0.0.0.0", port=8008)