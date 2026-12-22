import { advance, checkCode, LAST_STEP, PRODUCTS, resumeOrder, startOrder, STAFF_CODE, stopOrder, typeDigit } from '../kiosk';

describe('kiosk', () => {
  it('opens only with the staff code', () => {
    expect(checkCode(STAFF_CODE)).toBe(true);
    expect(checkCode('0000')).toBe(false);
    expect(checkCode('')).toBe(false);
  });

  it('takes no more digits than the code has', () => {
    let typed = '';
    for (const d of '123456') typed = typeDigit(typed, d);
    expect(typed).toHaveLength(STAFF_CODE.length);
  });

  it('sells the three shelf drinks and shows three more as sold out', () => {
    expect(PRODUCTS.filter((p) => p.inStock).map((p) => p.id)).toEqual(['vitaCan', 'soymilk', 'vitaBottle']);
    expect(PRODUCTS.filter((p) => !p.inStock).map((p) => p.id)).toEqual(['water', 'orange', 'pomegranate']);
  });

  it('goes through every step and finishes on the last', () => {
    let o = startOrder('vitaCan');
    for (let i = 0; i < LAST_STEP - 1; i++) o = advance(o);
    expect(o.state).toBe('running');
    o = advance(o);
    expect(o).toEqual({ product: 'vitaCan', step: LAST_STEP, state: 'done' });
    expect(advance(o)).toBe(o);
  });

  it('STOP holds the step until staff resume', () => {
    const stopped = stopOrder(advance(startOrder('soymilk')));
    expect(stopped.state).toBe('stopped');
    expect(advance(stopped)).toBe(stopped);
    const resumed = resumeOrder(stopped);
    expect(resumed).toEqual({ product: 'soymilk', step: 1, state: 'running' });
  });

  it('a finished order cannot be stopped or resumed', () => {
    let o = startOrder('vitaCan');
    for (let i = 0; i < LAST_STEP; i++) o = advance(o);
    expect(stopOrder(o)).toBe(o);
    expect(resumeOrder(o)).toBe(o);
  });
});
