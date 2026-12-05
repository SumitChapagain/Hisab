export function paisaToRupees(paisa: number) {
  return paisa / 100;
}

export function formatNpr(paisa: number) {
  return `रु ${paisaToRupees(paisa).toLocaleString('en-IN', {
    minimumFractionDigits: paisa % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function rupeesToPaisa(value: string) {
  const clean = value.replace(/[^0-9.]/g, '');
  const [whole = '0', decimal = ''] = clean.split('.');
  const cents = (decimal + '00').slice(0, 2);
  return Number(whole || '0') * 100 + Number(cents);
}
