/*
 * TET's Privacy Policy and Terms, shown in the app (src/app/legal.tsx). Generated together with
 * docs/legal/*.md from one source so they never differ. DRAFT: the bracketed blanks (company name,
 * address, contact email, governing law) must be filled in, and a lawyer or Tito Finance should
 * review both before launch (tasks/todo.md).
 */

export type LegalSection = { title: string; body: string[] };

export const LEGAL_UPDATED = '2 December 2026';

export const PRIVACY_POLICY: LegalSection[] = [
  {
    "title": "Who we are",
    "body": [
      "TET (Tito Finance Expense Tracker) is a free app made for Tito Finance. \"We\" means Tito Finance. [Company legal name and address to be added before launch.]",
      "Questions about your data: [privacy contact email to be added before launch]."
    ]
  },
  {
    "title": "What TET keeps",
    "body": [
      "Your account: your first name, last name, email address and a password (the password is stored only as a secure hash by our login provider; we never see it).",
      "What you log: expenses (amount, currency, category, date and an optional note), your categories and budgets, and your settings (currencies, appearance, reminder time).",
      "Nothing else: TET does not read your contacts, location, photos, messages or bank accounts, and it has no ads."
    ]
  },
  {
    "title": "Where it is kept",
    "body": [
      "On your phone, in TET's own storage, so the app works offline.",
      "In our cloud database (Supabase), so your data is safe if you change phones and appears on every phone you sign in to. Each account can only ever read its own data."
    ]
  },
  {
    "title": "What we use it for",
    "body": [
      "Only to run TET for you: to show your spending, budgets and reports, to sync your phones, and to send the account emails you ask for (confirming your email, resetting your password).",
      "We do not sell your data, share it with advertisers, or use it to profile you."
    ]
  },
  {
    "title": "Notifications",
    "body": [
      "If you turn them on, the daily reminder and budget alerts are created on your phone. Their content never leaves your phone."
    ]
  },
  {
    "title": "Crash reports",
    "body": [
      "If crash reporting is switched on in a release, TET sends technical details of crashes to Sentry so we can fix them. These reports have amounts, notes, names and email addresses removed."
    ]
  },
  {
    "title": "Exports you make",
    "body": [
      "When you export a spreadsheet or share a PDF report, the file is made on your phone and goes only where you choose to send it."
    ]
  },
  {
    "title": "How long we keep it",
    "body": [
      "For as long as you have an account. When you delete your account (Settings → Delete account), your account and everything in it are deleted from our database straight away, and then from your phone."
    ]
  },
  {
    "title": "Your rights",
    "body": [
      "You can see and change your data in the app, export it at any time, and delete your account and all its data from the app. You can also contact us to ask what we hold about you or to correct it.",
      "Depending on where you live (for example under Nigeria's Data Protection Act 2023), you may have further rights, including to complain to your data protection authority."
    ]
  },
  {
    "title": "Children",
    "body": [
      "TET is not meant for children under 13, and we do not knowingly collect their data."
    ]
  },
  {
    "title": "Changes",
    "body": [
      "If we change this policy, we will update the date below and, for important changes, tell you in the app."
    ]
  }
];

export const TERMS: LegalSection[] = [
  {
    "title": "Using TET",
    "body": [
      "TET is a free tool for recording and understanding your own spending. Use it for your own records, and keep your password to yourself."
    ]
  },
  {
    "title": "Not financial advice",
    "body": [
      "TET shows your own numbers back to you. It does not give financial, investment, tax or legal advice."
    ]
  },
  {
    "title": "Your data",
    "body": [
      "Your data is yours. How we handle it is explained in the Privacy Policy. You can export it or delete your account at any time."
    ]
  },
  {
    "title": "Availability",
    "body": [
      "We work to keep TET running and your data safe, but the app is provided as it is, without guarantees that it will always be available or free of mistakes. Keep your own copy of anything important (Settings → Export)."
    ]
  },
  {
    "title": "Ending your account",
    "body": [
      "You can delete your account at any time from the app. We may suspend accounts used to abuse the service."
    ]
  },
  {
    "title": "Contact",
    "body": [
      "[Contact email and governing law to be added before launch.]"
    ]
  }
];
