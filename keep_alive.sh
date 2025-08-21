#!/bin/bash

# Simple auto-restart script for Discord chat server
echo "🚀 Discord Chat Auto-Restart Monitor Started"
echo "📊 Server will restart automatically if it stops"
echo "🔗 App URL: https://29d6c982-3939-4693-a1c2-10f40b0da7a5-00-2gs67w1ql8kp7.janeway.replit.dev"
echo "⏹️  Press Ctrl+C to stop monitoring"
echo "------------------------------------------------------------"

while true; do
    echo "$(date): Starting Discord chat server..."
    
    # Start the Python server
    python run_server.py
    
    exit_code=$?
    echo "$(date): Server stopped with exit code: $exit_code"
    
    # If server stopped, wait a bit then restart
    if [ $exit_code -ne 0 ]; then
        echo "$(date): Server crashed! Restarting in 5 seconds..."
    else
        echo "$(date): Server shutdown normally. Restarting in 5 seconds..."
    fi
    
    sleep 5
done