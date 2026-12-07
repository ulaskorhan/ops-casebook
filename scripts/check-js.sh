#!/usr/bin/env bash
# Check that every JavaScript file of the site parses, so a typo can never blank the live page.
# Uses macOS's built-in JavaScript engine (osascript), so Node.js is not needed.
# Run it by hand with: scripts/check-js.sh  (the pre-push hook runs it before every git push)
set -euo pipefail

# Work from the repository root, wherever the script is started from.
cd "$(dirname "${BASH_SOURCE[0]}")/.."

failures=0

for file in js/*.js; do
    # The JavaScript below reads the file and compiles it without running it.
    # new Function(text) throws a SyntaxError if the code is invalid; that makes osascript exit with an error.
    if result="$(osascript -l JavaScript - "${file}" 2>&1 <<'EOF'
ObjC.import("Foundation");
function run(argv) {
    const text = $.NSString.stringWithContentsOfFileEncodingError(argv[0], $.NSUTF8StringEncoding, null).js;
    new Function(text);
    return "ok";
}
EOF
    )"; then
        echo "[ OK ] ${file}"
    else
        echo "[FAIL] ${file}: ${result}"
        failures=$((failures + 1))
    fi
done

# Exit code 0 only if every file parsed. A non-zero exit stops git push.
[[ "${failures}" -eq 0 ]]
