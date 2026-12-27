#!/usr/bin/env bash
# deploy.sh — publish app/ to the root of gh-pages. There is no build: the files are the app.
#   ./deploy.sh --dry   make the site in a temporary folder, check it, publish nothing
#   ./deploy.sh         run the tests, then publish
# hive/ on the live site is the test version of Bizzing Hive, put there from its own repository: it is left alone and not counted.
# It refuses a dirty tree, a commit that is not on GitHub, a live site this commit does not contain, or a file count that is off.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"; cd "$ROOT"
SHA="$(git rev-parse --short=9 HEAD)"; SITE="$(mktemp -d)"; WORK="$(mktemp -d)"
trap 'git worktree remove --force "$WORK" 2>/dev/null || true; rm -rf "$SITE" "$WORK"' EXIT
[ -z "$(git status --porcelain)" ] || { echo "REFUSING: there is uncommitted work" >&2; exit 1; }

git archive HEAD app | tar -x -C "$SITE" --strip-components=1
touch "$SITE/.nojekyll"
sed -i "s/?v=dev/?v=$SHA/g; s/BT_V='dev'/BT_V='$SHA'/" "$SITE/index.html" "$SITE/privacy.html"
if grep -q "v=dev\|'dev'" "$SITE/index.html" "$SITE/privacy.html"; then echo "REFUSING: a page still carries the dev stamp" >&2; exit 1; fi
WANT=$(find "$SITE" -type f | wc -l)
if [ "${1:-}" = "--dry" ]; then echo "would publish $WANT files, $(du -sh "$SITE" | cut -f1), stamped $SHA"; exit 0; fi

npm test && npm run check
git fetch --quiet origin
git branch -r --contains HEAD | grep -q . || { echo "REFUSING: push this commit first" >&2; exit 1; }
if git show-ref --verify --quiet refs/remotes/origin/gh-pages; then
  LIVE="$(git log --format=%B origin/gh-pages | sed -n 's/^Built from \([0-9a-f]*\).*/\1/p' | head -1)"
  { [ -n "$LIVE" ] && git merge-base --is-ancestor "$LIVE" HEAD; } || { echo "REFUSING: the live site was built from ${LIVE:-an unknown commit}, which is not in this one. Merge it first" >&2; exit 1; }
  git worktree add --quiet --detach "$WORK" origin/gh-pages; git -C "$WORK" checkout --quiet -B gh-pages
else git worktree add --quiet --detach "$WORK"; git -C "$WORK" checkout --quiet --orphan gh-pages; fi
find "$WORK" -mindepth 1 -maxdepth 1 ! -name .git ! -name hive -exec rm -rf {} +
cp -r "$SITE"/. "$WORK"/; git -C "$WORK" add -A
GOT=$(git -C "$WORK" ls-files --cached | grep -vc '^"\?hive/')
[ "$WANT" -eq "$GOT" ] || { echo "REFUSING: made $WANT files, staged $GOT" >&2; exit 1; }
if git -C "$WORK" diff --cached --quiet 2>/dev/null; then echo "nothing changed"; exit 0; fi
git -C "$WORK" commit -q -m "Deploy Bizzing Trivia

Built from $SHA

Co-Authored-By: Claude <noreply@anthropic.com>"
git -C "$WORK" push -q origin gh-pages
echo "published $GOT files → https://aayuvis.github.io/Bizzing-Trivia/"
