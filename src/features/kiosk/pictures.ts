// The drinks' pictures kept on the tablet. In Expo Go a picture is fetched from the Mac over the Wi-Fi each time, and an
// Image whose fetch failed once stays empty: only the glow behind it showed (owner, 2026-12-29). So each one is
// downloaded to the tablet when the app starts, tried again until it is there, and shown from that file.
import { Asset } from 'expo-asset';
import type { ProductId } from './kiosk';
import { PRODUCT_IMAGE } from './productLook';

/** ms between two tries of one picture. */
export const RETRY_MS = 2000;

const files = new Map<ProductId, string>();
const loading = new Map<ProductId, Promise<string>>();

/** The picture's file on the tablet, null while it is not there yet. */
export const pictureFile = (id: ProductId) => files.get(id) ?? null;

async function download(id: ProductId): Promise<string> {
  for (;;) {
    try {
      const asset = Asset.fromModule(PRODUCT_IMAGE[id] as number);
      await asset.downloadAsync();
      if (asset.localUri) return asset.localUri;
    } catch {
      // the Wi-Fi or the Mac is away: again below
    }
    await new Promise((done) => setTimeout(done, RETRY_MS));
  }
}

/** Downloads the picture (once, however often it is asked for) and gives its file. */
export function loadPicture(id: ProductId): Promise<string> {
  let job = loading.get(id);
  if (!job) {
    job = download(id).then((file) => {
      files.set(id, file);
      return file;
    });
    loading.set(id, job);
  }
  return job;
}

/** The file could not be shown (the system emptied the cache): forgotten, the next loadPicture() downloads it anew. */
export function forgetPicture(id: ProductId) {
  files.delete(id);
  loading.delete(id);
  Asset.fromModule(PRODUCT_IMAGE[id] as number).downloaded = false;
}

export function loadPictures() {
  (Object.keys(PRODUCT_IMAGE) as ProductId[]).forEach((id) => void loadPicture(id));
}
