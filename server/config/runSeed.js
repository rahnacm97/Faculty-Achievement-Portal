const connectDB = require('./db');
const seedInitialData = require('./seed');

(async () => {
  try {
    await connectDB();
    await seedInitialData();
    console.log('Database seeded successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
})();

