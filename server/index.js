const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { connect } = require('./db');
const Models = require('./models');

const app = express();
app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));

app.get('/health', (req, res) => res.json({ ok: true, time: new Date() }));

// Accept a backup object where top-level keys match tms_ localStorage keys (e.g., 'tms_users')
app.use(cors());
app.use(express.json());

const {
  createLoad,
  getLoads,
  getLoadById,
  updateLoad,
  deleteLoad
} = require('./models');


// Loads API
app.get('/api/loads', async (req, res) => {
  const loads = await getLoads();
  res.json(loads);
});

app.post('/api/loads', async (req, res) => {
  const newLoad = await createLoad(req.body);
  res.json(newLoad);
});

app.get('/api/loads/:id', async (req, res) => {
  const foundLoad = await getLoadById(req.params.id);
  if (!foundLoad) return res.status(404).send('Not found');
  res.json(foundLoad);
});

app.put('/api/loads/:id', async (req, res) => {
  const updatedLoad = await updateLoad(req.params.id, req.body);
  if (!updatedLoad) return res.status(404).send('Not found');
  res.json(updatedLoad);
});

app.delete('/api/loads/:id', async (req, res) => {
  await deleteLoad(req.params.id);
  res.sendStatus(204);
});

const PORT = process.env.PORT || 4000;

connect().then(() => {
  app.listen(PORT, () => console.log('Server listening on', PORT));
}).catch(err => {
  console.error('Failed to start server', err);
});
