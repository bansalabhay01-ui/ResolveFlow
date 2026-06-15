const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema(
  {
    ticket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ticket',
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    text: {
      type: String,
      required: [true, 'Please add some message text'],
      trim: true,
    },
  },
  {
    timestamps: true, // Auto-manages message sent time
  }
);

module.exports = mongoose.model('Message', MessageSchema);
