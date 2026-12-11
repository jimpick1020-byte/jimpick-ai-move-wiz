import { describe, expect, it } from 'vitest';
import { applyVatPatch, calcEstimate, newEstimate } from './jimpick';
import { editedSheet } from './sheet-edit';
import { plannedDeposit } from './deposit-rule';

describe('explicit VAT and 3.5-ton quotes', () => {
  it('adds entered VAT once and retains it after reopening and repeated saves', () => {
    const base = { ...newEstimate(), transportOverride: 1680000 };
    const next = editedSheet(base, { vatAmount: 168000 });
    expect(next.total).toBe(1848000);
    expect(next.deposit).toBe(180000);
    expect(next.sheetSnapshot?.parts.filter(p => p.label === '부가세 별도')).toEqual([{ label: '부가세 별도', amount: 168000 }]);
    expect(editedSheet(JSON.parse(JSON.stringify(next)), {}).total).toBe(1848000);
    expect(next.total - 230000 - 1000000).toBe(618000);
    expect(base.vatAmount).toBeUndefined();
  });
  it('changes VAT on an existing tax-inclusive manual total by its delta only', () => {
    const base = { ...newEstimate(), totalOverride: 1694000, termsAcceptedAt: 123 };
    const next = applyVatPatch(base, { vatAmount: 169400 });
    expect(calcEstimate(next).total).toBe(1863400);
    expect(editedSheet(next, {}).total).toBe(1863400);
    const reduced = editedSheet(next, { vatAmount: 100000 });
    expect(reduced.total).toBe(1794000);
    expect(editedSheet(reduced, { vatAmount: 0 }).total).toBe(1694000);
    expect(reduced.termsAcceptedAt).toBe(123);
    expect(base.totalOverride).toBe(1694000);
    expect(plannedDeposit(reduced.total)).toBe(180000);
  });
  it('treats an explicitly supplied final total as already including VAT', () => {
    expect(editedSheet({ ...newEstimate(), totalOverride: 1000000 }, { vatAmount: 100000, totalOverride: 1100000 }).total).toBe(1100000);
  });
  it('keeps legacy quotes without VAT or a 3.5-ton selection unchanged', () => {
    const base = { ...newEstimate(), totalOverride: 2488000 };
    expect(editedSheet(base, {}).total).toBe(2488000);
    expect(calcEstimate(base).parts.some(p => p.label === '부가세 별도')).toBe(false);
    expect(base.totalOverride! - 230000 - 1000000).toBe(1258000);
  });
  it('uses only the explicitly quoted 3.5-ton vehicle price per vehicle', () => {
    const base = { ...newEstimate(), truck35t: 2, truck35Price: 400000 };
    expect(editedSheet(base, {}).total).toBe(800000);
    expect(editedSheet(JSON.parse(JSON.stringify(base)), {}).total).toBe(800000);
    expect(calcEstimate(base).parts).toContainEqual({ label: '차 증차비용 (3.5톤 2대)', amount: 800000 });
    expect(editedSheet({ ...base, truck35Price: 0 }, {}).total).toBe(0);
    expect(() => editedSheet({ ...newEstimate(), truck35t: 1 }, {})).toThrow('3.5톤 차량의 운송료');
    expect(editedSheet({ ...newEstimate(), truck35t: 1, transportOverride: 500000 }, {}).total).toBe(500000);
  });
});
