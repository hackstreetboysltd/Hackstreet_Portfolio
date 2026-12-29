#!/bin/bash
set -euo pipefail

# Usage: ./push.sh "your commit message"
# Commits on Kakai, merges origin/Staging into Kakai, pushes Kakai,
# merges Kakai into Staging and pushes Staging, then merges Staging
# into main and pushes main. Vercel production deploys from main.
# If a merge hits conflicts, lists them and waits so you can resolve
# (or abort) before the script continues.

if [ -z "${1:-}" ]; then
  echo "Error: Please provide a commit message."
  echo "Usage: ./push.sh \"your commit message\""
  exit 1
fi

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

BRANCH="Kakai"
STAGING="Staging"
PRODUCTION="main"
EXPECTED_REMOTE="hackstreetboysltd/Hackstreet_Portfolio"
COMMIT_MSG="$1"

# Match internal-app: push/commit as the kakaiking GitHub account.
PUSH_NAME="kakaiking"
PUSH_EMAIL="kakaiteclimited@gmail.com"
export GIT_AUTHOR_NAME="$PUSH_NAME"
export GIT_AUTHOR_EMAIL="$PUSH_EMAIL"
export GIT_COMMITTER_NAME="$PUSH_NAME"
export GIT_COMMITTER_EMAIL="$PUSH_EMAIL"
if [ -f "${HOME}/.ssh/id_ed25519" ]; then
  export GIT_SSH_COMMAND="ssh -i ${HOME}/.ssh/id_ed25519 -o IdentitiesOnly=yes"
fi

die() {
  echo "Error: $*" >&2
  exit 1
}

unmerged_files() {
  git diff --name-only --diff-filter=U 2>/dev/null || true
}

merge_in_progress() {
  [ -f "$(git rev-parse --git-path MERGE_HEAD)" ]
}

unstage_env_files() {
  local staged_env
  staged_env="$(git diff --cached --name-only | grep -E '(^|/)\.env($|\.)' | grep -v '\.env\.example$' || true)"
  if [ -n "$staged_env" ]; then
    while IFS= read -r f; do
      [ -n "$f" ] || continue
      git reset -q HEAD -- "$f" || true
    done <<< "$staged_env"
    echo ">> Skipped env file(s) (not committed)."
  fi
}

ensure_clean_for_checkout() {
  if ! git diff --quiet || ! git diff --cached --quiet; then
    die "working tree is dirty — commit or stash before switching branches.
$(git status -sb)"
  fi
}

# After a failed merge: list conflicts and let the user resolve or abort.
# Returns 0 when the merge is completed, 1 if aborted.
resolve_merge_conflicts() {
  local into="$1"
  local from="$2"
  local note="${3:-}"

  echo
  echo "!! Merge conflicts while merging ${from} → ${into}"
  if [ -n "$note" ]; then
    echo "!! ${note}"
  fi
  echo

  while true; do
    local conflicts
    conflicts="$(unmerged_files)"

    if [ -z "$conflicts" ]; then
      if merge_in_progress; then
        unstage_env_files
        echo ">> No remaining conflict markers — completing merge commit..."
        if ! git commit --no-edit; then
          echo ">> Merge commit failed. Stage resolved files, then press c again."
          continue
        fi
      fi
      echo ">> Merge ${from} → ${into} completed."
      return 0
    fi

    echo "Conflicted files:"
    echo "$conflicts" | sed 's/^/  - /'
    echo
    echo "Resolve them in your editor, then:"
    echo "  c  — stage resolved files and continue this merge"
    echo "  s  — show git status"
    echo "  a  — abort this merge and stop"
    echo
    printf "Choice [c/s/a]: "
    # /dev/tty so this still works if stdin is redirected
    local choice
    if ! read -r choice </dev/tty; then
      die "no TTY to resolve conflicts — aborting merge.
Run: git merge --abort
Then fix conflicts manually and re-run ./push.sh \"...\""
    fi

    case "$choice" in
      c|C|continue|Continue)
        echo ">> Staging resolved paths..."
        # Stage only previously unmerged paths that still exist / were fixed.
        while IFS= read -r f; do
          [ -n "$f" ] || continue
          if [ -e "$f" ]; then
            git add -- "$f"
          else
            git rm -f -- "$f" 2>/dev/null || git add -- "$f" || true
          fi
        done <<< "$conflicts"
        unstage_env_files

        if [ -n "$(unmerged_files)" ]; then
          echo ">> Still have unmerged paths — finish resolving, then choose c again."
          continue
        fi

        if merge_in_progress; then
          echo ">> Completing merge commit..."
          git commit --no-edit
        fi
        echo ">> Merge ${from} → ${into} completed."
        return 0
        ;;
      s|S|status)
        git status
        ;;
      a|A|abort|Abort)
        echo ">> Aborting merge ${from} → ${into}..."
        git merge --abort
        return 1
        ;;
      *)
        echo "Unknown choice '${choice}'. Use c, s, or a."
        ;;
    esac
  done
}

run_merge() {
  local into="$1"
  local from_ref="$2"
  local from_label="$3"
  local note="${4:-}"

  echo ">> Merging ${from_label} into ${into}..."
  if git merge --no-edit "$from_ref"; then
    echo ">> Merge clean — no conflicts."
    return 0
  fi

  if [ -z "$(unmerged_files)" ] && ! merge_in_progress; then
    die "merge ${from_label} → ${into} failed for a non-conflict reason.
$(git status -sb)"
  fi

  if ! resolve_merge_conflicts "$into" "$from_label" "$note"; then
    die "merge aborted. On branch $(git rev-parse --abbrev-ref HEAD). Re-run when ready:
  ./push.sh \"${COMMIT_MSG}\""
  fi
}

ensure_local_branch() {
  local name="$1"
  if git show-ref --verify --quiet "refs/heads/${name}"; then
    return 0
  fi
  if git show-ref --verify --quiet "refs/remotes/origin/${name}"; then
    echo ">> Creating local ${name} from origin/${name}..."
    git branch --track "$name" "origin/${name}"
    return 0
  fi
  local base="HEAD"
  if git show-ref --verify --quiet "refs/remotes/origin/main"; then
    base="origin/main"
  elif git show-ref --verify --quiet "refs/heads/main"; then
    base="main"
  fi
  echo ">> Creating local ${name} from ${base}..."
  git branch "$name" "$base"
}

origin_url="$(git remote get-url origin 2>/dev/null || true)"
if [ -z "$origin_url" ] || [[ "$origin_url" != *"$EXPECTED_REMOTE"* ]]; then
  die "origin must point at $EXPECTED_REMOTE (got: ${origin_url:-none})."
fi

current="$(git rev-parse --abbrev-ref HEAD)"
if [ "$current" = "HEAD" ]; then
  die "detached HEAD — check out a branch first."
fi

if merge_in_progress; then
  die "a merge is already in progress on ${current}.
Finish it (resolve + git commit) or abort (git merge --abort), then re-run."
fi

echo ">> Fetching origin..."
git fetch origin

ensure_local_branch "$BRANCH"
ensure_local_branch "$STAGING"
ensure_local_branch "$PRODUCTION"

if [ "$current" != "$BRANCH" ]; then
  echo ">> Switching to ${BRANCH} (was on ${current})..."
  ensure_clean_for_checkout
  git checkout "$BRANCH"
fi

echo ">> Branch: ${BRANCH}"

echo ">> Adding files..."
git add .
unstage_env_files

if git diff --cached --quiet; then
  echo ">> No file changes to commit."
else
  echo ">> Committing as ${PUSH_NAME} <${PUSH_EMAIL}>..."
  git commit -m "$COMMIT_MSG"
fi

echo ">> Fetching origin..."
git fetch origin

if ! git show-ref --verify --quiet "refs/remotes/origin/${STAGING}"; then
  echo ">> origin/${STAGING} not found — publishing ${STAGING} for the first time..."
  git push -u origin "$STAGING"
  git fetch origin
fi

if ! git show-ref --verify --quiet "refs/remotes/origin/${STAGING}"; then
  die "origin/${STAGING} not found after fetch."
fi

run_merge "$BRANCH" "origin/${STAGING}" "origin/${STAGING}" \
  "Nothing has been pushed yet — safe to abort."

commit="$(git rev-parse --short HEAD)"
echo ">> Pushing ${commit} to origin/${BRANCH} as ${PUSH_NAME}..."
git push -u origin "$BRANCH"

echo ">> Updating ${STAGING} with ${BRANCH}..."
ensure_clean_for_checkout
git checkout "$STAGING"

echo ">> Fast-forwarding ${STAGING} from origin..."
if ! git pull --ff-only origin "$STAGING"; then
  echo ">> Fast-forward not possible — merging origin/${STAGING} instead..."
  if ! git pull --no-rebase origin "$STAGING"; then
    run_merge "$STAGING" "origin/${STAGING}" "origin/${STAGING}" \
      "origin/${BRANCH} was already pushed (${commit}). Abort only undoes the Staging update."
  fi
fi

run_merge "$STAGING" "$BRANCH" "$BRANCH" \
  "origin/${BRANCH} was already pushed (${commit}). Fix conflicts here, or abort and leave Staging unchanged."

staging_commit="$(git rev-parse --short HEAD)"
echo ">> Pushing ${staging_commit} to origin/${STAGING}..."
git push -u origin "$STAGING"

echo ">> Updating ${PRODUCTION} with ${STAGING}..."
ensure_clean_for_checkout
git checkout "$PRODUCTION"

echo ">> Fast-forwarding ${PRODUCTION} from origin..."
if ! git pull --ff-only origin "$PRODUCTION"; then
  echo ">> Fast-forward not possible — merging origin/${PRODUCTION} instead..."
  if ! git pull --no-rebase origin "$PRODUCTION"; then
    run_merge "$PRODUCTION" "origin/${PRODUCTION}" "origin/${PRODUCTION}" \
      "origin/${STAGING} was already pushed (${staging_commit}). Abort only undoes the ${PRODUCTION} update."
  fi
fi

run_merge "$PRODUCTION" "$STAGING" "$STAGING" \
  "origin/${STAGING} was already pushed (${staging_commit}). Fix conflicts here, or abort and leave ${PRODUCTION} unchanged."

production_commit="$(git rev-parse --short HEAD)"
echo ">> Pushing ${production_commit} to origin/${PRODUCTION}..."
git push -u origin "$PRODUCTION"
echo ">> Production deploy starts from origin/${PRODUCTION} on Vercel."

echo ">> Returning to ${BRANCH}..."
git checkout "$BRANCH"

echo ">> Done."
echo ">> Pushed ${commit} → origin/${BRANCH}"
echo ">> Merged into origin/${STAGING} (${staging_commit})"
echo ">> Merged into origin/${PRODUCTION} (${production_commit})"
echo ">> Production: https://hackstreet-portfolio.vercel.app"
