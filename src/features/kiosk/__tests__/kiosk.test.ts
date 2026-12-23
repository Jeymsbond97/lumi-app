import {
  canOrder,
  checkCode,
  failOrder,
  isOver,
  LAST_STEP,
  pauseOrder,
  PRODUCTS,
  resumeOrder,
  STAFF_CODE,
  startOrder,
  stopOrder,
  toOrder,
  typeDigit,
} from '../kiosk';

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

  it('keeps three drinks on the shelf row; the bottle (too thin for the fingers) is there but not to be ordered', () => {
    expect(PRODUCTS.filter((p) => p.inStock).map((p) => p.id)).toEqual(['vitaCan', 'soymilk', 'vitaBottle']);
    expect(PRODUCTS.filter((p) => !p.inStock).map((p) => p.id)).toEqual(['water', 'orange', 'pomegranate']);
    expect(PRODUCTS.filter(canOrder).map((p) => p.id)).toEqual(['vitaCan', 'soymilk']);
  });

  it('pauses a running order and goes on with it; a paused order is not over', () => {
    const paused = pauseOrder(startOrder('soymilk'));
    expect(paused.state).toBe('paused');
    expect(isOver(paused)).toBe(false);
    expect(resumeOrder(paused).state).toBe('running');
    expect(stopOrder(paused).state).toBe('stopped');
    const failed = failOrder(startOrder('soymilk'));
    expect(pauseOrder(failed)).toBe(failed);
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
    expect(toOrder({ product: 'vitaCan', step: 1, state: 'paused', since: 1001 }, 'vitaCan', at)?.state).toBe('paused');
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
