"""Guards the weekly-edition decision: this repository does not collect research on its own schedule.

Routine collection runs once a week in the ICU Knowledge Map repository. If this repository also collected on
a schedule, the same research would be collected twice and every changed run would start a Vercel build.
"""

import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORKFLOWS = ROOT / ".github" / "workflows"


def triggers(text: str) -> str:
    """The text of a workflow's top-level `on:` block, comments removed."""
    lines = [re.sub(r"\s+#.*$", "", line) for line in text.splitlines() if not line.lstrip().startswith("#")]
    body = "\n".join(lines)
    match = re.search(r"^on:\s*\n(?P<block>(?:[ \t]+.*\n|\n)+)", body + "\n", re.M)
    return match.group("block") if match else ""


class SinglePipelineTests(unittest.TestCase):
    def test_no_workflow_collects_research_on_a_schedule(self):
        scheduled = [p.name for p in WORKFLOWS.glob("*.yml") if re.search(r"^\s+schedule:", triggers(p.read_text(encoding="utf-8")), re.M)]
        self.assertEqual(scheduled, [], "research is collected by the ICU Knowledge Map weekly edition, not here")

    def test_the_literature_update_is_manual_and_cannot_rerun_itself(self):
        block = triggers((WORKFLOWS / "update.yml").read_text(encoding="utf-8"))
        self.assertIn("workflow_dispatch", block)
        self.assertNotIn("schedule", block)
        self.assertNotIn("push", block, "a push trigger would run a collection whenever this workflow file is edited")

    def test_the_standalone_site_does_not_promise_a_daily_refresh(self):
        for name in ("index.html", "app.js"):
            text = (ROOT / name).read_text(encoding="utf-8")
            self.assertNotRegex(text, r"(?i)updates daily|curated daily|Daily-updated|daily refresh", name)

    def test_the_service_worker_cache_was_bumped_with_the_wording(self):
        self.assertNotIn('VERSION = "v2"', (ROOT / "sw.js").read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
