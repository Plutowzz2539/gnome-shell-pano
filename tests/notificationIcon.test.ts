import GdkPixbuf from '@girs/gdkpixbuf-2.0';
import Gio from '@girs/gio-2.0';
import { pixbufToBytesIcon } from '@pano/utils/notificationIcon';

describe('notificationIcon', () => {
  it('encodes a pixbuf as a PNG bytes icon', () => {
    const pixbuf = GdkPixbuf.Pixbuf.new(GdkPixbuf.Colorspace.RGB, true, 8, 1, 1);
    pixbuf.fill(0x336699ff);

    const icon = pixbufToBytesIcon(pixbuf);
    const data = icon.get_bytes().get_data();

    expect(icon).toEqual(jasmine.any(Gio.BytesIcon));
    expect(data).not.toBeNull();
    expect(Array.from(data!.slice(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  });
});
