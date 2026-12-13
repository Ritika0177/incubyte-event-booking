import { useState, useEffect } from 'react';
import { api } from './api';
import EventsPage from './EventsPage';
import MyBookings from './MyBookings';
import AdminPanel from './AdminPanel';

export default function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('events');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (stored) setUser(JSON.parse(stored));
  }, []);

  async function handleAuth(e) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const fn = isRegister ? api.register : api.login;
      const result = await fn(email, password);
      localStorage.setItem('token', result.token);
      localStorage.setItem('user', JSON.stringify(result.user));
      setUser(result.user);
      setEmail(''); setPassword('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setView('events');
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
        <form onSubmit={handleAuth} className="bg-white p-8 rounded-lg shadow-md w-full max-w-sm">
          <h1 className="text-2xl font-bold mb-6 text-center text-indigo-700">
            {isRegister ? 'Register' : 'Login'}
          </h1>
          {error && <div className="bg-red-100 text-red-700 p-2 rounded mb-4 text-sm">{error}</div>}
          <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)}
            required className="w-full border border-gray-300 p-2 rounded mb-3" />
          <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)}
            required className="w-full border border-gray-300 p-2 rounded mb-4" />
          <button type="submit" disabled={loading}
            className="w-full bg-indigo-600 text-white py-2 rounded hover:bg-indigo-700 disabled:opacity-50">
            {loading ? '...' : (isRegister ? 'Register' : 'Login')}
          </button>
          <p className="text-center text-sm mt-4 text-gray-600">
            {isRegister ? 'Have an account?' : 'New user?'}{' '}
            <button type="button" onClick={() => { setIsRegister(!isRegister); setError(''); }}
              className="text-indigo-600 underline">
              {isRegister ? 'Login' : 'Register'}
            </button>
          </p>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-indigo-700 text-white p-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold">🎟 Event Booker</h1>
        <nav className="flex gap-2 text-sm">
          <button onClick={() => setView('events')} className={`px-3 py-1 rounded ${view === 'events' ? 'bg-white text-indigo-700' : 'hover:bg-indigo-600'}`}>Events</button>
          <button onClick={() => setView('bookings')} className={`px-3 py-1 rounded ${view === 'bookings' ? 'bg-white text-indigo-700' : 'hover:bg-indigo-600'}`}>My Bookings</button>
          {user.role === 'ADMIN' && (
            <button onClick={() => setView('admin')} className={`px-3 py-1 rounded ${view === 'admin' ? 'bg-white text-indigo-700' : 'hover:bg-indigo-600'}`}>Admin</button>
          )}
        </nav>
        <div className="text-sm">
          {user.email} <button onClick={logout} className="ml-2 underline">Logout</button>
        </div>
      </header>
      <main className="p-4 max-w-6xl mx-auto">
        {view === 'events' && <EventsPage isAdmin={user.role === 'ADMIN'} />}
        {view === 'bookings' && <MyBookings />}
        {view === 'admin' && user.role === 'ADMIN' && <AdminPanel />}
      </main>
    </div>
  );
}
