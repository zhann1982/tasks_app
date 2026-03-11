const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());

// In-memory data stores (replace with a real DB in production)
const users = new Map(); // username -> { passwordHash }
const tasksByUser = new Map(); // username -> [{ id, title, completed }]

function createToken(username) {
  return jwt.sign({ username }, JWT_SECRET, { expiresIn: '7d' });
}

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Missing token' });
  }

  const token = authHeader.slice('Bearer '.length);
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = { username: payload.username };
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

app.post('/api/auth/signup', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }
  if (users.has(username)) {
    return res.status(409).json({ message: 'User already exists' });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    users.set(username, { passwordHash });
    tasksByUser.set(username, []);
    const token = createToken(username);
    return res.status(201).json({ token, username });
  } catch {
    return res.status(500).json({ message: 'Failed to create user' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }
  const user = users.get(username);
  if (!user) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const passwordValid = await bcrypt.compare(password, user.passwordHash);
  if (!passwordValid) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }

  const token = createToken(username);
  return res.json({ token, username });
});

app.get('/api/tasks', authMiddleware, (req, res) => {
  const { username } = req.user;
  return res.json(tasksByUser.get(username) || []);
});

app.post('/api/tasks', authMiddleware, (req, res) => {
  const { username } = req.user;
  const { title } = req.body;
  if (!title || !title.trim()) {
    return res.status(400).json({ message: 'Title is required' });
  }
  const userTasks = tasksByUser.get(username) || [];
  const newTask = {
    id: Date.now().toString(),
    title: title.trim(),
    completed: false,
  };
  userTasks.push(newTask);
  tasksByUser.set(username, userTasks);
  return res.status(201).json(newTask);
});

app.patch('/api/tasks/:id', authMiddleware, (req, res) => {
  const { username } = req.user;
  const { id } = req.params;
  const { title, completed } = req.body;

  const userTasks = tasksByUser.get(username) || [];
  const task = userTasks.find((t) => t.id === id);
  if (!task) {
    return res.status(404).json({ message: 'Task not found' });
  }

  if (typeof title === 'string') {
    task.title = title.trim();
  }
  if (typeof completed === 'boolean') {
    task.completed = completed;
  }

  return res.json(task);
});

app.delete('/api/tasks/:id', authMiddleware, (req, res) => {
  const { username } = req.user;
  const { id } = req.params;

  const userTasks = tasksByUser.get(username) || [];
  const newTasks = userTasks.filter((t) => t.id !== id);
  if (newTasks.length === userTasks.length) {
    return res.status(404).json({ message: 'Task not found' });
  }
  tasksByUser.set(username, newTasks);
  return res.status(204).end();
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`API server listening on http://localhost:${PORT}`);
});

