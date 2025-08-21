#!/usr/bin/env python3
"""
Simple command to start the auto-run monitor
Usage: python start_auto_run.py
"""

import os
import sys

if __name__ == "__main__":
    print("🚀 Starting Discord Chat Auto-Run Monitor")
    print("⏰ Server will be checked and restarted every 2 minutes")
    print("🔗 App URL: https://29d6c982-3939-4693-a1c2-10f40b0da7a5-00-2gs67w1ql8kp7.janeway.replit.dev")
    print("⏹️  Press Ctrl+C to stop")
    print("-" * 60)
    
    try:
        os.execv(sys.executable, [sys.executable, 'auto_run_monitor.py'])
    except KeyboardInterrupt:
        print("\n👋 Auto-run monitor stopped")
        sys.exit(0)