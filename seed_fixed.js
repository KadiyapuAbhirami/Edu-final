
const db = require('./uploads/db.js');

async function seedUsers() {
  await db.connectDB();

  const users = [
    {
      username: 'admin',
      email: 'admin@edu.com',
      password: 'admin123',
      role: 'admin'
    },
    {
      username: 'faculty1',
      email: 'faculty@edu.com', 
      password: 'faculty123',
      role: 'faculty'
    },
    {
      username: 'student1',
      email: 'student@edu.com',
      password: 'student123',
      role: 'student'
    },
    {
      username: 'xerox1',
      email: 'xerox@edu.com',
      password: 'xerox123',
      role: 'xerox'
    }
  ];

  for (let userData of users) {
    const existing = await db.findUserByUsername(userData.username);
    if (!existing) {
      userData.password = await db.hashPassword(userData.password);
      await db.saveUser(userData);
      console.log(`Created: ${userData.username}/[HASHED]`);
    } else {
      console.log(`Skipped: ${userData.username} exists`);
    }
  }

  console.log('Seeding complete!');
  process.exit(0);
}

seedUsers().catch(console.error);

