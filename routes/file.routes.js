import express from 'express';
import {
  uploadFile,
  getAllFiles,
  getFileById,
  getFileSummary,
  getFileQuiz,
} from '../controllers/file.controller.js';
import { protect, isTeacher } from '../middlewares/auth.middleware.js';
import upload from '../config/cloudinary.js';
const router = express.Router();

router.use(protect);
router.post('/', isTeacher, upload.single('file'), uploadFile);
router.get('/', getAllFiles);
router.get('/:id', getFileById);
router.get('/:id/summary', getFileSummary);
router.get('/:id/quiz', getFileQuiz);

export default router;