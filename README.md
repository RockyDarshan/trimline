# Trimline

- **Live site:** `https://trimline-ten.vercel.app`
- **Demo video:** `https://drive.google.com/file/d/14mJR5ttTD_fH6T8dfHAlLcZC5UzdT7cW/view?usp=sharing`

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Environment variables

| Variable               | Description                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------------- |
| `RESEND_API_KEY`       | Resend key for the report email. Without a verified domain, Resend only delivers to your own account address. |
| `EMAIL_FROM`           | Sender, for example `Trimline <onboarding@resend.dev>`.                                                       |
| `NEXT_PUBLIC_SITE_URL` | Public address of the site, no trailing slash. Used in emails and share previews.                             |

## Screenshots

- [Home](docs/screenshots/01-home.png)
- [Form](docs/screenshots/02-form.png)
- [Results](docs/screenshots/03-results.png)
- [Per workload](docs/screenshots/04-per-workload.png)

## Project documents

- [Architecture](ARCHITECTURE.md)
- [Development log](DEVLOG.md)
- [Go-to-market](GTM.md)
- [Unit economics](UNIT_ECONOMICS.md)
- [Metrics](METRICS.md)
- [Landing copy](LANDING_COPY.md)
- [Retrospective](RETRO.md)
- [Customer conversations](CUSTOMER_CONVERSATIONS.md)
