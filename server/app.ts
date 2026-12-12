import cors from 'cors';
import express from 'express';
import engine from 'chart-engine-bazi';
import { calculateZiweiChart, detectZiweiPatterns, listZiweiPatterns } from 'chart-engine-ziwei';
import { calculateWesternChart, detectWesternPatterns, listWesternPatterns } from 'chart-engine-western';

const HEAVENLY_STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const EARTHLY_BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const ZIWEI_PATTERN_NAMES = new Map(listZiweiPatterns().map(({ id, name }) => [id, name]));
const WESTERN_PATTERN_NAMES = new Map(listWesternPatterns().map(({ id, name }) => [id, name]));

function withPatternNames<T extends { matches: string[] }>(patterns: T, names: Map<string, string>) {
  return { ...patterns, names: Object.fromEntries(patterns.matches.map((id) => [id, names.get(id) ?? id])) };
}

function annualPillar(year: number) {
  const stem = HEAVENLY_STEMS[((year - 4) % 10 + 10) % 10];
  const branch = EARTHLY_BRANCHES[((year - 4) % 12 + 12) % 12];
  return { stem, branch, ganZhi: `${stem}${branch}` };
}

function withAnnualLuck(chart: ReturnType<typeof engine.calculateBaziChart>) {
  const natalBranches = {
    year: chart.pillars.year.branch,
    month: chart.pillars.month.branch,
    day: chart.pillars.day.branch,
    hour: chart.pillars.hour?.branch,
  };
  const dayMaster = chart.pillars.day.stem;
  const cycles = chart.daYun.cycles.map((cycle) => ({
    ...cycle,
    annuals: Array.from({ length: cycle.endYear - cycle.startYear + 1 }, (_, offset) => {
      const year = cycle.startYear + offset;
      const pillar = annualPillar(year);
      return {
        year,
        age: cycle.startAge + offset,
        ...pillar,
        stemTenGod: engine.calculateTenGod(dayMaster, pillar.stem),
        interactions: engine.detectInteractions(natalBranches, {
          annualBranch: pillar.branch,
          dayunBranch: cycle.branch,
        }),
      };
    }),
  }));

  return { ...chart, daYun: { ...chart.daYun, cycles } };
}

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
    const chart = withAnnualLuck(engine.calculateBaziChart(input as Parameters<typeof engine.calculateBaziChart>[0]));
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
    res.json({
      chart: { ...chart, profile: 'ziwei-natal/1' },
      patterns: withPatternNames({ ...patterns, profile: 'ziwei-patterns/1' }, ZIWEI_PATTERN_NAMES),
    });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : '紫微排盘失败' });
  }
});

app.post('/api/western', (req, res) => {
  try {
    const chart = calculateWesternChart(req.body);
    const patterns = detectWesternPatterns(chart);
    res.json({
      chart: { ...chart, profile: 'western-natal/1' },
      patterns: withPatternNames({ ...patterns, profile: 'western-patterns/1' }, WESTERN_PATTERN_NAMES),
    });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : '西洋占星排盘失败' });
  }
});

export default app;
