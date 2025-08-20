"""
Pydantic schemas for request/response validation
"""

from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime

# User schemas
class UserBase(BaseModel):
    username: str
    email: EmailStr

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(UserBase):
    id: int
    avatar_url: Optional[str] = None
    is_online: bool = False
    created_at: datetime

    class Config:
        from_attributes = True

# Server schemas
class ServerBase(BaseModel):
    name: str
    description: Optional[str] = None

class ServerCreate(ServerBase):
    pass

class ServerResponse(ServerBase):
    id: int
    icon_url: Optional[str] = None
    owner_id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Channel schemas
class ChannelBase(BaseModel):
    name: str
    description: Optional[str] = None
    channel_type: str = "text"

class ChannelCreate(ChannelBase):
    pass

class ChannelResponse(ChannelBase):
    id: int
    server_id: int
    created_at: datetime

    class Config:
        from_attributes = True

# Message schemas
class MessageBase(BaseModel):
    content: str

class MessageCreate(MessageBase):
    pass

class MessageResponse(MessageBase):
    id: int
    user_id: int
    channel_id: int
    created_at: datetime
    edited_at: Optional[datetime] = None

    class Config:
        from_attributes = True