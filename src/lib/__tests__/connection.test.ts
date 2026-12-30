import { findLumi } from '../connection';

const answering = (...hosts: string[]) => {
  globalThis.fetch = jest.fn(async (url: string) => {
    if (!hosts.some((h) => url.startsWith(`http://${h}:`))) throw new Error('no route');
    return { ok: true, json: async () => ({ ok: true }) };
  }) as unknown as typeof fetch;
};

describe('findLumi', () => {
  it('finds Lumi in the office by name, or by number when names are not looked up', async () => {
    answering('lumi-thor.local', '192.168.0.138');
    expect((await findLumi(200)).baseUrl).toBe('http://lumi-thor.local:8100');
    answering('192.168.0.138', '100.74.120.24');
    expect((await findLumi(200)).baseUrl).toBe('http://192.168.0.138:8100');
  });

  it('prefers the robot Wi-Fi and fails when nothing answers', async () => {
    answering('192.168.10.240', '192.168.0.138');
    expect((await findLumi(200)).route).toBe('robot-wifi');
    answering();
    await expect(findLumi(200)).rejects.toThrow();
  });
});
