# Library App

A small web application for keeping a personal library catalog. People can create an account, sign in, and add, view, edit, and delete books. Passwords are hashed with bcrypt, and login issues a signed JSON Web Token stored in a server-side session.

Built by Gunasekhar Velugubantla.

## Features

- Sign up and log in
- Passwords stored as bcrypt hashes
- JSON Web Tokens signed with a secret from the environment
- Create, view, edit, and delete books
- Server-rendered pages with EJS

## Tech stack

- Node.js and Express
- MongoDB and Mongoose
- EJS, bcrypt, and JSON Web Tokens
- express-session
- Jest, Supertest, and mongodb-memory-server

## Setup

Requires Node.js 18 or newer and a MongoDB database (local or Atlas).

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file from the template:

   ```bash
   cp .env.example .env
   ```

   | Variable | Required | Purpose |
   | --- | --- | --- |
   | `MONGODB_URI` | Yes | MongoDB connection string |
   | `JWT_SECRET` | Yes | Secret used to sign login tokens. Use a long random string. |
   | `SESSION_SECRET` | No | Signs the session cookie. Falls back to `JWT_SECRET` when unset. |
   | `PORT` | No | HTTP port. Defaults to `3000`. |

   The server reads these from the environment. A local `.env` file is loaded by `dotenv` and is listed in `.gitignore`. If `JWT_SECRET` or `MONGODB_URI` is missing, the process exits at startup. In production (`NODE_ENV=production`) the error states that the variable is required in production.

3. Start the app:

   ```bash
   npm start
   ```

   Open [http://localhost:3000](http://localhost:3000). The home page is the sign-up form.

## Scripts

- `npm start` runs the server
- `npm test` runs the automated tests

## API endpoints

The UI is server-rendered HTML. Protected routes need the session cookie set by sign-up or login. Clients that send `Accept: application/json` receive `401` JSON instead of a redirect when they are not signed in.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/` | No | Sign-up page |
| GET | `/signup` | No | Sign-up page |
| POST | `/signup` | No | Create an account. Fields: `username`, `email`, `password` |
| GET | `/login` | No | Login page |
| POST | `/login` | No | Sign in. Fields: `email`, `password` |
| GET | `/logout` | No | End the session and return to login |
| GET | `/books-list` | Yes | List books |
| GET | `/books-list/new` | Yes | New-book form |
| POST | `/books-list` | Yes | Create a book |
| GET | `/books-list/:id` | Yes | View one book |
| GET | `/books-list/:id/edit` | Yes | Edit form |
| POST | `/books-list/:id` | Yes | Update a book |
| POST | `/books-list/:id/delete` | Yes | Delete a book |

Book fields: `title`, `author`, `description`, `pageCount`, `publishDate`. `title` and `author` are required.

## Tests

GitHub Actions runs `npm test` on pushes and pull requests. Tests boot an in-memory MongoDB server, so they do not need `MONGODB_URI`.
