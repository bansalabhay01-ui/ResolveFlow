const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Middleware to protect routes (ensure user is logged in)
const protect = async (req, res, next) => {
  let token;

  // HTTP Header check: looking for "Authorization: Bearer <token>"
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // Split the header to extract the token string
      token = req.headers.authorization.split(' ')[1];

      // Decode and verify the token using our secret key
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Fetch user from DB (excluding password) and attach to request object
      req.user = await User.findById(decoded.id).select('-password');

      next(); // Continue to the controller function
    } catch (error) {
      console.error(error);
      return res.status(401).json({ message: 'Not authorized, token validation failed' });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token provided' });
  }
};

// Middleware to authorize specific roles (e.g., admin only)
const authorize = (...roles) => {
  return (req, res, next) => {
    // Check if the user's role is in the allowed roles list
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Forbidden: Role '${req.user?.role || 'unknown'}' is not authorized to perform this action`
      });
    }
    next();
  };
};

module.exports = { protect, authorize };
