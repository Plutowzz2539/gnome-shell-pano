# GNOME 50 Notification Icon Crash Fix

## Context

Pano version 1005 repeatedly crashes GNOME Shell 50.1 with `SIGSEGV` when
creating a notification for copied image content. All four captured crash
stacks end in `St.ImageContent.set_bytes()` called through Pano's
`setBytesCompat()` helper. Because the failure occurs in Cogl native code, a
JavaScript exception handler cannot recover from it.

## Design

Pano will stop uploading `GdkPixbuf.Pixbuf` raw pixel buffers to
`St.ImageContent`. When a notification needs a pixbuf icon, Pano will encode
the pixbuf as PNG in memory and construct a `Gio.BytesIcon` from the encoded
bytes. GNOME Shell will then load the icon through the standard `Gio.Icon`
interface.

This preserves notification previews for copied images, link previews, and
colors while removing the crash-prone direct Cogl API from the notification
path. Other uses of `St.ImageContent` are outside this fix.

If PNG encoding fails, Pano will log the error and create the notification
without the custom preview icon. Clipboard capture and notification delivery
must continue.

## Code Boundaries

- Add a focused pixbuf-to-icon conversion helper in the UI utility layer.
- Update `notify()` to use the resulting `Gio.Icon`.
- Remove notification-path dependence on `setBytesCompat()` and its Cogl pixel
  format argument where no longer needed.
- Do not alter clipboard persistence, item rendering, or unrelated GNOME 50
  compatibility code.

## Testing

Use test-driven development:

1. Add a regression test that demonstrates pixbuf notification icons are
   represented as encoded `Gio.BytesIcon` data rather than raw Cogl uploads.
2. Confirm the test fails against the current implementation.
3. Implement the smallest conversion needed and confirm the test passes.
4. Run the full test suite, lint, TypeScript build, and extension build.

The final desktop check will enable the linked extension and copy image
content while monitoring the GNOME Shell journal for a new crash. Because an
interactive check can terminate the current Wayland session if the fix is
incomplete, it will only happen after automated verification.

## Installation And Rollback

After a successful build, rename the existing directory
`~/.local/share/gnome-shell/extensions/pano@elhan.io` to a timestamped backup
in the same parent directory. Create a symbolic link from that original path
to the repository's `dist` directory.

Rollback consists of removing the symbolic link and restoring the timestamped
backup directory. Existing Pano settings and clipboard database files are not
modified.
