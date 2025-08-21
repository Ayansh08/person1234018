"""
Discord-like Chat Application
Main FastAPI application entry point
"""

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Depends, HTTPException, status
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
import uvicorn
import json
from typing import List, Dict, Optional
import asyncio
from datetime import datetime

from database import get_db, init_database
from models import User, Server, Channel, Message
from auth import create_access_token, verify_token, get_password_hash, verify_password
from schemas import UserCreate, UserLogin, ServerCreate, ChannelCreate, MessageCreate

app = FastAPI(title="Discord-like Chat App", version="1.0.0")

# Security
security = HTTPBearer()

# WebSocket connection manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[int, List[WebSocket]] = {}
        self.channel_connections: Dict[int, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, user_id: int, channel_id: Optional[int] = None):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = []
        self.active_connections[user_id].append(websocket)
        
        if channel_id is not None:
            if channel_id not in self.channel_connections:
                self.channel_connections[channel_id] = []
            self.channel_connections[channel_id].append(websocket)

    def disconnect(self, websocket: WebSocket, user_id: int, channel_id: Optional[int] = None):
        if user_id in self.active_connections:
            if websocket in self.active_connections[user_id]:
                self.active_connections[user_id].remove(websocket)
        
        if channel_id is not None and channel_id in self.channel_connections:
            if websocket in self.channel_connections[channel_id]:
                self.channel_connections[channel_id].remove(websocket)

    async def send_to_channel(self, message: dict, channel_id: int):
        if channel_id in self.channel_connections:
            for connection in self.channel_connections[channel_id]:
                try:
                    await connection.send_text(json.dumps(message))
                except:
                    # Remove broken connections
                    pass

    async def send_personal_message(self, message: dict, user_id: int):
        if user_id in self.active_connections:
            for connection in self.active_connections[user_id]:
                try:
                    await connection.send_text(json.dumps(message))
                except:
                    # Remove broken connections
                    pass

manager = ConnectionManager()

# Authentication helper
async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security), db: Session = Depends(get_db)):
    token = credentials.credentials
    payload = verify_token(token)
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    user = db.query(User).filter(User.id == payload.get("user_id")).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found"
        )
    return user

# Allowed email addresses
ALLOWED_EMAILS = ["guptaay@htps.us", "patelry@htps.us", "ayanshg08@gmail.com"]

# Routes
@app.post("/api/auth/register")
async def register(user_data: UserCreate, db: Session = Depends(get_db)):
    # Check if email is allowed
    if user_data.email not in ALLOWED_EMAILS:
        raise HTTPException(status_code=403, detail="Registration restricted to authorized email addresses only")
    
    # Check if user already exists
    existing_user = db.query(User).filter(User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    existing_username = db.query(User).filter(User.username == user_data.username).first()
    if existing_username:
        raise HTTPException(status_code=400, detail="Username already taken")
    
    # Create new user
    hashed_password = get_password_hash(user_data.password)
    user = User(
        username=user_data.username,
        email=user_data.email,
        hashed_password=hashed_password
    )
    
    db.add(user)
    db.commit()
    db.refresh(user)
    
    # Create access token
    access_token = create_access_token(data={"user_id": user.id})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email
        }
    }

@app.post("/api/auth/login")
async def login(user_data: UserLogin, db: Session = Depends(get_db)):
    # Check if email is allowed
    if user_data.email not in ALLOWED_EMAILS:
        raise HTTPException(status_code=403, detail="Access restricted to authorized email addresses only")
    
    user = db.query(User).filter(User.email == user_data.email).first()
    if not user or not verify_password(user_data.password, str(user.hashed_password)):
        raise HTTPException(status_code=400, detail="Invalid credentials")
    
    access_token = create_access_token(data={"user_id": user.id})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email
        }
    }

@app.get("/api/user/me")
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "username": current_user.username,
        "email": current_user.email
    }

@app.get("/api/servers")
async def get_servers(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Allow all authenticated users to see all servers
    servers = db.query(Server).all()
    return [
        {
            "id": server.id,
            "name": server.name,
            "description": server.description,
            "owner_id": server.owner_id,
            "created_at": server.created_at.isoformat() if server.created_at is not None else None
        }
        for server in servers
    ]

@app.post("/api/servers")
async def create_server(server_data: ServerCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    server = Server(
        name=server_data.name,
        description=server_data.description,
        owner_id=current_user.id
    )
    
    db.add(server)
    db.commit()
    db.refresh(server)
    
    # Create default general channel
    general_channel = Channel(
        name="general",
        channel_type="text",
        server_id=server.id
    )
    
    db.add(general_channel)
    db.commit()
    
    # Return server data as dict to ensure proper JSON serialization
    return {
        "id": server.id,
        "name": server.name,
        "description": server.description,
        "owner_id": server.owner_id,
        "created_at": server.created_at.isoformat() if server.created_at is not None else None
    }

@app.get("/api/servers/{server_id}/channels")
async def get_channels(server_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Allow all authenticated users to access any server
    server = db.query(Server).filter(Server.id == server_id).first()
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")
    
    channels = db.query(Channel).filter(Channel.server_id == server_id).all()
    return [
        {
            "id": channel.id,
            "name": channel.name,
            "description": channel.description,
            "channel_type": channel.channel_type,
            "server_id": channel.server_id,
            "created_at": channel.created_at.isoformat() if channel.created_at is not None else None
        }
        for channel in channels
    ]

@app.post("/api/servers/{server_id}/channels")
async def create_channel(server_id: int, channel_data: ChannelCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Allow all authenticated users to create channels in any server
    server = db.query(Server).filter(Server.id == server_id).first()
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")
    
    channel = Channel(
        name=channel_data.name,
        channel_type=channel_data.channel_type,
        server_id=server_id
    )
    
    db.add(channel)
    db.commit()
    db.refresh(channel)
    
    # Return channel data as dict to ensure proper JSON serialization
    return {
        "id": channel.id,
        "name": channel.name,
        "description": channel.description,
        "channel_type": channel.channel_type,
        "server_id": channel.server_id,
        "created_at": channel.created_at.isoformat() if channel.created_at is not None else None
    }

@app.patch("/api/servers/{server_id}")
async def rename_server(server_id: int, server_data: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    server = db.query(Server).filter(Server.id == server_id).first()
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")
    
    if "name" in server_data:
        server.name = server_data["name"]
    
    db.commit()
    db.refresh(server)
    
    return {
        "id": server.id,
        "name": server.name,
        "description": server.description,
        "owner_id": server.owner_id,
        "created_at": server.created_at.isoformat() if server.created_at is not None else None
    }

@app.patch("/api/channels/{channel_id}")
async def rename_channel(channel_id: int, channel_data: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    channel = db.query(Channel).filter(Channel.id == channel_id).first()
    if not channel:
        raise HTTPException(status_code=404, detail="Channel not found")
    
    if "name" in channel_data:
        channel.name = channel_data["name"]
    
    db.commit()
    db.refresh(channel)
    
    return {
        "id": channel.id,
        "name": channel.name,
        "description": channel.description,
        "channel_type": channel.channel_type,
        "server_id": channel.server_id,
        "created_at": channel.created_at.isoformat() if channel.created_at is not None else None
    }

@app.delete("/api/channels/{channel_id}/messages")
async def clear_channel_messages(channel_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    channel = db.query(Channel).filter(Channel.id == channel_id).first()
    if not channel:
        raise HTTPException(status_code=404, detail="Channel not found")
    
    # Delete all messages in the channel
    db.query(Message).filter(Message.channel_id == channel_id).delete()
    db.commit()
    
    return {"message": "Channel history cleared successfully"}

@app.get("/api/channels/{channel_id}/messages")
async def get_messages(channel_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    messages = db.query(Message).filter(Message.channel_id == channel_id).order_by(Message.created_at.desc()).limit(50).all()
    
    # Get user info for each message
    result = []
    for message in reversed(messages):
        user = db.query(User).filter(User.id == message.user_id).first()
        if user:
            result.append({
                "id": message.id,
                "content": message.content,
                "created_at": message.created_at.isoformat(),
                "user": {
                    "id": user.id,
                    "username": user.username
                }
            })
    
    return result

# Voice channel management
voice_channels = {}

@app.websocket("/voice/{channel_id}")
async def voice_websocket_endpoint(websocket: WebSocket, channel_id: int, token: Optional[str] = None):
    if not token:
        await websocket.close(code=4001, reason="No token provided")
        return
    
    payload = verify_token(token)
    if payload is None:
        await websocket.close(code=4001, reason="Invalid token")
        return
    
    user_id = payload.get("user_id")
    if not user_id:
        await websocket.close(code=4001, reason="Invalid user ID")
        return
    
    await websocket.accept()
    
    # Add user to voice channel
    if channel_id not in voice_channels:
        voice_channels[channel_id] = {}
    voice_channels[channel_id][user_id] = websocket
    
    # Notify other users in channel that someone joined
    join_message = json.dumps({
        "type": "user_joined",
        "user_id": user_id,
        "channel_id": channel_id
    })
    
    for uid, ws in voice_channels[channel_id].items():
        if uid != user_id and ws != websocket:
            try:
                await ws.send_text(join_message)
            except:
                pass
    
    try:
        while True:
            data = await websocket.receive_text()
            message_data = json.loads(data)
            
            # Forward WebRTC signaling to all other users in the voice channel
            for uid, ws in voice_channels[channel_id].items():
                if uid != user_id and ws != websocket:
                    try:
                        # Add sender info to the message
                        message_data["sender_id"] = user_id
                        await ws.send_text(json.dumps(message_data))
                    except:
                        # Remove disconnected websockets
                        voice_channels[channel_id].pop(uid, None)
                        
    except WebSocketDisconnect:
        pass
    finally:
        # Remove user from voice channel when they disconnect
        if channel_id in voice_channels and user_id in voice_channels[channel_id]:
            voice_channels[channel_id].pop(user_id, None)
            
            # Notify remaining users that someone left
            leave_message = json.dumps({
                "type": "user_left", 
                "user_id": user_id,
                "channel_id": channel_id
            })
            
            for uid, ws in voice_channels[channel_id].items():
                try:
                    await ws.send_text(leave_message)
                except:
                    pass
            
            # Clean up empty voice channels
            if not voice_channels[channel_id]:
                voice_channels.pop(channel_id, None)

@app.websocket("/ws/{channel_id}")
async def websocket_endpoint(websocket: WebSocket, channel_id: int, token: Optional[str] = None, db: Session = Depends(get_db)):
    if not token:
        await websocket.close(code=4001, reason="No token provided")
        return
    
    payload = verify_token(token)
    if payload is None:
        await websocket.close(code=4001, reason="Invalid token")
        return
    
    user_id = payload.get("user_id")
    if not user_id:
        await websocket.close(code=4001, reason="Invalid user ID")
        return
        
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        await websocket.close(code=4001, reason="User not found")
        return
    
    await manager.connect(websocket, user_id, channel_id)
    
    try:
        while True:
            data = await websocket.receive_text()
            message_data = json.loads(data)
            
            if message_data.get("type") == "message":
                # Save message to database
                message = Message(
                    content=message_data.get("content"),
                    user_id=user_id,
                    channel_id=channel_id,
                    created_at=datetime.utcnow()
                )
                
                db.add(message)
                db.commit()
                db.refresh(message)
                
                # Broadcast message to channel
                broadcast_data = {
                    "type": "message",
                    "id": message.id,
                    "content": message.content,
                    "created_at": message.created_at.isoformat(),
                    "user": {
                        "id": user.id,
                        "username": user.username
                    }
                }
                
                await manager.send_to_channel(broadcast_data, channel_id)
            
    except WebSocketDisconnect:
        if user_id:
            manager.disconnect(websocket, user_id, channel_id)

# Serve static files
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.get("/", response_class=HTMLResponse)
async def read_root():
    with open("static/index.html", "r") as f:
        return HTMLResponse(content=f.read(), status_code=200)

# Initialize database on startup
@app.on_event("startup")
async def startup_event():
    init_database()

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)