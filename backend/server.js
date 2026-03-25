import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';

dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes


// Test route
app.get('/', (req, res) => {
    res.json({ message: 'GourmetAI' });
})

const PORT = process.env.PORT || 5001;

app.listen(PORT, () => {
    console.log(`Server đang chạy trên cổng ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
})