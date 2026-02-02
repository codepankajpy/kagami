const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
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
