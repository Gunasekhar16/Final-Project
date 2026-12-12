const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const session = require('express-session');
require('dotenv').config();

const { assertRuntimeEnv, getMongoUri, getSessionSecret } = require('./config/env');

function createApp() {
  const app = express();

  app.use(session({
    secret: getSessionSecret(),
    resave: false,
    saveUninitialized: false,
  }));

  app.use(express.urlencoded({ extended: true }));
  app.use(express.json());
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));
  app.use(express.static(path.join(__dirname, 'public')));

  app.use('/', require('./routes/auth'));
  app.use('/books-list', require('./routes/books'));

  return app;
}

async function start() {
  assertRuntimeEnv();
  const app = createApp();

  try {
    await mongoose.connect(getMongoUri(), { family: 4 });
  } catch (err) {
    console.error(`Failed to connect to MongoDB: ${err.message}`);
    process.exit(1);
  }

  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

if (require.main === module) {
  start().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
} else {
  module.exports = createApp();
}
