const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');

const logger = require('./utils/logger');
const { getRealIp } = require('./utils/ipHelper');

const authRoutes = require('./routes/auth');
const leadsRoutes = require('./routes/leads');
const casesRoutes = require('./routes/cases');
const dashboardRoutes = require('./routes/dashboard');
const usersRoutes = require('./routes/users');
const settingsRoutes = require('./routes/settings');

// Initialize Express FIRST
const app = express();

// Trust proxy
app.set('trust proxy', true);

// Helmet
app.use(helmet({ crossOriginResourcePolicy: false }));

// CORS Configuration
const allowedOrigins = [
    'https://crm.evgconsultant.com',
    'https://server.evgconsultant.com',
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:3000'
];

const corsOptions = {
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
        'Content-Type',
        'Authorization',
        'Accept'
    ],
    optionsSuccessStatus: 204
};

app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));

// Body Parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static uploads
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/leads', leadsRoutes);
app.use('/api/v1/cases', casesRoutes);
app.use('/api/v1/users', usersRoutes);
app.use('/api/v1/settings', settingsRoutes);
app.use('/api/v1', dashboardRoutes);

module.exports = app;