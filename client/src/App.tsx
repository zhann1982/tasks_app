import './App.css'
import { useEffect, useState } from 'react'

type AuthMode = 'login' | 'signup'

type User = {
  username: string
  token: string
}

type Task = {
  id: string
  title: string
  completed: boolean
}

const API_BASE = 'http://localhost:4000/api'

function App() {
  const [authMode, setAuthMode] = useState<AuthMode>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [user, setUser] = useState<User | null>(() => {
    const stored = localStorage.getItem('tasks_app_user')
    return stored ? (JSON.parse(stored) as User) : null
  })
  const [tasks, setTasks] = useState<Task[]>([])
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (user) {
      fetchTasks()
    } else {
      setTasks([])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const endpoint = authMode === 'login' ? '/auth/login' : '/auth/signup'
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.message || 'Something went wrong')
      }
      const newUser: User = { username: data.username, token: data.token }
      setUser(newUser)
      localStorage.setItem('tasks_app_user', JSON.stringify(newUser))
      setPassword('')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  function handleLogout() {
    setUser(null)
    localStorage.removeItem('tasks_app_user')
    setUsername('')
    setPassword('')
    setTasks([])
  }

  async function fetchTasks() {
    if (!user) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${API_BASE}/tasks`, {
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.message || 'Failed to load tasks')
      }
      setTasks(data as Task[])
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault()
    if (!user || !newTaskTitle.trim()) return
    setError(null)
    try {
      const res = await fetch(`${API_BASE}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({ title: newTaskTitle }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.message || 'Failed to add task')
      }
      setTasks((prev) => [...prev, data as Task])
      setNewTaskTitle('')
    } catch (err) {
      setError((err as Error).message)
    }
  }

  async function toggleTaskCompletion(task: Task) {
    if (!user) return
    setError(null)
    try {
      const res = await fetch(`${API_BASE}/tasks/${task.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({ completed: !task.completed }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.message || 'Failed to update task')
      }
      setTasks((prev) => prev.map((t) => (t.id === task.id ? (data as Task) : t)))
    } catch (err) {
      setError((err as Error).message)
    }
  }

  async function deleteTask(taskId: string) {
    if (!user) return
    setError(null)
    try {
      const res = await fetch(`${API_BASE}/tasks/${taskId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
      })
      if (!res.ok && res.status !== 204) {
        const data = await res.json()
        throw new Error(data.message || 'Failed to delete task')
      }
      setTasks((prev) => prev.filter((t) => t.id !== taskId))
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <div className="app-root">
      <div className="app-card">
        <header className="app-header">
          <div>
            <h1 className="app-title">Tasks</h1>
            <p className="app-subtitle">Stay organized with your personal task list.</p>
          </div>
          {user && (
            <div className="user-chip">
              <span className="user-avatar">{user.username.charAt(0).toUpperCase()}</span>
              <span className="user-name">{user.username}</span>
              <button className="link-button" onClick={handleLogout}>
                Log out
              </button>
            </div>
          )}
        </header>

        {error && <div className="alert alert-error">{error}</div>}
        {loading && <div className="alert alert-info">Loading...</div>}

        {!user ? (
          <div className="auth-layout">
            <div className="auth-toggle">
              <button
                className={`auth-toggle-btn ${authMode === 'login' ? 'active' : ''}`}
                onClick={() => setAuthMode('login')}
              >
                Log in
              </button>
              <button
                className={`auth-toggle-btn ${authMode === 'signup' ? 'active' : ''}`}
                onClick={() => setAuthMode('signup')}
              >
                Sign up
              </button>
            </div>
            <form className="auth-form" onSubmit={handleAuthSubmit}>
              <label className="field">
                <span>Username</span>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="yourname"
                  required
                />
              </label>
              <label className="field">
                <span>Password</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={4}
                />
              </label>
              <button className="primary-btn" type="submit" disabled={loading}>
                {authMode === 'login' ? 'Log in' : 'Create account'}
              </button>
              <p className="auth-hint">
                {authMode === 'login'
                  ? "Don't have an account? Switch to Sign up."
                  : 'Already registered? Switch to Log in.'}
              </p>
            </form>
          </div>
        ) : (
          <div className="tasks-layout">
            <form className="add-task-form" onSubmit={handleAddTask}>
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Add a new task..."
              />
              <button className="primary-btn" type="submit" disabled={!newTaskTitle.trim()}>
                Add
              </button>
            </form>
            <div className="tasks-list">
              {tasks.length === 0 ? (
                <p className="empty-state">No tasks yet. Add your first one!</p>
              ) : (
                tasks.map((task) => (
                  <div key={task.id} className={`task-item ${task.completed ? 'completed' : ''}`}>
                    <label className="task-main">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => toggleTaskCompletion(task)}
                      />
                      <span>{task.title}</span>
                    </label>
                    <button
                      type="button"
                      className="link-button danger"
                      onClick={() => deleteTask(task.id)}
                    >
                      Delete
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
