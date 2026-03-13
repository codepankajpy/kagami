require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const plagiarismRoutes = require('./routes/plagiarism.routes');
const { 
  errorHandler, 
  notFoundHandler, 
  validationErrorHandler, 
  handleSpecificErrors 
} = require('./middleware/error.middleware');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));
// Routes
app.use('/api', plagiarismRoutes);

// Connect to Database
if (process.env.MONGO_URI) {
  mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  })
  .then(() => console.log('✅ Connected to MongoDB successfully'))
  .catch(err => console.error('❌ Failed to connect to MongoDB:', err));
} else {
  console.log('⚠️ MONGO_URI not provided. Running without database.');
}

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Server is running' });
});

// Error handling middleware (must be last)
app.use(notFoundHandler);
app.use(validationErrorHandler);
app.use(handleSpecificErrors);
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

module.exports = app;
