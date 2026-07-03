const io = require('socket.io-client');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const socket = io('http://localhost:3000');
let currentUser = null;
let currentChatUser = null;
const messageHistory = {}; // username -> array of messages

function prompt(question) {
  return new Promise(resolve => {
    rl.question(question, answer => {
      resolve(answer);
    });
  });
}

function clearConsole() {
  console.clear();
}

async function showMainMenu() {
  clearConsole();
  console.log("Your application Name, Logo");
  console.log("       Logo");
  console.log("       Logo\n");
  console.log("  1) Login 2) Register 3) Quit\n");
  
  const cmd = await prompt("> User Command: ");
  if (cmd === '1') {
    await loginFlow();
  } else if (cmd === '2') {
    await registerFlow();
  } else if (cmd === '3') {
    console.log("Goodbye!");
    process.exit(0);
  } else {
    await showMainMenu();
  }
}

async function loginFlow() {
  const username = await prompt("Enter username: ");
  const password = await prompt("Enter password: ");
  
  socket.emit('login', { username, password }, (res) => {
    if (res.success) {
      currentUser = username;
      showUserMenu();
    } else {
      console.log(res.message);
      prompt("Press enter to continue...").then(() => showMainMenu());
    }
  });
}

async function registerFlow() {
  const username = await prompt("Enter new username: ");
  const password = await prompt("Enter password: ");
  const email = await prompt("Enter email: ");
  
  socket.emit('register', { username, password, email }, (res) => {
    console.log(res.message);
    if (res.success) {
      prompt("Press enter to login...").then(() => showMainMenu());
    } else {
      prompt("Press enter to try again...").then(() => showMainMenu());
    }
  });
}

function showUserMenu() {
  currentChatUser = null;
  socket.emit('get-users', async (res) => {
    clearConsole();
    if (res.success) {
      const offline = res.users.filter(u => u.status === 'Offline');
      const online = res.users.filter(u => u.status === 'Online' && u.username !== currentUser);
      
      console.log("Offline");
      offline.forEach(u => console.log(u.username));
      
      console.log("\nOnline");
      online.forEach(u => console.log(u.username));
      console.log("\n");
      console.log("m) direct message.   q) quit");
      
      const cmd = await prompt("> UserCommand: ");
      if (cmd.toLowerCase() === 'm') {
        await directMessageFlow(res.users);
      } else if (cmd.toLowerCase() === 'q') {
        process.exit(0);
      } else {
        showUserMenu();
      }
    } else {
      console.log("Error getting users.");
      await prompt("Press enter to continue...");
      showMainMenu();
    }
  });
}

async function directMessageFlow(allUsers) {
  const targetUser = await prompt("Type the username you would like to talk with: ");
  const exists = allUsers.find(u => u.username === targetUser);
  if (!exists) {
    console.log("User not found.");
    await prompt("Press enter to continue...");
    return showUserMenu();
  }
  
  currentChatUser = targetUser;
  clearConsole();
  console.log(`Type GoBackToMainMenu to go back to the main menu.`);
  console.log(`Direct messaging with ${targetUser}...\n`);
  
  if (messageHistory[targetUser]) {
    for (const msg of messageHistory[targetUser]) {
      console.log(`${msg.from}> ${msg.message}`);
    }
  }

  messageLoop();
}

async function messageLoop() {
  if (!currentChatUser) return;
  const msg = await prompt("You> ");
  if (msg === "GoBackToMainMenu") {
    currentChatUser = null;
    return showUserMenu();
  }
  
  socket.emit('send-message', { to: currentChatUser, message: msg }, (res) => {
    if (!res.success || !res.delivered) {
      console.log(`(System: Message may not be delivered. ${res.message || ''})`);
    }
    
    if (!messageHistory[currentChatUser]) {
      messageHistory[currentChatUser] = [];
    }
    messageHistory[currentChatUser].push({ from: 'You', message: msg });

    if (currentChatUser) {
      messageLoop();
    }
  });
}

socket.on('receive-message', (data) => {
  if (!messageHistory[data.from]) {
    messageHistory[data.from] = [];
  }
  messageHistory[data.from].push({ from: data.from, message: data.message });

  if (currentChatUser === data.from) {
    readline.clearLine(process.stdout, 0);
    readline.cursorTo(process.stdout, 0);
    console.log(`${data.from}> ${data.message}`);
    rl.prompt(true);
    process.stdout.write("You> ");
  } else {
    // We could store it, or notify
    readline.clearLine(process.stdout, 0);
    readline.cursorTo(process.stdout, 0);
    console.log(`\n(New message from ${data.from})`);
    if (currentChatUser) {
      process.stdout.write("You> ");
    }
  }
});

socket.on('connect', () => {
  showMainMenu();
});

socket.on('connect_error', () => {
  console.log("Could not connect to server. Is it running?");
  process.exit(1);
});
