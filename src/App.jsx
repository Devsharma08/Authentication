import { useEffect, useState } from 'react';
import './App.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const defaultForm = { name: '', email: '', password: '', role: 'USER', adminCode: '' };

function App() {
  const [view, setView] = useState('login');
  const [form, setForm] = useState(defaultForm);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [taskForm, setTaskForm] = useState({ title: '', description: '' });
  const [editingTaskId, setEditingTaskId] = useState(null);

  useEffect(() => {
    const stored = localStorage.getItem('authUser');
    if (stored) {
      setUser(JSON.parse(stored));
      setView('dashboard');
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchTasks();
    }
  }, [user]);

  const request = async (path, options = {}) => {
    setError('');
    setMessage('');
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    const authToken = localStorage.getItem('authToken');
    if (authToken) headers.Authorization = `Bearer ${authToken}`;

    const res = await fetch(`${API_URL}${path}`, { ...options, headers });
    const payload = await res.json();
    if (!res.ok) {
      throw new Error(payload.error || 'Request failed');
    }
    return payload;
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    try {
      const payload = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email: form.email, password: form.password }) });
      localStorage.setItem('authToken', payload.token);
      localStorage.setItem('authUser', JSON.stringify(payload.user));
      setUser(payload.user);
      setView('dashboard');
      setMessage('Login successful');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSignup = async (event) => {
    event.preventDefault();
    try {
      const payload = await request('/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ name: form.name, email: form.email, password: form.password, role: form.role, adminCode: form.adminCode }),
      });
      localStorage.setItem('authToken', payload.token);
      localStorage.setItem('authUser', JSON.stringify(payload.user));
      setUser(payload.user);
      setView('dashboard');
      setMessage('Account created successfully');
    } catch (err) {
      setError(err.message);
    }
  };

  const fetchTasks = async () => {
    try {
      const payload = await request('/tasks');
      setTasks(payload.tasks || payload);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateTask = async (event) => {
    event.preventDefault();
    try {
      if (!taskForm.title.trim()) throw new Error('Task title is required');
      await request('/tasks', { method: 'POST', body: JSON.stringify(taskForm) });
      setTaskForm({ title: '', description: '' });
      setMessage('Task created');
      fetchTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdateTask = async (task) => {
    setEditingTaskId(task._id);
    setTaskForm({ title: task.title, description: task.description || '' });
  };

  const saveTaskChanges = async (event) => {
    event.preventDefault();
    try {
      if (!taskForm.title.trim()) throw new Error('Task title is required');
      await request(`/tasks/${editingTaskId}`, { method: 'PUT', body: JSON.stringify(taskForm) });
      setEditingTaskId(null);
      setTaskForm({ title: '', description: '' });
      setMessage('Task updated');
      fetchTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteTask = async (id) => {
    try {
      await request(`/tasks/${id}`, { method: 'DELETE' });
      setMessage('Task deleted');
      fetchTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleStatus = async (task) => {
    try {
      await request(`/tasks/${task._id}`, {
        method: 'PUT',
        body: JSON.stringify({ title: task.title, description: task.description, status: task.status === 'done' ? 'pending' : 'done' }),
      });
      setMessage('Task status updated');
      fetchTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  const logout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('authUser');
    setUser(null);
    setView('login');
    setMessage('Logged out');
    setTasks([]);
    setTaskForm({ title: '', description: '' });
    setEditingTaskId(null);
  };

  const authForm = (
    <div className="card auth-card">
      <header>
        <h1>{view === 'login' ? 'Sign in' : 'Create account'}</h1>
        <p>{view === 'login' ? 'Access your protected dashboard.' : 'Register a new account and start managing tasks.'}</p>
      </header>
      <form onSubmit={view === 'login' ? handleLogin : handleSignup}>
        {view === 'signup' && (
          <label>
            Name
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </label>
        )}
        <label>
          Email
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
        </label>
        <label>
          Password
          <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} />
        </label>
        {view === 'signup' && (
          <>
            <label>
              Role
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="USER">User</option>
                <option value="ADMIN">Admin</option>
              </select>
            </label>
            {form.role === 'ADMIN' && (
              <label>
                Admin code
                <input value={form.adminCode} onChange={(e) => setForm({ ...form, adminCode: e.target.value })} placeholder="Enter admin secret" />
              </label>
            )}
          </>
        )}
        <button type="submit">{view === 'login' ? 'Login' : 'Register'}</button>
      </form>
      <div className="auth-switch">
        {view === 'login' ? (
          <p>
            New here? <button className="link-btn" onClick={() => { setView('signup'); setForm(defaultForm); setMessage(''); setError(''); }}>Create account</button>
          </p>
        ) : (
          <p>
            Already have an account? <button className="link-btn" onClick={() => { setView('login'); setForm(defaultForm); setMessage(''); setError(''); }}>Login</button>
          </p>
        )}
      </div>
    </div>
  );

  const dashboard = (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Welcome, {user?.name}</h1>
          <p>Role: {user?.role}</p>
        </div>
        <div className="header-actions">
          <button className="secondary" onClick={logout}>Logout</button>
        </div>
      </div>

      <section className="panel">
        <h2>Task manager</h2>
        <form onSubmit={editingTaskId ? saveTaskChanges : handleCreateTask} className="task-form">
          <label>
            Title
            <input value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} required />
          </label>
          <label>
            Description
            <textarea value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} />
          </label>
          <div className="task-actions">
            <button type="submit">{editingTaskId ? 'Save changes' : 'Add task'}</button>
            {editingTaskId && <button type="button" className="secondary" onClick={() => { setEditingTaskId(null); setTaskForm({ title: '', description: '' }); }}>Cancel</button>}
          </div>
        </form>
      </section>

      <section className="panel">
        <h2>My tasks</h2>
        {tasks.length === 0 ? (
          <p>No tasks yet. Create one to get started.</p>
        ) : (
          <div className="task-list">
            {tasks.map((task) => (
              <article key={task._id} className={`task-card ${task.status}`}>
                <div>
                  <h3>{task.title}</h3>
                  <p>{task.description || 'No description provided.'}</p>
                  <small>Owner: {task.owner?.name || user.name} ({task.owner?.email || user.email})</small>
                </div>
                <div className="task-actions-row">
                  <button className="small" onClick={() => toggleStatus(task)}>{task.status === 'done' ? 'Mark pending' : 'Mark done'}</button>
                  <button className="small" onClick={() => handleUpdateTask(task)}>Edit</button>
                  <button className="small danger" onClick={() => deleteTask(task._id)}>Delete</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );

  return (
    <div className="app-shell">
      <div className="page-header">
        <span>Authentication Demo</span>
        <a href="http://localhost:5000/api-docs" target="_blank" rel="noreferrer">API docs</a>
      </div>
      <div className="content">
        {error && <div className="alert error">{error}</div>}
        {message && <div className="alert success">{message}</div>}
        {user ? dashboard : authForm}
      </div>
    </div>
  );
}

export default App;
