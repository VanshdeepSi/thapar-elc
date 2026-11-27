# ELC pages and wireframes

These wireframes are historical layout references; the tables below include earlier page structures.
Use [DESIGN.md](../DESIGN.md), the current source and browser tests for the maintained UI conventions.
All pages share the off-white surface, Source Serif 4 headings, IBM Plex Sans body copy, IBM Plex Mono
labels, navy text, restrained red accents, floating glass dock and existing footer. The homepage
remains the visual entry point; dedicated pages allow deeper exploration.

[Open the visual wireframe sheet](site-wireframes.png).

## Shared navigation

Desktop: flipping ELC mark · Home · Activities · About · People · Infrastructure · Projects · Publications · News · Contact · Sign in.

Below 1100 px: ELC mark · Activities · Menu · Sign in. Menu opens a two-column page directory. Escape returns focus to its trigger; outside presses and link activation dismiss it. Navigation links gain depth on hover; the dock stays anchored on route changes.

## Page wireframes

| Route             | Top of page                                                      | Main content                                                                                        | Working interactions                                                                    |
| ----------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `/`               | Large left-aligned Inter headline; interactive engineering scene | ELC at a glance → About → photographs → learning → facilities → featured projects → faculty         | Flipping mark, THAR-EV preview, rocket launch, pause, photo and faculty viewers         |
| `/about`          | Statement of purpose and short introduction                      | Four documented figures → history and purpose → workspace photograph → four-step learning journey   | People and Activities links                                                             |
| `/people`         | Faculty introduction                                             | Two leadership profiles → expanded coordinator directory                                            | Name search, department filter, profile dialogs, email and project links                |
| `/infrastructure` | Facilities introduction                                          | Workspace photograph beside capacity figures → three makerspaces with related work → contact prompt | Activity, project and contact links                                                     |
| `/projects`       | Project introduction                                             | Six-link project index → two-column project stories                                                 | Anchor navigation, expandable stories, original-image viewer, credited faculty profiles |
| `/publications`   | Documentation introduction                                       | Two original student posters → journal/conference bibliography status                               | Original-poster viewer, project-context links, contact link                             |
| `/news`           | Archive introduction                                             | Dated milestones, newest first, with project images                                                 | Each milestone opens its documented project                                             |
| `/contact`        | Contact introduction                                             | Two named email contacts → campus address and visit guidance                                        | Email links, campus map, activity directory                                             |
| `/activities`     | “26 activities across semesters 1 to 5”                          | Search → department pills → semester filter → department-grouped rows                               | Shareable filters, faculty search, photo previews, full activity pages                  |

On small screens, side-by-side sections stack, project stories become a single column, and the headline scales down. Source notes remain visible below the relevant content. The same real photographs and posters are used across pages.

## Content sources and limits

- **Supplied `ELCWebsite.docx`**: January 2018 establishment; semesters 1–5; three activity spaces, 60 workbenches, capacity 240, three makerspaces; activity records; faculty directory; six project descriptions, milestones, images and posters. The brief was structured in `frontend/src/data/content.ts` and `frontend/src/data/` during the earlier implementation. The document itself is not published.
- **[Public ELC portal](https://elc-portal.pages.dev/)**: leadership expertise and email addresses, learning domains and gallery references. This is an existing public portal, not independent institutional certification. The page and its JavaScript were retrieved for the content review on 9 November 2026.
- **[Thapar image host](https://www.thapar.edu/upload/images/)**: the local ELC gallery photographs. Image identities and sources are retained in `frontend/src/data/content.ts`; project and faculty images come from the brief.
- **[User-supplied visual reference](https://thapar-elc.vercel.app/)**: design direction for the engineering hero, not authority for additional rankings, awards or facilities claims.

The attempted official Thapar ELC page could not be retrieved during this pass. No unconfirmed room numbers, opening hours, current announcements, new faculty biographies or research citations were added. News contains historical milestones through 2025. Publications contains original student project posters, explicitly distinguished from peer-reviewed work; a verified journal/conference bibliography remains a content gap.

## Recommended design language

- Keep `#faf9f6` for the background: warm enough to soften the page, close enough to white for clear contrast.
- Use `#163354` for headings and primary actions. Reserve muted crimson around `#a63642` for small highlights, selected filters and project emphasis.
- Use Source Serif 4 for editorial headings, IBM Plex Sans for body copy and IBM Plex Mono for labels, through the shared font tokens. Large headings establish hierarchy; body copy stays quieter and generously spaced.
- Keep glass on the floating navigation, where the page passing behind it makes the effect useful. Use simple paper-like surfaces for long-form content.
- Use authentic project photography, subtle borders and restrained movement. Keep hover depth tactile and brief; respect reduced-motion settings.

## People and Projects refinement

The implementation now expands the People and Projects structures shown in the wireframe sheet:

- **People:** editorial heading and faculty context → two interactive leadership cards → faculty search and discipline select → 14 linked identity cards → Projects link.
- **Profile:** directory return link → portrait stage and faculty introduction → role/discipline facts → credited project cards or programme context → next profile. Canonical route: `/people/:id`.
- **Projects:** editorial heading → manually switchable featured project → category and search controls → six linked project cards → People link.
- **Case study:** directory return link → project title and metadata → original-image viewer → challenge, build and evidence → credited mentor cards → next project. Canonical route: `/projects/:id`.

Card hover combines a pointer-following reflection with subtle 3D tilt; image scale and directional arrows provide additional feedback. Scroll reveals and showcase transitions respect reduced-motion settings. Original photos and posters remain unaltered. Detail-page copy links exclude directory filters, while return links retain them.

The professional styling pass retains subtle pointer lighting while reducing tilt to ±1.2°. Portraits and project photographs sit in straight frames; faculty cards show full departments and academic titles, and project cards expose category and date without decorative photo overlays.

### Staff portal on phones

The admin review queue uses counted status tabs above a two-column list with a preview action. The applicant list pairs each name and status with a review sheet. Faculty can save a draft from a sticky action bar and jump from the summary to incomplete fields. Schedule opens with links to Meetings and Timetable and a day agenda with an optional weekly grid.
