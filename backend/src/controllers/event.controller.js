const eventService = require('../services/event.service');

async function create(req, res, next) {
  try {
    const event = await eventService.create(req.body);
    res.status(201).json(event);
  } catch (err) { next(err); }
}

async function list(req, res, next) {
  try {
    const events = await eventService.listUpcoming();
    res.json(events);
  } catch (err) { next(err); }
}

async function search(req, res, next) {
  try {
    const events = await eventService.search(req.query);
    res.json(events);
  } catch (err) { next(err); }
}

async function update(req, res, next) {
  try {
    const event = await eventService.update(req.params.id, req.body);
    res.json(event);
  } catch (err) { next(err); }
}

async function remove(req, res, next) {
  try {
    await eventService.remove(req.params.id);
    res.status(204).send();
  } catch (err) { next(err); }
}

async function addSeats(req, res, next) {
  try {
    const event = await eventService.addSeats(req.params.id, req.body.seats);
    res.json(event);
  } catch (err) { next(err); }
}

module.exports = { create, list, search, update, remove, addSeats };
