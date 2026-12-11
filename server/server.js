const app = require('./app');
const env = require('./config/env');
const connectDB = require('./config/db');
const seedInitialData = require('./config/seed');

async function startServer() {
  try {
    await connectDB();
    console.log('Connected to MongoDB');
    await seedInitialData();
    console.log('Initial academic years, semesters, categories, departments, and admin verified');

    app.listen(env.port, () => {
      console.log(`Server running on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();

