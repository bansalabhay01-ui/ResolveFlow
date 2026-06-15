const express = require('express');
const router = express.Router();
const {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  deleteTicket,
  getTicketMessages,
} = require('../controllers/ticketController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Apply protection middleware to all routes in this file (Users must be logged in)
router.use(protect);

// GET /api/tickets - fetch tickets (employees get their own, agents/admins get all)
// POST /api/tickets - create a support ticket
router.route('/')
  .get(getTickets)
  .post(createTicket);

// GET /api/tickets/:id/messages - get chat messages for a specific ticket
router.route('/:id/messages')
  .get(getTicketMessages);

// GET /api/tickets/:id - retrieve ticket details
// PUT /api/tickets/:id - update ticket status, details, or assignments
// DELETE /api/tickets/:id - delete ticket (RESTRICTED to admins only)
router.route('/:id')
  .get(getTicketById)
  .put(updateTicket)
  .delete(authorize('admin'), deleteTicket);

module.exports = router;
