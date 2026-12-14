# Private app starter

Start here. This is the starting point for a private phone app that you build by talking to Claude.
It works offline, installs on your Home Screen, and opens only for people who have your group link.
You don't need to write any code.

**[Create my app](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fbaobab67%2Fprivate-app-starter&project-name=my-app&repository-name=my-app)**:
this copies the starter into your own private GitHub account and puts it online.
Then connect Claude to your new app and send it the starter message from the guide.

## What's in here

| Folder or file | What it is |
| --- | --- |
| `app/` | The app itself: what people see on their phones |
| `tools/` | Behind-the-scenes helpers Claude uses: the private-link maker, the version stamp and the automatic test |
| `vercel.json` | Security settings for the website. It must stay at the top, because that's where Vercel looks |
| `LICENSE` | The terms for reusing this starter (MIT) |

The hidden folders `.claude/` (the rules Claude follows) and `.github/` (the safety checks that run before each update) work on their own. You never need to open them.

## Credits
Backup-phrase words: the EFF Large Wordlist by the Electronic Frontier Foundation, CC BY 3.0 US (https://www.eff.org/dice).
