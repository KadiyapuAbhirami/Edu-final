const db = require('./uploads/db.js');
const bcrypt = require("bcryptjs");

async function testLogin() {
  await db.connectDB();
  
  // Test admin and faculty login with bcrypt
  const tests = [
    {username: 'admin', password: 'admin123'},
    {username: 'faculty1', password: 'faculty123'}
  ];
  
  for (let test of tests) {
    console.log(`\\n--- Testing ${test.username} ---`);
    
    const user = await db.findUserByUsername(test.username);
    if (!user) {
      console.log(`No ${test.username} user found. Run appropriate seed script.`);
      continue;
    }
    
    const isMatch = await bcrypt.compare(test.password, user.password);
    if (!isMatch) {
    console.log("Invalid password");
    continue;
}
    console.log(`${test.username} exists:`, !!user);
    console.log('Password match (bcrypt):', isMatch);
    console.log('User role:', user.role);
    console.log('');
  }
  
  // List all users
  const users = await db.getAllUsers();
  console.log('All users:', users.map(u => ({username: u.username, role: u.role})));
}

testLogin().catch(console.error);
