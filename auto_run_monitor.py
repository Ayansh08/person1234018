#!/usr/bin/env python3
"""
Auto-run monitor that checks and restarts the Discord chat server every 2 minutes
"""

import subprocess
import time
import requests
import logging
import os
from datetime import datetime

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(message)s',
    handlers=[
        logging.FileHandler('auto_run.log'),
        logging.StreamHandler()
    ]
)

class AutoRunMonitor:
    def __init__(self, check_interval=120):  # 2 minutes = 120 seconds
        self.check_interval = check_interval
        self.server_process = None
        self.port = 8000
        
    def is_server_running(self):
        """Check if server is responding"""
        try:
            response = requests.get(f'http://localhost:{self.port}/', timeout=5)
            return True
        except requests.exceptions.RequestException:
            return False
    
    def start_server(self):
        """Start the Discord chat server"""
        try:
            if self.server_process:
                self.server_process.terminate()
                self.server_process.wait(timeout=10)
        except:
            pass
            
        logging.info("Starting Discord chat server...")
        self.server_process = subprocess.Popen(
            ['python', 'run_server.py'],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL
        )
        
        # Wait for server to start
        time.sleep(5)
        
        if self.is_server_running():
            logging.info("Server started successfully")
            return True
        else:
            logging.error("Server failed to start")
            return False
    
    def run_monitor(self):
        """Main monitoring loop that checks every 2 minutes"""
        logging.info("Auto-run monitor started - checking every 2 minutes")
        logging.info("Discord Chat App: https://29d6c982-3939-4693-a1c2-10f40b0da7a5-00-2gs67w1ql8kp7.janeway.replit.dev")
        
        # Initial start
        self.start_server()
        
        while True:
            time.sleep(self.check_interval)
            
            current_time = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            
            if not self.is_server_running():
                logging.info(f"[{current_time}] Server down - restarting...")
                self.start_server()
            else:
                logging.info(f"[{current_time}] Server running normally")

if __name__ == "__main__":
    monitor = AutoRunMonitor()
    try:
        monitor.run_monitor()
    except KeyboardInterrupt:
        logging.info("Auto-run monitor stopped by user")
        if monitor.server_process:
            monitor.server_process.terminate()