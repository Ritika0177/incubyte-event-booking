import { useState, useEffect } from 'react';
import { api } from './api';

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true); setError('');
    try { setBookings(await api.myBookings()); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  async function handleCancel(id) {
    if (!window.confirm('Cancel this booking?')) return;
    try { await api.cancelBooking(id); load(); }
    catch (err) { setError(err.message); }
  }

  function canCancel(b) {
    return b.status === 'CONFIRMED' && new Date(b.event.dateTime) > new Date();
  }

  if (loading) return <div className="text-center p-8 text-gray-500">Loading bookings...</div>;
  if (error) return <div className="bg-red-100 text-red-700 p-3 rounded">{error}</div>;
  if (bookings.length === 0) return <div className="text-center p-8 bg-white rounded text-gray-500">No bookings yet.</div>;

  return (
    <div className="space-y-3">
      {bookings.map(b => (
        <div key={b.id} className="bg-white rounded-lg shadow p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-bold text-gray-800">{b.event.name}</h3>
              <span className={`text-xs px-2 py-1 rounded ${b.status === 'CONFIRMED' ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-600'}`}>{b.status}</span>
            </div>
            <p className="text-sm text-gray-600">📍 {b.event.venue} · 🕒 {new Date(b.event.dateTime).toLocaleString()}</p>
            <p className="text-sm text-gray-600">🎟 {b.tickets} ticket(s) · Total: <strong>${b.totalPrice}</strong></p>
          </div>
          <button onClick={() => handleCancel(b.id)} disabled={!canCancel(b)}
            className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-sm">
            {b.status === 'CANCELLED' ? 'Cancelled' : canCancel(b) ? 'Cancel' : 'Cannot Cancel'}
          </button>
        </div>
      ))}
    </div>
  );
}
