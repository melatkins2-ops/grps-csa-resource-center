# CSA Operating Hub

GRPS Community & Student Affairs resource center for the CSA Leadership Team and CSA staff.

The GitHub Pages site contains Home, resource search and department filters, ten department profiles, and Leadership. Leadership includes six operating expectations, three Leading the GRPS Way presentations, a searchable 40-entry case library, and a case-selectable facilitator guide with copy support. The SOP Center opens the existing written-process library directly.

## Update

Edit `index.html` for layout and behavior, and `data.json` for resources, departments, and Leadership content. The official GRPS logo is embedded in the HTML. No framework, build, or paid hosting is required. Pages deploys from `main` at the repository root.

Run `node verify.mjs` to check resource navigation, filters, case-to-guide selection, Leadership content, and duplicate-hub exclusions. After changing the data, update the data-request version in `index.html` to avoid a stale cached resource list.

## Leadership Team tracker

Leadership > Priorities & follow-through links to the CSA Leadership Team Tracker Google Sheet (Overview, Priorities, Decisions & Actions, Resource Review). The sheet requires a GRPS Google account with access; it holds no scholar or family information.

Resource entries in `data.json` accept optional `owner` and `reviewed` (YYYY-MM-DD) fields. When `reviewed` is set, the resource shows "Reviewed Mon YYYY", or "Review due" after 12 months. Copy these from the sheet's Resource Review tab, update both `data.json` and the embedded copy in `index.html`, and bump the data-request version.

## Front door and views

The main audience is the CSA Leadership Team, and the goal is knowing each other's work. The home page has "Ten departments. One team." with search beside a mosaic of the ten departments (each tile opens that department), then four doors (Meet the departments, This month across CSA, Who to call, Resources), a preview of this month's headlines, and a weekly department spotlight that rotates through all ten departments by ISO week and shows what that department needs from everyone else.

Views use the URL hash: `#departments` (all ten as tiles), `#departments/<slug>` (one department), `#month`, `#help` and `#help/<situation-id>`, `#resources`, `#leadership/...`.

Each department page is built from `data.json`: `purpose`, a navy band with the lead, three colored statements — "We do" (`provides`), "We need from you" (`needs`), "Our work touches" (`influences`) — then "Bring us in when" (`when`), resource tiles, the team from `people`, any `highlights`, and previous/next links through all ten.

Department leads and teams live under `people`, copied from the CSA Staff Directory 2026–27 (`office.directory`). Only names, titles, and office extensions are published. **Never add personal cell numbers**; `verify.mjs` fails if a phone number appears. Situations can name specific `contacts` (name, role, ext, dept); the first is the main contact. Resources with a `featured` number appear at the top of Resources; `kind` sets their tag.

## Share out (home page updates)

The home page's "What to know right now" section comes from `updates.json`, with a fallback copy embedded in `index.html` (`embedded-updates`).

- **items** are rows directors ticked **Share out** in their CSA Monthly Updates files. They flow into the tracker's Monthly updates tab (columns F and G). Run `node tools/share-out-sync.mjs rows.json` with that tab's rows to refresh both copies. Items with an **Until** date stay up until that date; items without one stay while their month is in review.
- **pinned** items are edited by hand in `updates.json`; copy the change into the embedded block too. Set `until` (YYYY-MM-DD) so a pinned item drops off on its own, or `null` for standing links.

Anything ticked is visible to anyone with the hub link. The column note asks directors not to include scholar, family, or personnel details.

## Document access

Document links open the individual file at its existing Google Drive, document host, or publisher location. Only three reports reviewed for public sharing are included: the 2025–26 attendance report, the TFI report, and the July 2025 MTSS planning document with user-approved cover photos. The full Health Advocacy report is excluded because school-level small medical counts could identify scholars. Supplied case PDFs, licensed readings, draft evaluations, and Word documents remain at their existing locations. Existing file access and publisher terms still apply. The hub no longer sends staff to a second CSA homepage to find Leadership content.

## Verification limits

Automated checks do not prove access to every restricted document or replace testing in iPhone Safari. Confirm file permissions with an intended CSA reader before broad distribution.

## Positive department highlights

`data.json` contains dated highlights with source links, reporting periods, department connections, and limits on interpretation. Highlights appear only in the relevant department profiles; they are excluded from the homepage. Add only verified results. Distinguish activity from outcomes, counts from unique people, and shared district results from department attribution. Do not publish unapproved draft findings or identifiable scholar data. Current seed highlights use the supplied 2025–26 chronic absenteeism end-of-year report, the final Ignite 2025 evaluation, and the official GRPS Class of 2025 graduation-rate release.
