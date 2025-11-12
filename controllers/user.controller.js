import User from '../model/user.model.js';

export const getUserInfo = async (req, res) => {
  res.status(200).json(req.user);
};