const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const historyRoutes = require('./routes/history');
const { startEventListener } = require('./services/listener');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/history', historyRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Backend server is running' });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'SwapX DEX Backend API',
    endpoints: {
      health: '/health',
      history: '/api/history',
      historyByUser: '/api/history/:address'
    }
  });
});

// Start server
const server = app.listen(PORT, () => {
  console.log(`🚀 Backend server running on port ${PORT}`);
  console.log(`📡 API available at http://localhost:${PORT}`);
  
  // Start blockchain event listener
  startEventListener().catch(error => {
    console.error('❌ Failed to start event listener:', error);
  });
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Try setting PORT env variable to another port (e.g., PORT=4001) and restart.`);
    process.exit(1);
  }
  console.error('Server error:', err);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n👋 Shutting down gracefully...');
  process.exit(0);
});