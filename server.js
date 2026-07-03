require('dotenv').config();
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/chat-room';
const PORT = process.env.PORT || 3000;

mongoose.connect(MONGODB_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  email: { type: String, required: true, unique: true },
});

const User = mongoose.model('User', userSchema);

const offlineMessageSchema = new mongoose.Schema({
  to: { type: String, required: true },
  from: { type: String, required: true },
  message: { type: String, required: true },
  timestamp: { type: Date, default: Date.now }
});

const OfflineMessage = mongoose.model('OfflineMessage', offlineMessageSchema);

const io = new Server(PORT);
const onlineUsers = new Map(); // username -> socketId

io.on('connection', (socket) => {
  let currentUsername = null;

  socket.on('register', async (data, callback) => {
    try {
      const { username, password, email } = data;
      const existingUser = await User.findOne({ $or: [{ username }, { email }] });
      if (existingUser) {
        return callback({ success: false, message: 'Username or email already exists. Try again.' });
      }
      
      const hashedPassword = await bcrypt.hash(password, 10);
      const newUser = new User({ username, password: hashedPassword, email });
      await newUser.save();
      
      callback({ success: true, message: 'Registration successful. Please login.' });
    } catch (err) {
      console.error(err);
      callback({ success: false, message: 'Server error during registration.' });
    }
  });

  socket.on('login', async (data, callback) => {
    try {
      const { username, password } = data;
      const user = await User.findOne({ username });
      
      if (!user) {
        return callback({ success: false, message: 'Login failed: Invalid credentials.' });
      }
      
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return callback({ success: false, message: 'Login failed: Invalid credentials.' });
      }
      
      currentUsername = username;
      onlineUsers.set(username, socket.id);
      
      callback({ success: true, message: 'Login successful.' });

      // Send offline messages
      const offlineMessages = await OfflineMessage.find({ to: username }).sort('timestamp');
      for (const msg of offlineMessages) {
        socket.emit('receive-message', { from: msg.from, message: msg.message });
      }
      await OfflineMessage.deleteMany({ to: username });

    } catch (err) {
      console.error(err);
      callback({ success: false, message: 'Server error during login.' });
    }
  });

  socket.on('get-users', async (callback) => {
    try {
      const users = await User.find({}, 'username').sort('username');
      const userList = users.map(u => ({
        username: u.username,
        status: onlineUsers.has(u.username) ? 'Online' : 'Offline'
      }));
      callback({ success: true, users: userList });
    } catch (err) {
      console.error(err);
      callback({ success: false, message: 'Could not fetch users.' });
    }
  });

  socket.on('send-message', async (data, callback) => {
    const { to, message } = data;
    const recipientSocketId = onlineUsers.get(to);
    
    if (recipientSocketId) {
      io.to(recipientSocketId).emit('receive-message', { from: currentUsername, message });
      callback({ success: true, delivered: true });
    } else {
      // Save offline messages
      try {
        const offlineMsg = new OfflineMessage({ to, from: currentUsername, message });
        await offlineMsg.save();
        callback({ success: true, delivered: false, message: 'User is offline. Message saved.' });
      } catch (err) {
        console.error(err);
        callback({ success: false, message: 'Error saving offline message.' });
      }
    }
  });

  socket.on('disconnect', () => {
    if (currentUsername) {
      onlineUsers.delete(currentUsername);
    }
  });
});

console.log(`Server listening on port ${PORT}`);
