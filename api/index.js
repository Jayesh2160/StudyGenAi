import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import connectDB from '../config/db.js';

import authRoutes from '../routes/auth.routes.js';
import userRoutes from '../routes/user.routes.js';
import fileRoutes from '../routes/file.routes.js';

dotenv.config({ path: '../.env' });


connectDB();

const app = express();


app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));


app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/files', fileRoutes);


app.get('/', (req, res) => {
  res.send('StudyGeni API is running...');
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});