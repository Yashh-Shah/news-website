const express = require('express');
const cors = require('cors');
require('dotenv').config();

const mailerRouter = require('./mailer');
const { runAggregation } = require('./aggregator');
const { initScheduler } = require('./scheduler');

const app = express();
const PORT = process.env.PORT || 5000;
const DJANGO_API_URL = process.env.DJANGO_API_URL || 'http://127.0.0.1:8000/api';

app.use(cors());
app.use(express.json());

app.use('/api', mailerRouter);

app.get('/api/status', (req, res) => {
  res.json({
    status: 'online',
    service: 'IRIS Ingestion & Mailer Service',
    djangoBackend: DJANGO_API_URL,
    timestamp: new Date().toISOString()
  });
});

app.post('/api/aggregate', async (req, res) => {
  try {
    const result = await runAggregation();
    res.json(result);
  } catch (error) {
    console.error('[Server] Aggregation error:', error.message);
    res.status(500).json({ error: 'Aggregation failed', message: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`=================================================`);
  console.log(`  IRIS Node Ingestion Service running on port ${PORT}`);
  console.log(`  Django API target: ${DJANGO_API_URL}`);
  console.log(`=================================================`);

  initScheduler();
});
