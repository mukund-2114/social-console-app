# User Manual

## Web Server Deployment Instruction
1. Ensure Node.js and MongoDB are installed on your machine.
2. Start your local MongoDB server (typically running on `mongodb://127.0.0.1:27017`).
3. Open a terminal in the project directory.
4. Run `npm install` to install all dependencies (express, mongoose, socket.io, bcrypt, etc.).
5. Run `npm run start-server` (or `node server.js`) to start the server. The server will listen on port 3000 by default.

## Web Application Access Instruction
1. Open a new terminal in the project directory.
2. Run `npm run start-client` (or `node client.js`).
3. The console application will start and connect to the local server at `http://localhost:3000`. You can start multiple clients in different terminal windows to test real-time messaging between users.

## Requirements Checklist
- [x] Main Page (Login, Register, Quit)
- [x] Login (prompt username, password, validation)
- [x] Register (prompt username, password, email, unique validation)
- [x] User List (shows users in alphabetical order, online/offline status)
- [x] Direct Message (select user, real-time messaging)
- [x] Server-side MongoDB storage for users
- [x] Secure password saving using bcrypt

## Instructions on How to Use the Application
1. **Launch**: Start the server first, then the client. You'll see the Main Menu logo and choices.
2. **Register**: Type `2` to register. Provide a unique username, password, and email. The server checks for duplicates.
3. **Login**: Type `1` to login with the registered username and password.
4. **User Menu**: After logging in, you will see a list of Offline and Online users. 
5. **Direct Message**: Type `m` and press enter. You will be prompted to type the exact username of the person you want to talk to.
6. **Chatting**: Once in the direct message window, you can type your messages. Incoming messages from that user will appear on your screen real-time.
7. **Back to Menu**: Type `GoBackToMainMenu` to return to the user list.
8. **Quit**: Type `q` from the user menu or `3` from the main menu to quit.

## Troubleshooting Guide
- **"Could not connect to server. Is it running?"**: This means the client cannot reach the Node server on port 3000. Ensure you have started `server.js` first.
- **"MongoDB connection error"**: Ensure your local MongoDB instance is running. The server uses `mongodb://127.0.0.1:27017/chat-room` by default. You can edit the `.env` file to point to a different MongoDB URI if needed.
