#!/usr/bin/env python3
"""
Simple startup script that runs the auto-restart monitor
Use this instead of run_server.py for automatic restart capability
"""

import os
import sys

if __name__ == "__main__":
    print("🚀 Starting Discord Chat App with Auto-Restart Monitor")
    print("📊 Server will automatically restart if it stops")
    print("🔗 Access your app at: https://29d6c982-3939-4693-a1c2-10f40b0da7a5-00-2gs67w1ql8kp7.janeway.replit.dev")
    print("⏹️  Press Ctrl+C to stop")
    print("-" * 60)
    
    try:
        os.execv(sys.executable, [sys.executable, 'auto_restart.py'])
    except KeyboardInterrupt:
        print("\n👋 Monitor stopped by user")
        sys.exit(0)