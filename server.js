// Entry file. Hostinger (and "npm start") runs this file to start the website.
require('./backend/app').start().catch((err) => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});
