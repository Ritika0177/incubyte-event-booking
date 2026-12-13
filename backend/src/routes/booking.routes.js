const express = require('express');
const router = express.Router();
const controller = require('../controllers/booking.controller');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/me', controller.myBookings);
router.post('/:id/cancel', controller.cancel);

module.exports = router;


