const bcrypt = require('bcryptjs');
const db = require('./uploads/db.js');

async function seedFaculty() {
  await db.connectDB();

  const username = 'faculty';
  const email = 'faculty@ideal-eduprinthub.com';
  const plainPassword = 'faculty123';
  const hashedPassword = await bcrypt.hash(plainPassword, 12);

  // Check if faculty exists
  const existingUser = await db.findUserByUsername(username);
  if (existingUser) {
    console.log('Faculty user already exists. Skipping...');
    process.exit(0);
    return;
  }

  // Create faculty
  const facultyUser = {
    username,
    email,
    password: hashedPassword,
    role: 'faculty'
  };

  await db.saveUser(facultyUser);
  console.log(`Faculty user created! Login: ${username} / ${plainPassword}`);
  process.exit(0);
}

seedFaculty().catch(console.error);

