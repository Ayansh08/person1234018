// Google Classroom & Discord-like Chat App Frontend JavaScript

class ChatApp {
    constructor() {
        this.token = localStorage.getItem('token');
        this.user = null;
        this.currentServer = null;
        this.currentChannel = null;
        this.socket = null;
        this.servers = [];
        this.channels = [];
        this.classroomMode = true;  // Start in Google Classroom mode
        this.discordUnlocked = false;  // Track if Discord has been unlocked
        
        // Idle detection properties
        this.idleTimer = null;
        this.idleTimeout = 20000; // 20 seconds
        this.lastActivity = Date.now();
        
        // WebRTC voice chat properties
        this.localStream = null;
        this.peerConnection = null;
        this.voiceSocket = null;
        this.isMuted = false;
        this.isDeafened = false;
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setupClassroomEventListeners();
        this.setupIdleDetection();
        
        if (this.classroomMode) {
            this.showClassroomScreen();
        } else if (this.token) {
            this.loadUser();
        } else {
            this.showAuthScreen();
        }
    }

    setupIdleDetection() {
        // Track user activity events
        const activityEvents = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
        
        const resetIdleTimer = () => {
            this.lastActivity = Date.now();
            
            // Only start idle timer if Discord is unlocked and we're not in classroom mode
            if (this.discordUnlocked && !this.classroomMode) {
                if (this.idleTimer) {
                    clearTimeout(this.idleTimer);
                }
                
                this.idleTimer = setTimeout(() => {
                    this.switchToClassroomFromIdle();
                }, this.idleTimeout);
            }
        };
        
        // Add event listeners for all activity types
        activityEvents.forEach(event => {
            document.addEventListener(event, resetIdleTimer, true);
        });
        
        // Initial timer setup
        resetIdleTimer();
    }

    switchToClassroomFromIdle() {
        console.log('User idle for 20 seconds - switching to Google Classroom');
        
        // Switch to classroom mode but keep Discord running in background
        this.classroomMode = true;
        this.showClassroomScreen();
        
        // Clear the idle timer
        if (this.idleTimer) {
            clearTimeout(this.idleTimer);
            this.idleTimer = null;
        }
        
        // Add a visual indicator that Discord is running in background
        this.showBackgroundIndicator();
    }

    showBackgroundIndicator() {
        // Add a subtle indicator that Discord is running in background
        const indicator = document.createElement('div');
        indicator.id = 'discord-background-indicator';
        indicator.innerHTML = `
            <div style="
                position: fixed;
                bottom: 16px;
                right: 16px;
                background: #5865f2;
                color: white;
                padding: 8px 16px;
                border-radius: 20px;
                font-size: 12px;
                box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                z-index: 1001;
                cursor: pointer;
                transition: all 0.3s ease;
            " onclick="app.returnToDiscord()">
                💬 Discord running in background
            </div>
        `;
        
        // Remove existing indicator
        const existing = document.getElementById('discord-background-indicator');
        if (existing) existing.remove();
        
        document.body.appendChild(indicator);
        
        // Auto-hide after 5 seconds
        setTimeout(() => {
            const ind = document.getElementById('discord-background-indicator');
            if (ind) {
                ind.style.opacity = '0.5';
                ind.style.transform = 'scale(0.9)';
            }
        }, 5000);
    }

    returnToDiscord() {
        // Return to Discord from classroom mode
        this.classroomMode = false;
        document.body.classList.add('discord-mode');
        
        if (this.token && this.user) {
            this.showMainScreen();
        } else {
            this.showAuthScreen();
        }
        
        // Remove the background indicator
        const indicator = document.getElementById('discord-background-indicator');
        if (indicator) indicator.remove();
        
        // Restart idle detection
        this.setupIdleDetection();
    }

    setupClassroomEventListeners() {
        // Google Classroom interface event listeners
        document.getElementById('menu-btn')?.addEventListener('click', () => this.toggleSidebar());
        document.getElementById('add-class-btn')?.addEventListener('click', () => this.showJoinClassModal());
        document.getElementById('close-modal')?.addEventListener('click', () => this.hideJoinClassModal());
        document.getElementById('cancel-join')?.addEventListener('click', () => this.hideJoinClassModal());
        document.getElementById('join-class')?.addEventListener('click', () => this.handleJoinClass());
        
        // Handle special class code
        document.getElementById('class-code')?.addEventListener('input', (e) => {
            const joinBtn = document.getElementById('join-class');
            joinBtn.disabled = e.target.value.trim() === '';
        });
    }

    showClassroomScreen() {
        document.getElementById('classroom-screen')?.classList.remove('hidden');
        document.getElementById('auth-screen')?.classList.add('hidden');
        document.getElementById('main-screen')?.classList.add('hidden');
        document.body.classList.remove('discord-mode');
        
        // Clear idle timer when in classroom mode
        if (this.idleTimer) {
            clearTimeout(this.idleTimer);
            this.idleTimer = null;
        }
    }

    toggleSidebar() {
        const sidebar = document.getElementById('classroom-sidebar');
        const main = document.querySelector('.classroom-main');
        
        if (sidebar.classList.contains('hidden')) {
            sidebar.classList.remove('hidden');
            main.classList.add('sidebar-open');
        } else {
            sidebar.classList.add('hidden');
            main.classList.remove('sidebar-open');
        }
    }

    showJoinClassModal() {
        document.getElementById('join-class-modal').classList.remove('hidden');
        document.getElementById('class-code').focus();
    }

    hideJoinClassModal() {
        document.getElementById('join-class-modal').classList.add('hidden');
        document.getElementById('class-code').value = '';
        document.getElementById('join-class').disabled = true;
    }

    async handleJoinClass() {
        const classCode = document.getElementById('class-code').value.trim();
        
        // Special code to unlock Discord chat app
        if (classCode === 'person1234018') {
            this.discordUnlocked = true; // Mark Discord as unlocked
            this.classroomMode = false;
            document.body.classList.add('discord-mode');
            this.hideJoinClassModal();
            document.getElementById('classroom-screen').classList.add('hidden');
            
            // Check if user is already logged into Discord
            if (this.token) {
                await this.loadUser();
            } else {
                this.showAuthScreen();
            }
            
            // Start idle detection now that Discord is unlocked
            this.setupIdleDetection();
        } else {
            // Handle regular class codes (show error for demo)
            alert('Invalid class code. Please check with your teacher.');
        }
    }

    setupEventListeners() {
        // Auth tabs
        document.getElementById('login-tab').addEventListener('click', () => this.switchTab('login'));
        document.getElementById('register-tab').addEventListener('click', () => this.switchTab('register'));

        // Auth forms
        document.getElementById('login-form').addEventListener('submit', (e) => this.handleLogin(e));
        document.getElementById('register-form').addEventListener('submit', (e) => this.handleRegister(e));

        // Logout
        document.getElementById('logout-btn').addEventListener('click', () => this.logout());

        // Create server/channel
        document.getElementById('create-server-btn').addEventListener('click', () => this.showCreateServerModal());
        document.getElementById('create-channel-btn').addEventListener('click', () => this.showCreateChannelModal());

        // Message form
        document.getElementById('message-form').addEventListener('submit', (e) => this.sendMessage(e));

        // Modal handlers
        document.getElementById('create-server-form').addEventListener('submit', (e) => this.createServer(e));
        document.getElementById('create-channel-form').addEventListener('submit', (e) => this.createChannel(e));
        document.getElementById('cancel-server').addEventListener('click', () => this.hideModal('create-server-modal'));
        document.getElementById('cancel-channel').addEventListener('click', () => this.hideModal('create-channel-modal'));

        // Voice controls (placeholder)
        document.getElementById('mute-btn').addEventListener('click', () => this.toggleMute());
        document.getElementById('deafen-btn').addEventListener('click', () => this.toggleDeafen());
        document.getElementById('leave-voice-btn').addEventListener('click', () => this.leaveVoice());

        // Click outside modal to close
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                e.target.classList.add('hidden');
            }
            // Hide context menu when clicking elsewhere
            this.hideContextMenu();
        });

        // Prevent context menu on right click
        document.addEventListener('contextmenu', (e) => {
            if (e.target.closest('.server-item') || e.target.closest('.channel-item')) {
                e.preventDefault();
            }
        });
    }

    switchTab(tab) {
        const loginTab = document.getElementById('login-tab');
        const registerTab = document.getElementById('register-tab');
        const loginForm = document.getElementById('login-form');
        const registerForm = document.getElementById('register-form');

        if (tab === 'login') {
            loginTab.classList.add('active');
            registerTab.classList.remove('active');
            loginForm.classList.remove('hidden');
            registerForm.classList.add('hidden');
        } else {
            registerTab.classList.add('active');
            loginTab.classList.remove('active');
            registerForm.classList.remove('hidden');
            loginForm.classList.add('hidden');
        }
    }

    async makeRequest(url, options = {}) {
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json',
            },
        };

        if (this.token) {
            defaultOptions.headers['Authorization'] = `Bearer ${this.token}`;
        }

        const response = await fetch(url, { ...defaultOptions, ...options });
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || 'Request failed');
        }

        return data;
    }

    async handleLogin(e) {
        e.preventDefault();
        
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        const errorDiv = document.getElementById('login-error');

        try {
            const data = await this.makeRequest('/api/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email, password }),
            });

            this.token = data.access_token;
            this.user = data.user;
            localStorage.setItem('token', this.token);
            
            this.showMainScreen();
            this.loadServers();
        } catch (error) {
            errorDiv.textContent = error.message;
        }
    }

    async handleRegister(e) {
        e.preventDefault();
        
        const username = document.getElementById('register-username').value;
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;
        const errorDiv = document.getElementById('register-error');

        try {
            const data = await this.makeRequest('/api/auth/register', {
                method: 'POST',
                body: JSON.stringify({ username, email, password }),
            });

            this.token = data.access_token;
            this.user = data.user;
            localStorage.setItem('token', this.token);
            
            this.showMainScreen();
            this.loadServers();
        } catch (error) {
            errorDiv.textContent = error.message;
        }
    }

    async loadUser() {
        try {
            this.user = await this.makeRequest('/api/user/me');
            this.showMainScreen();
            this.loadServers();
        } catch (error) {
            this.logout();
        }
    }

    logout() {
        this.token = null;
        this.user = null;
        this.currentServer = null;
        this.currentChannel = null;
        localStorage.removeItem('token');
        
        if (this.socket) {
            this.socket.close();
            this.socket = null;
        }
        
        this.showAuthScreen();
    }

    showAuthScreen() {
        document.getElementById('classroom-screen').classList.add('hidden');
        document.getElementById('auth-screen').classList.remove('hidden');
        document.getElementById('main-screen').classList.add('hidden');
    }

    showMainScreen() {
        document.getElementById('classroom-screen').classList.add('hidden');
        document.getElementById('auth-screen').classList.add('hidden');
        document.getElementById('main-screen').classList.remove('hidden');
        
        // Update user info
        document.querySelector('.username').textContent = this.user.username;
        const avatar = document.querySelector('.user-avatar');
        avatar.textContent = this.user.username.charAt(0).toUpperCase();
        
        // Setup WebSocket connection
        this.setupWebSocket();
        
        // Start idle detection if Discord is unlocked
        if (this.discordUnlocked) {
            this.setupIdleDetection();
        }
    }

    async loadServers() {
        try {
            this.servers = await this.makeRequest('/api/servers');
            this.renderServers();
        } catch (error) {
            console.error('Error loading servers:', error);
        }
    }

    renderServers() {
        const serversList = document.getElementById('servers-list');
        serversList.innerHTML = '';

        this.servers.forEach(server => {
            const serverItem = document.createElement('div');
            serverItem.className = 'server-item';
            serverItem.setAttribute('data-testid', `server-item-${server.id}`);
            serverItem.innerHTML = `
                <span class="server-name">${server.name}</span>
            `;
            
            serverItem.addEventListener('click', () => this.selectServer(server));
            serverItem.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                this.showServerContextMenu(e, server);
            });
            serversList.appendChild(serverItem);
        });
    }

    async selectServer(server) {
        this.currentServer = server;
        
        // Update active server
        document.querySelectorAll('.server-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-testid="server-item-${server.id}"]`).classList.add('active');

        // Load channels
        await this.loadChannels(server.id);
        
        // Clear current channel
        this.currentChannel = null;
        this.updateChatHeader();
    }

    async loadChannels(serverId) {
        try {
            this.channels = await this.makeRequest(`/api/servers/${serverId}/channels`);
            this.renderChannels();
        } catch (error) {
            console.error('Error loading channels:', error);
        }
    }

    renderChannels() {
        const channelsList = document.getElementById('channels-list');
        channelsList.innerHTML = '';

        this.channels.forEach(channel => {
            const channelItem = document.createElement('div');
            channelItem.className = 'channel-item';
            channelItem.setAttribute('data-testid', `channel-item-${channel.id}`);
            
            const typeIcon = channel.channel_type === 'voice' ? '🔊' : '#';
            channelItem.innerHTML = `
                <span class="channel-type">${typeIcon}</span>
                <span class="channel-name">${channel.name}</span>
            `;
            
            channelItem.addEventListener('click', () => this.selectChannel(channel));
            channelItem.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                this.showChannelContextMenu(e, channel);
            });
            channelsList.appendChild(channelItem);
        });
    }

    async selectChannel(channel) {
        this.currentChannel = channel;
        
        // Update active channel
        document.querySelectorAll('.channel-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-testid="channel-item-${channel.id}"]`).classList.add('active');

        this.updateChatHeader();
        
        if (channel.channel_type === 'text') {
            this.connectToTextChannel(channel.id);
            this.loadMessages(channel.id);
            this.enableMessageInput();
            this.hideVoicePanel();
        } else if (channel.channel_type === 'voice') {
            this.joinVoiceChannel(channel);
            this.disableMessageInput();
            this.showVoicePanel();
        }
    }

    updateChatHeader() {
        const header = document.getElementById('current-channel');
        if (this.currentChannel) {
            const typeIcon = this.currentChannel.channel_type === 'voice' ? '🔊' : '#';
            header.textContent = `${typeIcon} ${this.currentChannel.name}`;
        } else {
            header.textContent = 'Select a channel';
        }
    }

    enableMessageInput() {
        const input = document.getElementById('message-input');
        const button = document.querySelector('#message-form button');
        
        input.disabled = false;
        button.disabled = false;
        input.placeholder = `Message #${this.currentChannel.name}`;
    }

    disableMessageInput() {
        const input = document.getElementById('message-input');
        const button = document.querySelector('#message-form button');
        
        input.disabled = true;
        button.disabled = true;
        input.placeholder = 'Voice channels don\'t support text messages';
    }

    connectToTextChannel(channelId) {
        if (this.socket) {
            this.socket.close();
        }

        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.host;
        this.socket = new WebSocket(`${protocol}//${host}/ws/${channelId}?token=${this.token}`);

        this.socket.onmessage = (event) => {
            const message = JSON.parse(event.data);
            if (message.type === 'message') {
                this.addMessage(message);
            }
        };

        this.socket.onclose = () => {
            console.log('WebSocket connection closed');
        };

        this.socket.onerror = (error) => {
            console.error('WebSocket error:', error);
        };
    }

    async loadMessages(channelId) {
        try {
            const messages = await this.makeRequest(`/api/channels/${channelId}/messages`);
            this.renderMessages(messages);
        } catch (error) {
            console.error('Error loading messages:', error);
        }
    }

    renderMessages(messages) {
        const container = document.getElementById('messages-container');
        container.innerHTML = '';

        messages.forEach(message => {
            this.addMessage(message, false);
        });

        this.scrollToBottom();
    }

    addMessage(message, scroll = true) {
        const container = document.getElementById('messages-container');
        
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message';
        messageDiv.setAttribute('data-testid', `message-${message.id}`);
        
        const date = new Date(message.created_at);
        const timeString = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        messageDiv.innerHTML = `
            <div class="message-avatar" data-testid="avatar-${message.user.id}">
                ${message.user.username.charAt(0).toUpperCase()}
            </div>
            <div class="message-content">
                <div class="message-header">
                    <span class="message-author" data-testid="author-${message.id}">${message.user.username}</span>
                    <span class="message-time" data-testid="time-${message.id}">${timeString}</span>
                </div>
                <div class="message-text" data-testid="text-${message.id}">${message.content}</div>
            </div>
        `;
        
        container.appendChild(messageDiv);
        
        if (scroll) {
            this.scrollToBottom();
        }
    }

    scrollToBottom() {
        const container = document.getElementById('messages-container');
        container.scrollTop = container.scrollHeight;
    }

    sendMessage(e) {
        e.preventDefault();
        
        const input = document.getElementById('message-input');
        const content = input.value.trim();
        
        if (!content || !this.socket || !this.currentChannel) return;
        
        this.socket.send(JSON.stringify({
            type: 'message',
            content: content
        }));
        
        input.value = '';
    }

    showCreateServerModal() {
        document.getElementById('create-server-modal').classList.remove('hidden');
        document.getElementById('server-name').focus();
    }

    showCreateChannelModal() {
        if (!this.currentServer) {
            alert('Please select a server first');
            return;
        }
        document.getElementById('create-channel-modal').classList.remove('hidden');
        document.getElementById('channel-name').focus();
    }

    hideModal(modalId) {
        document.getElementById(modalId).classList.add('hidden');
    }

    async createServer(e) {
        e.preventDefault();
        
        const name = document.getElementById('server-name').value.trim();
        const description = document.getElementById('server-description').value.trim();
        
        if (!name) return;
        
        try {
            const server = await this.makeRequest('/api/servers', {
                method: 'POST',
                body: JSON.stringify({ name, description }),
            });
            
            this.servers.push(server);
            this.renderServers();
            this.hideModal('create-server-modal');
            
            // Clear form
            document.getElementById('server-name').value = '';
            document.getElementById('server-description').value = '';
        } catch (error) {
            alert('Error creating server: ' + error.message);
        }
    }

    async createChannel(e) {
        e.preventDefault();
        
        const name = document.getElementById('channel-name').value.trim();
        const channelType = document.getElementById('channel-type').value;
        
        if (!name || !this.currentServer) return;
        
        try {
            const channel = await this.makeRequest(`/api/servers/${this.currentServer.id}/channels`, {
                method: 'POST',
                body: JSON.stringify({ name, channel_type: channelType }),
            });
            
            this.channels.push(channel);
            this.renderChannels();
            this.hideModal('create-channel-modal');
            
            // Clear form
            document.getElementById('channel-name').value = '';
            document.getElementById('channel-type').value = 'text';
        } catch (error) {
            alert('Error creating channel: ' + error.message);
        }
    }

    async joinVoiceChannel(channel) {
        console.log('Joining voice channel:', channel.name);
        this.clearMessages();
        this.addVoiceChannelMessage(channel.name);
        
        try {
            // Request microphone access
            this.localStream = await navigator.mediaDevices.getUserMedia({ 
                audio: true, 
                video: false 
            });
            
            // Initialize WebRTC connection
            this.initWebRTC(channel.id);
            
            // Update UI to show we're connected
            this.updateVoiceStatus('Connected to voice channel');
            
        } catch (error) {
            console.error('Error accessing microphone:', error);
            this.updateVoiceStatus('Failed to access microphone. Please check permissions.');
        }
    }

    showVoicePanel() {
        document.getElementById('voice-panel').classList.remove('hidden');
        
        // Add current user to voice users list
        const voiceUsers = document.getElementById('voice-users');
        voiceUsers.innerHTML = `
            <div class="voice-user" data-testid="voice-user-${this.user.id}">
                <div class="voice-user-avatar">${this.user.username.charAt(0).toUpperCase()}</div>
                <div class="voice-user-name">${this.user.username}</div>
            </div>
        `;
    }

    hideVoicePanel() {
        document.getElementById('voice-panel').classList.add('hidden');
    }

    clearMessages() {
        document.getElementById('messages-container').innerHTML = '';
    }

    addVoiceChannelMessage(channelName) {
        const container = document.getElementById('messages-container');
        container.innerHTML = `
            <div class="welcome-message" data-testid="voice-channel-message">
                🔊 Voice Channel: ${channelName}
                <br><br>
                <div id="voice-status">Connecting to voice channel...</div>
                <br>
                <div class="voice-info">
                    • Speak into your microphone to communicate
                    • Use the controls on the right to mute/unmute
                    • Grant microphone permissions when prompted
                </div>
            </div>
        `;
    }

    initWebRTC(channelId) {
        this.peerConnections = new Map(); // Store peer connections for multiple users
        this.connectToVoiceChannel(channelId);
    }
    
    createPeerConnection(userId) {
        const peerConnection = new RTCPeerConnection({
            iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' }
            ]
        });

        // Add local audio stream to peer connection
        if (this.localStream) {
            this.localStream.getAudioTracks().forEach(track => {
                peerConnection.addTrack(track, this.localStream);
            });
        }

        // Handle remote audio stream
        peerConnection.ontrack = (event) => {
            console.log('Received remote audio from user:', userId);
            const remoteAudio = this.getOrCreateRemoteAudioElement(userId);
            remoteAudio.srcObject = event.streams[0];
            this.updateVoiceStatus('Voice chat active!');
        };

        // Handle ICE candidates
        peerConnection.onicecandidate = (event) => {
            if (event.candidate) {
                this.voiceSocket.send(JSON.stringify({
                    type: 'ice-candidate',
                    candidate: event.candidate,
                    target_user: userId
                }));
            }
        };

        return peerConnection;
    }
    
    async createOfferForUser(userId) {
        const peerConnection = this.createPeerConnection(userId);
        this.peerConnections.set(userId, peerConnection);
        
        const offer = await peerConnection.createOffer();
        await peerConnection.setLocalDescription(offer);
        
        this.voiceSocket.send(JSON.stringify({
            type: 'offer',
            sdp: offer.sdp,
            target_user: userId
        }));
    }

    getOrCreateRemoteAudioElement(userId) {
        let audio = document.getElementById(`remote-audio-${userId}`);
        if (!audio) {
            audio = document.createElement('audio');
            audio.id = `remote-audio-${userId}`;
            audio.autoplay = true;
            audio.style.display = 'none'; // Hide audio elements
            document.body.appendChild(audio);
        }
        return audio;
    }

    connectToVoiceChannel(channelId) {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.host;
        this.voiceSocket = new WebSocket(`${protocol}//${host}/voice/${channelId}?token=${this.token}`);
        this.peerConnections = new Map(); // Store multiple peer connections

        this.voiceSocket.onopen = () => {
            console.log('Voice WebSocket connected');
            this.updateVoiceStatus('Connected - waiting for other users...');
        };

        this.voiceSocket.onmessage = async (event) => {
            const data = JSON.parse(event.data);
            await this.handleVoiceSignaling(data);
        };

        this.voiceSocket.onerror = (error) => {
            console.error('Voice WebSocket error:', error);
            this.updateVoiceStatus('Voice connection error');
        };
        
        this.voiceSocket.onclose = () => {
            this.updateVoiceStatus('Voice connection closed');
        };
    }

    async handleVoiceSignaling(data) {
        console.log('Voice signaling received:', data.type, 'from:', data.sender_id);
        
        if (data.type === 'user_joined') {
            console.log('User joined voice channel:', data.user_id);
            this.updateVoiceStatus('User joined - establishing connection...');
            
            // Create offer for new user
            await this.createOfferForUser(data.user_id);
            
        } else if (data.type === 'user_left') {
            console.log('User left voice channel:', data.user_id);
            this.updateVoiceStatus('User left voice channel');
            
            // Clean up peer connection
            if (this.peerConnections.has(data.user_id)) {
                this.peerConnections.get(data.user_id).close();
                this.peerConnections.delete(data.user_id);
            }
            
        } else if (data.sender_id) {
            // Handle WebRTC signaling from specific user
            const senderId = data.sender_id;
            let peerConnection = this.peerConnections.get(senderId);
            
            if (!peerConnection) {
                peerConnection = this.createPeerConnection(senderId);
                this.peerConnections.set(senderId, peerConnection);
            }
            
            if (data.type === 'offer') {
                await peerConnection.setRemoteDescription(new RTCSessionDescription(data));
                const answer = await peerConnection.createAnswer();
                await peerConnection.setLocalDescription(answer);
                
                this.voiceSocket.send(JSON.stringify({
                    type: 'answer',
                    sdp: answer.sdp,
                    target_user: senderId
                }));
                
                this.updateVoiceStatus('Voice connection established!');
                
            } else if (data.type === 'answer') {
                await peerConnection.setRemoteDescription(new RTCSessionDescription(data));
                this.updateVoiceStatus('Voice connection established!');
                
            } else if (data.type === 'ice-candidate') {
                await peerConnection.addIceCandidate(new RTCIceCandidate(data.candidate));
            }
        }
    }

    updateVoiceStatus(status) {
        const statusElement = document.getElementById('voice-status');
        if (statusElement) {
            statusElement.textContent = status;
        }
    }

    toggleMute() {
        const muteBtn = document.getElementById('mute-btn');
        this.isMuted = !this.isMuted;
        muteBtn.classList.toggle('active', this.isMuted);

        // Mute/unmute local audio tracks
        if (this.localStream) {
            this.localStream.getAudioTracks().forEach(track => {
                track.enabled = !this.isMuted;
            });
        }

        this.updateVoiceStatus(this.isMuted ? 'Microphone muted' : 'Microphone active');
        console.log('Microphone', this.isMuted ? 'muted' : 'unmuted');
    }

    toggleDeafen() {
        const deafenBtn = document.getElementById('deafen-btn');
        this.isDeafened = !this.isDeafened;
        deafenBtn.classList.toggle('active', this.isDeafened);

        // Mute/unmute all remote audio elements
        if (this.peerConnections) {
            this.peerConnections.forEach((peerConnection, userId) => {
                const remoteAudio = document.getElementById(`remote-audio-${userId}`);
                if (remoteAudio) {
                    remoteAudio.muted = this.isDeafened;
                }
            });
        }

        this.updateVoiceStatus(this.isDeafened ? 'Audio deafened' : 'Audio active');
        console.log('Audio', this.isDeafened ? 'deafened' : 'enabled');
    }

    leaveVoice() {
        // Clean up WebRTC and audio streams
        if (this.localStream) {
            this.localStream.getTracks().forEach(track => track.stop());
            this.localStream = null;
        }

        // Close all peer connections
        if (this.peerConnections) {
            this.peerConnections.forEach((peerConnection, userId) => {
                peerConnection.close();
                // Remove remote audio element for this user
                const remoteAudio = document.getElementById(`remote-audio-${userId}`);
                if (remoteAudio) {
                    remoteAudio.remove();
                }
            });
            this.peerConnections.clear();
        }

        if (this.voiceSocket) {
            this.voiceSocket.close();
            this.voiceSocket = null;
        }

        this.hideVoicePanel();
        console.log('Left voice channel');

        // Reset mute/deafen states
        this.isMuted = false;
        this.isDeafened = false;
        document.getElementById('mute-btn').classList.remove('active');
        document.getElementById('deafen-btn').classList.remove('active');

        // If we were in a voice channel, go back to text mode
        if (this.currentChannel && this.currentChannel.channel_type === 'voice') {
            this.clearMessages();
            document.getElementById('messages-container').innerHTML = `
                <div class="welcome-message" data-testid="text-select-channel">
                    Select a text channel to start chatting.
                </div>
            `;
            this.disableMessageInput();
            document.getElementById('current-channel').textContent = 'Select a channel';
        }
    }

    showServerContextMenu(event, server) {
        this.hideContextMenu();
        
        const contextMenu = document.createElement('div');
        contextMenu.className = 'context-menu';
        contextMenu.id = 'server-context-menu';
        contextMenu.style.left = event.clientX + 'px';
        contextMenu.style.top = event.clientY + 'px';
        
        contextMenu.innerHTML = `
            <div class="context-menu-item" data-action="rename-server">
                ✏️ Rename Server
            </div>
        `;
        
        document.body.appendChild(contextMenu);
        
        // Add event listeners
        contextMenu.addEventListener('click', (e) => {
            const action = e.target.getAttribute('data-action');
            if (action === 'rename-server') {
                this.renameServer(server);
            }
            this.hideContextMenu();
        });
    }

    showChannelContextMenu(event, channel) {
        this.hideContextMenu();
        
        const contextMenu = document.createElement('div');
        contextMenu.className = 'context-menu';
        contextMenu.id = 'channel-context-menu';
        contextMenu.style.left = event.clientX + 'px';
        contextMenu.style.top = event.clientY + 'px';
        
        contextMenu.innerHTML = `
            <div class="context-menu-item" data-action="rename-channel">
                ✏️ Rename Channel
            </div>
            <div class="context-menu-item danger" data-action="clear-history">
                🗑️ Clear Chat History
            </div>
        `;
        
        document.body.appendChild(contextMenu);
        
        // Add event listeners
        contextMenu.addEventListener('click', (e) => {
            const action = e.target.getAttribute('data-action');
            if (action === 'rename-channel') {
                this.renameChannel(channel);
            } else if (action === 'clear-history') {
                this.clearChannelHistory(channel);
            }
            this.hideContextMenu();
        });
    }

    hideContextMenu() {
        const existingMenu = document.querySelector('.context-menu');
        if (existingMenu) {
            existingMenu.remove();
        }
    }

    async renameServer(server) {
        const newName = prompt(`Rename server "${server.name}":`, server.name);
        if (!newName || newName.trim() === '' || newName === server.name) return;
        
        try {
            const updatedServer = await this.makeRequest(`/api/servers/${server.id}`, {
                method: 'PATCH',
                body: JSON.stringify({ name: newName.trim() }),
            });
            
            // Update local server list
            const serverIndex = this.servers.findIndex(s => s.id === server.id);
            if (serverIndex !== -1) {
                this.servers[serverIndex] = updatedServer;
                this.renderServers();
            }
            
            console.log(`Server renamed to: ${newName}`);
        } catch (error) {
            alert('Error renaming server: ' + error.message);
        }
    }

    async renameChannel(channel) {
        const newName = prompt(`Rename channel "${channel.name}":`, channel.name);
        if (!newName || newName.trim() === '' || newName === channel.name) return;
        
        try {
            const updatedChannel = await this.makeRequest(`/api/channels/${channel.id}`, {
                method: 'PATCH',
                body: JSON.stringify({ name: newName.trim() }),
            });
            
            // Update local channel list
            const channelIndex = this.channels.findIndex(c => c.id === channel.id);
            if (channelIndex !== -1) {
                this.channels[channelIndex] = updatedChannel;
                this.renderChannels();
            }
            
            // Update header if this is current channel
            if (this.currentChannel && this.currentChannel.id === channel.id) {
                this.currentChannel = updatedChannel;
                this.updateChatHeader();
            }
            
            console.log(`Channel renamed to: ${newName}`);
        } catch (error) {
            alert('Error renaming channel: ' + error.message);
        }
    }

    async clearChannelHistory(channel) {
        const confirmation = confirm(`Are you sure you want to delete all chat history in #${channel.name}? This action cannot be undone.`);
        if (!confirmation) return;
        
        try {
            await this.makeRequest(`/api/channels/${channel.id}/messages`, {
                method: 'DELETE',
            });
            
            // Clear messages from UI if this is the current channel
            if (this.currentChannel && this.currentChannel.id === channel.id) {
                this.clearMessages();
                document.getElementById('messages-container').innerHTML = `
                    <div class="welcome-message">
                        Chat history cleared for #${channel.name}
                    </div>
                `;
            }
            
            console.log(`Chat history cleared for channel: ${channel.name}`);
        } catch (error) {
            alert('Error clearing chat history: ' + error.message);
        }
    }
}

// Initialize the app when the page loads
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new ChatApp();
});