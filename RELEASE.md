# Release process

Public releases are annotated Git tags on `main`. Never tag before the release
commit is on `main` and pushed.

## Order

```text
change → commit → push main → annotate tag on that commit → push tag
```

Do **not** create the tag first and push code afterward. A tag points at one
commit; tagging early can attach the release to the wrong commit.

## Steps

Run these from the repository root on a clean `main` that matches
`origin/main`, after the release changes are committed.

### 1. Validate

```bash
pnpm --filter @lightfastgrid/core run test
pnpm --filter @lightfastgrid/react run test
pnpm --filter @lightfastgrid/core run typecheck
pnpm --filter @lightfastgrid/react run typecheck
```

Add playground checks when the change touches demos or `schemas/`:

```bash
pnpm --filter playground-react run test
pnpm --filter playground-react run typecheck
pnpm --filter playground-javascript run typecheck
```

### 2. Commit and push `main`

```bash
git status
git diff

git commit -m "$(cat <<'EOF'
fix(core,react): short summary of the change

One sentence on why the change matters.

EOF
)"

git push origin main
```

Use a blank line between the subject and body so Git keeps a short subject.

### 3. Tag the pushed commit

Choose the next patch tag (`v0.1.3`, `v0.1.4`, …). Do not move or reuse an
existing tag.

```bash
git tag -a v0.1.3 -m "$(cat <<'EOF'
v0.1.3

fix(core,react): short summary of the change
EOF
)"

git push origin v0.1.3
```

### 4. Verify remote

```bash
git fetch origin
git status
git log -1 --oneline
git rev-parse HEAD origin/main "v0.1.3^{commit}"
git ls-remote --tags origin 'v*'
```

`HEAD`, `origin/main`, and the new tag commit must be the same hash.

### 5. Optional GitHub Release

On GitHub, open Releases → Draft a new release → choose the new tag → publish
notes.

## Tag meaning

| Tag | Meaning |
| --- | --- |
| `v0.1.0` | Initial MIT public source release |
| `v0.1.1` | Root `schemas/` playground datasets |
| `v0.1.2` | Paginated row reorder and cell change flash fix |
| `v0.1.3` | Vue package, Vue playground, and public release process docs |
| `v0.1.4` | Angular package and Angular playground |
| `v0.1.5` | Angular playground inject fix (NG0203) and favicon |
| Later `v0.1.x` | Subsequent public repo releases |

Package versions in `packages/core` and `packages/react` stay at `0.1.0` unless
you are also publishing those packages to npm. A Git tag here marks the public
repository snapshot; it is not an automatic npm publish.

## Rules

- Always use annotated tags: `git tag -a`
- Never force-push `main`
- Never retarget an already-pushed release tag unless you intentionally delete
  and recreate it (rare; only to correct a mistaken tag)
- Push one command per line; do not paste `git push` commands together
- Keep private-only commits (website, internal docs) out of this repository;
  cherry-pick only the public package surface

## If a tag was created on the wrong commit

Only when the mistaken tag has already been pushed:

```bash
git tag -d v0.1.3
git push origin :refs/tags/v0.1.3

git tag -a v0.1.3 -m "$(cat <<'EOF'
v0.1.3

Correct summary for the intended commit
EOF
)"

git push origin v0.1.3
```

Prefer avoiding this. Commit and push `main` first, then tag.
