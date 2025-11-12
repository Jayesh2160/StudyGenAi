import express from 'express';
import { getUserInfo } from '../controllers/user.controller.js';
import { protect } from '../middlewares/auth.middleware.js';

const router = express.Router();

router.get('/me',protect,getUserInfo);

export default router;