import { useState, useEffect } from 'react';
import { api } from './api';

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState({ name: '', venue: '', category: '', minPrice: '', maxPrice: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingFor, setBookingFor] = useState(null);
  const [tickets, setTickets] = useState(1);
  const [bookingError, setBookingError] = useState('');
  const [bookingMsg, setBookingMsg] = useState('');

  async function load() {
    setLoading(true); setError('');
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([_, v]) => v));
      const data = Object.keys(params).length ? await api.searchEvents(params) : await api.listEvents();
      setEvents(data);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function eventStarted(e) { return new Date(e.dateTime) <= new Date(); }
  function soldOut(e) { return e.seatsAvailable === 0; }
  function disabled(e) { return eventStarted(e) || soldOut(e); }

  async function submitBooking() {
    setBookingError(''); setBookingMsg('');
    try {
      await api.book(bookingFor.id, tickets);
      setBookingMsg(`Booked ${tickets} ticket(s) for ${bookingFor.name}`);
      setBookingFor(null);
      setTickets(1);
      load();
    } catch (err) { setBookingError(err.message); }
  }

  return (
    <div>
      <div className="bg-white p-4 rounded-lg shadow mb-4">
        <h2 className="font-bold text-lg mb-2 text-gray-800">Search Events</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
          <input placeholder="Name" value={filters.name} onChange={e => setFilters({ ...filters, name: e.target.value })} className="border p-2 rounded text-sm" />
          <input placeholder="Venue" value={filters.venue} onChange={e => setFilters({ ...filters, venue: e.target.value })} className="border p-2 rounded text-sm" />
          <input placeholder="Category" value={filters.category} onChange={e => setFilters({ ...filters, category: e.target.value })} className="border p-2 rounded text-sm" />
          <input placeholder="Min Price" type="number" value={filters.minPrice} onChange={e => setFilters({ ...filters, minPrice: e.target.value })} className="border p-2 rounded text-sm" />
          <input placeholder="Max Price" type="number" value={filters.maxPrice} onChange={e => setFilters({ ...filters, maxPrice: e.target.value })} className="border p-2 rounded text-sm" />
        </div>
        <button onClick={load} className="mt-2 bg-indigo-600 text-white px-4 py-2 rounded text-sm hover:bg-indigo-700">Apply</button>
      </div>

      {bookingMsg && <div className="bg-green-100 text-green-800 p-3 rounded mb-4 text-sm">{bookingMsg}</div>}
      {error && <div className="bg-red-100 text-red-700 p-3 rounded mb-4 text-sm">{error}</div>}
      {loading && <div className="text-center p-8 text-gray-500">Loading events...</div>}

      {!loading && events.length === 0 && (
        <div className="text-center p-8 bg-white rounded text-gray-500">No upcoming events.</div>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {events.map(e => (
          <div key={e.id} className="bg-white rounded-lg shadow p-4 flex flex-col">
            <div className="flex justify-between items-start mb-2">
              <h3 className="font-bold text-gray-800">{e.name}</h3>
              <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded">{e.category}</span>
            </div>
            <p className="text-sm text-gray-600 mb-1">📍 {e.venue}</p>
            <p className="text-sm text-gray-600 mb-1">🕒 {new Date(e.dateTime).toLocaleString()}</p>
            <p className="text-sm text-gray-600 mb-2">💺 {e.seatsAvailable} seats available</p>
            <p className="text-lg font-bold text-indigo-700 mb-3">${e.ticketPrice}</p>
            <button onClick={() => { setBookingFor(e); setTickets(1); setBookingError(''); }}
              disabled={disabled(e)}
              className="mt-auto bg-indigo-600 text-white py-2 rounded hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed">
              {eventStarted(e) ? 'Event Started' : soldOut(e) ? 'Sold Out' : 'Book'}
            </button>
          </div>
        ))}
      </div>

      {bookingFor && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-sm">
            <h3 className="font-bold text-lg mb-2">Book: {bookingFor.name}</h3>
            <p className="text-sm text-gray-600 mb-3">Price per ticket: ${bookingFor.ticketPrice}</p>
            {bookingError && <div className="bg-red-100 text-red-700 p-2 rounded mb-2 text-sm">{bookingError}</div>}
            <input type="number" min="1" max={bookingFor.seatsAvailable} value={tickets}
              onChange={e => setTickets(parseInt(e.target.value) || 1)}
              className="border p-2 rounded w-full mb-3" />
            <p className="text-sm mb-4">Total: <strong>${bookingFor.ticketPrice * tickets}</strong></p>
            <div className="flex gap-2">
              <button onClick={submitBooking} className="flex-1 bg-indigo-600 text-white py-2 rounded hover:bg-indigo-700">Confirm</button>
              <button onClick={() => setBookingFor(null)} className="flex-1 bg-gray-200 py-2 rounded hover:bg-gray-300">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

