# Tasks App

Simple full-stack tasks app with **signup**, **login**, and a personal task list.

The backend is a small Express API with JWT-based auth and in-memory storage (no database). The frontend is a React + TypeScript app built with Vite and a modern UI.

## Requirements

- Node.js 18+

## Install

From the project root:

```bash
npm install
cd client && npm install
cd ../server && npm install
```

> If you already ran `npm install` in `client` and `server`, you can skip those steps.

## Run the app

In **two terminals** from the project root:

1. **Start the API server** (port 4000):

```bash
cd server
npm run dev
```

2. **Start the React client** (port 5173):

```bash
cd client
npm run dev
```

Then open `http://localhost:5173` in your browser.

## Usage

- Choose **Sign up** and create a username + password.
- After sign up you are logged in and see your **Tasks**.
- Add tasks, toggle them completed, and delete them.
- Use **Log out** in the header to sign out.

> Note: Users and tasks are stored **in memory only** on the server. Restarting the API clears all data. For production use, replace the in-memory maps with a real database.

