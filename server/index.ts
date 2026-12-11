import cors from 'cors';
import express from 'express';
import engine from '@openfate/bazi-engine';
import { calculateZiweiChart, detectZiweiPatterns } from '@openfate/ziwei-engine';
import { calculateWesternChart, detectWesternPatterns } from '@openfate/astrology-engine';

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: '易学天机', engines: ['bazi', 'ziwei', 'western'] });
});

app.post('/api/bazi', (req, res) => {
  try {
    const input = {
      ...req.body,
      calendarType: req.body.calendarType ?? 'solar',
      dayBoundaryMode: req.body.dayBoundaryMode ?? 'ZI_HOUR_23',
      enableTrueSolarTime: req.body.enableTrueSolarTime ?? true,
      daYunTimingVersion: 'DAYUN_SECOND_V2',
    };
    const chart = engine.calculateBaziChart(input as Parameters<typeof engine.calculateBaziChart>[0]);
    const reading = engine.readBaziRelationship(chart);
    res.json({ chart, reading });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : '八字排盘失败' });
  }
});

app.post('/api/ziwei', async (req, res) => {
  try {
    const chart = await calculateZiweiChart(req.body);
    const patterns = detectZiweiPatterns(chart);
    res.json({ chart, patterns });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : '紫微排盘失败' });
  }
});

app.post('/api/western', (req, res) => {
  try {
    const chart = calculateWesternChart(req.body);
    const patterns = detectWesternPatterns(chart);
    res.json({ chart, patterns });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : '西洋占星排盘失败' });
  }
});

const port = Number(process.env.PORT ?? 8787);
app.listen(port, '127.0.0.1', () => {
  console.log(`易学天机 API http://127.0.0.1:${port}`);
});
