# Firebase Setup Guide for Mini Chat App

## Step 1: Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Create a project" or "Add project"
3. Enter a project name (e.g., "mini-chat-app")
4. Disable Google Analytics (optional for this project)
5. Click "Create project"

## Step 2: Set up Realtime Database

1. In your Firebase project console, go to "Realtime Database"
2. Click "Create Database"
3. Choose "Start in test mode" (for development)
4. Select a location closest to your users
5. Click "Done"

## Step 3: Get Firebase Configuration

1. Go to Project Settings (gear icon)
2. Scroll down to "Your apps"
3. Click the web icon (`</>`) to add a web app
4. Register your app with a name (e.g., "Mini Chat Web")
5. Copy the Firebase configuration object

## Step 4: Update main.js

Replace the `firebaseConfig` object in `main.js` with your actual configuration:

```javascript
const firebaseConfig = {
    apiKey: "your-actual-api-key",
    authDomain: "your-project.firebaseapp.com",
    databaseURL: "https://your-project-default-rtdb.firebaseio.com/",
    projectId: "your-project-id",
    storageBucket: "your-project.appspot.com",
    messagingSenderId: "123456789",
    appId: "your-app-id"
};
```

## Step 5: Set Database Rules (Optional - for production)

In the Realtime Database, go to "Rules" tab and update:

```json
{
  "rules": {
    "messages": {
      ".read": true,
      ".write": true,
      "$messageId": {
        ".validate": "newData.hasChildren(['text', 'sender', 'timestamp', 'type'])"
      }
    },
    "users": {
      ".read": true,
      ".write": true
    },
    "typing": {
      ".read": true,
      ".write": true
    }
  }
}
```

## Step 6: Test Your App

1. Open `index.html` in your browser
2. Enter a username and join the chat
3. Open another browser tab/window to test real-time messaging
4. Send messages and see them appear in real-time!

## Security Note

The current setup uses test mode rules which allow anyone to read/write. For production:
1. Implement Firebase Authentication
2. Set up proper security rules
3. Validate user permissions

## Troubleshooting

- **Database not connecting**: Check your `databaseURL` in the config
- **Messages not sending**: Check browser console for errors
- **Real-time not working**: Ensure you're using the correct Firebase SDK version
