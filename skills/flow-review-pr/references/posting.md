# Posting to GitHub

Post only when asked. A review can't be quietly taken back, because GitHub emails it.

## Before posting

1. Fetch the head commit and every page of reviews, comments and threads again.
2. If the head moved, stop. Review the new commits first.
3. If someone already raised a point, don't open a second thread. Reply to theirs only when you
   have new evidence.
4. Remove secrets, personal data, local paths and internal links from the whole text, not only
   from quoted output.
5. Compare who can read the pull request with who can read each standard you cite. If the
   standard is more private, leave its name, section, link and wording out of findings and the
   `Standards` line. State the rule in your own words, and write "an internal standard". Tell
   the user which one it was, outside GitHub.

## What goes where

| Item | Where |
|---|---|
| Verdict, checks, approach, Nits | The summary comment |
| Important finding | Its own inline thread, and one line in the summary |
| Decision | Its own inline thread if a line fits, and first in the summary |

Inline comments can only sit on lines in the diff. Anchor a finding about other code to the
changed line that causes it, and name the real place in the text. If no line fits, write it in
the summary.

## The summary comment

Keep one per pull request and update it on re-review. Its first line is a hidden marker with the
commit that was reviewed:

```markdown
<!-- review-pr head=<full sha> -->
```

The marker text stays `review-pr`, so earlier reviews are still found. Find it by that marker **and** your own account, since anyone can paste a marker. Then update it
with `PATCH repos/{owner}/{repo}/issues/comments/{id}`. If there is none, create it with
`gh pr comment <n> --body-file <file>`, or
`gh api repos/{owner}/{repo}/issues/<n>/comments -F body=@<file>`.

## The inline threads

Start each one with a marker, `<!-- review-pr:F1 -->` or `<!-- review-pr:DEC-1 -->`, so a
re-review can match it. Send them all as one review, so the author gets one notification:

```bash
gh api -X POST repos/{owner}/{repo}/pulls/<n>/reviews --input review.json
```

```json
{
  "commit_id": "<full sha>",
  "event": "COMMENT",
  "body": "2 findings and 1 decision. The summary comment has the overview.",
  "comments": [
    { "path": "src/invoices.ts", "line": 42, "side": "RIGHT", "body": "<!-- review-pr:F1 -->\n..." }
  ]
}
```

Build the file with a JSON tool rather than by hand, since comment text has quotes and newlines.
Use `"side": "LEFT"` for a deleted line. GitHub rejects the whole review if one line isn't in
the diff, so check every anchor first.

## On re-review

- **Fixed and verified**: reply on the thread with the commit and how it was checked, then
  resolve it if you opened it.
- **Still open, nothing new**: leave the thread alone.
- **Still open, new evidence**: reply on the same thread.
- **Decision answered**: record who answered and where. Resolve it once the code matches.

If you post from a person's account, say in the summary that an agent wrote the review.
