// Firebase Configuration
const firebaseConfig = {
    // Replace with your Firebase config
    apiKey: "your-api-key",
    authDomain: "your-project.firebaseapp.com",
    databaseURL: "https://your-project-default-rtdb.firebaseio.com/",
    projectId: "your-project-id",
    storageBucket: "your-project.appspot.com",
    messagingSenderId: "123456789",
    appId: "your-app-id"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const database = firebase.database();

// Global variables
let currentUser = '';
let messagesRef;
let usersRef;
let typingRef;
let typingTimeout;

// DOM elements
const usernameSetup = document.getElementById('username-setup');
const chatInterface = document.getElementById('chat-interface');
const usernameInput = document.getElementById('username-input');
const joinBtn = document.getElementById('join-btn');
const messagesContainer = document.getElementById('messages-container');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const emojiBtn = document.getElementById('emoji-btn');
const emojiPicker = document.getElementById('emoji-picker');
const typingIndicator = document.getElementById('typing-indicator');
const onlineCount = document.getElementById('online-count');

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
    // Check if user already has a username stored
    const storedUsername = localStorage.getItem('chatUsername');
    if (storedUsername) {
        currentUser = storedUsername;
        usernameInput.value = storedUsername;
    }

    setupEventListeners();
});

function setupEventListeners() {
    // Username setup
    joinBtn.addEventListener('click', joinChat);
    usernameInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            joinChat();
        }
    });

    usernameInput.addEventListener('input', function() {
        joinBtn.disabled = this.value.trim().length === 0;
    });

    // Message sending
    sendBtn.addEventListener('click', sendMessage);
    messageInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // Typing indicator
    messageInput.addEventListener('input', handleTyping);

    // Emoji picker
    emojiBtn.addEventListener('click', toggleEmojiPicker);
    document.addEventListener('click', function(e) {
        if (!emojiPicker.contains(e.target) && e.target !== emojiBtn) {
            emojiPicker.style.display = 'none';
        }
    });

    // Emoji selection
    document.querySelectorAll('.emoji').forEach(emoji => {
        emoji.addEventListener('click', function() {
            messageInput.value += this.textContent;
            messageInput.focus();
            emojiPicker.style.display = 'none';
        });
    });
}

function joinChat() {
    const username = usernameInput.value.trim();
    if (username.length === 0) return;

    currentUser = username;
    localStorage.setItem('chatUsername', username);

    // Initialize Firebase references
    messagesRef = database.ref('messages');
    usersRef = database.ref('users');
    typingRef = database.ref('typing');

    // Show chat interface
    usernameSetup.style.display = 'none';
    chatInterface.style.display = 'flex';

    // Add user to online users
    addUserToOnlineList();

    // Listen for messages
    listenForMessages();

    // Listen for typing indicators
    listenForTyping();

    // Listen for online users
    listenForOnlineUsers();

    // Send join notification
    sendSystemMessage(`${username} joined the chat`);

    // Focus on message input
    messageInput.focus();
}

function addUserToOnlineList() {
    const userRef = usersRef.child(currentUser);
    userRef.set({
        username: currentUser,
        lastSeen: firebase.database.ServerValue.TIMESTAMP,
        online: true
    });

    // Remove user when they disconnect
    userRef.onDisconnect().update({
        online: false,
        lastSeen: firebase.database.ServerValue.TIMESTAMP
    });
}

function sendMessage() {
    const message = messageInput.value.trim();
    if (message.length === 0) return;

    const messageData = {
        text: message,
        sender: currentUser,
        timestamp: firebase.database.ServerValue.TIMESTAMP,
        type: 'user'
    };

    messagesRef.push(messageData);
    messageInput.value = '';

    // Clear typing indicator
    clearTypingIndicator();
}

function sendSystemMessage(text) {
    const messageData = {
        text: text,
        timestamp: firebase.database.ServerValue.TIMESTAMP,
        type: 'system'
    };

    messagesRef.push(messageData);
}

function listenForMessages() {
    messagesRef.limitToLast(100).on('child_added', function(snapshot) {
        const message = snapshot.val();
        displayMessage(message);
        scrollToBottom();
    });
}

function displayMessage(message) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message';

    if (message.type === 'system') {
        messageDiv.className += ' system-message';
        messageDiv.innerHTML = `
            <div class="message-bubble">
                ${escapeHtml(message.text)}
            </div>
        `;
    } else {
        if (message.sender === currentUser) {
            messageDiv.className += ' own';
        }

        const timestamp = new Date(message.timestamp);
        const timeString = timestamp.toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
        });

        messageDiv.innerHTML = `
            <div class="message-sender">${escapeHtml(message.sender)}</div>
            <div class="message-bubble">
                <div class="message-text">${escapeHtml(message.text)}</div>
                <div class="message-time">${timeString}</div>
            </div>
        `;
    }

    messagesContainer.appendChild(messageDiv);
}

function handleTyping() {
    if (messageInput.value.trim().length > 0) {
        // Show typing indicator for other users
        typingRef.child(currentUser).set({
            username: currentUser,
            timestamp: firebase.database.ServerValue.TIMESTAMP
        });

        // Clear previous timeout
        clearTimeout(typingTimeout);

        // Remove typing indicator after 3 seconds of inactivity
        typingTimeout = setTimeout(() => {
            clearTypingIndicator();
        }, 3000);
    } else {
        clearTypingIndicator();
    }
}

function clearTypingIndicator() {
    typingRef.child(currentUser).remove();
}

function listenForTyping() {
    typingRef.on('value', function(snapshot) {
        const typingUsers = [];
        snapshot.forEach(function(childSnapshot) {
            const typingUser = childSnapshot.val();
            if (typingUser.username !== currentUser) {
                typingUsers.push(typingUser.username);
            }
        });

        if (typingUsers.length > 0) {
            let typingText = '';
            if (typingUsers.length === 1) {
                typingText = `${typingUsers[0]} is typing...`;
            } else if (typingUsers.length === 2) {
                typingText = `${typingUsers[0]} and ${typingUsers[1]} are typing...`;
            } else {
                typingText = `${typingUsers.length} people are typing...`;
            }
            
            document.getElementById('typing-text').textContent = typingText;
            typingIndicator.style.display = 'flex';
        } else {
            typingIndicator.style.display = 'none';
        }
    });
}

function listenForOnlineUsers() {
    usersRef.on('value', function(snapshot) {
        let onlineUsers = 0;
        snapshot.forEach(function(childSnapshot) {
            const user = childSnapshot.val();
            if (user.online) {
                onlineUsers++;
            }
        });
        
        onlineCount.textContent = `${onlineUsers} online`;
    });
}

function toggleEmojiPicker() {
    const isVisible = emojiPicker.style.display === 'block';
    emojiPicker.style.display = isVisible ? 'none' : 'block';
}

function scrollToBottom() {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Handle page unload
window.addEventListener('beforeunload', function() {
    if (currentUser) {
        // Update user status to offline
        usersRef.child(currentUser).update({
            online: false,
            lastSeen: firebase.database.ServerValue.TIMESTAMP
        });
        
        // Clear typing indicator
        clearTypingIndicator();
    }
});

// Handle visibility change (tab switching)
document.addEventListener('visibilitychange', function() {
    if (currentUser) {
        if (document.hidden) {
            // User switched away from tab
            usersRef.child(currentUser).update({
                online: false,
                lastSeen: firebase.database.ServerValue.TIMESTAMP
            });
        } else {
            // User came back to tab
            usersRef.child(currentUser).update({
                online: true,
                lastSeen: firebase.database.ServerValue.TIMESTAMP
            });
        }
    }
});

// Auto-reconnect on connection issues
database.ref('.info/connected').on('value', function(snapshot) {
    if (snapshot.val() === true && currentUser) {
        // Reconnected - update online status
        addUserToOnlineList();
    }
});
