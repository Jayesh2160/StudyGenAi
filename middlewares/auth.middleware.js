import jwt from 'jsonwebtoken';
import User from '../model/user.model.js';

export const protect = async (req, res, next) => {
  let token;
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      
      const decoded = jwt.verify(token, process.env.JWT_SECRET); 
      
      req.user = await User.findById(decoded.id).select('-password');
      next();
    } catch (error) {
      console.error(error);
      res.status(401).json({ message: 'Not authorized, token failed' }); // Added more specific message
    }
  }
  if (!token) {
    res.status(401).json({ message: 'Not authorized, no token' }); // Added more specific message
  }
};

export const isTeacher = (req, res, next) => {
  if (req.user && req.user.role === 'teacher') {
    next();
  } else {
    console.log("User role:", req.user?.role);
    res.status(403).json({ message: 'Not authorized as a Teacher' });
  }
};

export const isStudent = (req, res, next) => {
  if (req.user && req.user.role === 'student') {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized as a Student' });
  }
};