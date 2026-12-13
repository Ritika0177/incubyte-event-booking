const express = require('express');
const router = express.Router();
const controller = require('../controllers/event.controller');
const bookingController = require('../controllers/booking.controller');
const { authenticate, requireAdmin } = require('../middleware/auth');

router.use(authenticate);

router.get('/search', controller.search);
router.get('/', controller.list);

router.post('/', requireAdmin, controller.create);
router.put('/:id', requireAdmin, controller.update);
router.delete('/:id', requireAdmin, controller.remove);
router.post('/:id/add-seats', requireAdmin, controller.addSeats);

// Booking action lives under /api/events/:id/book
router.post('/:id/book', bookingController.book);

module.exports = router;




