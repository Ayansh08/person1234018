#!/usr/bin/env python3
"""
Auto-restart monitor for Discord chat server
Keeps the server running by monitoring and restarting it when it stops
"""

import subprocess
import time
import requests
import logging
import signal
import sys
from typing import Optional

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('auto_restart.log'),
        logging.StreamHandler()
    ]
)

class ServerMonitor:
    def __init__(self, port: int = 8000, check_interval: int = 30):
        self.port = port
        self.check_interval = check_interval
        self.server_process: Optional[subprocess.Popen] = None
        self.running = True
        
        # Handle shutdown signals
        signal.signal(signal.SIGINT, self.shutdown)
        signal.signal(signal.SIGTERM, self.shutdown)
    
    def shutdown(self, signum, frame):
        """Handle shutdown gracefully"""
        logging.info("Shutting down monitor...")
        self.running = False
        if self.server_process:
            self.server_process.terminate()
            self.server_process.wait()
        sys.exit(0)
    
    def is_server_running(self) -> bool:
        """Check if server is responding on the port"""
        try:
            response = requests.get(f'http://localhost:{self.port}/', timeout=5)
            return True  # If we get any response, server is running
        except requests.exceptions.RequestException:
            return False
    
    def start_server(self) -> bool:
        """Start the server process"""
        try:
            logging.info("Starting Discord chat server...")
            self.server_process = subprocess.Popen(
                ['python', 'run_server.py'],
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True
            )
            
            # Wait a bit for server to start
            time.sleep(5)
            
            if self.is_server_running():
                logging.info(f"Server started successfully on port {self.port}")
                return True
            else:
                logging.error("Server failed to start properly")
                return False
                
        except Exception as e:
            logging.error(f"Failed to start server: {e}")
            return False
    
    def monitor_loop(self):
        """Main monitoring loop"""
        logging.info("Starting Discord chat server monitor...")
        
        # Start server initially
        if not self.start_server():
            logging.error("Initial server start failed. Exiting.")
            return
        
        while self.running:
            time.sleep(self.check_interval)
            
            if not self.is_server_running():
                logging.warning("Server appears to be down. Attempting restart...")
                
                # Kill existing process if it exists
                if self.server_process:
                    try:
                        self.server_process.terminate()
                        self.server_process.wait(timeout=10)
                    except subprocess.TimeoutExpired:
                        self.server_process.kill()
                        self.server_process.wait()
                
                # Restart server
                if self.start_server():
                    logging.info("Server restarted successfully!")
                else:
                    logging.error("Server restart failed. Will retry in next cycle.")
            else:
                logging.info("Server is running normally")

if __name__ == "__main__":
    monitor = ServerMonitor(port=8000, check_interval=30)  # Check every 30 seconds
    monitor.monitor_loop()