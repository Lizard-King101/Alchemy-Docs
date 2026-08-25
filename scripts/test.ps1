param([switch]$UI)
$ErrorActionPreference = "Stop"
if ($UI) {
  python "$PSScriptRoot/test_all.py" --ui
} else {
  python "$PSScriptRoot/test_all.py"
}
