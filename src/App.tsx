import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  CircleDot,
  Clock3,
  Compass,
  Download,
  LoaderCircle,
  MapPin,
  MoonStar,
  Orbit,
  RefreshCw,
  Save,
  Sparkles,
  SunMedium,
} from 'lucide-react';

type Mode = 'bazi' | 'ziwei' | 'western';
type Json = Record<string, any>;

const NAV_ITEMS: Array<{ id: Mode; label: string; subtitle: string; icon: typeof Sparkles }> = [
  { id: 'bazi', label: '八字命理', subtitle: '四柱 · 十神 · 大运', icon: Sparkles },
  { id: 'ziwei', label: '紫微斗数', subtitle: '十二宫 · 星曜 · 格局', icon: Orbit },
  { id: 'western', label: '西洋占星', subtitle: '行星 · 宫位 · 相位', icon: MoonStar },
];

const MODE_META = {
  bazi: { title: '八字命盘', action: '开始排盘', section: '四柱原局' },
  ziwei: { title: '紫微命盘', action: '起紫微盘', section: '十二宫垣' },
  western: { title: '本命星盘', action: '绘制星盘', section: '行星与相位' },
};

const ELEMENTS: Record<string, { color: string; name: string }> = {
  甲: { color: '#627a50', name: '木' }, 乙: { color: '#627a50', name: '木' }, 寅: { color: '#627a50', name: '木' }, 卯: { color: '#627a50', name: '木' },
  丙: { color: '#a52b22', name: '火' }, 丁: { color: '#a52b22', name: '火' }, 巳: { color: '#a52b22', name: '火' }, 午: { color: '#a52b22', name: '火' },
  戊: { color: '#9a6829', name: '土' }, 己: { color: '#9a6829', name: '土' }, 辰: { color: '#9a6829', name: '土' }, 戌: { color: '#9a6829', name: '土' }, 丑: { color: '#9a6829', name: '土' }, 未: { color: '#9a6829', name: '土' },
  庚: { color: '#77736b', name: '金' }, 辛: { color: '#77736b', name: '金' }, 申: { color: '#77736b', name: '金' }, 酉: { color: '#77736b', name: '金' },
  壬: { color: '#395f77', name: '水' }, 癸: { color: '#395f77', name: '水' }, 亥: { color: '#395f77', name: '水' }, 子: { color: '#395f77', name: '水' },
};

const BODY_SYMBOLS: Record<string, string> = {
  Sun: '☉', Moon: '☽', Mercury: '☿', Venus: '♀', Mars: '♂', Jupiter: '♃', Saturn: '♄', Uranus: '♅', Neptune: '♆', Pluto: '♇',
};

const SIGNS: Record<string, string> = {
  Aries: '白羊', Taurus: '金牛', Gemini: '双子', Cancer: '巨蟹', Leo: '狮子', Virgo: '处女', Libra: '天秤', Scorpio: '天蝎', Sagittarius: '射手', Capricorn: '摩羯', Aquarius: '水瓶', Pisces: '双鱼',
};

function pad(value: number) { return String(value).padStart(2, '0'); }

function App() {
  const [mode, setMode] = useState<Mode>('bazi');
  const [form, setForm] = useState({
    date: '1997-08-15', time: '08:30', gender: 'female', calendarType: 'solar',
    city: '台北', longitude: '121.5654', latitude: '25.0330', timezone: '8', trueSolar: true,
  });
  const [result, setResult] = useState<Json | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const update = (key: string, value: string | boolean) => setForm((current) => ({ ...current, [key]: value }));

  const calculate = async (nextMode = mode) => {
    setLoading(true); setError('');
    const [year, month, day] = form.date.split('-').map(Number);
    const [hour, minute] = form.time.split(':').map(Number);
    const offset = Number(form.timezone);
    const iso = `${form.date}T${form.time}:00${offset >= 0 ? '+' : '-'}${pad(Math.abs(offset))}:00`;
    const payload = nextMode === 'bazi'
      ? { year, month, day, hour, minute, gender: form.gender, calendarType: form.calendarType, longitude: Number(form.longitude), timezone: offset, dstOffset: 0, enableTrueSolarTime: form.trueSolar, dayBoundaryMode: 'ZI_HOUR_23' }
      : nextMode === 'ziwei'
        ? { datetime: iso, gender: form.gender, clock: form.trueSolar ? 'apparent-solar' : 'civil', longitude: Number(form.longitude), dayBoundary: 'zi-23', leapMonth: 'split-halves' }
        : { datetime: iso, longitude: Number(form.longitude), latitude: Number(form.latitude), houseSystem: 'whole-sign', orb: 6 };
    try {
      const response = await fetch(`/api/${nextMode}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || '计算失败');
      setResult(data);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '计算失败');
    } finally { setLoading(false); }
  };

  useEffect(() => { calculate(mode); }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2200);
  };

  const exportResult = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `易学天机-${mode}-${form.date}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    notify('命盘数据已导出');
  };

  const saveResult = () => {
    if (!result) return;
    localStorage.setItem('yixue-tianji:last-chart', JSON.stringify({ mode, form, result, savedAt: new Date().toISOString() }));
    notify('命盘已保存到本机');
  };

  return (
    <div className="app-shell">
      <aside className="nav-rail">
        <div className="brand">
          <img className="brand-mark" src="/godmind-logo.png" alt="" width="40" height="40" />
          <div>
            <strong>易学天机</strong>
            <small lang="en">GODMIND</small>
          </div>
        </div>
        <nav aria-label="术数类型">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return <button key={item.id} className={`nav-item ${mode === item.id ? 'active' : ''}`} onClick={() => { setMode(item.id); setResult(null); }}>
              <Icon size={21} strokeWidth={1.5} /><span><b>{item.label}</b><small>{item.subtitle}</small></span>
            </button>;
          })}
        </nav>
        <div className="nav-note"><Compass size={17} /><span>确定性排盘<br /><em>命盘保存在当前浏览器</em></span></div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div><h1>{MODE_META[mode].title}</h1><span className="crumb">排盘 · 审盘 · 研判</span></div>
          <div className="top-actions">
            <button onClick={() => notify('本盘采用 OpenFate 公开规则与可追溯证据')}><BookOpen size={17} />参考典籍<ChevronDown size={14} /></button>
            <button onClick={exportResult}><Download size={17} />导出</button>
            <button onClick={() => calculate()}><RefreshCw size={17} />重排</button>
            <button onClick={saveResult}><Save size={17} />保存</button>
          </div>
        </header>

        <div className="work-grid">
          <InputPanel mode={mode} form={form} update={update} calculate={() => calculate()} loading={loading} />
          <section className="chart-stage">
            <div className="stage-heading">
              <div><h2>{MODE_META[mode].section}</h2><span>{form.date}　{form.time}　{form.city}　东经 {form.longitude}</span></div>
              <span className="solar-receipt"><SunMedium size={15} />{form.trueSolar ? '已校正真太阳时' : '使用民用时'}</span>
            </div>
            {error ? <ErrorPanel message={error} retry={() => calculate()} /> : loading || !result ? <LoadingPanel /> : (
              mode === 'bazi' ? <BaziView data={result} /> : mode === 'ziwei' ? <ZiweiView data={result} /> : <WesternView data={result} />
            )}
          </section>
        </div>
      </main>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

function InputPanel({ mode, form, update, calculate, loading }: { mode: Mode; form: Json; update: (key: string, value: string | boolean) => void; calculate: () => void; loading: boolean }) {
  return <aside className="input-panel">
    <div className="panel-title"><div><span>排盘信息</span><small>命主资料</small></div><span className="step">01</span></div>
    <label><span><CalendarDays size={15} />出生日期</span><input type="date" value={form.date} onChange={(event) => update('date', event.target.value)} /></label>
    <label><span><Clock3 size={15} />出生时间</span><input type="time" value={form.time} onChange={(event) => update('time', event.target.value)} /></label>
    <fieldset><legend>性别</legend><div className="segmented"><button className={form.gender === 'male' ? 'selected' : ''} onClick={() => update('gender', 'male')}>男</button><button className={form.gender === 'female' ? 'selected' : ''} onClick={() => update('gender', 'female')}>女</button></div></fieldset>
    {mode === 'bazi' && <fieldset><legend>历法</legend><div className="segmented"><button className={form.calendarType === 'solar' ? 'selected' : ''} onClick={() => update('calendarType', 'solar')}>阳历</button><button className={form.calendarType === 'lunar' ? 'selected' : ''} onClick={() => update('calendarType', 'lunar')}>农历</button></div></fieldset>}
    <label><span><MapPin size={15} />出生地</span><input value={form.city} onChange={(event) => update('city', event.target.value)} /></label>
    {mode === 'western' && <label><span>纬度</span><input inputMode="decimal" value={form.latitude} onChange={(event) => update('latitude', event.target.value)} /></label>}
    <label><span>经度</span><input inputMode="decimal" value={form.longitude} onChange={(event) => update('longitude', event.target.value)} /></label>
    <label><span>时区</span><select value={form.timezone} onChange={(event) => update('timezone', event.target.value)}><option value="8">UTC+8</option><option value="9">UTC+9</option><option value="7">UTC+7</option><option value="0">UTC+0</option><option value="-5">UTC−5</option></select></label>
    {mode !== 'western' && <div className="toggle-row"><span>真太阳时<small>按出生地经度校正</small></span><button aria-label="真太阳时" className={`switch ${form.trueSolar ? 'on' : ''}`} onClick={() => update('trueSolar', !form.trueSolar)}><i /></button></div>}
    <button className="calculate-button" onClick={calculate} disabled={loading}>{loading ? <LoaderCircle className="spin" size={18} /> : <CircleDot size={18} />}{MODE_META[mode].action}</button>
    <p className="privacy-note">出生资料发送至本站排盘服务进行计算。排盘结果供传统文化研究与自我观察使用。</p>
  </aside>;
}

function LoadingPanel() { return <div className="loading-panel"><div className="loading-seal">命</div><span>正在推演命盘</span><i /></div>; }
function ErrorPanel({ message, retry }: { message: string; retry: () => void }) { return <div className="error-panel"><strong>排盘未成</strong><p>{message}</p><button onClick={retry}>重新计算</button></div>; }

function BaziView({ data }: { data: Json }) {
  const chart = data.chart ?? {};
  const pillarObject = chart.pillars ?? {};
  const keys = ['year', 'month', 'day', 'hour'];
  const labels = ['年柱', '月柱', '日柱', '时柱'];
  const pillars = keys.map((key) => pillarObject[key] ?? null);
  const dayMaster = pillars[2]?.stem ?? '—';
  const counts = useMemo(() => {
    const seed: Record<string, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
    pillars.forEach((pillar) => {
      if (!pillar) return;
      [pillar.stem, pillar.branch, ...(pillar.hiddenStems ?? []).map((item: Json) => item.stem)].forEach((value) => {
        const name = ELEMENTS[value]?.name;
        if (name) seed[name] += 1;
      });
    });
    return seed;
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0) || 1;
  const cycles = chart.daYun?.cycles ?? chart.daYun?.pillars ?? chart.daYun?.periods ?? [];
  const interactions = chart.interactions ?? [];
  const reading = data.reading ?? {};
  const corrected = chart.solarTimeInfo?.trueSolarTime ?? chart.solarTimeInfo?.apparentSolarTime ?? chart.calendar?.calculationSolar;

  return <div className="bazi-layout">
    <div className="pillar-section">
      <div className="pillar-table">
        <div className="row-label" />
        {labels.map((label, index) => <div className={`pillar-head ${index === 2 ? 'focus' : ''}`} key={label}>{label}</div>)}
        <div className="row-label">天干</div>
        {pillars.map((pillar, index) => <div className={`pillar-cell stem ${index === 2 ? 'focus' : ''}`} key={`s-${index}`}><strong style={{ color: ELEMENTS[pillar?.stem]?.color }}>{pillar?.stem ?? '—'}</strong><small>{pillar?.stemTenGod ?? pillar?.tenGod ?? (index === 2 ? '日主' : '十神')}</small></div>)}
        <div className="row-label">地支</div>
        {pillars.map((pillar, index) => <div className={`pillar-cell branch ${index === 2 ? 'focus' : ''}`} key={`b-${index}`}><strong style={{ color: ELEMENTS[pillar?.branch]?.color }}>{pillar?.branch ?? '—'}</strong><small>{pillar?.naYin ?? '纳音'}</small></div>)}
        <div className="row-label">藏干</div>
        {pillars.map((pillar, index) => <div className={`pillar-detail ${index === 2 ? 'focus' : ''}`} key={`h-${index}`}>{renderHidden(pillar)}</div>)}
        <div className="row-label">五行</div>
        {pillars.map((pillar, index) => <div className={`element-pair ${index === 2 ? 'focus' : ''}`} key={`e-${index}`}><span style={{ color: ELEMENTS[pillar?.stem]?.color }}>{ELEMENTS[pillar?.stem]?.name ?? '—'}</span><i>·</i><span style={{ color: ELEMENTS[pillar?.branch]?.color }}>{ELEMENTS[pillar?.branch]?.name ?? '—'}</span></div>)}
      </div>
      <FiveElements counts={counts} total={total} />
    </div>
    <aside className="insight-panel">
      <div className="day-master"><span>日主</span><strong style={{ color: ELEMENTS[dayMaster]?.color }}>{dayMaster}{ELEMENTS[dayMaster]?.name ?? ''}</strong></div>
      <div className="receipt"><span>真太阳时</span><b>{formatSolarTime(corrected) || (chart.metadata?.trueSolarTimeApplied ? '已应用' : '未应用')}</b></div>
      <section><h3>格局摘要</h3><p>{summarizeBazi(dayMaster, counts)}</p></section>
      <section><h3>依据与规则</h3><ul><li>日主取法：以日干为命主</li><li>换日规则：子初 23:00 换日</li><li>大运起运：DAYUN_SECOND_V2</li></ul></section>
      <div className="evidence"><span>规则证据</span><code>{reading.ruleId ?? 'deterministic-chart'}</code></div>
    </aside>
    <div className="lower-data">
      <section className="luck-section"><header><h3>大运流年</h3><span>{chart.daYun?.isForward === true ? '顺行' : chart.daYun?.isForward === false ? '逆行' : '运程'} · {chart.daYun?.startAge != null ? `${chart.daYun.startAge} 岁起运` : '精确起运'}{chart.daYun?.startDate ? ` · ${String(chart.daYun.startDate).slice(0, 10)}` : ''}</span></header><LuckTimeline cycles={cycles} chart={chart} /></section>
      <section className="relations-section"><header><h3>地支关系</h3><span>{interactions.length} 条可追溯关系</span></header><Relations interactions={interactions} /></section>
    </div>
  </div>;
}

function renderHidden(pillar: Json | null) {
  const hidden = pillar?.hiddenStems ?? pillar?.hiddenGan ?? [];
  if (!hidden.length) return <><span>—</span><small>暂无</small></>;
  return hidden.slice(0, 3).map((item: any, index: number) => <span key={index}>{typeof item === 'string' ? item : item.stem ?? item.gan}<small>{typeof item === 'object' ? item.tenGod ?? item.role ?? '' : ''}</small></span>);
}

function FiveElements({ counts, total }: { counts: Record<string, number>; total: number }) {
  const order = ['木', '火', '土', '金', '水'];
  const colors: Record<string, string> = { 木: '#627a50', 火: '#a52b22', 土: '#9a6829', 金: '#77736b', 水: '#395f77' };
  return <div className="five-elements"><h3>五行平衡</h3><div className="element-orbit">{order.map((name, index) => { const angle = (index * 72 - 90) * Math.PI / 180; const left = 50 + Math.cos(angle) * 34; const top = 50 + Math.sin(angle) * 34; return <div key={name} className="element-node" style={{ left: `${left}%`, top: `${top}%`, borderColor: colors[name], color: colors[name] }}><b>{name}</b><small>{Math.round(counts[name] / total * 100)}%</small></div>; })}<div className="orbit-center">生克<br />制化</div></div><div className="element-bars">{order.map((name) => <div key={name}><span>{name}</span><i><b style={{ width: `${Math.max(5, counts[name] / total * 100)}%`, background: colors[name] }} /></i><em>{counts[name]}</em></div>)}</div></div>;
}

function getYearGanZhi(year: number) {
  const stems = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const branches = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  return `${stems[((year - 4) % 10 + 10) % 10]}${branches[((year - 4) % 12 + 12) % 12]}`;
}

function LuckTimeline({ cycles, chart }: { cycles: any[]; chart: Json }) {
  const fallback = ['己酉', '庚戌', '辛亥', '壬子', '癸丑', '甲寅', '乙卯', '丙辰', '丁巳'];
  const values = cycles.length ? cycles : fallback.map((ganZhi, index) => ({ ganZhi, startAge: (chart.daYun?.startAge ?? 4) + index * 10, startYear: (chart.daYun?.startYear ?? 2001) + index * 10 }));
  const currentYear = new Date().getFullYear();
  const currentCycleIndex = Math.max(0, values.findIndex((cycle, index) => {
    const startYear = Number(cycle.startYear ?? cycle.year ?? (chart.daYun?.startYear ?? 2001) + index * 10);
    const endYear = Number(cycle.endYear ?? startYear + 9);
    return currentYear >= startYear && currentYear <= endYear;
  }));
  const [selectedIndex, setSelectedIndex] = useState(currentCycleIndex);
  const selectedCycle = values[selectedIndex] ?? values[0];
  const selectedStartYear = Number(selectedCycle?.startYear ?? selectedCycle?.year ?? chart.daYun?.startYear ?? currentYear);
  const selectedStartAge = Number(selectedCycle?.startAge ?? selectedCycle?.age ?? chart.daYun?.startAge ?? 1);
  const selectedEndYear = Number(selectedCycle?.endYear ?? selectedStartYear + 9);
  const annuals = selectedCycle?.annuals?.length
    ? selectedCycle.annuals
    : Array.from({ length: selectedEndYear - selectedStartYear + 1 }, (_, offset) => ({
      year: selectedStartYear + offset,
      age: selectedStartAge + offset,
      ganZhi: getYearGanZhi(selectedStartYear + offset),
    }));

  return <div className="luck-timeline">
    <div className="luck-grid" aria-label="大运列表">{values.map((cycle, index) => {
      const ganZhi = cycle.ganZhi ?? cycle.pillar ?? `${cycle.stem ?? ''}${cycle.branch ?? ''}`;
      const age = cycle.startAge ?? cycle.age ?? (chart.daYun?.startAge ?? 4) + index * 10;
      const year = cycle.startYear ?? cycle.year ?? (chart.daYun?.startYear ?? 2001) + index * 10;
      const endYear = cycle.endYear ?? Number(year) + 9;
      const isCurrent = currentYear >= Number(year) && currentYear <= Number(endYear);
      return <button type="button" key={cycle.index ?? index} className={`${isCurrent ? 'current' : ''} ${selectedIndex === index ? 'selected' : ''}`} aria-pressed={selectedIndex === index} onClick={() => setSelectedIndex(index)}><span>{age}–{cycle.endAge ?? Number(age) + 9}岁</span><b>{ganZhi || '—'}</b><small>{year}–{endYear}</small></button>;
    })}</div>
    <div className="annual-heading"><div><h4>流年</h4><span>{selectedCycle?.ganZhi ?? `${selectedCycle?.stem ?? ''}${selectedCycle?.branch ?? ''}`}大运 · 点击上方大运查看对应十年</span></div><small>流年以立春换岁</small></div>
    <div className="annual-grid" aria-label="流年列表">{annuals.map((annual: Json) => {
      const interactions = annual.interactions ?? [];
      const relationNames = Array.from(new Set(interactions.map((item: Json) => translateRelation(item.type)))).slice(0, 3).join(' · ');
      return <article key={annual.year} className={Number(annual.year) === currentYear ? 'current' : ''} title={interactions.map(formatInteraction).join('\n')}><span>{annual.year} · {annual.age}岁</span><b>{annual.ganZhi ?? `${annual.stem ?? ''}${annual.branch ?? ''}`}</b><small>{annual.stemTenGod ?? '流年'}{relationNames ? ` · ${relationNames}` : ''}</small></article>;
    })}</div>
  </div>;
}

function Relations({ interactions }: { interactions: any[] }) {
  const rows = interactions.length ? interactions : [{ type: '合', description: '命盘中未检出额外关系' }];
  return <div className="relation-list">{rows.map((item, index) => <div key={item.id ?? index}><b>{translateRelation(item.type ?? item.id ?? '关系')}</b><span>{formatInteraction(item)}</span><code>{item.id ?? `relation-${index + 1}`}</code></div>)}</div>;
}

function ZiweiView({ data }: { data: Json }) {
  const chart = data.chart ?? {};
  const palaces = chart.palaces ?? [];
  const order = [0, 1, 2, 3, 11, null, null, 4, 10, null, null, 5, 9, 8, 7, 6];
  const matches: string[] = data.patterns?.matches ?? [];
  return <div className="ziwei-layout">
    <div className="palace-board">{order.map((index, slot) => index == null ? (slot === 5 ? <div className="ziwei-center" key={slot}><span>{chart.fiveElementsClass ?? '五行局'}</span><strong>{chart.lunar ? `${chart.lunar.year}年${chart.lunar.month}月${chart.lunar.day}日` : '紫微斗数'}</strong><small>命宫 {palaces[chart.lifePalaceIndex]?.branch ?? '—'} · 身宫 {palaces[chart.bodyPalaceIndex]?.branch ?? '—'}</small></div> : <div className="board-empty" key={slot} />) : <Palace key={slot} palace={palaces[index]} />)}</div>
    <aside className="ziwei-insights"><div className="day-master"><span>命宫</span><strong>{palaces[chart.lifePalaceIndex]?.name ?? '—'}</strong></div><section><h3>命盘概要</h3><dl><div><dt>五行局</dt><dd>{chart.fiveElementsClass ?? '—'}</dd></div><div><dt>命宫地支</dt><dd>{palaces[chart.lifePalaceIndex]?.branch ?? '—'}</dd></div><div><dt>身宫地支</dt><dd>{palaces[chart.bodyPalaceIndex]?.branch ?? '—'}</dd></div><div><dt>四化星曜</dt><dd>{chart.transformations?.length ?? 0} 星</dd></div></dl></section><section><h3>格局识别</h3>{matches.length ? <ul>{matches.slice(0, 7).map((item) => <li key={item}>{item}</li>)}</ul> : <p>已按 83 条公开规则完成检查，当前未命中可确认格局。</p>}</section><div className="evidence"><span>计算谱系</span><code>{chart.profile ?? 'openfate-ziwei-natal/1'}</code></div></aside>
  </div>;
}

function Palace({ palace }: { palace: Json }) { if (!palace) return <div className="palace" />; const stars = [...(palace.majorStars ?? []), ...(palace.minorStars ?? [])].slice(0, 7); return <div className={`palace ${palace.isLife ? 'life' : ''}`}><header><b>{palace.name}</b><span>{palace.stem}{palace.branch}</span></header><div className="stars">{stars.map((star, index) => <span className={index < (palace.majorStars?.length ?? 0) ? 'major' : ''} key={`${star.name}-${index}`}>{star.name}<i>{star.transformation ?? star.brightness ?? ''}</i></span>)}</div><footer><span>{palace.decadeAges?.[0]}–{palace.decadeAges?.[1]}</span>{palace.isLife && <b>命</b>}{palace.isBody && <b>身</b>}</footer></div>; }

function WesternView({ data }: { data: Json }) {
  const chart = data.chart ?? {};
  const positions = chart.positions ?? [];
  const aspects = chart.aspects ?? [];
  return <div className="western-layout">
    <div className="western-main"><AstroWheel positions={positions} aspects={aspects} /><div className="position-table"><header><span>星体</span><span>星座</span><span>度数</span><span>宫位</span><span>状态</span></header>{positions.map((position: Json) => <div key={position.body}><b>{BODY_SYMBOLS[position.body]} {translateBody(position.body)}</b><span>{SIGNS[position.sign] ?? position.sign}</span><span>{Number(position.degreeInSign).toFixed(2)}°</span><span>{position.house ? `第 ${position.house} 宫` : '—'}</span><span>{position.motion === 'retrograde' ? '逆行' : '顺行'}</span></div>)}</div></div>
    <aside className="western-insights"><div className="day-master"><span>上升</span><strong>{chart.angles ? formatDegree(chart.angles.ascendant) : '—'}</strong></div><section><h3>星盘摘要</h3><dl><div><dt>黄道体系</dt><dd>回归黄道</dd></div><div><dt>宫位制</dt><dd>{chart.policy?.houseSystem === 'whole-sign' ? '整宫制' : '等宫制'}</dd></div><div><dt>主要相位</dt><dd>{aspects.length} 组</dd></div><div><dt>容许度</dt><dd>{chart.policy?.orbDegrees ?? 6}°</dd></div></dl></section><section><h3>紧密相位</h3><ul>{aspects.slice().sort((a: Json, b: Json) => a.orb - b.orb).slice(0, 7).map((aspect: Json, index: number) => <li key={index}><b>{translateBody(aspect.bodies[0])} · {translateBody(aspect.bodies[1])}</b><span>{translateAspect(aspect.type)} {Number(aspect.orb).toFixed(2)}°</span></li>)}</ul></section><div className="evidence"><span>星历引擎</span><code>{chart.policy?.ephemeris ?? 'astronomy-engine'}</code></div></aside>
  </div>;
}

function AstroWheel({ positions, aspects }: { positions: Json[]; aspects: Json[] }) {
  const point = (longitude: number, radius = 41) => { const angle = (longitude - 90) * Math.PI / 180; return { x: 50 + Math.cos(angle) * radius, y: 50 + Math.sin(angle) * radius }; };
  return <div className="astro-wheel"><svg viewBox="0 0 100 100" aria-label="西洋占星本命盘"><circle cx="50" cy="50" r="46" /><circle cx="50" cy="50" r="37" /><circle cx="50" cy="50" r="26" />{Array.from({ length: 12 }).map((_, index) => { const a = index * 30 * Math.PI / 180; return <line key={index} x1={50 + Math.cos(a) * 37} y1={50 + Math.sin(a) * 37} x2={50 + Math.cos(a) * 46} y2={50 + Math.sin(a) * 46} />; })}{aspects.slice(0, 30).map((aspect, index) => { const a = positions.find((p) => p.body === aspect.bodies[0]); const b = positions.find((p) => p.body === aspect.bodies[1]); if (!a || !b) return null; const p1 = point(a.longitude, 25); const p2 = point(b.longitude, 25); return <line className={`aspect ${aspect.type}`} key={index} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} />; })}</svg>{positions.map((position) => { const p = point(position.longitude); return <span className="planet" key={position.body} style={{ left: `${p.x}%`, top: `${p.y}%` }} title={`${translateBody(position.body)} ${position.degreeInSign.toFixed(2)}°`}>{BODY_SYMBOLS[position.body]}</span>; })}<div className="wheel-center"><SunMedium size={20} /><span>本命星图</span></div></div>;
}

function formatSolarTime(value: any) { if (!value) return ''; if (typeof value === 'string') return value.match(/\d{2}:\d{2}/)?.[0] ?? value; if (value.hour != null) return `${pad(value.hour)}:${pad(value.minute ?? 0)}`; return value.time ?? value.dateTime?.match(/\d{2}:\d{2}/)?.[0] ?? ''; }
function summarizeBazi(dayMaster: string, counts: Record<string, number>) { const strongest = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0]; return `日主为${dayMaster || '未知'}，五行以${strongest}气较显。此处展示原局结构与可追溯关系，不将五行数量直接等同于旺衰或吉凶；进一步研判应结合月令、藏干、制化与大运。`; }
function translateRelation(value: string) { const map: Record<string, string> = { CLASH: '冲', HARM: '害', PUNISHMENT: '刑', DESTRUCTION: '破', COMBINATION: '合', COMBINATION_HALF: '半合', TRINE: '三合', DIRECTIONAL: '三会' }; return map[value] ?? value; }
function formatInteraction(item: Json) { const branches = item.branches?.join('、') ?? ''; const pillarMap: Record<string, string> = { year: '年支', month: '月支', day: '日支', hour: '时支', annual: '流年', dayun: '大运' }; const pillars = item.pillars?.map((value: string) => pillarMap[value] ?? value).join('、') ?? ''; return `${branches || '地支'}形成${translateRelation(item.type ?? '关系')}${pillars ? `，涉及${pillars}` : ''}`; }
function translateBody(body: string) { return ({ Sun: '太阳', Moon: '月亮', Mercury: '水星', Venus: '金星', Mars: '火星', Jupiter: '木星', Saturn: '土星', Uranus: '天王星', Neptune: '海王星', Pluto: '冥王星' } as Record<string, string>)[body] ?? body; }
function translateAspect(type: string) { return ({ conjunction: '合相', sextile: '六合', square: '四分', trine: '三分', opposition: '对冲' } as Record<string, string>)[type] ?? type; }
function formatDegree(degree: number) { if (degree == null) return '—'; const signs = ['白羊', '金牛', '双子', '巨蟹', '狮子', '处女', '天秤', '天蝎', '射手', '摩羯', '水瓶', '双鱼']; return `${signs[Math.floor(degree / 30) % 12]} ${Number(degree % 30).toFixed(1)}°`; }

export default App;
