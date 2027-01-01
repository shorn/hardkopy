# Quiz for the definitions

For checking the technical concept model, once its definitions are written. Give the questions to an LLM that
has never seen Hardkopy, with the definitions and without these answers. It has to say which definition each
answer comes from, so that a lucky guess doesn't count.

If you're writing the definitions, stop here until you've finished them.

## Questions

1. There's a `readme.md` in `src/`, and nothing refers to it. Is it on the website?
2. There's a `notes.txt` in `public/`, and nothing refers to it. Is it on the website?
3. You delete the last reference to a photo in `src/`, and build again. Is the photo in the built-site?
4. A page shows today's date, and has no JavaScript. Which date does a visitor see a month after the build? Which
   one do you see in dev?
5. Is a page a source-file?
6. A site moves from `https://a.example/docs` to `https://b.example`. Does the site-path of its pricing page
   change? Does its URL?
7. An island shows a grey skeleton until its data arrives, and then a table in place of it. Does its
   browser-function enhance or replace?
8. A browser-function changes the text of a button from "Copy" to "Copied". Does it enhance or replace?
9. An island's browser-function imports a file with an API key in it. Can a visitor get at the key?
10. An island shows how many are left in stock, from its initial-data. How old is the number?
11. Your deploy script needs to know the site's redirects. Where does it find them, and is that file on the
    website?
12. An island works in dev. Is that enough to say that it works on your machine?
13. A picture that used to be a file of its own gets packed into the page's HTML. Has the site changed, or its
    delivery?
14. Who decides whether a visitor gets a real redirect or a redirect-page?

## Answers

1. No. It's an unreferenced-file.
2. Yes. A public-file is always published.
3. No. Hardkopy only publishes what the sitemap leads to, and public-files.
4. The visitor sees the day of the build. In dev you see today, because each time you open the page, it's built
   again.
5. No. It's an entry in the sitemap, and can be made from any number of source-files.
6. The site-path stays the same, and the URL changes.
7. Replace. The elements that were there are gone.
8. Enhance. It's still the same button.
9. Yes. Everything in an island-graph is public.
10. As old as the last build, because initial-data is fixed at build-time.
11. In the response-declaration, which is next to the built-site and isn't published. It's a deviation, so the
    code doesn't have it yet.
12. No. It has to work in preview.
13. Its delivery.
14. The consumer-project, by its choice of web-host and what it does at deploy-time. Hardkopy only says what the
    redirect is, and can supply a redirect-page.
