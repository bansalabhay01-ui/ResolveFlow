const Ticket = require('../models/Ticket');
const User = require('../models/User');

// @desc    Create a new support ticket
// @route   POST /api/tickets
// @access  Private (Any authenticated user)
const createTicket = async (req, res) => {
  try {
    const { title, description, priority } = req.body;

    if (!title || !description) {
      return res.status(400).json({ message: 'Please add a title and description' });
    }

    // Create ticket with the logged-in user's ID (which was attached to req.user by protect middleware)
    const ticket = await Ticket.create({
      title,
      description,
      priority: priority || 'medium',
      user: req.user.id,
    });

    res.status(201).json(ticket);
  } catch (error) {
    res.status(500).json({ message: `Server Error: ${error.message}` });
  }
};

// @desc    Get support tickets
// @route   GET /api/tickets
// @access  Private
// NOTE: Employees only see their own tickets. Agents and Admins see all tickets in the system.
const getTickets = async (req, res) => {
  try {
    let tickets;

    if (req.user.role === 'employee') {
      // Employees: filter to return only their own tickets
      tickets = await Ticket.find({ user: req.user.id })
        .populate('assignedTo', 'name email') // Populate details of the assigned agent
        .sort('-createdAt');
    } else {
      // Agents & Admins: return all tickets
      tickets = await Ticket.find()
        .populate('user', 'name email role') // Populate details of the employee who created it
        .populate('assignedTo', 'name email') // Populate details of the assigned agent
        .sort('-createdAt');
    }

    res.status(200).json(tickets);
  } catch (error) {
    res.status(500).json({ message: `Server Error: ${error.message}` });
  }
};

// @desc    Get single support ticket
// @route   GET /api/tickets/:id
// @access  Private
const getTicketById = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate('user', 'name email role')
      .populate('assignedTo', 'name email');

    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    // Authorization: Employees can only view their own tickets. Agents/Admins can view any.
    if (req.user.role === 'employee' && ticket.user._id.toString() !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized to view this ticket' });
    }

    res.status(200).json(ticket);
  } catch (error) {
    res.status(500).json({ message: `Server Error: ${error.message}` });
  }
};

// @desc    Update a support ticket
// @route   PUT /api/tickets/:id
// @access  Private
const updateTicket = async (req, res) => {
  try {
    const { title, description, priority, status, assignedTo } = req.body;
    let ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    // Role-based logic for updating tickets
    if (req.user.role === 'employee') {
      // 1. Check if the ticket belongs to this employee
      if (ticket.user.toString() !== req.user.id) {
        return res.status(401).json({ message: 'Not authorized to edit this ticket' });
      }

      // 2. Employees cannot edit tickets that are already being worked on or resolved
      if (ticket.status !== 'open') {
        return res.status(400).json({ message: 'Cannot edit ticket details once support agent has started work' });
      }

      // 3. Employees can only update basic details
      ticket.title = title || ticket.title;
      ticket.description = description || ticket.description;
      ticket.priority = priority || ticket.priority;
    } else {
      // Support Agents and Admins can update status, priority, and assign agents
      ticket.status = status || ticket.status;
      ticket.priority = priority || ticket.priority;
      
      if (assignedTo !== undefined) {
        ticket.assignedTo = assignedTo;
      }
    }

    const updatedTicket = await ticket.save();
    
    // Fetch populated version to send back to client
    const populatedTicket = await Ticket.findById(updatedTicket._id)
      .populate('user', 'name email role')
      .populate('assignedTo', 'name email');

    res.status(200).json(populatedTicket);
  } catch (error) {
    res.status(500).json({ message: `Server Error: ${error.message}` });
  }
};

// @desc    Delete a ticket
// @route   DELETE /api/tickets/:id
// @access  Private (Admin Only)
const deleteTicket = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    await ticket.deleteOne();
    res.status(200).json({ message: 'Ticket deleted successfully', id: req.params.id });
  } catch (error) {
    res.status(500).json({ message: `Server Error: ${error.message}` });
  }
};

// @desc    Get all chat messages for a ticket
// @route   GET /api/tickets/:id/messages
// @access  Private
const getTicketMessages = async (req, res) => {
  try {
    const Message = require('../models/Message');
    const messages = await Message.find({ ticket: req.params.id })
      .populate('sender', 'name email')
      .sort('createdAt'); // Sort oldest to newest (chronological order)

    res.status(200).json(messages);
  } catch (error) {
    res.status(500).json({ message: `Server Error: ${error.message}` });
  }
};

module.exports = {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  deleteTicket,
  getTicketMessages,
};

