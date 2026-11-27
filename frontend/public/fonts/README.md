# Self-hosted fonts

Every file here is licensed under the SIL Open Font License 1.1; the licence for each family sits
beside it. All are Latin subsets of the Google Fonts releases, served as variable fonts so every
weight in use is a real weight (the site sets `font-synthesis: none`).

| Use                     | Family          | Files                                                       | Licence                  |
| ----------------------- | --------------- | ----------------------------------------------------------- | ------------------------ |
| Public display/headings | Fraunces        | `Fraunces-Variable.woff2`, `Fraunces-Italic-Variable.woff2` | `Fraunces-OFL.txt`       |
| Public body text        | Instrument Sans | `InstrumentSans-Variable.woff2`, `-Italic-Variable.woff2`   | `InstrumentSans-OFL.txt` |
| Public labels and notes | JetBrains Mono  | `JetBrainsMono-Variable.woff2`, `-Italic-Variable.woff2`    | `JetBrainsMono-OFL.txt`  |
| Portal text             | Inter           | `inter-latin.woff2`                                         | `Inter-OFL.txt`          |
| Portal notes            | IBM Plex Mono   | `IBMPlexMono-400.woff2`                                     | SIL OFL 1.1 (IBM Plex)   |

## Modification to Fraunces

Fraunces swaps in "wonky" alternates (leaning h, m, n, s; b, d, k, l, v, w in italic) below about
18px through an always-on `rvrn` feature variation. Both Fraunces files have that one feature
variation record removed with fontTools, so the letters stay plain at every size. Nothing else is
changed. Fraunces declares no Reserved Font Name, so the modified files keep the family name and
remain under the OFL.
