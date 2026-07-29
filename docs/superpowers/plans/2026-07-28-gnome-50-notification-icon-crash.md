# GNOME 50 Notification Icon Crash Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace Pano's crash-prone raw Cogl notification icon upload with PNG-encoded `Gio.BytesIcon` values, then install the build through a recoverable symbolic link.

**Architecture:** A focused `notificationIcon` utility will convert `GdkPixbuf.Pixbuf` values into standard `Gio.Icon` objects without importing GNOME Shell. The UI notification layer will call this utility and fall back to a notification without a preview if conversion fails.

**Tech Stack:** TypeScript, GJS, GdkPixbuf 2.0, Gio 2.0, GLib 2.0, Rollup, ESLint, pnpm

---

### Task 1: Add The Regression Test

**Files:**
- Create: `tests/notificationIcon.test.ts`
- Modify: `rollup.config.mjs`

- [ ] **Step 1: Write a failing conversion test**

Create a 1x1 RGBA pixbuf, fill it with a known color, call the not-yet-created `pixbufToBytesIcon()`, assert that the result is a `Gio.BytesIcon`, and assert its bytes begin with the PNG signature `89 50 4e 47 0d 0a 1a 0a`.

- [ ] **Step 2: Add the test to the Rollup test entries**

Change:

```js
const testFiles = ['db.test', 'notificationIcon.test'];
```

- [ ] **Step 3: Build the test and verify RED**

Run: `pnpm exec rollup -c --failAfterWarnings`

Expected: FAIL because `@pano/utils/notificationIcon` does not exist or does not export `pixbufToBytesIcon`.

### Task 2: Implement Safe Notification Icons

**Files:**
- Create: `src/utils/notificationIcon.ts`
- Modify: `src/utils/ui.ts`
- Modify: `src/utils/panoItemFactory.ts`

- [ ] **Step 1: Add the minimal conversion helper**

Implement:

```ts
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
```

- [ ] **Step 2: Update `notify()`**

Replace `St.ImageContent`, `Cogl.PixelFormat`, and `setBytesCompat()` usage with `pixbufToBytesIcon()`. Catch conversion errors, log them, and call `newNotification()` without a `gicon` preview.

- [ ] **Step 3: Remove obsolete pixel-format arguments**

Remove the optional `pixelFormat` parameter from `notify()` and remove `Cogl.PixelFormat.RGB_888` from the link-notification caller. Leave `setBytesCompat()` itself untouched because it is shared GNOME-version compatibility code outside this fix.

- [ ] **Step 4: Verify GREEN**

Run: `pnpm exec rollup -c --failAfterWarnings`

Expected: PASS and produce `build/tests/notificationIcon.test.js` plus `dist/extension.js`.

- [ ] **Step 5: Run the regression test**

Run the generated test using the available Jasmine-GJS runner if installed. If it is unavailable locally, run an equivalent GJS module assertion against the compiled conversion helper and record that limitation.

- [ ] **Step 6: Commit the fix**

```bash
git add tests/notificationIcon.test.ts src/utils/notificationIcon.ts src/utils/ui.ts src/utils/panoItemFactory.ts rollup.config.mjs
git commit -m "fix: avoid raw Cogl notification icon uploads"
```

### Task 3: Verify The Extension Build

**Files:**
- Generated: `dist/extension.js`
- Generated: `dist/prefs.js`
- Generated: `dist/schemas/gschemas.compiled`

- [ ] **Step 1: Run static verification**

Run: `pnpm run lint`

Expected: exit 0 with no ESLint errors.

- [ ] **Step 2: Run formatting verification**

Run: `pnpm run prettier:check`

Expected: exit 0 with all files formatted.

- [ ] **Step 3: Run the complete build**

Run: `pnpm run build`

Expected: exit 0 and a complete `dist` extension tree.

- [ ] **Step 4: Inspect generated output**

Confirm `dist/extension.js` contains `Gio.BytesIcon` and no notification path call from `notify()` to `setBytesCompat()`.

### Task 4: Install Through A Recoverable Symbolic Link

**Files:**
- Replace: `/home/wzz/.local/share/gnome-shell/extensions/pano@elhan.io`
- Backup: `/home/wzz/.local/share/gnome-shell/extensions/pano@elhan.io.backup-<timestamp>`
- Link target: `/home/wzz/workspace/code/python/project/gnome-shell-pano/dist`

- [ ] **Step 1: Validate paths**

Verify the existing installation is a real directory, `dist/metadata.json` has UUID `pano@elhan.io`, and the link target is an absolute path.

- [ ] **Step 2: Preserve the existing installation**

Rename the exact existing directory to a timestamped sibling backup. Do not overwrite an existing backup.

- [ ] **Step 3: Create and verify the symbolic link**

Create `/home/wzz/.local/share/gnome-shell/extensions/pano@elhan.io` pointing to the repository's absolute `dist` directory. Verify with `readlink -f` and `gnome-extensions info pano@elhan.io` when the session bus is available.

- [ ] **Step 4: Report interactive verification boundary**

Do not enable all extensions automatically. Report the exact backup path and ask the user to enable Pano alone and copy an image; monitor the journal during that explicit interactive verification.
