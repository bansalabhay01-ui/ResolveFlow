const mongoose = require('mongoose');

// An asynchronous function to connect to our MongoDB database
const connectDB = async () => {
  try {
    // Attempt to connect using the URI stored in our environment variables
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Database Connection Error: ${error.message}`);
    process.exit(1); // Exit process with failure code if connection fails
  }
};

module.exports = connectDB;
