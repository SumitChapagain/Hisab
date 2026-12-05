import NepaliDate from 'nepali-datetime';

export const MONTH_NAMES = [
  'Baisakh', 'Jestha', 'Ashadh', 'Shrawan', 'Bhadra', 'Ashwin',
  'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra',
];

export function toNepali(date: Date | string) {
  const input = typeof date === 'string' ? new Date(`${date}T12:00:00`) : date;
  const value = new NepaliDate(input);
  return {
    year: value.getYear(),
    month: value.getMonth(),
    day: value.getDate(),
  };
}

export function nepaliDateLabel(date: Date | string) {
  const value = toNepali(date);
  return `${MONTH_NAMES[value.month]} ${value.day}, ${value.year}`;
}

export function monthLabel(year: number, month: number) {
  return `${MONTH_NAMES[month] ?? 'Unknown'} ${year}`;
}

export function gregorianDateFromNepali(year: number, month: number, day: number) {
  const value = new NepaliDate(year, month, day);
  return value.getDateObject();
}

export function gregorianDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftNepaliMonth(year: number, month: number, offset: number) {
  const absolute = year * 12 + month + offset;
  return { year: Math.floor(absolute / 12), month: ((absolute % 12) + 12) % 12 };
}
