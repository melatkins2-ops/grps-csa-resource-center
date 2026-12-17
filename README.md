# CSA Operating Hub

GRPS Community & Student Affairs hub for the CSA Leadership Team and CSA staff. It is built around the work: start with what you are working on, and the hub gives you the path, the people to call, and which other departments to bring in.

## Colors

The shared palette is defined in `theme.css` and follows the This month view: teal `#1d6f7f` for page banners and primary navigation controls, GRPS navy `#0b3a5d` for current work and "We do", orange `#c4540f` for asks, handoffs and prominent actions, and green `#2f7d4f` for workflows, wins, and "Our work touches". Navy, orange, and green each have a pale companion background; department dots and tiles use the same three colors. The Medicaid update and the Title I Game Show use the shared palette too. The GRPS logo keeps its original colors.

## Views

Views use the URL hash. Older links (`#departments`, `#help`, `#month`, `#resources`) redirect to their new homes.

- **Home** (`#`): "What are you working on?" One search covers workflows, people, departments and resources. Six common workflows sit under the search, with "Across CSA right now" beside them (Share out items and pinned items).
- **Workflows** (`#workflows`, `#workflows/<id>`): each workflow is built from `situations` in `data.json`. Its path lists what the lead department needs from you (their `needs`), the resources to start with (`use`), who to call (`contacts`, or the department lead), the departments to bring in (`loopIn`), and a link to the SOP Center. "Copy link to share" copies the workflow's link.
- **Our team** (`#team`, `#team/<slug>`): the ten departments, a people search and the CSA office. Each department page shows We do, We need from you, Our work touches, Bring us in when, the workflows it leads or joins, the team, resources and verified highlights.
- **This month** (`#month`, `#month/<department-slug>`): a teal banner with the month's counts. *Your view* (pick "I work in"; the choice is remembered on that device) shows what your department is waiting on (its Share out asks), what others count on you for (connected departments' needs and asks that name you), and your workflows. *Across CSA* shows open asks, shared work (from `sharedWork`) and wins (verified `highlights`), then other Share out items, pinned items, and tiles for the departments your work touches. The menu shows a count when there are open asks.
- **Library** (`#library`): resource search and department filter, the most-used resources, and every resource grouped by department. Links to the SOP Center, the staff directory and the Leadership section.
- **Leadership** (`#leadership/<tab>`): expectations, priorities (with tracker links), department spotlight, presentations, the 40-case library, and the facilitator guide with copy.

## Update

`index.html` holds the layout and behavior; `data.json` holds departments, people, workflows, resources and Leadership content. After editing `data.json` or `updates.json` by hand, run `node tools/embed-data.mjs` to refresh the backup copies inside `index.html` (used if the JSON files cannot load), and bump the `data.json?v=` value in `index.html`. No framework, build or paid hosting is needed. Pages deploys from `main` at the repository root.

### Workflows

Each entry in `situations` has `id`, `label`, `keywords` (search words), `use` (resource titles, exactly as in `resources`), `call` (lead departments), optional `contacts`, and `loopIn`: `{dept, when}` pairs, where `when` is copied word for word from that department's "Bring us in when" list. Add `steps` (a list of short sentences) when a written process exists, and the workflow shows them in place of the SOP Center step.

Run `node verify.mjs` to check the data and privacy rules, then open the page in a headless browser and exercise every view, search, filter, copy button, old link and phone width (Playwright required for the browser part).

## Leadership Team tracker

Leadership > Priorities links to the CSA Leadership Team Tracker Google Sheet (Overview, Priorities, Decisions & Actions, Resource Review), and This month links to its Monthly updates tab. The sheet requires a GRPS Google account with access; it holds no scholar or family information.

Department leads and teams live under `people`, copied from the CSA Staff Directory 2026–27. Only names, titles, and office extensions are published. **Never add personal cell numbers**; `verify.mjs` fails if a phone number appears.

## Share out (This month page)

The This month page and the home page's "Across CSA right now" come from `updates.json`, with a fallback copy embedded in `index.html` (`embedded-updates`).

- **items** are rows directors ticked **Share out** in their CSA Monthly Updates files. They flow into the tracker's Monthly updates tab (columns F and G). Run `node tools/share-out-sync.mjs rows.json` with that tab's rows to refresh both copies. Items with an **Until** date stay up until that date; items without one stay while their month is in review.
- **sharedWork** comes from the tracker's Shared work tab (columns A:F without the header). Pass it as `sharedWork` in rows.json; if it is left out, the current list is kept.
- **pinned** items are edited by hand in `updates.json`; then run `node tools/embed-data.mjs` to refresh the embedded copy. Set `until` (YYYY-MM-DD) so a pinned item drops off on its own, or `null` for standing links.

Anything ticked is visible to anyone with the hub link. The column note asks directors not to include scholar, family, or personnel details.

## Document access

Document links open the individual file at its existing Google Drive, document host, or publisher location. Only three reports reviewed for public sharing are included: the 2025–26 attendance report, the TFI report, and the July 2025 MTSS planning document with user-approved cover photos. The full Health Advocacy report is excluded because school-level small medical counts could identify scholars. Supplied case PDFs, licensed readings, draft evaluations, and Word documents remain at their existing locations. Existing file access and publisher terms still apply. The hub no longer sends staff to a second CSA homepage to find Leadership content.

## Verification limits

Automated checks do not prove access to every restricted document or replace testing in iPhone Safari. Confirm file permissions with an intended CSA reader before broad distribution.

## Positive department highlights

`data.json` contains dated highlights with source links, reporting periods, department connections, and limits on interpretation. Highlights appear only in the relevant department profiles; they are excluded from the homepage. Add only verified results. Distinguish activity from outcomes, counts from unique people, and shared district results from department attribution. Do not publish unapproved draft findings or identifiable scholar data. Current seed highlights use the supplied 2025–26 chronic absenteeism end-of-year report, the final Ignite 2025 evaluation, and the official GRPS Class of 2025 graduation-rate release.
