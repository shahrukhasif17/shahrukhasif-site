# shahrukhasif.com

Plain HTML. No build step, no framework, no monthly fees.

## Editing
Everything lives in `index.html`. Each section starts with a comment like
`<!-- ============ 3. CONVERSATIONS ============ -->` explaining what to change.

- **Work:** each problem is an `<article class="case">`. Only publish Moonbug details that are already public or cleared.
- **Episodes:** six picks with view counts, each an `<article class="ep">`. Every episode is listed in the JSON-LD block and `llms.txt`.
- **Numbers:** the yellow strip near the top.
- **Link preview:** `assets/og.jpg` (1200 x 630) is the picture LinkedIn shows.

When facts change (job, links, numbers), update three places: the page text, the JSON-LD block at the top of `index.html`, and `llms.txt`.

## Hosting
Cloudflare Pages project `shahrukhasif` (direct upload) serves shahrukhasif.com, and Cloudflare runs the domain's DNS. The domain itself is registered at GoDaddy.
Pushing to this repository does **not** update the live site. Upload the files to the Cloudflare project as well, without `README.md`, `CNAME` and `.nojekyll`.

## After launch
- Add the site in Google Search Console and Bing Webmaster Tools and submit `sitemap.xml`.
- Put `https://shahrukhasif.com` in your LinkedIn, YouTube channel About, Instagram bio and every episode description.
