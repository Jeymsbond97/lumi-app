import { forgetPicture, loadPicture, pictureFile, RETRY_MS } from '../pictures';

const mockAsset = { downloaded: false, localUri: null as string | null, downloadAsync: jest.fn() };
jest.mock('expo-asset', () => ({ Asset: { fromModule: () => mockAsset } }));
jest.mock('../productLook', () => ({ PRODUCT_IMAGE: { soymilk: 1, vitaCan: 2 } }));

describe('kiosk pictures', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('tries again until the picture is on the tablet, and downloads it once', async () => {
    mockAsset.downloadAsync
      .mockRejectedValueOnce(new Error('no Wi-Fi'))
      .mockImplementation(async () => void (mockAsset.localUri = 'file:///soymilk.png'));
    const first = loadPicture('soymilk');
    expect(pictureFile('soymilk')).toBeNull();
    await jest.advanceTimersByTimeAsync(RETRY_MS);
    await expect(first).resolves.toBe('file:///soymilk.png');
    expect(pictureFile('soymilk')).toBe('file:///soymilk.png');
    await loadPicture('soymilk');
    expect(mockAsset.downloadAsync).toHaveBeenCalledTimes(2);
  });

  it('downloads a lost file anew', async () => {
    mockAsset.downloaded = true;
    forgetPicture('soymilk');
    expect(mockAsset.downloaded).toBe(false);
    expect(pictureFile('soymilk')).toBeNull();
    mockAsset.downloadAsync.mockClear();
    await loadPicture('soymilk');
    expect(mockAsset.downloadAsync).toHaveBeenCalledTimes(1);
  });
});
