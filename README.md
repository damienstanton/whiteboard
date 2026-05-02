# /harness-kit

A repo template and skill refinement framework for AI engineering with Claude Code. An RL system to semi-autonomously improve its skillset over time. A new kind of development workflow:

1. Install: `bash <(gh api 'repos/damienstanton/harness-kit/contents/.claude/scripts/install.sh?ref=v0.2.0' --jq '.content | @base64d')`
2. Run: `/hello` to orient yourself, then `/new-task <description>` to plan your first feature
3. Monitor and steer on GitHub or in `claude`

Requirements: `git`, `gh`, `jq`, GitHub VCS.
