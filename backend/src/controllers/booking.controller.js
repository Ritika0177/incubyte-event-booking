const bookingService = require('../services/booking.service');

async function book(req, res, next) {
  try {
    const { tickets } = req.body || {};
    const booking = await bookingService.book(req.user.id, req.params.id, tickets);
    res.status(201).json(booking);
  } catch (err) { next(err); }
}

async function myBookings(req, res, next) {
  try {
    const bookings = await bookingService.myBookings(req.user.id);
    res.json(bookings);
  } catch (err) { next(err); }
}

async function cancel(req, res, next) {
  try {
    const booking = await bookingService.cancel(req.params.id, req.user.id);
    res.json(booking);
  } catch (err) { next(err); }
}

module.exports = { book, myBookings, cancel };
