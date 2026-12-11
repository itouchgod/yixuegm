import { useRef, useState } from 'react';
import { Download, Pencil, Save } from 'lucide-react';
import { BaziReport, type BaziReportData } from './BaziReport';
import { BirthEntry, chartInput, emptyBirthDetails, inputDate, type BirthDetails, type Mode } from './BirthEntry';
import { ZiweiReport, type ZiweiReportData } from './ZiweiReport';
import { WesternReport, type WesternReportData } from './WesternReport';

type ChartData = BaziReportData | ZiweiReportData | WesternReportData;
type SavedChart = { data: ChartData; form: BirthDetails };

const NAV_ITEMS: { id: Mode; label: string }[] = [
  { id: 'bazi', label: '八字命理' },
  { id: 'ziwei', label: '紫微斗数' },
  { id: 'western', label: '西洋占星' },
];

const MODE_META = {
  bazi: { title: '八字命盘', entryTitle: '八字排盘', action: '开始排盘' },
  ziwei: { title: '紫微命盘', entryTitle: '紫微排盘', action: '起紫微盘' },
  western: { title: '本命星盘', entryTitle: '西洋占星排盘', action: '绘制星盘' },
};

function App() {
  const [mode, setMode] = useState<Mode>('bazi');
  const [form, setForm] = useState(emptyBirthDetails);
  const [result, setResult] = useState<SavedChart | null>(null);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const requestId = useRef(0);
  const reportHeading = useRef<HTMLHeadingElement>(null);
  const showingForm = !result || editing;

  function update(patch: Partial<BirthDetails>) {
    setForm((current) => ({ ...current, ...patch }));
    setError('');
  }

  async function calculate() {
    const id = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const payload = chartInput(mode, form);
      const response = await fetch(`/api/${mode}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || '计算失败');
      if (id !== requestId.current) return;
      setResult({ data, form: { ...form, name: form.name.trim(), city: form.city.trim() } });
      setEditing(false);
      window.scrollTo(0, 0);
      requestAnimationFrame(() => {
        if (id === requestId.current) reportHeading.current?.focus();
      });
    } catch (reason) {
      if (id === requestId.current) setError(reason instanceof Error ? reason.message : '排盘失败，请重试。');
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(''), 2200);
  }

  function exportResult() {
    if (!result) return;
    const { data, form: applied } = result;
    const exportedData = applied.name ? { ...data, subject: { name: applied.name } } : data;
    const blob = new Blob([JSON.stringify(exportedData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `易学天机-${mode}-${inputDate(mode, applied)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    notify('命盘数据已导出');
  }

  function saveResult() {
    if (!result) return;
    localStorage.setItem('yixue-tianji:last-chart', JSON.stringify({
      mode, form: result.form, result: result.data, savedAt: new Date().toISOString(),
    }));
    notify('命盘已保存到本机');
  }

  function switchMode(nextMode: Mode) {
    if (nextMode === mode) return;
    requestId.current += 1;
    setMode(nextMode);
    setResult(null);
    setLoading(false);
    setError('');
    setEditing(false);
    window.scrollTo(0, 0);
  }

  function toggleEditing() {
    setEditing(!editing);
    setError('');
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
        {!showingForm && <div className="report-nav-actions">
          <button type="button" onClick={exportResult}><Download size={15} />导出</button>
          <button type="button" onClick={saveResult}><Save size={15} />保存</button>
        </div>}
      </header>

      <main className={`report-sheet${showingForm ? ' report-sheet--entry' : ''}`}>
        <header className="report-title">
          <div className="report-title-text">
            <h1 ref={reportHeading} tabIndex={-1}>{showingForm ? MODE_META[mode].entryTitle : MODE_META[mode].title}</h1>
            {!showingForm && result?.form.name && <p className="report-subject">姓名　{result.form.name}</p>}
          </div>
          {result && <button type="button" className="report-edit" disabled={loading} onClick={toggleEditing}>
            {!editing && <Pencil size={15} />}{editing ? '返回命盘' : '修改资料'}
          </button>}
        </header>
        {showingForm || !result ? <>
          <p className="birth-intro">填写出生资料后生成命盘。</p>
          <BirthEntry mode={mode} details={form} update={update} submit={calculate} action={MODE_META[mode].action}
            loading={loading} error={error} />
        </> : mode === 'bazi' ? <BaziReport data={result.data as BaziReportData} city={result.form.city} gender={result.form.gender} /> :
          mode === 'ziwei' ? <ZiweiReport data={result.data as ZiweiReportData} city={result.form.city} /> :
          <WesternReport data={result.data as WesternReportData} city={result.form.city} />}
        <footer className="report-footer"><span>易学天机 · GODMIND</span><span>传统文化研究与参考</span></footer>
      </main>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

export default App;
