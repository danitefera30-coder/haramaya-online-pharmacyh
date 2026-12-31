
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    credentials: true
  }
});

const PORT = process.env.PORT || 3000;

// MIDDLEWARE
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: {
      policy: 'cross-origin'
    }
  })
);

app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// UPLOAD DIRECTORIES
const uploadsDir = path.join(__dirname, 'uploads');
const prescriptionsDir = path.join(uploadsDir, 'prescriptions');
const medicinesDir = path.join(uploadsDir, 'medicines');

fs.mkdirSync(prescriptionsDir, { recursive: true });
fs.mkdirSync(medicinesDir, { recursive: true });

app.use('/uploads', express.static(uploadsDir));

// HEALTH CHECK
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Haramaya Online Pharmacy API is running.',
    database: 'Check database connection separately.'
  });
});

// ROUTES
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));

const ordersRouter = require('./routes/orders');
ordersRouter.io = io;
app.use('/api/orders', ordersRouter);

app.use('/api/payments', require('./routes/payments'));

// SOCKET CONNECTION
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// ERROR HANDLER
app.use((err, req, res, next) => {
  console.error('Server error:', err);

  if (res.headersSent) return next(err);

  res.status(err.status || 500).json({
    message: err.message || 'Internal server error.'
  });
});

// START SERVER
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Haramaya Pharmacy API running on port ${PORT}`);
});
