#!/usr/bin/env bash
# Deploy td to the Hetzner box.
#
# Usage: bash deploy/deploy.sh
#
# Pushes main to GitHub and resets the server checkout to it. The site is
# static: Caddy serves /srv/td/dist, which the pre-commit hook builds and
# commits, so there's nothing to build or restart on the server.
set -euo pipefail

SSH_HOST="root@46.225.17.228"
SSH_KEY="$HOME/.ssh/id_ed25519_personal"
SERVER_PATH="/srv/td"
SITE="https://td.johng.me"

cyan() { printf '\033[36m%s\033[0m\n' "$*"; }
red()  { printf '\033[31m%s\033[0m\n' "$*"; }

cd "$(dirname "$0")/.."

if ! git diff --quiet || ! git diff --cached --quiet; then
  red "Uncommitted changes won't be deployed — only committed work ships:"
  git status --short --untracked-files=no
fi

BRANCH=$(git rev-parse --abbrev-ref HEAD)

if [ "$BRANCH" != "main" ]; then
  red "On $BRANCH — only main can be deployed. Merge into main first."
  exit 1
fi
LOCAL_SHA=$(git rev-parse HEAD)

cyan "==> Pushing $BRANCH to origin"
git push origin "$BRANCH"

cyan "==> Deploying $LOCAL_SHA on $SSH_HOST"
ssh -i "$SSH_KEY" "$SSH_HOST" "
  set -e
  cd $SERVER_PATH
  git fetch --quiet origin
  git reset --hard origin/$BRANCH
"

cyan "==> Verifying"
BUNDLE=$(git show HEAD:dist/index.html | grep -o 'assets/index-[^"]*\.js')
for path in / "/$BUNDLE"; do
  code=$(curl -s -o /dev/null -w '%{http_code}' "$SITE$path")
  printf '  %s  %s\n' "$code" "$path"
  [ "$code" = "200" ] || { red "$path returned $code"; exit 1; }
done

REMOTE_SHA=$(ssh -i "$SSH_KEY" "$SSH_HOST" "git -C $SERVER_PATH rev-parse HEAD")
if [ "$REMOTE_SHA" = "$LOCAL_SHA" ]; then
  cyan "==> Live SHA matches local: $LOCAL_SHA"
else
  red "Live SHA $REMOTE_SHA != local $LOCAL_SHA"
  exit 1
fi

cyan "==> Done"
