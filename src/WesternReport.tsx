import { useState } from 'react';
import type { Aspect, Body, Position, WesternChart } from 'chart-engine-western';
import { ChevronDown } from 'lucide-react';
import { ChartFacts, PatternNames, localChartTime, type ChartPatterns } from './ChartReportParts';

type ReportChart = Omit<WesternChart, 'profile'>;
export type WesternReportData = { chart: ReportChart; patterns: ChartPatterns };

const BODIES: Record<Body, { symbol: string; label: string }> = {
  Sun: { symbol: '☉', label: '太阳' }, Moon: { symbol: '☽', label: '月亮' },
  Mercury: { symbol: '☿', label: '水星' }, Venus: { symbol: '♀', label: '金星' },
  Mars: { symbol: '♂', label: '火星' }, Jupiter: { symbol: '♃', label: '木星' },
  Saturn: { symbol: '♄', label: '土星' }, Uranus: { symbol: '♅', label: '天王星' },
  Neptune: { symbol: '♆', label: '海王星' }, Pluto: { symbol: '♇', label: '冥王星' },
};

const ZODIAC = [
  ['Aries', '白羊', '♈'], ['Taurus', '金牛', '♉'], ['Gemini', '双子', '♊'],
  ['Cancer', '巨蟹', '♋'], ['Leo', '狮子', '♌'], ['Virgo', '处女', '♍'],
  ['Libra', '天秤', '♎'], ['Scorpio', '天蝎', '♏'], ['Sagittarius', '射手', '♐'],
  ['Capricorn', '摩羯', '♑'], ['Aquarius', '水瓶', '♒'], ['Pisces', '双鱼', '♓'],
] as const;
const SIGN_NAMES = new Map<string, string>(ZODIAC.map(([id, name]) => [id, `${name}座`]));
const ASPECTS: Record<Aspect['type'], { symbol: string; label: string }> = {
  conjunction: { symbol: '☌', label: '合相' }, sextile: { symbol: '✶', label: '六合' },
  square: { symbol: '□', label: '四分' }, trine: { symbol: '△', label: '三分' },
  opposition: { symbol: '☍', label: '对冲' },
};
const MOTIONS = { direct: '顺行', retrograde: '逆行', stationary: '停滞' };

function degreeInSign(angle: number) {
  const minutes = Math.floor(angle * 60);
  return `${Math.floor(minutes / 60)}°${String(minutes % 60).padStart(2, '0')}′`;
}

function angleLabel(angle?: number) {
  if (angle === undefined) return '—';
  return `${ZODIAC[Math.floor(angle / 30)][1]}座 ${degreeInSign(angle % 30)}`;
}

function positionLabel(position?: Position) {
  return position ? `${SIGN_NAMES.get(position.sign) ?? position.sign} ${degreeInSign(position.degreeInSign)}` : '—';
}

function coordinate(value: number | undefined, positive: string, negative: string) {
  return value === undefined ? '—' : `${value >= 0 ? positive : negative} ${Math.abs(value).toFixed(4)}°`;
}

export function WesternReport({ data, city }: { data: WesternReportData; city: string }) {
  const { chart, patterns } = data;
  const [selectedBody, setSelectedBody] = useState<Body | null>(null);
  const [filterAspects, setFilterAspects] = useState(false);
  const aspects = [...chart.aspects].sort((a, b) => a.orb - b.orb);
  const houseSystem = chart.policy.houseSystem === 'whole-sign' ? '整宫制' : chart.policy.houseSystem === 'equal' ? '等宫制' : '未排宫位';
  const visibleAspects = selectedBody && filterAspects ? aspects.filter(({ bodies }) => bodies.includes(selectedBody)) : aspects;
  const sun = chart.positions.find(({ body }) => body === 'Sun');
  const moon = chart.positions.find(({ body }) => body === 'Moon');
  const selection = chart.positions.find(({ body }) => body === selectedBody);

  return <>
    <ChartFacts entries={[
      ['公历', localChartTime(chart.input.datetime)],
      ['出生地', city.trim() || '未填写'],
      ['地理坐标', `${coordinate(chart.input.longitude, '东经', '西经')} · ${coordinate(chart.input.latitude, '北纬', '南纬')}`],
      ['宫位制', houseSystem],
    ]} />

    <section aria-labelledby="western-wheel-title">
      <h2 className="report-section-title" id="western-wheel-title">星盘</h2>
      <div className="western-wheel-layout">
        <AstroWheel chart={chart} selectedBody={selectedBody} />
        <div className="western-summary report-table-frame">
          <h3>星盘概要</h3>
          <dl>
            <div><dt>上升</dt><dd>{angleLabel(chart.angles?.ascendant)}</dd></div>
            <div><dt>太阳</dt><dd>{positionLabel(sun)}</dd></div>
            <div><dt>月亮</dt><dd>{positionLabel(moon)}</dd></div>
            <div><dt>中天</dt><dd>{angleLabel(chart.angles?.midheaven)}</dd></div>
          </dl>
          {selection && <p aria-live="polite">{BODIES[selection.body].label} · {positionLabel(selection)}</p>}
        </div>
      </div>
    </section>

    <section aria-labelledby="western-positions-title">
      <h2 className="report-section-title" id="western-positions-title">行星位置</h2>
      <div className="report-table-frame"><table className="western-table">
        <thead><tr><th scope="col">星体</th><th scope="col">星座</th><th scope="col">度数</th><th scope="col">宫位</th><th scope="col">状态</th></tr></thead>
        <tbody>{chart.positions.map((position) => (
          <tr key={position.body} data-active={position.body === selectedBody}>
            <th scope="row"><button className="western-body" type="button" aria-pressed={position.body === selectedBody}
              onClick={() => setSelectedBody(position.body === selectedBody ? null : position.body)}>
              <span aria-hidden="true">{BODIES[position.body].symbol}</span> {BODIES[position.body].label}
            </button></th>
            <td>{SIGN_NAMES.get(position.sign) ?? position.sign}</td>
            <td>{degreeInSign(position.degreeInSign)}</td>
            <td>{position.house === null ? '—' : `${position.house} 宫`}</td>
            <td>{MOTIONS[position.motion]}</td>
          </tr>
        ))}</tbody>
      </table></div>
    </section>

    <section aria-labelledby="western-aspects-title">
      <div className="western-aspects-heading">
        <h2 className="report-section-title" id="western-aspects-title">主要相位</h2>
        {selectedBody && <label><input type="checkbox" checked={filterAspects} onChange={(event) => setFilterAspects(event.target.checked)} />
          只看{BODIES[selectedBody].label}</label>}
      </div>
      {visibleAspects.length > 0 ? <div className="report-table-frame"><table className="western-table western-aspect-table">
        <colgroup><col /><col className="western-aspect-bodies" /><col /><col /></colgroup>
        <thead><tr><th scope="col">相位</th><th scope="col">涉及星体</th><th scope="col">实际夹角</th><th scope="col">偏差</th></tr></thead>
        <tbody>{visibleAspects.map((aspect) => (
          <tr key={`${aspect.bodies.join('-')}-${aspect.type}`} data-active={selectedBody !== null && aspect.bodies.includes(selectedBody)}>
            <td><span className={`western-aspect-symbol western-aspect-${aspect.type}`} aria-hidden="true">{ASPECTS[aspect.type].symbol}</span> {ASPECTS[aspect.type].label}</td>
            <td>{aspect.bodies.map((body) => BODIES[body].label).join(' · ')}</td>
            <td>{aspect.separation.toFixed(2)}°</td>
            <td>{aspect.orb.toFixed(2)}°</td>
          </tr>
        ))}</tbody>
      </table></div> : <p className="report-empty">在设定的容许度内未检出主要相位。</p>}
    </section>

    <details className="report-disclosure">
      <summary><strong>参数与格局</strong><span>回归黄道 · 容许度 {chart.policy.orbDegrees}°</span><ChevronDown size={16} /></summary>
      <div className="chart-disclosure-body">
        <PatternNames patterns={patterns} />
        <small>星历引擎 {chart.policy.ephemeris}</small>
      </div>
    </details>
  </>;
}

function AstroWheel({ chart, selectedBody }: { chart: ReportChart; selectedBody: Body | null }) {
  const ascendant = chart.angles?.ascendant ?? 0;
  const point = (longitude: number, radius: number) => {
    const angle = (180 - (longitude - ascendant)) * Math.PI / 180;
    return { x: 50 + Math.cos(angle) * radius, y: 50 + Math.sin(angle) * radius };
  };
  const positions = new Map(chart.positions.map((position) => [position.body, position]));
  const markers: { position: Position; x: number; y: number }[] = [];
  for (const position of chart.positions) {
    const candidates = [32, 27.5, 36, 22, 17].map((radius) => point(position.longitude, radius));
    const marker = candidates.find(({ x, y }) => markers.every((other) => Math.hypot(x - other.x, y - other.y) >= 4))
      ?? candidates[0];
    markers.push({ position, ...marker });
  }
  const midheaven = chart.angles?.midheaven;
  const mcLine = midheaven === undefined ? undefined : {
    from: point(midheaven, 20), to: point(midheaven, 39), tag: point(midheaven, 37),
  };

  return <svg className="western-wheel" viewBox="0 0 100 100" role="img" aria-label="西洋占星本命盘">
    {[48, 39, 20].map((radius) => <circle key={radius} cx="50" cy="50" r={radius} className="wheel-ring" />)}
    {Array.from({ length: 72 }, (_, i) => {
      const outer = point(i * 5, i % 6 === 0 ? 48 : 40.4);
      const inner = point(i * 5, 39);
      return <line className="wheel-tick" key={i} x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} />;
    })}
    {ZODIAC.map(([id, , symbol], i) => {
      const { x, y } = point(i * 30 + 15, 44);
      return <text key={id} className="wheel-sign" x={x} y={y}>{symbol}</text>;
    })}
    {chart.houses.map((house, index) => {
      const outer = point(house.longitude, 39);
      const inner = point(house.longitude, 20);
      const next = chart.houses[(index + 1) % chart.houses.length].longitude;
      const number = point(house.longitude + ((next - house.longitude + 360) % 360) / 2, 22.5);
      return <g key={house.house}>
        <line className="wheel-tick" x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} />
        <text className="wheel-house" x={number.x} y={number.y}>{house.house}</text>
      </g>;
    })}
    {chart.aspects.map(({ type, bodies }) => {
      const a = positions.get(bodies[0]);
      const b = positions.get(bodies[1]);
      if (!a || !b) return null;
      const start = point(a.longitude, 20);
      const end = point(b.longitude, 20);
      return <line key={`${bodies.join('-')}-${type}`} className={`wheel-aspect western-aspect-${type}`}
        data-muted={Boolean(selectedBody && !bodies.includes(selectedBody))}
        x1={start.x} y1={start.y} x2={end.x} y2={end.y} />;
    })}
    {markers.map(({ position, x, y }) => {
      const { body } = position;
      const edge = point(position.longitude, 38);
      return <g key={body} className="wheel-body" data-active={body === selectedBody}>
        <title>{BODIES[body].label} {positionLabel(position)}</title>
        <line x1={x} y1={y} x2={edge.x} y2={edge.y} />
        <circle cx={x} cy={y} r={1.95} />
        <text x={x} y={y}>{BODIES[body].symbol}</text>
      </g>;
    })}
    {chart.angles && <>
      <line className="wheel-axis" x1="11" y1="50" x2="30" y2="50" />
      <text className="wheel-axis-label" x="7" y="50">ASC</text>
      {mcLine && <>
        <line className="wheel-axis" x1={mcLine.from.x} y1={mcLine.from.y} x2={mcLine.to.x} y2={mcLine.to.y} />
        <text className="wheel-axis-label" x={mcLine.tag.x} y={mcLine.tag.y}>MC</text>
      </>}
    </>}
  </svg>;
}
