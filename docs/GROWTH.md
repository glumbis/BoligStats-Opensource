# How BoligStats Open grows

A ranked plan for getting the pieces in this repository used, shared, linked, cited and found on Google, and for
keeping the repository true as it grows over years. Written 2026-12-16. Every outside fact links to the page it
comes from; those pages were read on that date. Where we could not confirm something, this plan says so.

No paid ads. No bought links. No tricks. The only lasting way to be linked and cited is to be the most useful,
most correct page on a question, and to put it in front of the people who need it.

## The plan in one table

Ranked by effect per hour of work. Details follow in the sections below.

| # | Step | Who | Hours | Why it ranks here |
|---|---|---|---|---|
| 1 | Custom subdomain of boligstats.no, HTTPS on | Owner of the domain (DNS) + a maintainer | 1 | Every link and citation we earn from now on points at a URL we control for good. Changing it later loses links. |
| 2 | Google Search Console and Bing Webmaster Tools, sitemap submitted | Maintainer | 1 | Without it we cannot see what people search for, or which pages Google refuses. |
| 3 | Our own page layout: `lang`, canonical, JSON-LD, no script from other sites | Maintainer | 3 | Every page gets correct search data at once. |
| 4 | Pitch the local stories to the local papers, one paper per story | Maintainer | 0.5 per story | Ten local stories, each a ready-to-print article under CC BY. One printed story brings a credit line and often a link. |
| 5 | Time the seasonal shorts (December now) | Maintainer | 0.5 per piece | A short that misses its week waits a year. |
| 6 | "Les også" links between related pieces | Writers | 0.25 per piece | Helps readers and search engines find the next piece. |
| 7 | Issue forms for corrections and new pieces, link checker | Maintainer | 2 | Trust: a wrong number that gets fixed fast is a reason to cite us. |
| 8 | Papers on Zenodo with a DOI, Google Scholar tags | Maintainer | 1 per paper | Makes the papers citable in research and in public reports. |
| 9 | Apps on npm with GitHub topics | Maintainer | 1 per app | Developers find tools where they already look. |
| 10 | Organisations that help people with the same problem as a tool | Maintainer | 0.5 per organisation | A link from a tenant association or a union is worth more than many posts. |
| 11 | Communities (Reddit, Facebook groups, forums), one honest post per piece | Maintainer | 0.5 per post | Useful, but rules are strict and a bad post costs trust. |
| 12 | Upkeep calendar for numbers that change | Named maintainer per piece | 0.5 per piece per year | Keeps the pieces true, which keeps the links coming. |

## 1. Hosting and search

### 1.1 A subdomain of boligstats.no

Today [`_config.yml`](../_config.yml) publishes the site at `https://glumbis.github.io/BoligStats-Opensource`. Move it to a
subdomain of boligstats.no (for example `open.boligstats.no`; the owner picks the name) before we ask anyone for a link.
Reasons:

- A link to our own domain stays ours if the repository ever moves.
- `robots.txt` must sit at the root of a host; it [cannot be placed in a subdirectory](https://developers.google.com/search/docs/crawling-indexing/robots/create-robots-txt).
  On a project path under `github.io` we do not control the root. On our own subdomain we do, and
  [jekyll-sitemap](https://github.com/jekyll/jekyll-sitemap) writes a `robots.txt` for us unless we add one.

Steps, from [GitHub's guide to custom domains](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site):

1. **Maintainer, first:** verify boligstats.no for the GitHub account (GitHub advises verifying before adding the
   domain, to prevent takeover), then enter the subdomain in the repository under **Settings → Pages → Custom domain**.
   With branch publishing, GitHub adds a `CNAME` file to the branch.
2. **Owner of the domain:** add one DNS record: `CNAME open → glumbis.github.io` (the account's `github.io` name,
   without the repository name). No wildcard records: GitHub strongly advises against them.
3. **Maintainer:** check with `Resolve-DnsName open.boligstats.no` on Windows or `dig` elsewhere. DNS can take up to
   24 hours. Then tick **Enforce HTTPS** (can also take up to 24 hours to become available).
4. **Maintainer:** in `_config.yml`, set `url: https://open.boligstats.no` and `baseurl: ""`. Then open a few old `github.io`
   URLs and check that they land on the new address; links shared before the move depend on it.

### 1.2 What GitHub Pages builds for us, and what it does not

- GitHub Pages builds Jekyll with a fixed set of plugins. The ones in `_config.yml` are all on the
  [supported list](https://pages.github.com/versions.json) (checked 2026-12-16: `jekyll-seo-tag` 2.8.0,
  `jekyll-sitemap` 1.4.0, and the four default plugins). `jekyll-redirect-from` is also supported; we need it the day
  a page has to move.
- [`jekyll-seo-tag`](https://github.com/jekyll/jekyll-seo-tag/blob/master/docs/README.md) writes the title tag, meta
  description, canonical URL, Open Graph tags and JSON-LD from each page's front matter. It uses `locale` before
  `lang`, and its default locale is `en_US` ([usage](https://github.com/jekyll/jekyll-seo-tag/blob/master/docs/usage.md)).
  Add `locale: nb_NO` to `_config.yml`, and `locale: en_US` to the front matter of English pieces.
- **The default theme loads a script from another site.** With no theme set, Markdown pages use the Primer layout,
  whose [`default.html`](https://github.com/pages-themes/primer/blob/master/_layouts/default.html) loads
  `anchor.min.js` from `cdnjs.cloudflare.com`. That breaks our own rule that nothing is loaded from other sites.
  Fix: copy that file to `_layouts/default.html`, delete the two script lines, and add what is below. The Primer
  README describes this override.
- **Tool pages are static.** A tool's `index.html` has no front matter (it must also open with
  `python -m http.server`), so Jekyll copies it as it is: no `{% seo %}` tags. Each tool's `<head>` must therefore
  carry its own `<title>`, `<meta name="description">`, `<link rel="canonical">`, Open Graph tags and a small JSON-LD
  block, written by hand from the README's front matter. jekyll-sitemap still lists static `.html` files, so tools
  are in the sitemap.

### 1.3 Titles and descriptions

Google's advice ([title links](https://developers.google.com/search/docs/appearance/title-link),
[snippets](https://developers.google.com/search/docs/appearance/snippet)): a unique, descriptive title per page, no
keyword stuffing, no boilerplate, the site name short at the end; a description that sums up the page truthfully and
is different on every page. There is no fixed length limit, but long text is cut in results, so our rule of under 160
characters in `description` stays.

For us that means:

- **Title = the question people type.** `Får jeg depositumet tilbake?` beats `Depositumsverktøy`. The slug already
  follows this rule (see [`CONTRIBUTING.md`](../CONTRIBUTING.md)).
- **Description = what the reader gets,** with the year where a number is involved: `Sjekk om husleieøkningen er
  lovlig etter husleieloven § 4-2. Regner med konsumprisindeksen. Sjekket desember 2026.`
- Folder READMEs (`tools/README.md` and so on) get their own title and description too: they are the hub pages.

### 1.4 Structured data (JSON-LD)

- **Papers and stories:** `Article` (Google supports `Article`, `NewsArticle` and `BlogPosting`; no property is
  required, `headline`, `image`, `datePublished`, `dateModified` and `author` are recommended:
  [Article](https://developers.google.com/search/docs/appearance/structured-data/article)). Author is the organisation
  BoligStats with `url` `https://boligstats.no`. `dateModified` comes from `updated`.
- **Tools:** `WebApplication` with `offers.price: 0`. Google's software rich result also requires an
  `aggregateRating` or `review` ([Software app](https://developers.google.com/search/docs/appearance/structured-data/software-app)).
  We have no real reviews, so we will not get that rich result, and we never invent ratings to get it. The markup
  still tells search engines what the page is.
- **Data behind papers (`data/*.csv`):** `Dataset` with `name`, `description` (required), `license`, `creator` and
  `distribution` ([Dataset](https://developers.google.com/search/docs/appearance/structured-data/dataset)). This is
  what Google Dataset Search reads.

### 1.5 Sitemap and `lastmod`

- Submit `/sitemap.xml` in Search Console and add it to `robots.txt`. Google ignores `priority` and `changefreq`,
  and uses `lastmod` only when it is consistently accurate
  ([build a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)).
- jekyll-sitemap takes `lastmod` from `last_modified_at` in the front matter, not from our `updated` field
  ([README](https://github.com/jekyll/jekyll-sitemap)). Proposal: write both, with the same date, until the layout
  maps one to the other. For static tool pages, jekyll-sitemap uses the file time at build, which is the build time on
  GitHub Pages and so not accurate; a hand-written `sitemap` entry is not worth the upkeep at this size.

### 1.6 Search Console and Bing

1. **Search Console:** add a **Domain property** for `boligstats.no`. It covers every subdomain and is verified only
   by a DNS record ([add a property](https://support.google.com/webmasters/answer/34592)). That record is the
   owner's step, done once, together with the CNAME above. If boligstats.no is already verified as a Domain property,
   nothing is needed.
2. **Bing Webmaster Tools:** under My Sites choose **Import**, sign in to Google, pick the site. Bing imports the
   verified sites with their sitemaps and keeps checking ownership through Search Console
   ([Bing](https://blogs.bing.com/webmaster/september-2019/Import-sites-from-Search-Console-to-Bing-Webmaster-Tools)).
3. Use **URL inspection** in Search Console once for each new piece the day it is published.

### 1.7 Links between pieces

Each piece ends with a short `Les også` (or `Read next`) list of two to four related pieces, above the credit block.
Tools link to the paper or short that explains the rule; papers link to the tool that does the sum. Clusters for the
43 pieces now being built:

| Cluster | Pieces |
|---|---|
| Leie og utleie | `tools/fa-depositumet-tilbake`, `tools/innflyttingsprotokoll-med-bilder`, `tools/husleieokning-lovlig-sjekk`, `tools/utleie-skatt-sjekk`, `papers/leiemarkedet-i-norge-hvem-leier-og-hva-det-koster` |
| Arbeid, lønn og skatt | `tools/arbeidsavtale-sjekk`, `tools/hviletid-turnus-sjekk`, `tools/reiseregning-diett-kilometer`, `short/halv-skatt-i-desember-er-ikke-halv-skatt`, `short/julegave-fra-arbeidsgiver-skattefri-grense` |
| Familie, fri og reise | `tools/samvaerskalender-generator`, `tools/inneklemte-dager-ferieplanlegger`, `tools/forsinket-fly-kompensasjon-kalkulator`, `short/arv-uten-arvinger-hvem-far-pengene` |
| Bolig, lån og kostnader | `papers/hvorfor-bygges-det-sa-fa-boliger-i-norge`, `papers/norway-housing-model-homeownership-cooperatives-prices-since-1819`, `papers/fellesgjeld-borettslag-risiko-og-regler`, `papers/boliglansforskriften-egenkapitalkrav-hva-forskningen-sier`, `papers/eiendomsskatt-i-norge-kommune-for-kommune`, `papers/vann-og-avlop-etterslepet-og-regningen-som-kommer` |
| Grunn, klima og natur | `papers/quick-clay-landslides-norway`, `papers/klimaskader-pa-bolig-hvem-betaler`, `papers/nedbygging-av-natur-i-norge-hva-tallene-viser`, `local/gjerdrum-ask-seks-ar-etter-kvikkleireskredet`, `local/holen-vestby-kvikkleire-sana-e6-bruer`, `local/eidsvoll-nytt-flomsonekart-vorma`, `short/oslo-var-havbunn-marin-grense`, `short/norges-varmerekord-nesbyen-1970` |
| Vann, fjord og bekker | `local/gjersjoen-drikkevann-blagronnbakterier`, `local/bunnefjorden-oksygen-fiskeforbud-nesodden`, `local/arungen-as-fosfor-vannkvalitet`, `local/hovinbekken-gjenapning-rislokka-okern`, `local/ostensjovannet-bekk-gjenapnes`, `local/blucher-vraket-drobak-olje` |
| Huset og nabolaget | `short/se-huset-ditt-fra-lufta-historiske-flybilder`, `short/hvem-bodde-i-huset-ditt-folketelling`, `short/making-fortau-plikt-oslo`, `short/fyrverkeri-oslo-regler-nyttarsaften`, `short/elg-pakjort-tog-bil-statistikk`, `local/kjeller-flyplass-legges-ned` |
| For utviklere | `apps/adressevask`, `apps/norwegian-id-validator`, `apps/kommunenummer-endringer` |

(`local/` and `short/` mean `stories/local/` and `stories/short/`.) A new piece names its cluster in its pull request
and adds itself to the `Les også` list of at least one older piece.

### 1.8 English pieces and hreflang

Two pieces are in English: `papers/norway-housing-model-homeownership-cooperatives-prices-since-1819` and
`papers/quick-clay-landslides-norway`. `hreflang` only tells Google that two pages are versions of each other, and
both pages must point to each other or the tags are ignored
([localized versions](https://developers.google.com/search/docs/specialty/international/localized-versions)).
So:

- Today: no `hreflang`. The English pieces get `lang: en`, `locale: en_US` and `<html lang="en">` (the Primer
  layout already takes `lang` from the page).
- When a piece gets a translation: both pieces get `translation: /path/to/other/` in the front matter, and the layout
  prints `<link rel="alternate" hreflang="nb" …>` and `hreflang="en"` on both, each listing itself and the other.
- Translate only pieces Search Console shows people looking for in the other language. A translation is written for
  its readers, not run through a machine and left.

### 1.9 The link back to boligstats.no

- Papers and stories carry the credit block from [`STYLE.md`](STYLE.md); tools carry the quiet line at the bottom.
  That is enough. No banners, no pop-ups, no "try BoligStats" boxes: a piece that works as an ad does not belong here.
- **Proposal for the owner:** add UTM tags to those links, so boligstats.no can see which piece sent a visitor:
  `https://boligstats.no/?utm_source=boligstats-open&utm_medium=referral&utm_campaign=<slug>`
  ([UTM parameters](https://support.google.com/analytics/answer/10917952)). The tag only says which page the link
  was on; nothing the user typed goes with it. This changes the line in `STYLE.md` and `CONTRIBUTING.md`, so it is a
  decision for whoever owns those files.

### 1.10 Limits of the host

[GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits): a
published site up to 1 GB, a soft limit of 100 GB of traffic a month, 10 builds an hour, and it may not be used as
free hosting for an online business or commercial transactions. BoligStats Open sells nothing, so it fits; keep it
that way. Large data files go to Zenodo (below), not into the repository.

## 2. Getting the pieces out

### 2.1 Local stories to local newspapers

A local story is already an article. The pitch offers it as a ready-to-print text under CC BY 4.0: the paper may print
it whole, cut it, or use the sources to write its own story. Norwegian newspapers keep journalism and advertising apart
and must check their sources ([Vær Varsom-plakaten](https://presse.no/pfu/etiske-regler/vaer-varsom-plakaten/),
points 2.6, 2.7 and 3.2). So the pitch sells the facts and the sources, never the brand, and we expect the paper to
check every number.

Use only the paper's public tip address. No personal e-mails to journalists.

| Story | Paper to try first | Public tip channel (from the paper's own tip page) |
|---|---|---|
| `kjeller-flyplass-legges-ned`, `gjerdrum-ask-seks-ar-etter-kvikkleireskredet` | Romerikes Blad | tips@rb.no ([tips](https://www.rb.no/vis/info/tips-oss)) |
| `eidsvoll-nytt-flomsonekart-vorma` | Eidsvoll Ullensaker Blad | redaksjon@eub.no ([tips](https://www.eub.no/vis/info/tips-oss)) |
| `blucher-vraket-drobak-olje`, `bunnefjorden-oksygen-fiskeforbud-nesodden` | Amta (office in Drøbak, sections for Frogn and Nesodden) | tips@amta.no ([tips](https://www.amta.no/vis/info/tips-oss)) |
| `holen-vestby-kvikkleire-sana-e6-bruer` | Vestby Avis | tips@vestbyavis.no ([tips](https://www.vestbyavis.no/vis/info/tips-oss)) |
| `arungen-as-fosfor-vannkvalitet` | Ås Avis | post@aasavis.no ([tips](https://www.aasavis.no/vis/info/tips-oss)) |
| `gjersjoen-drikkevann-blagronnbakterier` | Østlandets Blad (Follo) | tips@oblad.no ([tips](https://www.oblad.no/vis/info/tips-oss)) |
| `hovinbekken-gjenapning-rislokka-okern`, `ostensjovannet-bekk-gjenapnes` | Avisa Oslo | tips@ao.no ([tips](https://www.ao.no/vis/info/tips-oss)) |
| Paper on property tax, with the Asker and Bærum rows | Budstikka | tips@budstikka.no ([tips](https://www.budstikka.no/vis/info/tips-oss)) |
| Oslo pieces about the northern districts | Nordre Aker Budstikke | tips@nab.no ([tips](https://www.nab.no/vis/info/tips-oss)) |

One paper per story at a time. If there is no answer in a week, offer it to the next paper. Keep a log in an issue
(paper, date sent, answer, link if printed), not in anyone's inbox.

Pitch, in Norwegian, short:

```text
Emne: Ferdig sak til fri bruk: <tittel>

Hei,

Vi har skrevet en sak om <sted og tema i én setning>. Den bygger på offentlige kilder (<to eller tre kilder>),
alle lenket i teksten. Tall og fakta er fra <år>.

Dere kan trykke den slik den er, korte den ned, eller bruke kildene til en egen sak. Den er lisensiert
CC BY 4.0: oppgi «Kilde: BoligStats», og gjerne lenke til saken på nett.

Saken: <lenke>
Figurer (SVG/PNG) og data (CSV): <lenke>

Finner dere en feil, retter vi den samme dag.

Hilsen
<navn>, BoligStats
```

### 2.2 National media and NTB

- NTB (the national news agency) lists **vaktsjef@ntb.no** for news tips ([NTB](https://www.ntb.no/about-ntb)). Send
  only pieces with a national news point: `eiendomsskatt-i-norge-kommune-for-kommune`, `vann-og-avlop-etterslepet-…`,
  `hvorfor-bygges-det-sa-fa-boliger-i-norge`, `boliglansforskriften-…`. Same pitch, one paragraph on what is new.
- National papers have their own tip pages (for example [Aftenposten](https://www.aftenposten.no/tips) and
  [NRK](https://www.nrk.no/tips)). Pitch one outlet at a time, so a paper does not find its exclusive elsewhere.
- **Seasonal shorts** work only in their week. Now (December 2026): `fyrverkeri-oslo-regler-nyttarsaften` (before
  31 December), `julegave-fra-arbeidsgiver-skattefri-grense` and `halv-skatt-i-desember-er-ikke-halv-skatt`. Next:
  `elg-pakjort-tog-bil-statistikk` in winter, `norges-varmerekord-nesbyen-1970` in a summer heatwave,
  `inneklemte-dager-ferieplanlegger` in January when people plan the year. Put each in the upkeep calendar below.

### 2.3 Papers: DOIs, Google Scholar, Wikipedia

- **Zenodo:** upload each paper as its own record (a PDF of the paper plus its `data/` CSVs), licence CC BY 4.0,
  creator BoligStats. Zenodo registers a DOI when a record is published; a new version is a new record with its own
  identifier; after publishing, the files and DOI cannot be changed, only the metadata
  ([Zenodo records](https://help.zenodo.org/docs/deposit/about-records/)). So upload only a checked version, and add
  the DOI to the paper's front matter and credit block.
- **Apps on Zenodo:** connect the repository through Zenodo's GitHub integration; each GitHub release is archived and
  gets a DOI ([GitHub: citing content](https://docs.github.com/en/repositories/archiving-a-github-repository/referencing-and-citing-content)).
  Add a `CITATION.cff` to each app folder's release and one at the root: GitHub shows a "Cite this repository" link
  from the root file ([citation files](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-citation-files)).
- **Google Scholar:** it indexes papers on ordinary websites if each paper has its own URL, the full text or abstract
  is visible without login, and the page has `citation_title`, `citation_author` and `citation_publication_date` meta
  tags ([inclusion guidelines](https://scholar.google.com/intl/en/scholar/inclusion.html)). Add these three (and
  `citation_pdf_url` when there is a PDF) to the layout for `type: paper`. News and editorials are excluded, so stories
  get no Scholar tags.
- **Wikipedia: never edit it ourselves to add our work.** English Wikipedia strongly discourages editors with a
  conflict of interest from editing affected articles, asks them to disclose it and to propose changes on the talk
  page instead, and counts many references to one's own work as spam
  ([Conflict of interest](https://en.wikipedia.org/wiki/Wikipedia:Conflict_of_interest)). Norwegian Wikipedia says the
  same ([Interessekonflikt](https://no.wikipedia.org/wiki/Wikipedia:Interessekonflikt)). The way in is to be cited
  by others: a DOI, sources linked, and a paper that an independent editor finds and judges worth citing.

### 2.4 Developers

- **npm:** publish each JavaScript app that is a library (`norwegian-id-validator`, `kommunenummer-endringer`, perhaps
  `adressevask`) from GitHub Actions with trusted publishing, so each version carries a provenance statement linking it
  to this repository ([npm provenance](https://docs.npmjs.com/generating-provenance-statements)).
- **GitHub topics:** up to 20 per repository, lower case and hyphens
  ([topics](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/classifying-your-repository-with-topics)).
  Suggested: `norway`, `norge`, `open-data`, `oslo`, `akershus`, `housing`, `bolig`, `calculator`, `fodselsnummer`,
  `kommunenummer`, `address-normalization`, `cc-by`, `mit-license`, `jekyll`, `github-pages`.
- **Awesome lists:** each list has its own rules; read its contributing file. The main
  [awesome](https://github.com/sindresorhus/awesome/blob/main/pull_request_template.md) list, for example, asks a list
  to be at least 30 days old, wants only "the best", and does not accept AI-generated pull requests or lists. Add one
  app to a list only when it is the best entry for its job, and write the pull request by hand.
- **Show HN:** for something people can run and try without signing up, made by people who can answer questions in
  the thread; not for blog posts or reading material ([Show HN](https://news.ycombinator.com/showhn.html)). HN also
  asks people not to use it mainly for promotion ([guidelines](https://news.ycombinator.com/newsguidelines.html)).
  Fit: one of the apps, in English, once, by a maintainer who stays in the thread for the day. Papers go as normal
  submissions only if someone outside the team finds them worth posting.

### 2.5 Communities

- **Reddit** (r/norge, r/oslo): Reddit's site-wide Rule 2 asks people to take part authentically where they have a
  personal interest and not to spam ([Reddit Rules](https://www.redditinc.com/policies/reddit-rules)). Each
  subreddit sets stricter rules in its sidebar; we could not read r/norge's or r/oslo's rules from here, so read them
  before posting, and ask the moderators if in doubt. Post as a person, say you work with BoligStats, post a piece only
  where it answers a question people are asking, and answer every comment.
- **Facebook groups** (local groups for a town or district, groups for tenants, for parents, for shift workers):
  every group has its own rules and admins. Ask the admin before posting. Post the useful part in the post itself, with
  the link last.
- **Forums:** answer a real question in a thread with the answer itself, and the link as the source. Never start
  threads to place a link.
- Never: several accounts, asking friends to upvote, the same text in many groups the same day.

### 2.6 Organisations that help people with the same problem

Use public contact forms and public addresses only, no personal e-mails. Offer the piece as a free resource they may
link to or copy (MIT or CC BY), and ask nothing in return.

| Organisation | Pieces that fit | Note |
|---|---|---|
| [Leieboerforeningen](https://www.leieboerforeningen.no/) (tenants, legal help, a free short guide to the tenancy act) | depositum, innflyttingsprotokoll, husleieøkning, leiemarkedet paper | Best fit in the repository. |
| [Huseierne](https://www.huseierne.no/) | utleie-skatt-sjekk, fellesgjeld paper, eiendomsskatt paper | |
| [Forbrukerrådet](https://www.forbrukerradet.no/) | depositum, husleieøkning | Its site lists a "Flykalkulatoren" and a complaint guide. Check what that calculator does before pitching our flight tool; if it does the same job, link to it from ours instead. |
| Unions, for example [LO](https://www.lo.no/) and [Fagforbundet](https://www.fagforbundet.no/) | arbeidsavtale-sjekk, hviletid-turnus-sjekk, reiseregning-diett-kilometer | Local branches are the realistic route. Our tools link to [Arbeidstilsynet](https://www.arbeidstilsynet.no/) for the rules. |
| Public libraries, for example [Deichman](https://deichman.no/) | the house-history shorts (aerial photos, census) | |
| [NDLA](https://ndla.no/) (open learning resources for upper secondary school, run by the counties) | quick clay paper, marine limit short, nature loss paper | Contact through its [contact page](https://ndla.no/om/kontakt-oss). |

## 3. Measuring

We add no analytics script to this site (the rules say nothing is loaded from other sites). We measure from outside:

- **GitHub traffic:** views, visitors, clones, referring sites and popular content, for the last 14 days only, for
  people with push access ([traffic](https://docs.github.com/en/repositories/viewing-activity-and-data-for-your-repository/viewing-traffic-to-a-repository)).
  Because it forgets after 14 days, copy the numbers every second week into a tracking issue, or fetch them from the
  [traffic API](https://docs.github.com/en/rest/metrics/traffic) (top 10 paths and referrers).
- **Search Console:** queries, clicks, impressions and position per page; pages not indexed and why. The best signal
  for what to write next: questions we show up for but answer badly.
- **Bing Webmaster Tools:** the same for Bing.
- **UTM on links to boligstats.no** (if adopted, 1.9): visits per piece, read on the boligstats.no side.
- **Mentions and citations:** once a month, search the web and news for `"Kilde: BoligStats"`, `"Source: BoligStats"`
  and the subdomain; check each Zenodo record's views and downloads and each paper's "Cited by" in Google Scholar; log
  printed stories from 2.1. Add every mention to the tracking issue with a link.

What counts as success (no promised numbers):

| By | Success means |
|---|---|
| 30 days | The site runs on our subdomain with HTTPS; Search Console shows the pages as indexed; every piece has `Les også` links; at least one local story has been offered to its paper and the answer is logged; corrections can be reported with a form. |
| 90 days | Search Console shows real search queries for most tools; at least one piece has been printed or linked by a newspaper or an organisation; papers have DOIs; a first correction from an outsider has been fixed and credited. |
| 365 days | Pieces are linked from places we did not ask; papers are cited in other people's work; every number that changes yearly has been checked on its date; outside contributors have proposed or improved pieces. |

## 4. Upkeep

### 4.1 Calendar of numbers that change

Every tool keeps its changing numbers in one constant at the top of `app.js` with the source and the date checked
(see [`CONTRIBUTING.md`](../CONTRIBUTING.md)). Each line below becomes a yearly (or monthly) GitHub issue, assigned to the
maintainer named for that piece, with the source link in the issue.

| When | What to check | Pieces | Source |
|---|---|---|---|
| Around the 10th of every month | New consumer price index (KPI). Rent may rise at most by KPI, at the earliest one year after the last change, with one month's written notice (husleieloven § 4-2). | `husleieokning-lovlig-sjekk` | [SSB KPI](https://www.ssb.no/priser-og-prisindekser/konsumpriser/statistikk/konsumprisindeksen) (next release 11 January 2027), [husleieloven kap. 4](https://lovdata.no/dokument/NL/lov/1999-03-26-17/KAPITTEL_4) |
| December–January | Tax rates and limits for the new year: tax tables, rental income, tax-free gifts from employers, travel allowances that are tax-free. | `utleie-skatt-sjekk`, `reiseregning-diett-kilometer`, `halv-skatt-…`, `julegave-…` | [Skatteetaten: satser](https://www.skatteetaten.no/satser/) |
| January 2028 (then every second year) | The state travel agreements (kilometre and meal rates) run from 1 January 2026 to 31 December 2027. | `reiseregning-diett-kilometer` | [Revisorforeningen on the 2026 agreements](https://www.revisorforeningen.no/fag/nyheter/endringer-i-saravtalene-for-reiser-fra-2026/) |
| January | Public holidays for the coming years; the law lists them, Easter moves. | `inneklemte-dager-ferieplanlegger`, `samvaerskalender-generator` | [Helligdagsfredloven § 2](https://lovdata.no/dokument/NL/lov/1995-02-24-12) |
| January | New municipality version (each year's version has a valid-from date; the 2026 version is valid from 1 January 2026, and a 2027 version is listed). | `kommunenummer-endringer`, `adressevask`, `eiendomsskatt-…` | [SSB classification of municipalities](https://dataportal.ssb.no/classifications/131) |
| Once a year, and before 2032 | New birth and D-numbers from 1 January 2032: a new control-digit calculation, gender-neutral numbers; validators must accept both old and new. | `norwegian-id-validator` | [Skatteetaten: new numbers from 2032](https://www.skatteetaten.no/deling/opplysninger/folkeregisteropplysninger/pid/) |
| Once a year | Laws named in tools (tenancy, working hours, inheritance, air passenger rights): re-read the section on Lovdata and update "checked on". | all law tools and shorts | [Lovdata](https://lovdata.no/) |
| When the source publishes | New data behind papers and local stories (property tax per municipality, rental market, water and sewage, nature loss, flood maps). Update the figure, the year in the text, and `updated`. | papers, local stories | the source named in each piece |
| Once a year | Every piece older than a year: still true? If not, fix it or mark it at the top as out of date, with the date. Never delete a published page: links point to it. | all | — |

### 4.2 Broken links

Run [lychee-action](https://github.com/lycheeverse/lychee-action) every week on a schedule. Its example workflow
opens an issue titled "Link Checker Report" when links are broken. Fix by linking the new location, or an archived copy
if the source is gone, and note the date.

### 4.3 Corrections and new pieces

[Issue forms](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/configuring-issue-templates-for-your-repository)
in `.github/ISSUE_TEMPLATE/`, with `blank_issues_enabled: false` in `config.yml`:

- **`feil-i-et-tall.yml` (Report a wrong number):** which piece, what is wrong, the correct number, the source. Goal:
  answer within two working days, fix the same day it is confirmed, and add a dated line `Rettet <dato>: …` at the
  end of the piece. Credit the reporter if they want it.
- **`forslag-til-ny-del.yml` (Propose a new piece):** kind (tool, app, paper, local story, short), the question it
  answers, who needs it, the sources, the licence of every data source, and which cluster it joins. Accepted when a
  maintainer labels it `accepted`: it must fit [`STYLE.md`](STYLE.md), have sources that allow reuse, not duplicate a
  free official tool, and not be an ad. Then one pull request per piece, as `CONTRIBUTING.md` says.
- **`verktoy-virker-ikke.yml` (A tool does not work):** which tool, browser and device, what happened. No personal
  data in the form.

### 4.4 Scaling over years

- Keep the structure flat: one folder per kind, one folder or file per piece. Never rename a slug; if a page must move,
  use `redirect_from` (jekyll-redirect-from is supported on GitHub Pages).
- Hub pages: each folder README lists its pieces by cluster, not by date, once a folder has more than about 20 pieces.
- Large data goes to Zenodo with a DOI; the repository keeps the script or a small CSV and the link. That keeps the
  site well under the 1 GB limit.
- Once a year (December), make a GitHub release of the whole repository so the year's state is archived with a DOI
  through the Zenodo integration.
- More pieces are not the goal. Google's spam policies name "scaled content abuse": many pages made mainly to rank,
  including with generative AI, without adding value
  ([spam policies](https://developers.google.com/search/docs/essentials/spam-policies)). Each new piece must answer a
  question better than what is already on the web, or it does not go in.

## 5. Risks

| Risk | What we do about it |
|---|---|
| **A wrong number, or a tool that gives a wrong legal or tax answer.** People act on it; it hurts trust in the brand. | Sources linked where used; "not advice" line and a link to the official source on every law, tax or money piece (`STYLE.md`); the upkeep calendar; fast corrections with a dated note. |
| **Claims about places** (pollution, landslides, flood). A local story can worry people or upset a municipality. | Only what the sources say, with the year; no ranking of single homes or addresses; every risk followed by what the reader can do (`STYLE.md`). Offer the municipality a chance to point out errors before the pitch, when the story is critical. |
| **Search spam rules.** Many pages built fast with AI help can look like scaled content; link swaps and bought links are link spam ([spam policies](https://developers.google.com/search/docs/essentials/spam-policies)). | A human checks every piece and every source before it is published. Say how pieces are made where readers would ask, as Google advises ([helpful content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content)). No link exchanges, no paid links, no fake reviews or ratings in JSON-LD. |
| **Community spam rules.** A post that reads as an ad gets removed and can get an account banned. | One honest post, from a person, disclosing the link to BoligStats, only where it answers a real question (2.5). |
| **Licence of third-party data.** Most Norwegian public data is under NLOD or CC BY, but not all; a map tile or a photo may not be free. | The licence of every source is named in the proposal issue before work starts; nothing from a source whose licence does not allow reuse (`CONTRIBUTING.md`). Credit lines as each licence requires. |
| **Wikipedia.** Adding our own work would be self-promotion under its conflict-of-interest rules. | We never edit to add our pieces (2.3). |
| **Newspapers print without credit, or change the facts.** | CC BY requires the credit; ask once, politely, with the link. If facts were changed, ask for a correction with the source. |
| **Reputation: the open repository read as an ad for the company.** | No sales on these pages, no calls to action beyond the credit line; GitHub Pages may not be used for commercial transactions anyway (1.10). |
| **Overlap with free official tools** (Forbrukerrådet, for example, lists its own flight calculator). | Link to the official tool; only build ours if it does something theirs does not, and say so on the page. |
| **Privacy.** A tool that sent typed data somewhere would break our promise. | Nothing loaded from other sites; no analytics on this site (3); the Primer CDN script removed (1.2). |

## 6. First 30 days, ranked by effect per hour

1. [ ] **Day 1–3:** owner adds the DNS records (CNAME for the subdomain; the Search Console verification record if
   boligstats.no is not yet a Domain property). Maintainer verifies the domain on GitHub, sets the custom domain, enforces HTTPS,
   updates `url` and `baseurl` in `_config.yml`, tests old `github.io` links.
2. [ ] **Day 1–3:** Search Console Domain property; sitemap submitted; Bing import.
3. [ ] **Week 1:** seasonal shorts out before their dates: fireworks (before 31 December), employer gifts, half tax.
   Pitch the fireworks short to Avisa Oslo and NTB.
4. [ ] **Week 1:** own `_layouts/default.html`: no CDN script, `locale`, Article JSON-LD for papers and stories,
   Scholar tags for papers, `translation` support for later.
5. [ ] **Week 1:** hand-written `<head>` (title, description, canonical, Open Graph, JSON-LD) in every tool's
   `index.html`.
6. [ ] **Week 1–2:** `Les også` links in every piece, by the clusters in 1.7.
7. [ ] **Week 2:** pitch one local story a day to the papers in 2.1; log each in one tracking issue.
8. [ ] **Week 2:** issue forms (wrong number, new piece, tool broken) and `config.yml`; lychee weekly workflow.
9. [ ] **Week 2:** URL inspection in Search Console for each published piece.
10. [ ] **Week 3:** upkeep issues created from the calendar in 4.1, each with a named maintainer and a due date; the
    KPI check due after 11 January 2027.
11. [ ] **Week 3:** Leieboerforeningen and Huseierne: offer the rent and deposit tools through their public contact
    channels.
12. [ ] **Week 3–4:** Zenodo records with DOIs for the papers that are finished and checked; DOIs into the front
    matter.
13. [ ] **Week 4:** GitHub topics; `CITATION.cff`; npm publishing with provenance for the library apps.
14. [ ] **Week 4:** first measurement note in the tracking issue: GitHub traffic, Search Console queries, mentions.
    Decide the next pieces from what people search for.
15. [ ] **Day 30 or later:** Show HN for one app, only when it is solid and a maintainer can stay in the thread;
    awesome-list entries only where an app is the best of its kind.

## Sources

Read on 2026-12-16.

- GitHub: [custom domains](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site),
  [Pages and Jekyll](https://docs.github.com/en/pages/setting-up-a-github-pages-site-with-jekyll/about-github-pages-and-jekyll),
  [supported versions](https://pages.github.com/versions.json),
  [Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits),
  [traffic](https://docs.github.com/en/repositories/viewing-activity-and-data-for-your-repository/viewing-traffic-to-a-repository),
  [traffic API](https://docs.github.com/en/rest/metrics/traffic),
  [topics](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/classifying-your-repository-with-topics),
  [issue forms](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/configuring-issue-templates-for-your-repository),
  [citing content](https://docs.github.com/en/repositories/archiving-a-github-repository/referencing-and-citing-content),
  [citation files](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-citation-files)
- Jekyll: [jekyll-seo-tag](https://github.com/jekyll/jekyll-seo-tag/blob/master/docs/README.md),
  [jekyll-sitemap](https://github.com/jekyll/jekyll-sitemap),
  [Primer theme](https://github.com/pages-themes/primer)
- Google: [robots.txt](https://developers.google.com/search/docs/crawling-indexing/robots/create-robots-txt),
  [sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap),
  [title links](https://developers.google.com/search/docs/appearance/title-link),
  [snippets](https://developers.google.com/search/docs/appearance/snippet),
  [Article](https://developers.google.com/search/docs/appearance/structured-data/article),
  [Software app](https://developers.google.com/search/docs/appearance/structured-data/software-app),
  [Dataset](https://developers.google.com/search/docs/appearance/structured-data/dataset),
  [localized versions](https://developers.google.com/search/docs/specialty/international/localized-versions),
  [Search Console properties](https://support.google.com/webmasters/answer/34592),
  [spam policies](https://developers.google.com/search/docs/essentials/spam-policies),
  [helpful content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content),
  [UTM parameters](https://support.google.com/analytics/answer/10917952),
  [Scholar inclusion](https://scholar.google.com/intl/en/scholar/inclusion.html)
- Bing: [import from Search Console](https://blogs.bing.com/webmaster/september-2019/Import-sites-from-Search-Console-to-Bing-Webmaster-Tools)
- Zenodo: [records](https://help.zenodo.org/docs/deposit/about-records/)
- npm: [provenance](https://docs.npmjs.com/generating-provenance-statements)
- Communities: [Show HN](https://news.ycombinator.com/showhn.html),
  [HN guidelines](https://news.ycombinator.com/newsguidelines.html),
  [Reddit Rules](https://www.redditinc.com/policies/reddit-rules),
  [awesome pull request template](https://github.com/sindresorhus/awesome/blob/main/pull_request_template.md),
  [lychee-action](https://github.com/lycheeverse/lychee-action)
- Wikipedia: [Conflict of interest](https://en.wikipedia.org/wiki/Wikipedia:Conflict_of_interest),
  [Interessekonflikt](https://no.wikipedia.org/wiki/Wikipedia:Interessekonflikt)
- Press: [Vær Varsom-plakaten](https://presse.no/pfu/etiske-regler/vaer-varsom-plakaten/),
  [NTB](https://www.ntb.no/about-ntb), tip pages of
  [Romerikes Blad](https://www.rb.no/vis/info/tips-oss),
  [Eidsvoll Ullensaker Blad](https://www.eub.no/vis/info/tips-oss),
  [Amta](https://www.amta.no/vis/info/tips-oss),
  [Vestby Avis](https://www.vestbyavis.no/vis/info/tips-oss),
  [Ås Avis](https://www.aasavis.no/vis/info/tips-oss),
  [Østlandets Blad](https://www.oblad.no/vis/info/tips-oss),
  [Avisa Oslo](https://www.ao.no/vis/info/tips-oss),
  [Budstikka](https://www.budstikka.no/vis/info/tips-oss),
  [Nordre Aker Budstikke](https://www.nab.no/vis/info/tips-oss)
- Organisations: [Leieboerforeningen](https://www.leieboerforeningen.no/), [Forbrukerrådet](https://www.forbrukerradet.no/),
  [NDLA](https://ndla.no/)
- Rules and numbers: [SSB KPI](https://www.ssb.no/priser-og-prisindekser/konsumpriser/statistikk/konsumprisindeksen),
  [husleieloven kap. 4](https://lovdata.no/dokument/NL/lov/1999-03-26-17/KAPITTEL_4),
  [helligdagsfredloven](https://lovdata.no/dokument/NL/lov/1995-02-24-12),
  [Skatteetaten: satser](https://www.skatteetaten.no/satser/),
  [Skatteetaten: numbers from 2032](https://www.skatteetaten.no/deling/opplysninger/folkeregisteropplysninger/pid/),
  [Revisorforeningen: travel agreements 2026](https://www.revisorforeningen.no/fag/nyheter/endringer-i-saravtalene-for-reiser-fra-2026/),
  [SSB municipalities](https://dataportal.ssb.no/classifications/131)

---

*Published by [BoligStats](https://boligstats.no). Free to use under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): share and adapt it, also commercially, with the credit "Source: BoligStats". The sources for every number are linked in the text.*
