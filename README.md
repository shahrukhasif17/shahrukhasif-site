# shahrukhasif.com

Plain HTML. No build step, no framework, no monthly fees.

## Editing
Everything lives in `index.html`. Each section starts with a comment like
`<!-- ============ 3. CONVERSATIONS ============ -->` explaining what to change.

- **Intro film:** drop `intro-still.jpg`, `intro.mp4` and `intro-en.vtt` into `assets/`. The page shows them automatically and reads the runtime from the video.
- **Episodes:** copy an `<article class="ep">` block, change the YouTube link, the `data-yt` ID, the image and the text.
- **Numbers:** edit the four big figures and the table in the same section. Also update `llms.txt` so AI tools see the same facts.
- **Dashed boxes** are draft placeholders. Delete each once the real thing is in.

When facts change (job, links, numbers), update three places: the page text, the JSON-LD block at the top of `index.html`, and `llms.txt`.

## Hosting for free on your existing domain (Cloudflare Pages)
1. Put this folder in a GitHub repository.
2. Cloudflare dashboard -> Workers & Pages -> Create -> Pages -> connect the repo. Build command: none. Output folder: `/`.
3. Custom domains -> add `shahrukhasif.com` and `www.shahrukhasif.com`, then follow the DNS steps.
4. Cancel Adobe Portfolio only after the new site is live on the domain.

Netlify or GitHub Pages work the same way.

## After launch
- Add the site in Google Search Console and Bing Webmaster Tools and submit `sitemap.xml`.
- Put `https://shahrukhasif.com` in your LinkedIn, YouTube channel About, Instagram bio and every episode description.
