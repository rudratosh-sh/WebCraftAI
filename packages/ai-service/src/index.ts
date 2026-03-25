import express from 'express';

const app = express();
const port = parseInt(process.env.AI_SERVICE_PORT || '4001', 10);

app.use(express.json());

app.get('/', (_req, res) => {
  res.json({ service: 'ai-service', status: 'ok' });
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.listen(port, () => {
  console.log(`AI Service started on port ${port}`);
});
