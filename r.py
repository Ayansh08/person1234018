#!/usr/bin/env python3
"""
Quick run command for Discord Chat App
Usage: python r.py
"""

import os
import sys

if __name__ == "__main__":
    print("Starting Discord Chat App...")
    print("App URL: https://29d6c982-3939-4693-a1c2-10f40b0da7a5-00-2gs67w1ql8kp7.janeway.replit.dev")
    print("-" * 60)
    
    try:
        os.execv(sys.executable, [sys.executable, 'run_server.py'])
    except KeyboardInterrupt:
        print("\nServer stopped")
        sys.exit(0)