# Status repository patch

This patch is for the separate `ListenGeet/status` checkout. It is intentionally prepared here and has not been applied there.

From the status checkout, verify and apply:

```powershell
git apply --check C:\Users\DEV\Downloads\Geet\geet-consolidation\ops\status-patch\status.patch
git apply C:\Users\DEV\Downloads\Geet\geet-consolidation\ops\status-patch\status.patch
```

It repoints the logo to `ListenGeet/geet`, removes the discontinued development monitor, permits any non-empty number of monitors while retaining unique-id/host validation, and updates the README, metadata, release notes, and environment example. The patch was validated with `git apply --check` against the current status checkout.
