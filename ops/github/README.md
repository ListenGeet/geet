# GitHub baseline handoff

These settings payloads and the guarded `gh api` script are prepared for manual owner review. No GitHub settings have been changed by this work.

The script requires PowerShell and the GitHub CLI, and makes no API calls unless passed `-Apply` and the operator confirms the prompt. Apply only after W4 adds the `all-checks` job. Review the ruleset and security payloads first.

`dependabot-gradle.yml` is a staged update block for the future Android app at `apps/android`; add it to `.github/dependabot.yml` after W14 creates the Gradle project.

The repository does not expose a verified maintainer user or team for CODEOWNERS. Fill in `.github/CODEOWNERS` with the owner-selected GitHub username or team before requiring code-owner approval.

The canonical files are in `.github/`: the CodeQL workflow, security contact link, support issue form, CODEOWNERS placeholder, and existing bug/feature forms, Dependabot npm/actions config, and pull request template. The repo-managed files take effect only after their PR is merged; the settings script remains a separate manual action.
