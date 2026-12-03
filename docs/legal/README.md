# TET legal pages: notes for the reviewer

TET (Tito Finance Expense Tracker) is a free mobile app (iOS and Android) for Nigerian users to log
their spending and budgets. It also has an Invest tab with Nigerian and US stock prices and a finance
coach's watchlist. These two drafts need to be filled in and reviewed before the app goes into the
App Store and Google Play:

- `privacy-policy.md`: Privacy Policy
- `terms.md`: Terms of Use

The same text is shown inside the app (Settings, and the Create account screen). The developers copy
any changes you make into the app (`src/domain/legal.ts`).

## How the app works (facts for the review)

- **Account:** first name, last name, email and password. Sign-in is provided by Supabase; passwords
  are stored hashed and never seen by Tito Finance.
- **Data the user logs:** expenses (amount, currency, category, date, optional note), recurring
  expenses, categories, budgets and settings. Stored on the phone and in a Supabase database so it
  syncs between the user's phones. Each account can read only its own rows.
- **Delete account:** in the app; deletes the account and all its data from the database at once.
- **Export:** the user can export a CSV or share a PDF report; files are made on the phone.
- **Face ID / fingerprint lock:** optional; handled by the phone's operating system. The app only
  receives pass or fail. No biometric data is collected.
- **Notifications:** daily reminder and budget alerts, created on the phone; no push server.
- **Crash reports (Sentry):** optional per release; amounts, notes, names and emails are removed.
- **Account emails:** sent through Resend (confirmation, password reset).
- **Invest tab:**
  - 14 stocks (7 on the Nigerian Exchange, 7 US) with end-of-day prices from EODHD, refreshed once a day.
  - Gainers, fallers and most traded are worked out automatically from those 14.
  - A finance coach (Oreolorun Titobi, not named in the app) keeps a watchlist with short notes,
    shown as "Analysis by a Finance Coach".
  - A "Speak to a finance coach before you buy" link opens the coach's website, where users book
    sessions.
  - Users cannot buy, sell or hold investments in the app.
- **No ads, no selling of data, no location, contacts or bank access.**

## Blanks to fill in

| Where | Blank |
|---|---|
| Both | Company legal name, registration (RC) number and address |
| Privacy Policy | Privacy contact email |
| Privacy Policy | Supabase region (developers can confirm: Supabase dashboard, Project Settings) |
| Privacy Policy | How long backups are kept after deletion |
| Privacy Policy | Time to reply to data requests (30 days suggested) |
| Both | Minimum age (drafted as 18) |
| Terms | Relationship between Tito Finance and the finance coach |
| Terms | Limitation of liability wording |
| Terms | Governing law, courts (state) and contact email |

## Questions we need answered

1. **Minimum age.** The Nigeria Data Protection Act 2023 treats under-18s as children, and the app
   shows stock market content. We drafted 18+. Should it be 18, and does the app need an age check
   at sign-up?
2. **Investment content.** Does showing a finance coach's watchlist with notes, and linking to their
   paid sessions, need any registration or wording under Nigeria's Investments and Securities Act 2025
   or SEC Nigeria rules (for example as investment advice)? Is our "education only, not advice"
   wording enough?
3. **The coach.** Is the coach an employee, a contractor or a separate business? Who is responsible
   for what they say in the watchlist and in sessions? Should the terms or the app name them?
4. **Market data licence.** We use EODHD's free plan, which is licensed for personal use. Can its
   prices be shown in a public app, or do we need a commercial licence (or another provider)?
5. **Data protection duties.**
   - Does Tito Finance need to register with the Nigeria Data Protection Commission or appoint a Data
     Protection Officer?
   - Data is held by providers outside Nigeria (Supabase, Resend, Sentry). What do we need for those
     transfers (contracts, wording)?
6. **App store requirements.**
   - Apple and Google need the privacy policy at a public web address.
   - Both stores also ask for a data-safety / privacy questionnaire, which should match this policy.

## When it's done

- Send the final text back to the developers to put in the app, with the date it takes effect.
- Publish the Privacy Policy at a public URL (for example on titofinance.com) for the store listings.
