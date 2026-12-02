# Content inventory

Public content review list. **Every item below is live on the site. The owner must review this file before launch** (brief §9).

Sources: owner's knowledge base in `C:\Job_application_agent\Knowledge_Base` (provenance-tagged, 1 Dec 2026), master CV (Nov 2026), and public records checked 2 Dec 2026 (Coventry Pure, Kent KAR, DOI). Only facts tagged **[V]** (owner's documents) or **[P]** (public record) are used. Private documents are named in `src/data/sources.yaml` but never published.

## Published on the site

| Area | Content | Source | File |
|---|---|---|---|
| Identity | Name, role, Coventry University, research centre | V, P | `profile.yaml` |
| Positioning | "Machine learning researcher · Time-series forecasting · Applied data science"; headline and statement (new wording, **please approve**) | derived from V | `profile.yaml` |
| Availability | Thesis submission expected Dec 2026; available from Jan 2027 | V (interview) | `profile.yaml` |
| Contact | Gmail address, LinkedIn, Coventry research profile; location "United Kingdom" | V; owner approved Gmail and LinkedIn on 2 Dec 2026 | `profile.yaml` |
| Biography, journey, four working principles | Drawn from CV and published article | V, P | `profile.yaml` |
| Publications | 2026 CRST article (first author), Winterwind 2026 abstract (co-author; presented by Dr Nixon) | P | `publications.yaml` |
| Publication explanations | Three-level summaries of the 2026 article, labelled "not yet approved by the author" | written from P | `publications.yaml` (`explanationsApproved: false`) |
| Research themes | 3 themes; theme 2 describes ongoing thesis work qualitatively (no results, numbers, equations or framework names; SINDy named as a method) | P, V, owner instruction 2 Dec 2026 | `research.yaml` |
| Projects | Icing-prediction case study (published); four MSc projects (no results shown) | P, V | `projects.yaml` |
| Experience | Doctoral researcher; GTA; ATF; Yoshops internship; IT Support (Delaware North); Aakriti agency | V | `experience.yaml` |
| Education | PhD (supervisory team as listed on Pure), MSc (Distinction, modules), BSc (grade omitted: 8.1 CGPA vs 82% conflict) | V, P | `education.yaml` |
| Awards | AFHEA; Third Place UK Mathematical and Logical Games 2026; Course Tutor's Prize; International Scholarship | V, P | `awards.yaml` |
| Events | Winterwind 2026 (attended), Future Algorithms 2026, RCAD 2025, RCAD24 (participant) | P (Pure activities) | `events.yaml` |
| Collaboration | Dr Jonathan Nixon, André Bégin-Drolet, Patrice Roberge, Charles Godreau named; Vestas visit | V | `about.astro`, `data.ts` |
| Skills | 35 skills with evidence levels (demonstrated / MSc coursework / listed on CV) | V | `skills.yaml` |
| Languages | English (C1), Malayalam, Tamil, Hindi | V | `about.astro`, `cv.astro` |
| Photograph | Conference portrait supplied by the owner on 2 Dec 2026 (cropped only, not retouched); home hero and About | owner | `public/portrait.jpg`, `portrait-sm.jpg` |
| Funding | Royal Society IES\R2\222063, as acknowledged in the article (owner's role not stated) | P | `publications.yaml` |

## Deliberately not published

| Item | Reason |
|---|---|
| Phone number, home city, referees, visa status | Private; brief §6 Contact |
| ORCID | Not selected by the owner on 2 Dec 2026 (it is on the public Pure profile; easy to add) |
| Thesis results, framework name, SINDy equation and validation scores, power-loss results | Owner instruction: qualitative description only. Two conflicting blind-season scores also on record (Q10) |
| Research-integrity practices (data freeze, adversarial review) | Tagged [S], not yet confirmed (Q10d) |
| Lab-scale turbine rig | Tagged [S], status unconfirmed (Q24) |
| Reviewing a PhD student's chapters | Tagged [S], role unclear (Q18) |
| STEM for Britain entry | Tagged [S], outcome unknown |
| BSc grade | Two different values on record (Q16) |
| MSc module marks, older skills (C, C++, Java, MATLAB, PHP) | Low value or unconfirmed (Q35) |
| CV PDF downloads | Not yet approved; the CV files contain the phone number |
| GitHub repositories | Owner to decide which public repos to link (asked 2 Dec 2026) |
| Blog posts | None written by the owner yet; a template sits at `src/content/blog/_TEMPLATE.mdx` |

## Needs the owner's decision

1. Approve the headline, statement and three-level paper explanations (then set `explanationsApproved: true`).
2. Choose GitHub repositories to link from Projects, and add a GitHub profile link.
3. Decide on ORCID and Google Scholar links.
4. Approve one or more CV variants for download, with the phone number removed.
5. Confirm the Vestas visit and the named collaborators may appear publicly.
