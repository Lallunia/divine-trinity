#!/bin/sh
# Install the native components for the isolated Apple Silicon preview.
set -eu
[ "$(uname -sm)" = "Darwin arm64" ] || { echo "This installer requires Apple Silicon macOS."; exit 1; }
brew install postgresql@17 postgrest node@24
preview_bin="$HOME/Library/Application Support/DivineTrinityJourney/bin"
umask 077
mkdir -p "$preview_bin"
cd "$preview_bin"
curl -fsSL "https://github.com/supabase/auth/releases/download/v2.199.0/auth-v2.199.0-darwin-arm64.tar.gz" -o auth.tgz
curl -fsSL "https://github.com/axllent/mailpit/releases/download/v1.34.1/mailpit-darwin-arm64.tar.gz" -o mailpit.tgz
shasum -a 256 -c <<'DIGESTS'
e7badf9d61a3d666a814b3da8923cf19a6581707bdbee39f35988c05724b67b0  auth.tgz
78d38a3a625d52133cc1542fda6f2936eae9e27b21996b89ca777a85d906144e  mailpit.tgz
DIGESTS
tar -xzf auth.tgz
tar -xzf mailpit.tgz
