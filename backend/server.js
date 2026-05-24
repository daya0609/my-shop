require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const morgan  = require('morgan');
const connectDB = require('./config/db');

const app = express();

connectDB();

app.use(cors({ origin: ['http://localhost:3000', 'app://'], credentials: true }));
app.use(express.json());
app.use(morgan('dev'));

app.use('/api/auth',       require('./routes/auth'));
app.use('/api/products',   require('./routes/products'));
app.use('/api/bills',      require('./routes/bills'));
app.use('/api/settings',   require('./routes/settings'));
app.use('/api/categories', require('./routes/categories'));

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Madhav Paridhan API is running 🟢', timestamp: new Date() });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.originalUrl}` });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Internal server error', error: err.message });
});

const PORT = process.env.PORT || 5001;
const server = app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PORT} is already in use. Change PORT in backend/.env`);
    process.exit(1);
  }
});

// Seed default admin
const seedAdmin = async () => {
  try {
    const User = require('./models/User');
    const exists = await User.findOne({ username: 'admin' });
    if (!exists) {
      await User.create({ name: 'Madhav Ji (Admin)', username: 'admin', password: 'admin123', role: 'admin' });
      console.log('✅ Default admin created — username: admin | password: admin123');
    }
  } catch (e) { console.error('Seed error:', e.message); }
};
setTimeout(seedAdmin, 2000);
