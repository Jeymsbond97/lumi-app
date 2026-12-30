// A drink's picture from its file on the tablet (../pictures); until that is there, straight from the app's bundle.
import { useEffect, useRef, useState } from 'react';
import { Image, type ImageStyle, type StyleProp } from 'react-native';
import type { ProductId } from '../kiosk';
import { forgetPicture, loadPicture, pictureFile, RETRY_MS } from '../pictures';
import { PRODUCT_IMAGE } from '../productLook';

export function ProductImage({ id, style }: { id: ProductId; style: StyleProp<ImageStyle> }) {
  const [file, setFile] = useState(() => pictureFile(id));
  const [tries, setTries] = useState(0);
  const again = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    let on = true;
    loadPicture(id).then((f) => on && setFile(f));
    return () => {
      on = false;
      if (again.current) clearTimeout(again.current);
    };
  }, [id, tries]);
  const failed = () => {
    if (!file) return; // from the bundle: the download is still trying
    forgetPicture(id);
    setFile(null);
    again.current = setTimeout(() => setTries((n) => n + 1), RETRY_MS);
  };
  return (
    <Image key={file ?? 'bundle'} source={file ? { uri: file } : PRODUCT_IMAGE[id]} style={style} resizeMode="contain" onError={failed} />
  );
}
