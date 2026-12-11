import { useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  CircleDot,
  Clock3,
  Download,
  LoaderCircle,
  MapPin,
  Pencil,
  Save,
} from 'lucide-react';
import { BaziReport } from './BaziReport';
import type { BaziReportData } from './BaziReport';
import { ZiweiReport, type ZiweiReportData } from './ZiweiReport';
import { WesternReport, type WesternReportData } from './WesternReport';

type Mode = 'bazi' | 'ziwei' | 'western';
type Json = Record<string, any>;

const NAV_ITEMS: { id: Mode; label: string }[] = [
  { id: 'bazi', label: '八字命理' },
  { id: 'ziwei', label: '紫微斗数' },
  { id: 'western', label: '西洋占星' },
];

const MODE_META = {
  bazi: { title: '八字命盘', action: '开始排盘' },
  ziwei: { title: '紫微命盘', action: '起紫微盘' },
  western: { title: '本命星盘', action: '绘制星盘' },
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

  function switchMode(nextMode: Mode) {
    if (nextMode === mode) return;
    requestId.current += 1;
    setMode(nextMode);
    setResult(null);
    setError('');
    setEditing(false);
    window.scrollTo(0, 0);
  }

  return (
    <div className="report-app">
      <header className="report-nav">
        <div className="brand">
          <img className="brand-mark" src="/godmind-logo.png" alt="" width="40" height="40" />
          <strong>易学天机</strong>
        </div>
        <nav aria-label="术数类型">
          {NAV_ITEMS.map(({ id, label }) => (
            <button type="button" key={id} className={`nav-item ${mode === id ? 'active' : ''}`}
              aria-current={mode === id ? 'page' : undefined} onClick={() => switchMode(id)}><b>{label}</b></button>
          ))}
        </nav>
        <div className="report-nav-actions">
          <button type="button" disabled={!result || loading || Boolean(error)} onClick={exportResult}><Download size={15} />导出</button>
          <button type="button" disabled={!result || loading || Boolean(error)} onClick={saveResult}><Save size={15} />保存</button>
        </div>
      </header>

      <main className="report-sheet">
        <header className="report-title">
          <h1>{MODE_META[mode].title}</h1>
          <button type="button" className="report-edit" aria-expanded={editing} aria-controls="report-input" onClick={() => setEditing(!editing)}>
            <Pencil size={15} />{editing ? '收起资料' : '修改资料'}
          </button>
        </header>
        <div id="report-input" hidden={!editing}>
          <InputPanel mode={mode} form={form} update={update} calculate={() => calculate()} loading={loading} />
        </div>
        {error ? <ErrorPanel message={error} retry={() => calculate()} /> : loading || !result ? <LoadingPanel /> :
          mode === 'bazi' ? <BaziReport data={result as BaziReportData} city={appliedForm.city} gender={appliedForm.gender} /> :
          mode === 'ziwei' ? <ZiweiReport data={result as ZiweiReportData} city={appliedForm.city} /> :
          <WesternReport data={result as WesternReportData} city={appliedForm.city} />}
        <footer className="report-footer"><span>易学天机 · GODMIND</span><span>传统文化研究与参考</span></footer>
      </main>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

function InputPanel({ mode, form, update, calculate, loading }: { mode: Mode; form: Json; update: (key: string, value: string | boolean) => void; calculate: () => void; loading: boolean }) {
  return <aside className="input-panel">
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

export default App;
