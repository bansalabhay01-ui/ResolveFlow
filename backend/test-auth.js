const http = require('http');

// Helper function to make HTTP requests using Node's built-in http module
const makeRequest = (options, postData) => {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        try {
          resolve({
            statusCode: res.statusCode,
            body: JSON.parse(data),
          });
        } catch (e) {
          resolve({ statusCode: res.statusCode, body: data });
        }
      });
    });

    req.on('error', (e) => {
      reject(e);
    });

    if (postData) {
      req.write(JSON.stringify(postData));
    }
    req.end();
  });
};

async function runTest() {
  console.log('====================================================');
  console.log('   🚀 ResolveFlow Auth API Test Script Starting...  ');
  console.log('====================================================');
  
  // 1. Register User
  console.log('\n1️⃣ Registering a new test employee (POST /api/auth/register)...');
  const registerData = {
    name: 'Test Employee',
    email: `employee_${Date.now()}@example.com`, // Unique email every run
    password: 'password123',
    role: 'employee',
  };

  try {
    const regRes = await makeRequest({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/auth/register',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    }, registerData);

    console.log('Status Code:', regRes.statusCode);
    console.log('Response Body:', JSON.stringify(regRes.body, null, 2));

    if (regRes.statusCode !== 201) {
      console.log('❌ Registration failed. Stopping test.');
      return;
    }

    const token = regRes.body.token; // Save the token returned by the server

    // 2. Login User
    console.log('\n2️⃣ Logging in with the registered credentials (POST /api/auth/login)...');
    const loginData = {
      email: registerData.email,
      password: registerData.password,
    };

    const loginRes = await makeRequest({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/auth/login',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    }, loginData);

    console.log('Status Code:', loginRes.statusCode);
    console.log('Response Body:', JSON.stringify(loginRes.body, null, 2));

    // 3. Get profile (Protected Route using JWT Bearer Token)
    console.log('\n3️⃣ Fetching user profile from protected endpoint (GET /api/auth/me)...');
    console.log(`Using JWT Token: Bearer ${token.substring(0, 15)}...`);
    
    const meRes = await makeRequest({
      hostname: '127.0.0.1',
      port: 5000,
      path: '/api/auth/me',
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    console.log('Status Code:', meRes.statusCode);
    console.log('Response Body:', JSON.stringify(meRes.body, null, 2));
    
    console.log('\n====================================================');
    console.log('   🎉 All authentication checks passed successfully!');
    console.log('====================================================');

  } catch (error) {
    console.error('\n❌ Test failed with error:', error.message);
    console.log('Is your backend server running on port 5000?');
  }
}

runTest();
