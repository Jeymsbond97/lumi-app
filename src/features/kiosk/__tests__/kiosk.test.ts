import { checkCode, failOrder, isOver, LAST_STEP, PRODUCTS, STAFF_CODE, startOrder, stopOrder, toOrder, typeDigit } from '../kiosk';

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

  it('sells the can and the soymilk; the bottle (too thin for the fingers) and three more show as sold out', () => {
    expect(PRODUCTS.filter((p) => p.inStock).map((p) => p.id)).toEqual(['vitaCan', 'soymilk']);
    expect(PRODUCTS.filter((p) => !p.inStock).map((p) => p.id)).toEqual(['vitaBottle', 'water', 'orange', 'pomegranate']);
  });

  it('STOP holds a running order; a finished one stays as it is', () => {
    const stopped = stopOrder(startOrder('soymilk'));
    expect(stopped).toEqual({ product: 'soymilk', step: 0, state: 'stopped' });
    const done = { product: 'vitaCan' as const, step: LAST_STEP, state: 'done' as const };
    expect(stopOrder(done)).toBe(done);
    expect(isOver(startOrder('vitaCan'))).toBe(false);
    expect(isOver(failOrder(startOrder('vitaCan')))).toBe(true);
  });
});

describe("the robot's state of an order", () => {
  const at = 1000;

  it('follows the robot step by step', () => {
    expect(toOrder({ product: 'vitaCan', step: 1, state: 'running', since: 1001 }, 'vitaCan', at)).toEqual({
      product: 'vitaCan',
      step: 1,
      state: 'running',
    });
    expect(toOrder({ product: 'vitaCan', step: 3, state: 'stopped', since: 1001 }, 'vitaCan', at)?.state).toBe('stopped');
    expect(toOrder({ product: 'vitaCan', step: 1, state: 'failed', since: 1001 }, 'vitaCan', at)?.state).toBe('failed');
  });

  it('shows every step done once delivered', () => {
    expect(toOrder({ product: 'soymilk', step: 4, state: 'done', since: 1002 }, 'soymilk', at)).toEqual({
      product: 'soymilk',
      step: LAST_STEP,
      state: 'done',
    });
  });

  it('is not yet this order while the robot shows an earlier task or another product', () => {
    expect(toOrder({ product: 'vitaCan', step: 4, state: 'done', since: 990 }, 'vitaCan', at)).toBeNull();
    expect(toOrder({ product: 'soymilk', step: 0, state: 'running', since: 1001 }, 'vitaCan', at)).toBeNull();
    expect(toOrder({ product: null, step: 0, state: 'idle', since: null }, 'vitaCan', at)).toBeNull();
  });

  it('keeps a step the robot sends out of range inside the steps', () => {
    expect(toOrder({ product: 'vitaCan', step: 9, state: 'running', since: 1001 }, 'vitaCan', at)?.step).toBe(LAST_STEP);
    expect(toOrder({ product: 'vitaCan', step: -2, state: 'running', since: 1001 }, 'vitaCan', at)?.step).toBe(0);
  });
});
