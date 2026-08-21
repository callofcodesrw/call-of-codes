# Call of Codes — EdTech placeholder

A single, self-contained HTML page for `edtech.callofcodesrw.com` while the
education platform is being built. No framework, no build step, no
dependencies — two files and a font request.

```
edtech/
  index.html      the page (all CSS and JS inline)
  logo-mark.png   the brand mark
  netlify.toml    publish settings + security headers
```

## Deploy

**Drag and drop** — open <https://app.netlify.com/drop> and drop this `edtech`
folder onto it. Done.

**From the repository** — New site → import the repo → set **Base directory**
to `edtech`, leave the build command empty, and set the publish directory to
`edtech`.

Then in Site settings → Domain management, add `edtech.callofcodesrw.com` and
create the CNAME record Netlify shows you at your DNS provider.

## The waiting list

The email form uses **Netlify Forms**, which needs no configuration: it is
enabled by the `data-netlify="true"` attribute. Submissions appear under
Site → Forms → `edtech-waitlist`. Add a notification there to have them
emailed to the team.

If you host this page anywhere other than Netlify, replace the `fetch('/')`
call at the bottom of `index.html` with your own endpoint — the form falls back
to a normal POST, so nothing is lost either way.
