const BASE = 'http://localhost:4000';

function getToken() {
  return localStorage.getItem('token');
}

async function call(path, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, { ...opts, headers });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error((data && data.error) || `Request failed (${res.status})`);
  return data;
}

export const api = {
  register: (email, password) => call('/api/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) }),
  login: (email, password) => call('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),

  listEvents: () => call('/api/events'),
  searchEvents: (params) => {
    const q = new URLSearchParams(params).toString();
    return call(`/api/events/search?${q}`);
  },
  createEvent: (data) => call('/api/events', { method: 'POST', body: JSON.stringify(data) }),
  updateEvent: (id, data) => call(`/api/events/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteEvent: (id) => call(`/api/events/${id}`, { method: 'DELETE' }),
  addSeats: (id, seats) => call(`/api/events/${id}/add-seats`, { method: 'POST', body: JSON.stringify({ seats }) }),

  book: (eventId, tickets) => call(`/api/events/${eventId}/book`, { method: 'POST', body: JSON.stringify({ tickets }) }),
  myBookings: () => call('/api/bookings/me'),
  cancelBooking: (id) => call(`/api/bookings/${id}/cancel`, { method: 'POST' }),
};
