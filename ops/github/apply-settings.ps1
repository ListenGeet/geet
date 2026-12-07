param(
    [string]$Repository = 'ListenGeet/geet',
    [switch]$Apply
)

$ErrorActionPreference = 'Stop'

if (-not $Apply) {
    Write-Output 'Dry run only: no GitHub API calls were made.'
    Write-Output 'Review the JSON payloads, then rerun with -Apply to continue.'
    exit 0
}

$confirmation = Read-Host "Type APPLY to update $Repository"
if ($confirmation -cne 'APPLY') {
    throw 'Confirmation did not match; no GitHub API calls were made.'
}

$rulesetPath = Join-Path $PSScriptRoot 'ruleset-main.json'
$securityPath = Join-Path $PSScriptRoot 'security-settings.json'

if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
    throw 'GitHub CLI (gh) is required.'
}

$existingIds = @(
    & gh api "repos/$Repository/rulesets?per_page=100" --jq '.[] | select(.name == "geet-main-protection") | .id'
)
if ($LASTEXITCODE -ne 0) {
    throw "Unable to list rulesets for $Repository."
}
if ($existingIds.Count -gt 1) {
    throw "Multiple geet-main-protection rulesets exist for $Repository; resolve them manually."
}

if ($existingIds.Count -eq 1) {
    $rulesetId = [string]$existingIds[0]
    & gh api --method PUT "repos/$Repository/rulesets/$rulesetId" --input $rulesetPath
} else {
    & gh api --method POST "repos/$Repository/rulesets" --input $rulesetPath
}
if ($LASTEXITCODE -ne 0) {
    throw "Unable to apply the main ruleset to $Repository."
}

& gh api --method PATCH "repos/$Repository" --input $securityPath
if ($LASTEXITCODE -ne 0) {
    throw "Unable to enable secret scanning and push protection for $Repository."
}

& gh api --method PUT "repos/$Repository/private-vulnerability-reporting"
if ($LASTEXITCODE -ne 0) {
    throw "Unable to enable private vulnerability reporting for $Repository."
}

Write-Output "GitHub baseline settings applied to $Repository."
