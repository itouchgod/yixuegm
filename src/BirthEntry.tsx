import type { FormEvent, ReactNode } from 'react';
import { LoaderCircle } from 'lucide-react';

export type Mode = 'bazi' | 'ziwei' | 'western';

export type BirthDetails = {
  name: string;
  gender: '' | 'male' | 'female';
  calendarType: 'solar' | 'lunar';
  date: string;
  lunarYear: string;
  lunarMonth: string;
  lunarDay: string;
  isLeapMonth: boolean;
  time: string;
  unknownTime: boolean;
  city: string;
  timezone: string;
  trueSolar: boolean;
  longitude: string;
  latitude: string;
};

export const emptyBirthDetails: BirthDetails = {
  name: '', gender: '', calendarType: 'solar', date: '',
  lunarYear: '', lunarMonth: '', lunarDay: '', isLeapMonth: false,
  time: '', unknownTime: false, city: '', timezone: '8', trueSolar: false,
  longitude: '', latitude: '',
};

const TIMEZONES = [
  -12, -11, -10, -9.5, -9, -8, -7, -6, -5, -4, -3.5, -3, -2, -1, 0,
  1, 2, 3, 3.5, 4, 4.5, 5, 5.5, 5.75, 6, 6.5, 7, 8, 8.75, 9, 9.5,
  10, 10.5, 11, 12, 12.75, 13, 13.75, 14,
];

function pad(value: number) {
  return String(value).padStart(2, '0');
}

function utcOffset(hours: number) {
  const minutes = Math.round(Math.abs(hours) * 60);
  return `${hours < 0 ? '-' : '+'}${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

export function inputDate(mode: Mode, details: BirthDetails): string {
  if (mode !== 'bazi' || details.calendarType === 'solar') return details.date;
  return `${details.lunarYear}-${pad(Number(details.lunarMonth))}-${pad(Number(details.lunarDay))}`;
}

export function chartInput(mode: Mode, details: BirthDetails) {
  const timezone = Number(details.timezone);
  const date = inputDate(mode, details);
  const [year, month, day] = date.split('-').map(Number);
  const unknownTime = mode === 'bazi' && details.unknownTime;
  const [hour, minute] = details.time.split(':').map(Number);
  const useTrueSolar = mode !== 'western' && !unknownTime && details.trueSolar;
  const datetime = `${date}T${details.time}:00${utcOffset(timezone)}`;
  const longitude = details.longitude.trim() === '' ? undefined : Number(details.longitude);
  const latitude = details.latitude.trim() === '' ? undefined : Number(details.latitude);

  if (useTrueSolar && longitude === undefined) throw new Error('校对真太阳时需要填写出生地经度。');

  if (mode === 'bazi') return {
    year, month, day, ...(unknownTime ? {} : { hour, minute }),
    gender: details.gender, calendarType: details.calendarType,
    ...(details.calendarType === 'lunar' ? { isLeapMonth: details.isLeapMonth } : {}),
    longitude: useTrueSolar ? longitude : undefined,
    timezone, dstOffset: 0, enableTrueSolarTime: useTrueSolar, dayBoundaryMode: 'ZI_HOUR_23',
  };

  if (mode === 'ziwei') return {
    datetime, gender: details.gender, clock: useTrueSolar ? 'apparent-solar' : 'civil',
    longitude: useTrueSolar ? longitude : undefined,
    dayBoundary: 'zi-23', leapMonth: 'split-halves',
  };

  if ((longitude === undefined) !== (latitude === undefined)) throw new Error('计算西洋星盘宫位需要同时填写经度和纬度。');
  return { datetime, longitude, latitude, houseSystem: 'whole-sign', orb: 6 };
}

type EntryProps = {
  mode: Mode;
  details: BirthDetails;
  update: (patch: Partial<BirthDetails>) => void;
  submit: () => void;
  action: string;
  loading: boolean;
  error: string;
};

export function BirthEntry({ mode, details, update, submit, action, loading, error }: EntryProps) {
  const isBazi = mode === 'bazi';
  const isWestern = mode === 'western';
  const isLunar = isBazi && details.calendarType === 'lunar';
  const unknownTime = isBazi && details.unknownTime;
  const useTrueSolar = !isWestern && !unknownTime && details.trueSolar;

  function useNow() {
    const dateTime = new Date(Date.now() + Number(details.timezone) * 60 * 60 * 1000).toISOString();
    update({ date: dateTime.slice(0, 10), time: dateTime.slice(11, 16), unknownTime: false });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!loading) submit();
  }

  return <form className="birth-entry" onSubmit={onSubmit} aria-label={action} aria-busy={loading}>
    <fieldset className="birth-fields" disabled={loading}>
      <Field label="姓名" id="birth-name"><input id="birth-name" value={details.name} placeholder="选填" maxLength={60}
        onChange={(event) => update({ name: event.target.value })} /></Field>

      {!isWestern && <Choices label="性别">
        {(['male', 'female'] as const).map((gender) => <label key={gender}>
          <input type="radio" name="birth-gender" required checked={details.gender === gender} onChange={() => update({ gender })} />
          {gender === 'male' ? '男' : '女'}
        </label>)}
      </Choices>}

      {isBazi && <Choices label="历法">
        {(['solar', 'lunar'] as const).map((calendarType) => <label key={calendarType}>
          <input type="radio" name="birth-calendar" checked={details.calendarType === calendarType} onChange={() => update({ calendarType })} />
          {calendarType === 'solar' ? '公历' : '农历'}
        </label>)}
      </Choices>}

      {isLunar ? <Field label="出生日期" id="birth-lunar-year">
        <div className="birth-lunar-controls">
          <input id="birth-lunar-year" type="number" min="1800" max="2100" placeholder="年份" aria-label="农历年份" required
            value={details.lunarYear} onChange={(event) => update({ lunarYear: event.target.value })} />
          <input type="number" min="1" max="12" placeholder="月份" aria-label="农历月份" required
            value={details.lunarMonth} onChange={(event) => update({ lunarMonth: event.target.value })} />
          <input type="number" min="1" max="30" placeholder="日期" aria-label="农历日期" required
            value={details.lunarDay} onChange={(event) => update({ lunarDay: event.target.value })} />
        </div>
        <label className="birth-inline-choice birth-leap"><input type="checkbox" checked={details.isLeapMonth}
          onChange={(event) => update({ isLeapMonth: event.target.checked })} />闰月</label>
      </Field> : <Field label="出生日期" id="birth-date">
        <div className="birth-inline-control">
          <input id="birth-date" type="date" value={details.date} required min={isBazi ? '1800-01-01' : undefined}
            max={isBazi ? '2100-12-31' : undefined} onChange={(event) => update({ date: event.target.value })} />
          <button className="report-edit birth-now" type="button" onClick={useNow}>现在</button>
        </div>
      </Field>}

      <Field label="出生时间" id="birth-time">
        <div className="birth-inline-control">
          <input id="birth-time" type="time" required={!unknownTime} disabled={unknownTime} value={unknownTime ? '' : details.time}
            onChange={(event) => update({ time: event.target.value })} />
          {isBazi && <label className="birth-inline-choice"><input type="checkbox" checked={unknownTime}
            onChange={(event) => update({ unknownTime: event.target.checked })} />时辰未知</label>}
        </div>
      </Field>

      <Field label="出生地" id="birth-city"><input id="birth-city" placeholder="选填" value={details.city} maxLength={100}
        onChange={(event) => update({ city: event.target.value })} /></Field>
      <Field label="时区" id="birth-timezone">
        <select id="birth-timezone" value={details.timezone} onChange={(event) => update({ timezone: event.target.value })}>
          {TIMEZONES.map((offset) => <option key={offset} value={offset}>UTC{utcOffset(offset)}</option>)}
        </select>
      </Field>

      {!isWestern && <Choices label="真太阳时" disabled={unknownTime}>
        <label><input type="radio" name="birth-solar" checked={!useTrueSolar} onChange={() => update({ trueSolar: false })} />不校对</label>
        <label><input type="radio" name="birth-solar" checked={useTrueSolar} onChange={() => update({ trueSolar: true })} />校对</label>
      </Choices>}

      {(useTrueSolar || isWestern) && <Field label="经度" id="birth-longitude">
        <input id="birth-longitude" type="number" step="any" min="-180" max="180" required={useTrueSolar}
          placeholder={isWestern ? '选填，东经为正' : '东经为正，西经为负'} value={details.longitude}
          onChange={(event) => update({ longitude: event.target.value })} />
      </Field>}

      {isWestern && <Field label="纬度" id="birth-latitude">
        <input id="birth-latitude" type="number" step="any" min="-90" max="90" placeholder="选填，北纬为正"
          value={details.latitude} onChange={(event) => update({ latitude: event.target.value })} />
        <small className="birth-field-note">填写经纬度后可显示上升、中天及宫位。</small>
      </Field>}
    </fieldset>
    {error && <p className="birth-error" role="alert">{error}</p>}
    <button className="birth-submit" type="submit" disabled={loading}>
      {loading ? <><LoaderCircle className="spin" size={17} aria-hidden="true" />正在排盘…</> : action}
    </button>
    <p className="birth-privacy">出生资料提交至本站用于排盘，姓名仅用于标注命盘。</p>
  </form>;
}

function Field({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return <div className="birth-row"><label className="birth-label" htmlFor={id}>{label}</label><div className="birth-control">{children}</div></div>;
}

function Choices({ label, children, disabled }: { label: string; children: ReactNode; disabled?: boolean }) {
  return <div className="birth-row">
    <span className="birth-label" aria-hidden="true">{label}</span>
    <fieldset className="birth-choices" disabled={disabled}><legend className="report-sr-only">{label}</legend>{children}</fieldset>
  </div>;
}
