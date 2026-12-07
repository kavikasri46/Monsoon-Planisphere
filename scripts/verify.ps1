$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
  $html = Get-Content -Raw 'index.html'
  $ui = Get-Content -Raw 'js/ui.js'
  $game = Get-Content -Raw 'js/game.js'
  $levels = Get-Content -Raw 'js/levels.js'

  # 1. Verify all linked assets exist
  $assets = [regex]::Matches($html, '(?:src|href)="([^"]+)"') | ForEach-Object { $_.Groups[1].Value }
  foreach ($asset in $assets) {
    if (-not (Test-Path $asset)) {
      throw "Missing asset referenced in index.html: $asset"
    }
  }

  # 2. Verify script load order (constants before game)
  $scripts = @([regex]::Matches($html, 'src="([^"]+)"') | ForEach-Object { $_.Groups[1].Value })
  $idxConst = [Array]::IndexOf($scripts, 'js/constants.js')
  $idxGame = [Array]::IndexOf($scripts, 'js/game.js')
  if ($idxConst -lt 0 -or $idxGame -lt 0 -or $idxConst -gt $idxGame) {
    throw "Invalid script load order in index.html"
  }

  # 3. Verify no duplicate IDs in index.html
  $htmlIds = [regex]::Matches($html, '\sid="([^"]+)"') | ForEach-Object { $_.Groups[1].Value }
  $dups = $htmlIds | Group-Object | Where-Object { $_.Count -gt 1 }
  if ($dups) {
    throw ("Duplicate DOM IDs found: " + (($dups | ForEach-Object { $_.Name }) -join ', '))
  }

  # 4. Verify all DOM IDs referenced in JS exist in index.html
  $jsIds = [regex]::Matches($ui + "`n" + $game, "getElementById\('([^']+)'\)") |
    ForEach-Object { $_.Groups[1].Value } |
    Sort-Object -Unique
  foreach ($id in $jsIds) {
    if ($htmlIds -notcontains $id) {
      throw "Missing DOM ID in index.html: $id"
    }
  }

  # 5. Verify all 5 levels & 10-second water cycle rule
  $waterMatches = [regex]::Matches($levels, 'waterInterval:\s*(\d+)')
  if ($waterMatches.Count -ne 5) {
    throw "Expected 5 levels with waterInterval, found $($waterMatches.Count)"
  }
  foreach ($m in $waterMatches) {
    if ([int]$m.Groups[1].Value -ne 10) {
      throw "Expected waterInterval: 10, found $($m.Groups[1].Value)"
    }
  }

  Write-Output "PASS: Verified $($assets.Count) assets, $($jsIds.Count) DOM IDs, 0 duplicates, and $($waterMatches.Count) levels with 10s water cycle."
} finally {
  Pop-Location
}
