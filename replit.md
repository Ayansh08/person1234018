# Discord-like Chat Application

## Project Overview
A real-time chat application with text messaging, voice chat, and server organization similar to Discord. Built with Python FastAPI backend and modern web frontend.

## Architecture
- **Backend**: FastAPI with WebSocket support for real-time messaging
- **Database**: SQLite with SQLAlchemy ORM (development)
- **Frontend**: HTML/CSS/JavaScript with WebSocket client
- **Real-time**: WebSockets for instant messaging
- **Voice**: WebRTC for peer-to-peer voice communication

## Core Features
- ✅ User authentication (JWT)
- ✅ Server/guild creation and management
- ✅ Text channels with real-time messaging
- ✅ Voice channels
- ✅ User profiles and management
- ✅ Real-time updates via WebSockets

## Technology Stack
- **Backend**: FastAPI, SQLAlchemy, Pydantic, WebSockets
- **Database**: SQLite (development), PostgreSQL (production ready)
- **Frontend**: Vanilla JavaScript, WebSocket API, WebRTC
- **Authentication**: JWT tokens with secure sessions

## User Preferences
- **Language**: Python (specifically requested)
- **Communication**: Step-by-step walkthrough preferred
- **App Type**: Discord-like voice and text chat application

## Recent Changes
- Initial project setup and planning (2025-08-20)
- Fixed server creation API JSON serialization issue (2025-08-20)
- Server and channel creation now working properly with proper JSON responses
- Authentication system functioning correctly with JWT tokens

## Next Steps
- Set up FastAPI project structure
- Implement database models
- Create authentication system
- Build real-time messaging
- Add voice chat capabilities