const http = require('http');
const io = require('socket.io-client');

// Helper to make HTTP requests
const makeRequest = (options, postData) => {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          resolve({ statusCode: res.statusCode, body: JSON.parse(data) });
        } catch (e) {
          resolve({ statusCode: res.statusCode, body: data });
        }
      });
    });
    req.on('error', (e) => reject(e));
    if (postData) req.write(JSON.stringify(postData));
    req.end();
  });
};

async function runChatTest() {
  console.log('====================================================');
  console.log('   🚀 ResolveFlow Real-Time Chat Test Starting...   ');
  console.log('====================================================');

  const randomId = Date.now();
  const empEmail = `employee_${randomId}@example.com`;
  const agentEmail = `agent_${randomId}@example.com`;
  let empToken, agentToken;
  let empId, agentId;
  let ticketId;

  try {
    // 1. Register Employee & Support Agent
    console.log('\n1️⃣ Creating Employee & Support Agent...');
    const empReg = await makeRequest({
      hostname: '127.0.0.1', port: 5000, path: '/api/auth/register', method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { name: 'Alice (Employee)', email: empEmail, password: 'password123', role: 'employee' });
    empToken = empReg.body.token;
    empId = empReg.body._id;

    const agentReg = await makeRequest({
      hostname: '127.0.0.1', port: 5000, path: '/api/auth/register', method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { name: 'Bob (Agent)', email: agentEmail, password: 'password123', role: 'agent' });
    agentToken = agentReg.body.token;
    agentId = agentReg.body._id;
    console.log('Registered both users successfully.');

    // 2. Create Ticket
    console.log('\n2️⃣ Creating a support ticket...');
    const ticketCreate = await makeRequest({
      hostname: '127.0.0.1', port: 5000, path: '/api/tickets', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${empToken}` }
    }, { title: 'Keyboard Issue', description: 'Keys are sticking on my Mac', priority: 'medium' });
    ticketId = ticketCreate.body._id;
    console.log(`Ticket created successfully. ID: ${ticketId}`);

    // 3. Connect WebSockets
    console.log('\n3️⃣ Connecting both clients to Socket.io server...');
    const empSocket = io('http://127.0.0.1:5000');
    const agentSocket = io('http://127.0.0.1:5000');

    await new Promise((resolve) => {
      let connected = 0;
      const checkConnect = () => {
        connected++;
        if (connected === 2) resolve();
      };
      empSocket.on('connect', checkConnect);
      agentSocket.on('connect', checkConnect);
    });
    console.log('Both clients connected to WebSocket successfully.');

    // 4. Join Ticket Room
    console.log('\n4️⃣ Joining the ticket chat room...');
    empSocket.emit('joinTicket', ticketId);
    agentSocket.emit('joinTicket', ticketId);
    await new Promise((resolve) => setTimeout(resolve, 500)); // Wait for room join to complete
    console.log('Joined rooms.');

    // 5. Send message from Employee, receive on Agent
    console.log('\n5️⃣ Sending message from Employee (expecting Agent to receive in real-time)...');
    
    const messagePromise1 = new Promise((resolve) => {
      agentSocket.on('messageReceived', (msg) => {
        console.log(`💬 Agent Received: [From: ${msg.sender.name}] - "${msg.text}"`);
        resolve(msg);
      });
    });

    empSocket.emit('sendMessage', {
      ticketId,
      senderId: empId,
      text: 'Hi support team, my spacebar is completely stuck!'
    });

    const receivedMsg1 = await messagePromise1;

    // 6. Send reply from Agent, receive on Employee
    console.log('\n6️⃣ Agent replies to message (expecting Employee to receive in real-time)...');

    const messagePromise2 = new Promise((resolve) => {
      empSocket.on('messageReceived', (msg) => {
        console.log(`💬 Employee Received: [From: ${msg.sender.name}] - "${msg.text}"`);
        resolve(msg);
      });
    });

    agentSocket.emit('sendMessage', {
      ticketId,
      senderId: agentId,
      text: 'Got it, Alice. Bring it to the IT desk on floor 3, and we will clean it.'
    });

    const receivedMsg2 = await messagePromise2;

    // 7. Verify Database History via REST API
    console.log('\n7️⃣ Fetching message history from REST API (GET /api/tickets/:id/messages)...');
    const historyRes = await makeRequest({
      hostname: '127.0.0.1', port: 5000, path: `/api/tickets/${ticketId}/messages`, method: 'GET',
      headers: { 'Authorization': `Bearer ${empToken}` }
    });

    console.log('Status Code:', historyRes.statusCode);
    console.log(`Fetched ${historyRes.body.length} messages from DB:`);
    historyRes.body.forEach((m, i) => {
      console.log(`  [${i + 1}] ${m.sender.name}: "${m.text}"`);
    });

    // Clean up
    empSocket.disconnect();
    agentSocket.disconnect();

    console.log('\n====================================================');
    console.log('   🎉 Real-Time WebSocket Chat tests passed!        ');
    console.log('====================================================');

  } catch (error) {
    console.error('\n❌ Test failed with error:', error.message);
  }
}

runChatTest();
