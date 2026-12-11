import { useEffect, useRef, useState } from 'react';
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
  Pencil,
  RefreshCw,
  Save,
  Sparkles,
  SunMedium,
} from 'lucide-react';
import { BaziReport } from './BaziReport';
import type { BaziReportData } from './BaziReport';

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
  const [appliedForm, setAppliedForm] = useState(form);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const requestId = useRef(0);

  const update = (key: string, value: string | boolean) => setForm((current) => ({ ...current, [key]: value }));

  const calculate = async (nextMode = mode) => {
    const id = ++requestId.current;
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
      if (id !== requestId.current) return;
      setResult(data);
      setAppliedForm(form);
      setEditing(false);
    } catch (reason) {
      if (id === requestId.current) setError(reason instanceof Error ? reason.message : '计算失败');
    } finally {
      if (id === requestId.current) setLoading(false);
    }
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
    anchor.download = `易学天机-${mode}-${appliedForm.date}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    notify('命盘数据已导出');
  };

  const saveResult = () => {
    if (!result) return;
    localStorage.setItem('yixue-tianji:last-chart', JSON.stringify({ mode, form: appliedForm, result, savedAt: new Date().toISOString() }));
    notify('命盘已保存到本机');
  };

  const modeIsBazi = mode === 'bazi';
  function switchMode(nextMode: Mode) {
    if (nextMode === mode) return;
    requestId.current += 1;
    setMode(nextMode);
    setResult(null);
    setError('');
    setEditing(false);
  }

  return (
    <div className={`app-shell${modeIsBazi ? ' report-app' : ''}`}>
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
            return <button key={item.id} className={`nav-item ${mode === item.id ? 'active' : ''}`} aria-current={mode === item.id ? 'page' : undefined} onClick={() => switchMode(item.id)}>
              <Icon size={21} strokeWidth={1.5} /><span><b>{item.label}</b><small>{item.subtitle}</small></span>
            </button>;
          })}
        </nav>
        {modeIsBazi && <div className="report-nav-actions">
          <button type="button" disabled={!result || loading || Boolean(error)} onClick={exportResult}><Download size={15} />导出</button>
          <button type="button" disabled={!result || loading || Boolean(error)} onClick={saveResult}><Save size={15} />保存</button>
        </div>}
        <div className="nav-note"><Compass size={17} /><span>确定性排盘<br /><em>命盘保存在当前浏览器</em></span></div>
      </aside>

      {modeIsBazi ? <main className="report-sheet">
        <header className="report-title">
          <h1>八字命盘</h1>
          <button type="button" className="report-edit" aria-expanded={editing} aria-controls="report-input" onClick={() => setEditing(!editing)}>
            <Pencil size={15} />{editing ? '收起资料' : '修改资料'}
          </button>
        </header>
        <div id="report-input" hidden={!editing}>
          <InputPanel mode={mode} form={form} update={update} calculate={() => calculate()} loading={loading} />
        </div>
        {error ? <ErrorPanel message={error} retry={() => calculate()} /> : loading || !result ? <LoadingPanel /> : (
          <BaziReport data={result as BaziReportData} city={appliedForm.city} gender={appliedForm.gender} />
        )}
      </main> : (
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
              <div className="stage-tools">
                <span className="solar-receipt"><SunMedium size={15} />{form.trueSolar ? '已校正真太阳时' : '使用民用时'}</span>
              </div>
            </div>
            {error ? <ErrorPanel message={error} retry={() => calculate()} /> : loading || !result ? <LoadingPanel /> : (
              mode === 'ziwei' ? <ZiweiView data={result} /> : <WesternView data={result} />
            )}
          </section>
        </div>
      </main>)}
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

function translateBody(body: string) { return ({ Sun: '太阳', Moon: '月亮', Mercury: '水星', Venus: '金星', Mars: '火星', Jupiter: '木星', Saturn: '土星', Uranus: '天王星', Neptune: '海王星', Pluto: '冥王星' } as Record<string, string>)[body] ?? body; }
function translateAspect(type: string) { return ({ conjunction: '合相', sextile: '六合', square: '四分', trine: '三分', opposition: '对冲' } as Record<string, string>)[type] ?? type; }
function formatDegree(degree: number) { if (degree == null) return '—'; const signs = ['白羊', '金牛', '双子', '巨蟹', '狮子', '处女', '天秤', '天蝎', '射手', '摩羯', '水瓶', '双鱼']; return `${signs[Math.floor(degree / 30) % 12]} ${Number(degree % 30).toFixed(1)}°`; }

export default App;
