# BRANCHING.md

How Vouch uses git branches. The rules in `PROJECT.md` win if they differ.

## Branch diagram

```text
main (production, Cloudflare Pages)
 |  landing page only, unchanged unless the user types MERGE TO MAIN
 |
 |-- LANDING HOTFIX branches (from main, no app code; user merges them)
 |        \
 |         +--> main  (hotfix merged by user)
 |                  \
 |                   +--> merged back into app to keep in sync
 |
 +--------------------------------------------------------------+
                                                               |
app (long-lived integration branch, all app work)              |
 |                                                             |
 |-- phase-0-guardrails       \                               |
 |-- phase-1-tokens-ui         \  merged into app after       |
 |-- phase-2-layouts            > the user approves each diff |
 |-- phase-3-lookup            /                              |
 |-- phase-4-community        /                               |
 |-- phase-5-auth            /                                |
 |-- phase-6-account-admin  /                                 |
 |-- phase-7-polish-qa     /                                  |
 |                                                             |
 +--> after Phase 7, when the user says so AND types           |
      "MERGE TO MAIN":  app ---> main
```

- Phase branches are always created from `app`, never from `main`.
- Phase branches merge into `app` only after the user approves.
- `main` is touched only:
  - by a `LANDING HOTFIX` branch the user merges, or
  - at the end, when Phase 7 is done and the user types `MERGE TO MAIN`.

## Branch check before every commit and push

```bash
git branch --show-current
```

Tell the user the result. If it says `main`, stop. The hooks in `.githooks` refuse commits and pushes on `main` unless `ALLOW_MAIN=1` is set.

## Enable the hooks on a fresh clone

```bash
git config core.hooksPath .githooks
git config --get core.hooksPath   # should print .githooks
```

On Linux or macOS, if the scripts lost their execute bit, run `chmod +x .githooks/*`. Git Bash on Windows runs them with `sh` and does not need this.

## Sync main into app

Do this after any `LANDING HOTFIX` merges into `main`, or any time `main` moves ahead.

```bash
git switch app
git fetch origin
git merge origin/main
# resolve conflicts if any; app code must not be removed
git push
```

Never merge `app` into `main` as part of a sync.

## LANDING HOTFIX

For a landing-page fix the user labels `LANDING HOTFIX`:

```bash
git switch main
git pull --ff-only origin main
git switch -c hotfix-<short-name> main
# make the change; landing files only, no app code (no src/app, no flags changes)
git branch --show-current        # must not be main
git add <files>
git commit -m "Hotfix: <what and why>"
git push -u origin hotfix-<short-name>
```

The user reviews and merges the hotfix branch into `main`. Then bring `main` back into `app`:

```bash
git switch app
git fetch origin
git merge origin/main
git push
```

## Final merge: app into main (after Phase 7)

Only when Phase 7 is finished, the user says `app` can go to `main`, and the user types exactly `MERGE TO MAIN` in that session. Do not do this on a partial phase or on any other branch.

1. On `app`, make sure `main` is included and checks pass:
   ```bash
   git switch app
   git fetch origin
   git merge origin/main          # sync any hotfixes first
   npm run check
   git push
   ```
2. Create a release branch from `app` (do not commit directly to `main`):
   ```bash
   git switch -c release/app-merge app
   git push -u origin release/app-merge
   ```
3. Optionally open a pull request `release/app-merge` into `main` so the user can review. The user types `MERGE TO MAIN` to approve.
4. With that explicit approval, merge into `main`:
   ```bash
   git switch main
   git fetch origin
   git merge --ff-only origin/main
   git merge --no-ff release/app-merge
   npm run check                  # confirm production build (VITE_ENABLE_APP unset)
   git push origin main
   ```
5. Confirm the production build excludes app routes (`dist/app.html` must not exist, no `DevRoleSwitcher` or preview banner in `dist/`).
6. Keep `app` in sync and delete the release branch if the user agrees:
   ```bash
   git switch app
   git merge main
   git push
   ```

After this merge, `main` has the app with `VITE_ENABLE_APP=false`, so the app stays hidden in production until the user turns the flag on in Cloudflare.
