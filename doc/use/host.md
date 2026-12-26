# Other hosts

If you don't want to use [GitHub Pages](./publish.md), any web server will do.
But for the URL `/pricing`, it has to send the file `pricing.html`, and many
servers don't do that by themselves. For a URL that doesn't exist, it should
send `404.html`. The build only makes that file if your site has [a not-found
page](./page.md), so start with that if you don't have one.

The settings below are for a site that has a domain to itself. They were all
tried with the same site, but only nginx, Caddy and Apache were tried for real.
For Cloudflare, Firebase and AWS, it was a program that imitates them. So when
your site is up, check these three:

- A page that isn't the home page.
- A page that has other pages below it. If you have `/help` and `/help/email`,
  there's a file `help.html` and also a folder `help`. For `/help`, you should
  see the page.
- A URL that you've made up. You should see your not-found page, and the status
  in the browser's network panel should be 404.

When you publish again, also delete the files that aren't part of your site any
more. If you don't, a page that you've removed stays online. With rsync,
`--delete` does that:

```
rsync -a --delete out/site/ you@www.example.com:/srv/my-site/
```

## nginx

Put this in the `server` block, with your site in `/srv/my-site`:

```nginx
root /srv/my-site;
error_page 404 /404.html;

location / {
    try_files $uri $uri.html $uri/index.html =404;
}

# /pricing/ goes to /pricing
rewrite ^(.+)/$ $1 permanent;

# A file in here gets a new name whenever it changes, so browsers can keep it for a year.
# (So don't put a folder named assets in public.)
location /assets/ {
    add_header Cache-Control "public, max-age=31536000, immutable";
}
```

Many other settings for nginx have `$uri $uri/` in them. That doesn't work here,
because it finds the folder `help` before it finds `help.html`.

## Caddy

```
www.example.com {
	root * /srv/my-site
	encode

	# /pricing/ goes to /pricing
	@slash path_regexp ^(.+)/$
	redir @slash {re.1} permanent

	try_files {path} {path}.html
	file_server
	handle_errors {
		rewrite * /404.html
		file_server
	}
}
```

## Apache

This is for Apache, and it's also worth a try if you rent web space and upload
your files to it. Put it in `public/.htaccess`, and the build copies it to
`out/site/`:

```apache
ErrorDocument 404 /404.html
ErrorDocument 403 /404.html
Options -Indexes
DirectorySlash Off
RewriteEngine On

# /pricing/ goes to /pricing
RewriteRule ^(.+)/$ /$1 [R=301,L]

# /pricing is the file pricing.html
RewriteCond %{REQUEST_FILENAME}.html -f
RewriteRule ^(.*[^/])$ $1.html [L]
```

It only works if the server has `mod_rewrite` and allows `.htaccess` files.

## Cloudflare Pages

There's nothing to set.

## Firebase

This is `firebase.json`:

```json
{
  "hosting": {
    "public": "out/site",
    "cleanUrls": true,
    "trailingSlash": false
  }
}
```

## S3 with CloudFront

This is for when you already have a bucket, with a CloudFront distribution in
front of it. S3 only finds a file by its exact name, so it doesn't know that
`/pricing` is `pricing.html`. This CloudFront function adds the `.html`. Attach
it to your distribution for viewer requests:

```js
function handler(event) {
  var request = event.request;
  var name = request.uri.split('/').pop();
  if (name !== '' && !name.includes('.')) request.uri += '.html';
  return request;
}
```

Then change two settings of the distribution:

- The default root object has to be `index.html`.
- Add custom error responses for 403 and 404. Both should show `/404.html`, with
  the status 404. (When a file doesn't exist, S3 usually says 403.)

This publishes your site:

```
npm run check
npm run build
aws s3 sync out/site s3://my-site-bucket --delete
aws cloudfront create-invalidation --distribution-id E123EXAMPLE --paths "/*"
```

`--delete` removes everything from the bucket that isn't part of your site, so
don't keep other files in there. The last command makes CloudFront forget its
copies. Otherwise it goes on sending the old ones for a day.

If the last part of a URL has a dot in it, the CloudFront function takes it for
a file. So a page such as `/version-1.26` isn't found, and neither is a file
with no dot in its name. And at `/pricing/`, with a slash at the end, people see
your not-found page. If you have old links like that, [the not-found page can
send them to the right place](./page.md).
