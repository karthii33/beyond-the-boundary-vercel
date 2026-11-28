# Beyond the Boundary

Karthikeya Bellana's portfolio, built like a five-day Test match.

- **3D walk-out:** follow Karthi (India, No. 33) out of the dressing-room door, down the staircase past applauding members, the length of the Long Room between red ropes, out under the hanging basket, down the pavilion steps between the white benches and through the gate to the crease (Three.js). Modelled on the route in the Lord's footage of Sachin Tendulkar's walk out in 2014.
- **Bat for India (playable):** press **▶ Bat for India** (or open `/?play`) to chase a target of 22–30 off 12 balls with 3 wickets in hand. The bowler bowls real deliveries (yorker, full, good length or short, 119–148 km/h, swing and seam movement, integrated at 240 Hz). You pick a direction and time the shot: swipe, use the on-screen pad or the keys (`←` `↑` `→`, `Q` `W` `E` `A` `D` `Z` `C`; `Space` to block; hold `Shift` to loft). Timing decides everything: perfect, good, early (pulled to leg), late (pushed to off) or edged. Fielders cut off ground shots, catches go to hand, and boundaries are fours or sixes. TV-style direction throughout: end-on telephoto for every ball (or `V` for the batter camera), a follow camera for the hit, a close-up reaction, and a slow-motion replay from square leg (from the stump camera for a bowled) with a ball-tracker line. `Esc` returns to the portfolio.
- **Live match scoreboard:** as you scroll, the corner scoreboard and the 3D board in the stands move through the real close-of-play scores of the Lord's Test, 12–16 August 2021.
- **Crowd sound (optional):** the five-minute bell, a murmuring crowd, individual clappers and cheers and whistles, all synthesised in the browser.
- **Sixty overs of hell:** replay England's second-innings collapse (120 all out, chasing 272) wicket by wicket, with a scrubber and optional crowd sound.
- **Full scorecard:** all four innings, batting, bowling and fall of wickets.
- **Fast for recruiters:** the walk-out plays once per visitor (remembered in the browser), with a "Skip to profile" button and the Esc key; `/?walk` replays it. The page text appears first and Three.js loads after it; on Save-Data or 2G connections the 3D never loads, and phones render at lower resolution.
- **Recruiter view:** `/resume` is a plain one-page résumé that works on any phone and prints to a clean A4 PDF ("Save as PDF").
- **API:** `GET /api/scorecard` returns the scorecard as JSON; `GET /api/scorecard?innings=eng2` returns one innings (`ind1`, `eng1`, `ind2`, `eng2`).

## Deploy on Vercel

**Option A — from GitHub (no terminal)**
1. Create a new GitHub repository and upload everything in this folder.
2. On vercel.com, choose **Add New → Project**, import the repository, leave every setting as it is, and click **Deploy**.

**Option B — Vercel CLI**
```bash
npm i -g vercel
vercel          # first time: links the folder to a project
vercel --prod   # deploys to production
```

No build step and no dependencies: `index.html` and `resume.html` are the site, and `api/scorecard.js` is the only serverless function.

## Before you share the link
1. **Set your domain.** The share tags, canonical links and sitemap use the placeholder `https://karthii.vercel.app`. After the first deploy, replace it with the real address in `index.html`, `resume.html`, `robots.txt` and `sitemap.xml`:
   ```bash
   sed -i 's#https://karthii.vercel.app#https://your-real-domain.vercel.app#g' index.html resume.html robots.txt sitemap.xml
   ```
2. **Turn on Vercel Analytics.** In the Vercel dashboard: Project → Analytics → Enable. The script tag is already in both pages. Page views work on every plan; the custom events (`walk_start`, `walk_skip`, `project_open`, `resume_nav`, `resume_pdf` and so on) show up only on plans that include custom events.
3. **Check the preview.** Paste the link into https://www.linkedin.com/post-inspector/ to refresh LinkedIn's cached card.

## Files
| Path | What it is |
| --- | --- |
| `index.html` | The site (styles and scripts included) |
| `resume.html` | One-page recruiter résumé, served at `/resume` |
| `img/` | Profile photos (lazy-loaded) |
| `og.jpg` | 1200×630 link-preview image for LinkedIn, WhatsApp and X |
| `robots.txt`, `sitemap.xml` | Search engine hints |
| `api/scorecard.js` | Serverless function serving the scorecard JSON |
| `data/lords-2021.json` | Scorecard data, checked against the sources below |
| `vercel.json` | Clean URLs and response headers |

## Scorecard sources
- CricketArchive scorecard (via The Cricketer): https://thecricketer.com/cricketarchive/scorecards/Scorecard_1164357.html
- ESPNcricinfo match report: https://www.espncricinfo.com/print/story/1273659
- Sporting Life day-five report: https://sportinglife.com/cricket/news/england-v-india-second-test-day-five-report-and-scorecard-india-seal-unlikely-test-win/193944

The 3D ground is a stylised, hand-built model inspired by Lord's, not an official or licensed reproduction. This is a personal fan tribute, not affiliated with or endorsed by Lord's, the MCC or the BCCI; it uses none of their logos.
