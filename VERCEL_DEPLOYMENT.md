# Vercel Deployment Guide

This guide details the steps to deploy the Nexora Food POS application to Vercel and connect it to a Supabase PostgreSQL database.

## Prerequisites

- A **GitHub, GitLab, or Bitbucket** repository containing this project.
- A **Vercel** account.
- A **Supabase** project (providing PostgreSQL database and client services).

---

## 1. Database Setup (Supabase)

If you haven't set up the database tables yet:
1. Go to your **Supabase Dashboard** -> **SQL Editor**.
2. Copy the contents of the database setup script [postgresql_setup.sql](file:///c:/Users/Script-Kid/Desktop/Food_POS/prisma/postgresql_setup.sql) in this repository and execute it.
3. This creates all the necessary tables (`User`, `Role`, `Category`, `Product`, `Order`, `OrderItem`, `Payment`, `Inventory`, etc.) and seeds default data.

---

## 2. Environment Variables

You only need to gather the following two environment variables from your Supabase Dashboard and set them in Vercel:

| Variable Name | Description | Source in Supabase |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase API URL. | Project Settings -> API -> Project API keys -> Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase Anonymous Key. | Project Settings -> API -> Project API keys -> `anon` `public` key |

> [!NOTE]
> - **Why is DATABASE_URL not required?** The application queries the Supabase database directly using the Supabase Javascript SDK. Prisma is only used for static TypeScript type definitions and enums (like `OrderStatus` and `PaymentMethod`). During build time, `prisma generate` compiles these types offline without requiring a database connection.
> - **Why are JWT keys not required?** If not provided, JWT signing keys will use safe fallback keys defined in the code (`supersecretjwtkey` / `supersecretrefreshjwtkey`). However, for production systems, you can optionally define custom `JWT_SECRET` and `JWT_REFRESH_SECRET` env variables for extra security.

---

## 3. Deploying to Vercel

1. Log in to [Vercel](https://vercel.com) and click **Add New -> Project**.
2. Import your Git repository.
3. In **Configure Project**:
   - **Framework Preset**: Select **Next.js** (detected automatically).
   - **Root Directory**: Keep `./` (root).
   - **Build and Output Settings**:
     - The build command is pre-configured in `package.json` as `prisma generate && next build`. You do not need to change anything here.
   - **Environment Variables**:
     - Add each of the variables listed in the table above.
4. Click **Deploy**. Vercel will install the dependencies, generate the Prisma client, build the production Next.js assets, and publish your live app!
