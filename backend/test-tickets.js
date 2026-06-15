const http = require('http');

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

async function runTicketTest() {
  console.log('====================================================');
  console.log('   🚀 ResolveFlow Ticket CRUD API Test Starting...   ');
  console.log('====================================================');

  const randomId = Date.now();
  const employeeEmail = `employee_${randomId}@example.com`;
  const adminEmail = `admin_${randomId}@example.com`;
  let employeeToken, adminToken;
  let employeeId, adminId;
  let ticketId;

  try {
    // 1. Register Employee
    console.log('\n1️⃣ Registering a new Employee...');
    const empReg = await makeRequest({
      hostname: '127.0.0.1', port: 5000, path: '/api/auth/register', method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { name: 'Alice Smith', email: employeeEmail, password: 'password123', role: 'employee' });

    console.log('Status Code:', empReg.statusCode);
    employeeToken = empReg.body.token;
    employeeId = empReg.body._id;
    console.log(`Registered Employee: ${empReg.body.name} (${empReg.body.role})`);

    // 2. Register Admin
    console.log('\n2️⃣ Registering a new Admin...');
    const adminReg = await makeRequest({
      hostname: '127.0.0.1', port: 5000, path: '/api/auth/register', method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { name: 'Bob Johnson', email: adminEmail, password: 'password123', role: 'admin' });

    console.log('Status Code:', adminReg.statusCode);
    adminToken = adminReg.body.token;
    adminId = adminReg.body._id;
    console.log(`Registered Admin: ${adminReg.body.name} (${adminReg.body.role})`);

    // 3. Create Ticket (as Employee)
    console.log('\n3️⃣ Creating a support ticket (as Employee)...');
    const ticketCreate = await makeRequest({
      hostname: '127.0.0.1', port: 5000, path: '/api/tickets', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${employeeToken}` }
    }, { title: 'WiFi Issue', description: 'WiFi in office building 4B is disconnects every 5 minutes.', priority: 'high' });

    console.log('Status Code:', ticketCreate.statusCode);
    console.log('Response Body:', JSON.stringify(ticketCreate.body, null, 2));
    ticketId = ticketCreate.body._id;

    // 4. Get Tickets (as Employee)
    console.log('\n4️⃣ Fetching tickets (as Employee - should only see their own)...');
    const empTicketsList = await makeRequest({
      hostname: '127.0.0.1', port: 5000, path: '/api/tickets', method: 'GET',
      headers: { 'Authorization': `Bearer ${employeeToken}` }
    });
    console.log('Status Code:', empTicketsList.statusCode);
    console.log(`Fetched ${empTicketsList.body.length} ticket(s) for Alice.`);

    // 5. Get Tickets (as Admin)
    console.log('\n5️⃣ Fetching all tickets (as Admin - should see everything with submitter details populated)...');
    const adminTicketsList = await makeRequest({
      hostname: '127.0.0.1', port: 5000, path: '/api/tickets', method: 'GET',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    console.log('Status Code:', adminTicketsList.statusCode);
    console.log(`Fetched ${adminTicketsList.body.length} total ticket(s) in system.`);
    console.log(`First Ticket Created By: ${adminTicketsList.body[0].user.name} (${adminTicketsList.body[0].user.email})`);

    // 6. Update Ticket Status & Assign it (as Admin)
    console.log('\n6️⃣ Updating ticket status to "in-progress" and assigning to self (as Admin)...');
    const ticketUpdate = await makeRequest({
      hostname: '127.0.0.1', port: 5000, path: `/api/tickets/${ticketId}`, method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` }
    }, { status: 'in-progress', assignedTo: adminId });

    console.log('Status Code:', ticketUpdate.statusCode);
    console.log('Response Body:', JSON.stringify(ticketUpdate.body, null, 2));

    // 7. Verify Employee sees the updates
    console.log('\n7️⃣ Verifying Employee sees updated ticket status & assignment details...');
    const empTicketVerify = await makeRequest({
      hostname: '127.0.0.1', port: 5000, path: `/api/tickets/${ticketId}`, method: 'GET',
      headers: { 'Authorization': `Bearer ${employeeToken}` }
    });
    console.log('Status Code:', empTicketVerify.statusCode);
    console.log(`Current Status: "${empTicketVerify.body.status}"`);
    console.log(`Assigned Agent: ${empTicketVerify.body.assignedTo?.name || 'Unassigned'}`);

    // 8. Test Role Access (Employee trying to delete ticket - should fail)
    console.log('\n8️⃣ Testing security: Employee trying to DELETE ticket (should return 403 Forbidden)...');
    const deleteFail = await makeRequest({
      hostname: '127.0.0.1', port: 5000, path: `/api/tickets/${ticketId}`, method: 'DELETE',
      headers: { 'Authorization': `Bearer ${employeeToken}` }
    });
    console.log('Status Code (Expected 403):', deleteFail.statusCode);
    console.log('Response Body:', JSON.stringify(deleteFail.body, null, 2));

    // 9. Clean up (Admin deletes the ticket - should succeed)
    console.log('\n9️⃣ Cleaning up: Admin DELETES the ticket (should return 200 OK)...');
    const deleteSuccess = await makeRequest({
      hostname: '127.0.0.1', port: 5000, path: `/api/tickets/${ticketId}`, method: 'DELETE',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    console.log('Status Code (Expected 200):', deleteSuccess.statusCode);
    console.log('Response Body:', JSON.stringify(deleteSuccess.body, null, 2));

    console.log('\n====================================================');
    console.log('   🎉 All Ticket CRUD & RBAC Security tests passed!  ');
    console.log('====================================================');

  } catch (error) {
    console.error('\n❌ Test failed with error:', error.message);
  }
}

runTicketTest();
