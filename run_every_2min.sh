#!/bin/bash

# Auto-run command that checks server every 2 minutes
# Usage: ./run_every_2min.sh

echo "🚀 Discord Chat Auto-Run Every 2 Minutes"
echo "⏰ Server will be checked and restarted every 2 minutes"
echo "🔗 App URL: https://29d6c982-3939-4693-a1c2-10f40b0da7a5-00-2gs67w1ql8kp7.janeway.replit.dev"
echo "⏹️  Press Ctrl+C to stop"
echo "------------------------------------------------------------"

check_and_start_server() {
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    
    # Check if server is running by testing the port
    if curl -s http://localhost:8000/ > /dev/null 2>&1; then
        echo "[$timestamp] ✅ Server is running normally"
    else
        echo "[$timestamp] ❌ Server is down - starting server..."
        
        # Kill any existing python processes
        pkill -f "python run_server.py" > /dev/null 2>&1
        
        # Start server in background
        nohup python run_server.py > server_output.log 2>&1 &
        
        # Wait a moment for server to start
        sleep 3
        
        # Verify server started
        if curl -s http://localhost:8000/ > /dev/null 2>&1; then
            echo "[$timestamp] ✅ Server started successfully"
        else
            echo "[$timestamp] ❌ Server failed to start"
        fi
    fi
}

# Initial start
check_and_start_server

# Main loop - check every 2 minutes (120 seconds)
while true; do
    sleep 120  # 2 minutes
    check_and_start_server
done