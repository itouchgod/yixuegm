import { useRef, useState } from 'react';
import type { Palace, Star, ZiweiChart } from '@openfate/ziwei-engine';
import { ChevronDown, X } from 'lucide-react';
import { ChartFacts, PatternNames, localChartTime, type ChartPatterns } from './ChartReportParts';

export type ZiweiReportData = { chart: ZiweiChart; patterns: ChartPatterns };

const PALACE_SLOTS = [
  ['巳', 1, 1], ['午', 1, 2], ['未', 1, 3], ['申', 1, 4],
  ['辰', 2, 1], ['酉', 2, 4], ['卯', 3, 1], ['戌', 3, 4],
  ['寅', 4, 1], ['丑', 4, 2], ['子', 4, 3], ['亥', 4, 4],
] as const;
const WRITING: Record<string, string> = {
  宮: '宫', 祿: '禄', 權: '权', 廟: '庙', 僕: '仆', 遷: '迁', 財: '财',
  陰: '阴', 陽: '阳', 機: '机', 門: '门', 貞: '贞', 貪: '贪', 鈴: '铃',
  鸞: '鸾', 輔: '辅', 馬: '马', 羅: '罗', 蓋: '盖',
  華: '华', 龍: '龙', 閣: '阁', 鳳: '凤', 壽: '寿', 貴: '贵', 殺: '杀',
  傷: '伤', 斷: '断', 誥: '诰', 廚: '厨', 臺: '台',
};

function label(text: string) {
  return Array.from(text, (character) => WRITING[character] ?? character).join('');
}

function palaceName(palace: Palace) {
  const name = label(palace.name);
  return name.endsWith('宫') ? name : `${name}宫`;
}

function ages(palace: Palace) {
  return `${palace.decadeAges[0]}–${palace.decadeAges[1]} 岁`;
}

export function ZiweiReport({ data, city }: { data: ZiweiReportData; city: string }) {
  const { chart, patterns } = data;
  const byBranch = new Map(chart.palaces.map((palace) => [palace.branch, palace]));
  const byIndex = new Map(chart.palaces.map((palace) => [palace.index, palace]));
  const life = byIndex.get(chart.lifePalaceIndex);
  const body = byIndex.get(chart.bodyPalaceIndex);
  const [selectedIndex, setSelectedIndex] = useState(chart.lifePalaceIndex);
  const selected = byIndex.get(selectedIndex) ?? life;
  const dialog = useRef<HTMLDialogElement>(null);
  const byAge = [...chart.palaces].sort((a, b) => a.decadeAges[0] - b.decadeAges[0]);
  const { year, month, day, isLeap } = chart.lunar;
  const lunar = `${year}年${isLeap ? '闰' : ''}${month}月${day}日 ${'子丑寅卯辰巳午未申酉戌亥'[chart.timing.hourIndex % 12]}时`;
  const associatedPalaces = selected
    ? [...selected.trines, selected.opposite].map((index) => byIndex.get(index)).filter((palace) => palace !== undefined)
    : [];

  function openPalace(palace: Palace) {
    setSelectedIndex(palace.index);
    dialog.current?.showModal();
  }

  return <>
    <ChartFacts entries={[
      ['公历', `${localChartTime(chart.input.datetime)} · ${chart.input.gender === 'male' ? '男命' : '女命'}`],
      ['出生地', city.trim() || '未填写'],
      ['农历', lunar],
      [chart.timing.clock === 'apparent-solar' ? '真太阳时' : '民用时', localChartTime(chart.timing.clockDateTime)],
    ]} />

    <section aria-labelledby="ziwei-palaces-title">
      <h2 className="report-section-title" id="ziwei-palaces-title">十二宫垣</h2>
      <div className="ziwei-board" aria-label="紫微斗数十二宫围盘">
        {PALACE_SLOTS.map(([branch, row, column]) => {
          const palace = byBranch.get(branch);
          return palace && <button type="button" key={branch} className="ziwei-palace"
            aria-label={`查看${palaceName(palace)} ${palace.stem}${palace.branch}`}
            aria-haspopup="dialog" aria-pressed={palace.index === selectedIndex}
            style={{ gridRow: row, gridColumn: column }} onClick={() => openPalace(palace)}>
            <span className="ziwei-palace-header">
              <strong>{palaceName(palace)}</strong>
              <span className="ziwei-palace-gan">{palace.stem}{palace.branch}</span>
            </span>
            <span className="ziwei-card-stars">
              {palace.majorStars.length > 0
                ? <StarNames stars={palace.majorStars} kind="major" />
                : <span className="ziwei-star-empty">无主星</span>}
              <StarNames stars={palace.minorStars} kind="minor" />
              <StarNames stars={palace.auxiliaryStars} kind="auxiliary" />
            </span>
            <span className="ziwei-palace-footer">
              <span>{ages(palace)}</span>
              {palace.isBody && <b>身</b>}
            </span>
          </button>;
        })}
        <div className="ziwei-board-center">
          <p>紫微斗数</p>
          <strong>{chart.fiveElementsClass}</strong>
          <dl>
            <div><dt>命宫</dt><dd>{life?.stem}{life?.branch}</dd></div>
            <div><dt>身宫</dt><dd>{body ? `${palaceName(body)} · ${body.branch}` : '—'}</dd></div>
            <div><dt>四化</dt><dd>{chart.transformations.length} 星</dd></div>
          </dl>
        </div>
      </div>

      {selected && <div className="ziwei-palace-summary">
        <div aria-live="polite">
          <strong>{palaceName(selected)} · {selected.stem}{selected.branch}</strong>
          <span>主星 {selected.majorStars.map((star) => label(star.name)).join('、') || '无主星'}</span>
          <span>大限 {ages(selected)}</span>
        </div>
        <button className="report-edit" type="button" aria-haspopup="dialog" onClick={() => openPalace(selected)}>查看宫位</button>
      </div>}
    </section>

    <section aria-labelledby="ziwei-decades-title">
      <h2 className="report-section-title" id="ziwei-decades-title">大限</h2>
      <div className="ziwei-decades" role="group" aria-label="按年龄选择大限">
        {byAge.map((palace) => (
          <button type="button" key={palace.index} aria-pressed={palace.index === selectedIndex}
            onClick={() => setSelectedIndex(palace.index)}>
            <span>{ages(palace)}</span><b>{label(palace.name)}</b>
          </button>
        ))}
      </div>
    </section>

    <details className="report-disclosure">
      <summary><strong>四化与格局</strong><span>{chart.transformations.length} 项四化 · {patterns.matches.length} 项格局</span><ChevronDown size={16} /></summary>
      <div className="chart-disclosure-body">
        <dl className="chart-detail-grid">
          {chart.transformations.map(({ type, star, palaceIndex }) => {
            const palace = byIndex.get(palaceIndex);
            return <div key={type}><dt>化{label(type)}</dt><dd>{label(star)}{palace && ` · ${palaceName(palace)}`}</dd></div>;
          })}
        </dl>
        <PatternNames patterns={patterns} />
        <small>计算谱系 {chart.profile}</small>
      </div>
    </details>

    <dialog className="annual-dialog ziwei-dialog" ref={dialog} aria-labelledby="ziwei-dialog-title">
      {selected && <>
        <header>
          <h3 id="ziwei-dialog-title">{palaceName(selected)} · {selected.stem}{selected.branch}</h3>
          <form method="dialog"><button type="submit" aria-label="关闭宫位详情"><X size={20} /></button></form>
        </header>
        <p>大限 {ages(selected)}{selected.isBody ? ' · 身宫所在' : ''}</p>
        <dl className="ziwei-dialog-list">
          <div><dt>主星</dt><dd>{selected.majorStars.length ? <StarNames stars={selected.majorStars} kind="major" /> : '无主星'}</dd></div>
          <div><dt>辅星</dt><dd>{selected.minorStars.length ? <StarNames stars={selected.minorStars} kind="minor" /> : '—'}</dd></div>
          <div><dt>杂曜</dt><dd>{selected.auxiliaryStars.length ? <StarNames stars={selected.auxiliaryStars} kind="auxiliary" /> : '—'}</dd></div>
          <div><dt>三方四正</dt><dd>{associatedPalaces.map(palaceName).join(' · ') || '—'}</dd></div>
        </dl>
      </>}
    </dialog>
  </>;
}

function StarNames({ stars, kind }: { stars: Star[]; kind: 'major' | 'minor' | 'auxiliary' }) {
  if (!stars.length) return null;
  return <span className={`ziwei-stars ziwei-stars--${kind}`}>
    {stars.map((star) => (
      <span key={star.name} className="ziwei-star">
        {label(star.name)}
        {star.brightness && <small>{label(star.brightness)}</small>}
        {star.transformation && <em className={`ziwei-transform ziwei-transform--${label(star.transformation)}`}>化{label(star.transformation)}</em>}
      </span>
    ))}
  </span>;
}
