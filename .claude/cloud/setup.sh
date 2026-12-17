#!/usr/bin/env bash
# Cloud VM setup for the-night-house (TASK-11 cloud-suite adoption), run once by
# .claude/cloud/step0.md. The shape follows the adopted setups (leket's node
# provisioning, machloket-client's env file, etzah-mcp-server's guards): print what
# the VM has, install what the gate chain needs, write /tmp/cloud-env.sh. The gate
# is `pnpm build` (astro check && vitest run && astro build); there is no browser
# tier (vitest runs in node; astro:assets' sharp uses prebuilt NAPI binaries), so
# the suite runs as root in the checkout and no test user exists here.
# Exit 0 = env file written; 1 = the toolchain could not be provisioned (the env
# file is removed or never written — a stale one from an earlier run must not
# survive); 2 = refused (the dev machine's hostname, or a path under its home).
set -u
envf=${CLOUD_ENV_FILE:-/tmp/cloud-env.sh}
local_host=${CLOUD_SETUP_LOCAL_HOST:-steamdeck}
owner_user=${CLOUD_SETUP_OWNER_USER:-deck}   # the dev machine's username; its home must never be a repo path here
deck_home="/home/$owner_user"
case "$(uname -n)" in "$local_host") echo "cloud setup: refusing on the dev machine ($(uname -n))" >&2; exit 2 ;; esac
for p in "$(pwd -P)"; do
  case "$p" in "$deck_home"|"$deck_home"/*) echo "cloud setup: refusing a path under the dev machine's home ($deck_home)" >&2; exit 2 ;; esac
done

echo "== host"
uname -n; nproc; . /etc/os-release 2>/dev/null && echo "$PRETTY_NAME"
nv=$(command -v node >/dev/null && node --version 2>/dev/null) || nv=
echo "node: ${nv:-MISSING}"
echo "npm: $(command -v npm >/dev/null && npm --version 2>&1 || echo MISSING)"
echo "pnpm: $(command -v pnpm >/dev/null && pnpm --version 2>&1 || echo MISSING)"
for t in git tar sha256sum pgrep free; do
  printf '%s: %s\n' "$t" "$(command -v "$t" || echo MISSING)"
done

echo "== installs (best effort)"
# pgrep: suite.md's timeout protocol; free: host.txt. curl matters below (the node
# tarball); wget is its fallback. Failures are reported, never fatal.
need=()
command -v pgrep >/dev/null || command -v free >/dev/null || need+=(procps)
{ [ -x /usr/bin/free ] || command -v free >/dev/null; } || need+=(procps)
command -v curl >/dev/null || command -v wget >/dev/null || need+=(curl)
if [ ${#need[@]} -gt 0 ] && command -v apt-get >/dev/null; then
  sudo=; [ "$(id -u)" = 0 ] || sudo=sudo
  timeout 120 $sudo apt-get update -qq >/dev/null 2>&1 || echo "apt-get update failed (continuing; installs may fail)"
  for p in "${need[@]}"; do
    if timeout 180 $sudo apt-get install -y -qq "$p" >/dev/null 2>&1; then echo "installed $p"
    else echo "install FAILED: $p"; fi
  done
elif [ ${#need[@]} -gt 0 ]; then
  echo "no apt-get; still missing: ${need[*]}"
fi

# --- node -----------------------------------------------------------------
# engines is >=24 and the deploy CI runs the 24 major; the base image shipped
# v22.23.5 on 11-27 (leket's adoption run), so a system node outside the 24 major
# gets the pinned tarball — the same pinned tarball and sha256 leket proved on the
# VM, so a nodejs.org-side change fails closed. A prefix setup provisioned wins
# over whatever PATH says: a setup re-run after sourcing the env file sees the
# provisioned node as the "system" node and would otherwise rewrite the env file
# without the PATH line, silently reverting later steps to the image's node.
nh_node_major() {   # print the major of a `node --version` string; nothing unless vNN.NN…
  case $1 in v[0-9]*.[0-9]*.[0-9]*) v=${1#v}; echo "${v%%.*}" ;; esac
}
nh_node_path_line() {   # $1 = provisioned prefix; the env file's PATH export, %q-quoted
  printf 'export PATH=%q:$PATH\n' "$1/bin"
}
nh_install_node_prefix() {   # $1 = pinned tarball; $2 = prefix; $3 = expected version
  # Replace-or-create rules (leket's seam-extracted installer, marker renamed): a
  # symlink is never an owned entry whatever it points at; a caller-supplied file,
  # dangling link, or unmarked directory is refused, never deleted; only a real
  # directory carrying the marker is replaced. On any failure after mkdir, a prefix
  # this invocation created is removed so the next run can retry instead of
  # refusing a markerless partial. Trailing slashes are stripped before every
  # check: `[ -L "link/"` resolves through the link and would miss the symlink
  # this exists to catch.
  local tgz=$1 want=$3 created_prefix= nout= prefix=$2
  while [ "$prefix" != / ] && [ "${prefix%/}" != "$prefix" ]; do prefix=${prefix%/}; done
  if [ -L "$prefix" ]; then
    echo "node install FAILED: $prefix is a symlink; refusing to replace it"
    return 1
  fi
  if [ -e "$prefix" ] && { [ ! -d "$prefix" ] || [ ! -f "$prefix/.nh-cloud-node" ]; }; then
    echo "node install FAILED: $prefix exists and is not a setup-provisioned node (no .nh-cloud-node marker); refusing to replace it"
    return 1
  fi
  if [ -e "$prefix" ]; then   # symlinks (dangling included) already returned above
    rm -rf -- "$prefix" || { echo "node install FAILED: remove the old $prefix"; return 1; }
  fi
  if ! mkdir -p -- "$prefix"; then
    echo "node install FAILED: create $prefix"
    return 1
  fi
  created_prefix=1
  if ! tar -xzf "$tgz" -C "$prefix" --strip-components=1; then
    echo "node install FAILED: unpack into $prefix"
  elif ! nout=$("$prefix/bin/node" --version 2>/dev/null) || [ "$nout" != "$want" ]; then
    echo "node install FAILED: $prefix/bin/node does not report $want (binary or library mismatch)"
  elif ! echo "$want" > "$prefix/.nh-cloud-node"; then
    echo "node install FAILED: write the version marker into $prefix"
  else
    return 0
  fi
  if [ -n "$created_prefix" ] && [ -d "$prefix" ]; then
    if rm -rf -- "$prefix"; then
      echo "node: removed the partial $prefix this run created; the next run re-provisions"
    else
      echo "node install FAILED: remove the partial prefix $prefix by hand before the next run"
    fi
  fi
  return 1
}

nodepathline=   # non-empty when a provisioned prefix leads PATH; exported via the env file
nodeprefix=${CLOUD_NODE_PREFIX:-/usr/local/lib/nh-cloud-node24}
# Strip trailing slashes before validation so slash-only input like `//` is rejected
# as `/`; the reuse probe, the PATH prefix and the env-file line all use one spelling.
while [ "$nodeprefix" != / ] && [ "${nodeprefix%/}" != "$nodeprefix" ]; do nodeprefix=${nodeprefix%/}; done
case $nodeprefix in
  /) echo "cloud setup: CLOUD_NODE_PREFIX must not be /; refusing" >&2; rm -f -- "$envf"; exit 1 ;;
  *:*) echo "cloud setup: CLOUD_NODE_PREFIX must not contain a colon (the PATH separator); got: $nodeprefix; refusing" >&2; rm -f -- "$envf"; exit 1 ;;
  /*) ;;
  *) echo "cloud setup: CLOUD_NODE_PREFIX must be an absolute path; got: $nodeprefix; refusing" >&2; rm -f -- "$envf"; exit 1 ;;
esac
nver=v24.21.0   # the 24 major engines and CI want; pinned, not a knob (the sha below is pinned to it)
if have=$("$nodeprefix/bin/node" --version 2>/dev/null) && [ "$have" = "$nver" ]; then
  export PATH="$nodeprefix/bin:$PATH"
  nodepathline=$(nh_node_path_line "$nodeprefix")
  echo "node: PATH leads with $nodeprefix/bin ($nver); provisioning skipped"
elif [ "$(nh_node_major "${nv:-}")" != 24 ]; then
  dlc=
  if command -v curl >/dev/null; then dlc="curl -fsSL --retry 2 -o"
  elif command -v wget >/dev/null; then dlc="wget -q -O"
  fi
  dlp=$(mktemp -d) || dlp=
  ok=1
  if [ -z "$dlc" ]; then echo "node install FAILED: no curl or wget on PATH"; ok=
  elif [ -z "$dlp" ]; then echo "node install FAILED: no temp dir"; ok=
  elif [ "$(uname -m)" != x86_64 ]; then echo "node install FAILED: unsupported arch $(uname -m) (the pinned tarball is linux-x64)"; ok=
  fi
  tgz=node-$nver-linux-x64.tar.gz
  # sha256 pinned from nodejs.org's SHASUMS256 (leket's pin, proven on the VM), so
  # "the same pinned tarball every run" is literal. timeout bounds the fetch so a
  # stalled dist server cannot eat the step-0 Bash call's cap before the FAILED
  # line lands in cloud-setup.out.
  sha=6e1db87ef58b8819e5d5402eff1536491b18edd8eb7bee5ef7897876e88dc5ff
  if [ "$ok" = 1 ]; then
    if ! timeout 180 $dlc "$dlp/$tgz" "https://nodejs.org/dist/$nver/$tgz"; then
      echo "node install FAILED: download of $nver"; ok=
    elif ! printf '%s  %s\n' "$sha" "$tgz" | (cd "$dlp" && sha256sum -c -); then
      echo "node install FAILED: sha256 of $tgz (want $sha)"; ok=
    fi
  fi
  if [ "$ok" = 1 ]; then
    if ! nh_install_node_prefix "$dlp/$tgz" "$nodeprefix" "$nver"; then ok=; fi
  fi
  [ -z "$dlp" ] || rm -rf "$dlp"
  if [ "$ok" = 1 ]; then
    export PATH="$nodeprefix/bin:$PATH"
    nodepathline=$(nh_node_path_line "$nodeprefix")
    echo "node: system was ${nv:-absent}; installed $nver at $nodeprefix (node now reports $(node --version))"
  else
    echo "node: VERSION PROBLEM (system ${nv:-absent}; provisioning $nver failed): stop and report"
    rm -f -- "$envf"   # no env file, no suite run — a stale one from an earlier run must not survive
    exit 1
  fi
else
  echo "node: system node is the 24 major ($nv); provisioning skipped"
fi

# --- pnpm -----------------------------------------------------------------
# package.json's packageManager pin is the source of truth: read it from the file
# (a bump moves the install with it), never from a second copy here.
echo "== pnpm"
pin=$(node -p 'require("./package.json").packageManager') || { echo "packageManager FAILED: cannot read package.json"; rm -f -- "$envf"; exit 1; }
case $pin in
  pnpm@*) pv=${pin#pnpm@} ;;
  *) echo "packageManager FAILED: unexpected pin '$pin' (want pnpm@X.Y.Z)"; rm -f -- "$envf"; exit 1 ;;
esac
if have=$(pnpm --version 2>/dev/null) && [ "$have" = "$pv" ]; then
  echo "pnpm: $pv already active"
else
  if timeout 180 npm install -g --silent "pnpm@$pv" && have=$(pnpm --version 2>/dev/null) && [ "$have" = "$pv" ]; then
    echo "installed pnpm@$pv"
  else
    echo "pnpm install FAILED: npm install -g pnpm@$pv"; rm -f -- "$envf"; exit 1
  fi
fi

echo "== deps"
timeout 300 pnpm install --frozen-lockfile || { rc=$?; echo "pnpm install FAILED (status $rc): timeout 300 pnpm install --frozen-lockfile"; rm -f -- "$envf"; exit 1; }

echo "== smoke"
echo "node $(node --version), pnpm $(pnpm --version)"
timeout 60 pnpm exec astro --version || echo "smoke FAILED: pnpm exec astro --version"

# --- env file ---------------------------------------------------------------
tmp=$(mktemp "$envf.XXXXXX") || { echo "cloud setup: can't create a temp file beside $envf" >&2; exit 1; }
{
  echo "# written by .claude/cloud/setup.sh; source before running repo tools"
  # When setup provisioned node, this line is why every step that sources the file
  # runs the provisioned node, not the system one. Source the file even when it
  # carries only comments, so the pattern holds when it grows its next export.
  [ -n "$nodepathline" ] && printf '%s' "$nodepathline"
  true
} > "$tmp" && mv -f "$tmp" "$envf" || { rm -f "$tmp"; echo "cloud setup: can't write $envf" >&2; exit 1; }
echo "== env file $envf"
cat "$envf"
echo "cloud setup: ok"
