# The Her Edition — a scrapbook made together

A mobile-first contribution page, private organizer inbox and the original birthday scrapbook template. Friends can send a favorite memory, birthday wish, photos and a typed sign-off. Contributions are **not automatically added to the birthday scrapbook**: the organizer can review them and choose what to include.

## Preview locally

Requires Node.js 20.9 or later. In this folder:

```sh
npm ci
export ADMIN_PASSWORD='choose-a-long-unique-password'
npm start
```

Open `http://localhost:3000` for the contribution page and `http://localhost:3000/admin` for the inbox. The admin prompt accepts any username and the `ADMIN_PASSWORD` as its password. To see the original recipient-facing template, open `http://localhost:3000/scrapbook.html`. Its editable sample content and instructions are inside that HTML file.

Photos are accepted as JPG, PNG or WebP, up to 5 per contribution and 5 MB each. They are converted to JPEG and image metadata is removed. Submissions are stored in `data/` by default; `DATA_DIR` can point to a different folder. This folder is ignored by Git and must not be committed or made public. Back it up securely.

## Share with friends

**A GitHub repository alone is not a working collection link. GitHub Pages cannot run this Node server or save uploads.** To collect real responses:

1. Put this project in a **private** GitHub repository. Do not commit `.env`, `data/`, passwords or real contributions.
2. Deploy it to a Node.js host that provides **HTTPS and persistent private disk storage**. Set the start command to `npm start`, `ADMIN_PASSWORD` to a strong unique secret in the host's secret settings, and `DATA_DIR` to a path on the mounted persistent disk. Node 20.9+ is required. The server reads the host's `PORT` automatically.
3. Confirm that data survives a restart or redeploy, and that `/admin` and `/admin/image/...` require the password. Use the admin page only over HTTPS. The password is shared by all organizers; anyone who has it can read every contribution. Close browser sessions on shared devices.
4. Test a submission, review it at `/admin`, and back up the private data. Only then share the HTTPS home-page link with contributors. Anyone with that link can submit; it does not authenticate friends. Don't send the admin password or admin URL to contributors.

The inbox is protected by HTTP Basic authentication. This small app is intended for a limited, trusted group, not high-risk or regulated data. Use a host with HTTPS, private disks, access controls and backups. The simple in-process rate limit resets on restart and may not identify individual users behind a proxy; configure platform-level abuse protection too. Public links may be forwarded, and photos or words should only be collected with permission. The app does not provide individual deletion, contributor identity verification or end-to-end encryption. Review your host's privacy terms and retention practices.

## Files

- `public/index.html`, `public/style.css`, `public/app.js`: the contributor experience
- `admin.html`, `public/admin.js`, `public/admin.css`: password-protected organizer inbox
- `public/scrapbook.html`: the original editable recipient scrapbook
- `server.js`: upload validation, private storage and inbox routes
- `.gitignore`: keeps dependencies, secrets and private contributions out of Git

Don't expose the project folder directly as a static server: serve it through `server.js` so private data stays outside public routes.
