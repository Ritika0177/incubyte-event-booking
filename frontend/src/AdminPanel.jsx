import { useState, useEffect } from 'react';
import { api } from './api';

const EMPTY = { eventCode: '', name: '', venue: '', category: 'concert', dateTime: '', ticketPrice: '', seatsAvailable: '' };

export default function AdminPanel() {
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [seatsFor, setSeatsFor] = useState(null);
  const [seatsToAdd, setSeatsToAdd] = useState(10);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  async function load() {
    try { setEvents(await api.listEvents()); }
    catch (err) { setError(err.message); }
  }
  useEffect(() => { load(); }, []);

  function startEdit(e) {
    setEditingId(e.id);
    setForm({
      eventCode: e.eventCode, name: e.name, venue: e.venue, category: e.category,
      dateTime: e.dateTime.slice(0, 16), ticketPrice: e.ticketPrice, seatsAvailable: e.seatsAvailable,
    });
  }

  async function submit(ev) {
    ev.preventDefault(); setError(''); setMsg('');
    const payload = {
      ...form,
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
    };
    try {
      if (editingId) await api.updateEvent(editingId, payload);
      else await api.createEvent(payload);
      setMsg(editingId ? 'Event updated' : 'Event created');
      setForm(EMPTY); setEditingId(null); load();
    } catch (err) { setError(err.message); }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this event?')) return;
    try { await api.deleteEvent(id); load(); }
    catch (err) { setError(err.message); }
  }

  async function submitAddSeats() {
    try {
      await api.addSeats(seatsFor.id, seatsToAdd);
      setSeatsFor(null); setSeatsToAdd(10); load();
    } catch (err) { setError(err.message); }
  }

  return (
    <div className="space-y-4">
      {msg && <div className="bg-green-100 text-green-800 p-3 rounded text-sm">{msg}</div>}
      {error && <div className="bg-red-100 text-red-700 p-3 rounded text-sm">{error}</div>}

      <form onSubmit={submit} className="bg-white p-4 rounded-lg shadow">
        <h2 className="font-bold text-lg mb-3 text-gray-800">{editingId ? 'Edit Event' : 'Create Event'}</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3">
          <input placeholder="Event Code" value={form.eventCode} onChange={e => setForm({ ...form, eventCode: e.target.value })} required className="border p-2 rounded text-sm" />
          <input placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required className="border p-2 rounded text-sm" />
          <input placeholder="Venue" value={form.venue} onChange={e => setForm({ ...form, venue: e.target.value })} required className="border p-2 rounded text-sm" />
          <input placeholder="Category" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} required className="border p-2 rounded text-sm" />
          <input type="datetime-local" value={form.dateTime} onChange={e => setForm({ ...form, dateTime: e.target.value })} required className="border p-2 rounded text-sm" />
          <input placeholder="Price" type="number" step="0.01" value={form.ticketPrice} onChange={e => setForm({ ...form, ticketPrice: e.target.value })} required className="border p-2 rounded text-sm" />
          <input placeholder="Seats" type="number" value={form.seatsAvailable} onChange={e => setForm({ ...form, seatsAvailable: e.target.value })} required className="border p-2 rounded text-sm" />
        </div>
        <div className="flex gap-2">
          <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 text-sm">{editingId ? 'Update' : 'Create'}</button>
          {editingId && <button type="button" onClick={() => { setEditingId(null); setForm(EMPTY); }} className="bg-gray-200 px-4 py-2 rounded text-sm">Cancel</button>}
        </div>
      </form>

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="text-left p-2">Code</th><th className="text-left p-2">Name</th>
              <th className="text-left p-2">Date</th><th className="text-left p-2">Seats</th>
              <th className="text-left p-2">Price</th><th className="text-left p-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {events.map(e => (
              <tr key={e.id} className="border-t">
                <td className="p-2">{e.eventCode}</td>
                <td className="p-2">{e.name}</td>
                <td className="p-2">{new Date(e.dateTime).toLocaleDateString()}</td>
                <td className="p-2">{e.seatsAvailable}</td>
                <td className="p-2">${e.ticketPrice}</td>
                <td className="p-2 space-x-1">
                  <button onClick={() => startEdit(e)} className="bg-blue-600 text-white px-2 py-1 rounded text-xs">Edit</button>
                  <button onClick={() => setSeatsFor(e)} className="bg-green-600 text-white px-2 py-1 rounded text-xs">+Seats</button>
                  <button onClick={() => handleDelete(e.id)} className="bg-red-600 text-white px-2 py-1 rounded text-xs">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {seatsFor && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-sm">
            <h3 className="font-bold mb-2">Add seats to: {seatsFor.name}</h3>
            <input type="number" min="1" value={seatsToAdd} onChange={e => setSeatsToAdd(parseInt(e.target.value) || 1)} className="border p-2 rounded w-full mb-3" />
            <div className="flex gap-2">
              <button onClick={submitAddSeats} className="flex-1 bg-indigo-600 text-white py-2 rounded">Add</button>
              <button onClick={() => setSeatsFor(null)} className="flex-1 bg-gray-200 py-2 rounded">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

