import GdkPixbuf from '@girs/gdkpixbuf-2.0';
import Gio from '@girs/gio-2.0';
import GLib from '@girs/glib-2.0';

export function pixbufToBytesIcon(pixbuf: GdkPixbuf.Pixbuf): Gio.BytesIcon {
  const [success, buffer] = pixbuf.save_to_bufferv('png', [], []);
  if (!success) {
    throw new Error('Failed to encode notification icon as PNG');
  }

  return Gio.BytesIcon.new(new GLib.Bytes(buffer));
}
