import { useRef, useState } from 'react';
import type { BaziChart, BranchInteraction, CalendarDateTime, DaYunCycle, Pillar } from '@openfate/bazi-engine';
import { ChevronDown, X } from 'lucide-react';

type AnnualLuck = {
  year: number;
  age: number;
  ganZhi: string;
  stemTenGod?: string;
  interactions?: BranchInteraction[];
};

type ReportCycle = DaYunCycle & { annuals?: AnnualLuck[] };

export type BaziReportData = {
  chart: BaziChart & { daYun: { cycles: ReportCycle[] } };
  reading?: { ruleId?: string };
};

const STEMS = '甲乙丙丁戊己庚辛壬癸';
const BRANCHES = '子丑寅卯辰巳午未申酉戌亥';
const ELEMENTS = [
  { name: '木', glyphs: '甲乙寅卯', color: '#177752' },
  { name: '火', glyphs: '丙丁巳午', color: '#b63721' },
  { name: '土', glyphs: '戊己辰戌丑未', color: '#976015' },
  { name: '金', glyphs: '庚辛申酉', color: '#393d91' },
  { name: '水', glyphs: '壬癸亥子', color: '#2d536c' },
];

const PILLAR_NAMES = { year: '年支', month: '月支', day: '日支', hour: '时支', dayun: '大运', annual: '流年' };
const RELATION_NAMES: Record<BranchInteraction['type'], string> = {
  CLASH: '冲', HARM: '害', PUNISHMENT: '刑', DESTRUCTION: '破',
  COMBINATION_2: '六合', COMBINATION_HALF: '半合', TRINE: '三合', DIRECTIONAL: '三会',
};

function elementFor(glyph: string) {
  return ELEMENTS.find(({ glyphs }) => glyph && glyphs.includes(glyph));
}

function yearGanZhi(year: number) {
  const index = year - 4;
  return STEMS[((index % 10) + 10) % 10] + BRANCHES[((index % 12) + 12) % 12];
}

function GanZhi({ value, colored = true }: { value: string; colored?: boolean }) {
  if (!colored) return <span className="ganzhi">{value}</span>;
  return <span className="ganzhi" aria-label={value}>{[...value].map((glyph, index) => (
    <span key={index} aria-hidden="true" style={{ color: elementFor(glyph)?.color }}>{glyph}</span>
  ))}</span>;
}

function formatSolar({ year, month, day, hour, minute }: CalendarDateTime) {
  const date = `${year}年${month}月${day}日`;
  return hour === null ? date : `${date} ${String(hour).padStart(2, '0')}:${String(minute ?? 0).padStart(2, '0')}`;
}

export function BaziReport({ data, city, gender }: { data: BaziReportData; city: string; gender: string }) {
  const { chart, reading } = data;
  const { civilSolar, lunar, zodiac } = chart.calendar;
  const { year, month, day, hour } = chart.pillars;
  const pillars = [year, month, day, hour];
  const lunarDate = `${yearGanZhi(lunar.year)}年 · 生肖${zodiac} · ${lunar.isLeapMonth ? '闰' : ''}${lunar.month}月${lunar.day}日${hour ? ` ${hour.branch}时` : ''}`;

  return <>
    <dl className="report-meta" aria-label="命主资料">
      <div><dt>公历</dt><dd>{formatSolar(civilSolar)} · {gender === 'male' ? '男命' : '女命'}</dd></div>
      <div><dt>出生地</dt><dd>{city.trim() || '未填写'}</dd></div>
      <div><dt>农历</dt><dd>{lunarDate}</dd></div>
      <div><dt>真太阳时</dt><dd>{chart.solarTimeInfo?.trueSolarDateTime ?? (hour ? '未启用' : '时辰未知')}</dd></div>
    </dl>

    <section aria-labelledby="report-pillars-title">
      <h2 className="report-section-title" id="report-pillars-title">四柱原局</h2>
      <PillarTable pillars={pillars} />
      <details className="report-disclosure">
        <summary><strong>地支关系</strong><span>{chart.interactions.length} 条原局关系</span><ChevronDown size={16} /></summary>
        <Relations items={chart.interactions} />
      </details>
    </section>

    <section className="report-luck" id="bazi-luck" aria-labelledby="report-luck-title">
      <h2 className="report-section-title" id="report-luck-title">大运流年</h2>
      {chart.daYun.cycles.length > 0 ? <>
        <p className="luck-start">
          <span><b>起运</b> {chart.daYun.timing?.status === 'UNAVAILABLE'
            ? `约 ${chart.daYun.startAge} 岁 · ${hour ? '起运时刻无法精算' : '时辰未知'}`
            : `${chart.daYun.startAge} 岁${chart.daYun.startDate ? ` · ${chart.daYun.startDate}` : ''}`}</span>
          <span><b>大运</b> 每十年一运 · {chart.daYun.isForward ? '顺行' : '逆行'}</span>
          <span>流年以立春换岁</span>
        </p>
        <LuckMatrix cycles={chart.daYun.cycles} />
      </> : <p className="report-empty">暂无大运，请核对出生时间与时区后重新排盘。</p>}
    </section>

    <ReportRules chart={chart} pillars={pillars} ruleId={reading?.ruleId} />
  </>;
}

function PillarTable({ pillars }: { pillars: (Pillar | null)[] }) {
  const columns = ['年柱', '月柱', '日柱', '时柱'];
  const rows: { label: string; kind?: string; value: (pillar: Pillar, index: number) => React.ReactNode }[] = [
    { label: '纳音', value: (pillar) => pillar.naYin },
    { label: '十神', value: (pillar, index) => index === 2 ? '日主' : pillar.stemTenGod },
    { label: '天干', kind: 'pillar-glyph', value: (pillar) => <GanZhi value={pillar.stem} /> },
    { label: '地支', kind: 'pillar-glyph', value: (pillar) => <GanZhi value={pillar.branch} /> },
    { label: '藏干', value: (pillar) => <ul className="pillar-hidden">
      {pillar.hiddenStems.map(({ stem, tenGod }) => <li key={stem}><GanZhi value={stem} /> <span>{tenGod}</span></li>)}
    </ul> },
    { label: '长生', value: (pillar) => pillar.growthStage },
    { label: '空亡', value: (pillar) => pillar.voidBranches.join('') },
    { label: '五行', value: (pillar) => [elementFor(pillar.stem)?.name, elementFor(pillar.branch)?.name].join(' · ') },
  ];
  return <div className="report-table-frame"><table className="report-pillars" aria-label="四柱原局">
    <colgroup><col className="pillar-label-col" /><col /><col /><col className="day-pillar-col" /><col /></colgroup>
    <thead><tr><th scope="col">项目</th>{columns.map((name) => <th scope="col" key={name}>{name}</th>)}</tr></thead>
    <tbody>{rows.map(({ label, kind, value }) => (
      <tr key={label} className={kind}>
        <th scope="row">{label}</th>
        {pillars.map((pillar, index) => <td key={columns[index]}>{pillar ? value(pillar, index) : '—'}</td>)}
      </tr>
    ))}</tbody>
  </table></div>;
}

function getAnnuals(cycle: ReportCycle): AnnualLuck[] {
  return cycle.annuals ?? Array.from({ length: cycle.endYear - cycle.startYear + 1 }, (_, offset) => ({
    year: cycle.startYear + offset,
    age: cycle.startAge + offset,
    ganZhi: yearGanZhi(cycle.startYear + offset),
  }));
}

function LuckMatrix({ cycles }: { cycles: ReportCycle[] }) {
  const currentYear = new Date().getFullYear();
  const currentCycle = cycles.find(({ startYear, endYear }) => currentYear >= startYear && currentYear <= endYear);
  const [selection, setSelection] = useState(() => ({
    index: (currentCycle ?? cycles[0]).index,
    year: currentCycle ? currentYear : cycles[0].startYear,
  }));
  const dialog = useRef<HTMLDialogElement>(null);
  const selectedCycle = cycles.find(({ index }) => index === selection.index) ?? cycles[0];
  const selectedAnnuals = getAnnuals(selectedCycle);
  const selectedAnnual = selectedAnnuals.find(({ year }) => year === selection.year) ?? selectedAnnuals[0];
  const relations = selectedAnnual?.interactions?.filter(({ pillars }) => pillars.includes('annual') || pillars.includes('dayun'));
  const groups = Array.from({ length: Math.ceil(cycles.length / 3) }, (_, group) => cycles.slice(group * 3, group * 3 + 3));

  function selectYear(cycle: ReportCycle, year: number) {
    setSelection({ index: cycle.index, year });
    dialog.current?.showModal();
  }

  return <>
    <div className="luck-matrix" role="group" aria-label="大运及逐年流年">
      {groups.map((group, groupIndex) => (
        <div className="luck-matrix-group" key={group[0].index}>
          <div className={`luck-matrix-labels ${groupIndex > 0 ? 'luck-matrix-labels-repeat' : ''}`} aria-hidden="true">
            <div>大运</div><div>十神</div><div>年龄</div><div>起始年</div><div>流年</div>
          </div>
          {group.map((cycle) => (
            <section key={cycle.index} className="luck-matrix-column" data-selected={cycle.index === selectedCycle.index}
              aria-label={`${cycle.ganZhi}大运 ${cycle.startYear}至${cycle.endYear}年`}>
              <button className="luck-cycle-button" type="button" aria-pressed={cycle.index === selectedCycle.index}
                aria-label={`选择${cycle.ganZhi}大运`}
                onClick={() => setSelection({ index: cycle.index, year: cycle === currentCycle ? currentYear : cycle.startYear })}>
                <GanZhi value={cycle.ganZhi} />
              </button>
              <div className="luck-matrix-value"><span className="report-sr-only">十神 </span>{cycle.stemTenGod}</div>
              <div className="luck-matrix-value"><span className="report-sr-only">年龄 </span>{cycle.startAge}–{cycle.endAge}</div>
              <div className="luck-matrix-value"><span className="report-sr-only">起始年 </span>{cycle.startYear}</div>
              <ol className="luck-year-list" aria-label="流年">
                {getAnnuals(cycle).map((annual) => (
                  <li key={annual.year}>
                    <button type="button" className="luck-year-button" aria-haspopup="dialog"
                      aria-label={`${annual.year}年 ${annual.ganZhi} 流年`}
                      aria-current={annual.year === currentYear ? 'date' : undefined}
                      data-selected={cycle.index === selection.index && annual.year === selection.year}
                      onClick={() => selectYear(cycle, annual.year)}>
                      <time dateTime={String(annual.year)}>{annual.year}</time><GanZhi value={annual.ganZhi} colored={false} />
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      ))}
    </div>

    {selectedAnnual && <div className="selected-year">
      <span className="selected-year-label">选中流年</span>
      <strong>{selectedAnnual.year} <GanZhi value={selectedAnnual.ganZhi} />年</strong>
      <span>{selectedAnnual.age} 岁 · {selectedCycle.ganZhi}大运{selectedAnnual.stemTenGod && ` · ${selectedAnnual.stemTenGod}`}</span>
      <button type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>查看详情</button>
    </div>}

    <dialog className="annual-dialog" ref={dialog} aria-labelledby="annual-dialog-title">
      <header>
        <h3 id="annual-dialog-title">{selectedAnnual?.year} 年 · {selectedAnnual?.ganZhi}流年</h3>
        <form method="dialog"><button type="submit" aria-label="关闭流年详情"><X size={20} /></button></form>
      </header>
      <p>{selectedAnnual?.age} 岁 · {selectedCycle.ganZhi}大运{selectedAnnual?.stemTenGod && ` · ${selectedAnnual.stemTenGod}`}</p>
      <h4>地支关系</h4>
      {relations ? <Relations items={relations} /> : <p className="report-empty">重新排盘后可查看流年地支关系。</p>}
    </dialog>
  </>;
}

function Relations({ items }: { items: BranchInteraction[] }) {
  if (!items.length) return <p className="report-empty">未检出地支关系。</p>;
  return <ul className="report-relations">{items.map((item) => (
    <li key={item.id}>
      <strong>{RELATION_NAMES[item.type] ?? item.type}</strong>
      <span>{item.branches.join('、')} · {item.pillars.map((pillar) => PILLAR_NAMES[pillar]).join('、')}</span>
      <code>{item.id}</code>
    </li>
  ))}</ul>;
}

function ReportRules({ chart, pillars, ruleId }: { chart: BaziChart; pillars: (Pillar | null)[]; ruleId?: string }) {
  const glyphs = pillars.flatMap((pillar) => pillar ? [pillar.stem, pillar.branch, ...pillar.hiddenStems.map(({ stem }) => stem)] : []);
  const counts = ELEMENTS.map((element) => ({
    ...element,
    count: glyphs.filter((glyph) => element.glyphs.includes(glyph)).length,
  }));
  const strongest = counts.reduce((a, b) => b.count > a.count ? b : a);
  return <details className="report-disclosure report-rules">
    <summary>
      <strong>五行与规则</strong>
      <span className="report-elements">{counts.map(({ name, count, color }) => <span key={name}><b style={{ color }}>{name}</b> {count}</span>)}</span>
      <ChevronDown size={16} />
    </summary>
    <div className="report-rule-body">
      <p>日主为{chart.dayMaster.char}，按四柱与藏干计数，{strongest.name}最多。计数仅用于展示五行分布。</p>
      <dl>
        <div><dt>换日</dt><dd>{chart.metadata.dayBoundaryMode === 'ZI_HOUR_23' ? '子初 23:00' : '午夜 00:00'}</dd></div>
        <div><dt>起运规则</dt><dd>{chart.daYun.timing?.version ?? chart.metadata.daYunTimingVersion ?? '—'}</dd></div>
        {ruleId && <div><dt>规则证据</dt><dd>{ruleId}</dd></div>}
      </dl>
    </div>
  </details>;
}
