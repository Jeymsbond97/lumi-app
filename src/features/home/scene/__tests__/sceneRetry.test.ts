import { retryDelay } from '../sceneRetry';
import { SCENE_HTML } from '../sceneHtml';

test('the page is opened again at once, then ever more rarely, and never given up', () => {
  const waits = [0, 1, 2, 3, 4, 50].map(retryDelay);
  expect(waits[0]).toBeLessThan(1000);
  expect([...waits].sort((a, b) => a - b)).toEqual(waits);
  expect(waits[5]).toBe(waits[3]);
});

test('the built page tells the app when its graphics are lost and can be paused', () => {
  expect(SCENE_HTML).toContain('webglcontextlost');
  expect(SCENE_HTML).toMatch(/type:"lost"/);
  expect(SCENE_HTML).toContain('setPaused');
});
