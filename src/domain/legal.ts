/*
 * Pockitly's Privacy Policy and Terms, shown in the app (src/app/legal.tsx). docs/legal/*.md holds the
 * same text; change both together. DRAFT: the bracketed blanks left (Supabase region, backup period,
 * reply time, the coach, liability wording, governing law) must be filled in, and both reviewed
 * before launch (docs/legal/README.md, tasks/todo.md).
 */

export type LegalSection = { title: string; body: string[] };

/** The company behind Pockitly (shown in Settings and in both documents). */
export const COMPANY = { name: 'Koret Consult', registration: '8417121', address: '20A Oremeji Street, Ikeja, Lagos State, Nigeria', email: 'Koret@koretconsult.com' } as const;

export const LEGAL_UPDATED = '3 December 2026';

export const PRIVACY_POLICY: LegalSection[] = [
  {
    "title": "Who we are",
    "body": [
      "Pockitly is a free app made by Tito Finance. \"We\" and \"us\" mean Tito Finance, run by Koret Consult (registration no. 8417121), 20A Oremeji Street, Ikeja, Lagos State, Nigeria, which decides how your data is used (the data controller).",
      "Questions about your data, or to use any of your rights below: Koret@koretconsult.com."
    ]
  },
  {
    "title": "What Pockitly keeps",
    "body": [
      "Your account: your first name, last name, email address and a password. The password is stored only as a secure hash by our login provider; we never see it.",
      "What you log: expenses (amount, currency, category, date and an optional note), recurring expenses, your categories and budgets, and your settings (currencies, appearance, reminder time, alerts).",
      "Invest tab: the stock prices and charts are public market data. Pockitly does not record which stocks you look at, and you cannot buy, sell or hold investments in Pockitly.",
      "Nothing else: Pockitly does not read your contacts, location, photos, messages or bank accounts, and it has no ads."
    ]
  },
  {
    "title": "Face ID, fingerprint and Remember me",
    "body": [
      "If you turn on the app lock, your phone checks your face or fingerprint itself. Pockitly only learns whether the check passed; your face and fingerprint data never reach Pockitly or us.",
      "Remember me keeps you signed in on that phone. Turn it off, or sign out, to remove the sign-in from the phone."
    ]
  },
  {
    "title": "Where it is kept",
    "body": [
      "On your phone, in Pockitly's own storage, so the app works offline.",
      "In our cloud database, run for us by Supabase, so your data is safe if you change phones and appears on every phone you sign in to. Each account can only ever read its own data. [Supabase region, for example Frankfurt (EU) or London, to be confirmed.]",
      "Because our providers' servers may be outside Nigeria, your data may be stored or handled in other countries. We only use providers that protect it with security measures and contracts as the law requires."
    ]
  },
  {
    "title": "What we use it for, and why we may",
    "body": [
      "To run Pockitly for you: to show your spending, budgets and reports, to keep your phones in sync, and to send the account emails you ask for (confirming your email, resetting your password). We do this because you asked us to provide Pockitly (our agreement with you).",
      "To keep Pockitly working and safe: crash reports and basic security logs, because we have a legitimate interest in fixing problems and preventing abuse.",
      "Reminders and budget alerts only if you turn them on (your consent), and you can turn them off at any time in Settings.",
      "We do not sell your data, share it with advertisers, or use it to profile you."
    ]
  },
  {
    "title": "Who helps us run Pockitly",
    "body": [
      "Supabase: our database, sign-in and server functions. It holds your account and the data you log.",
      "Resend: sends the account emails (confirmation and password reset). It receives your email address and the email.",
      "Sentry: crash reports, if switched on in a release (see below).",
      "EODHD: supplies the end-of-day stock prices. It receives no information about you.",
      "Apple and Google: deliver the app through their stores, under their own privacy policies.",
      "These providers may only use your data to provide their service to us."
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
      "If crash reporting is switched on in a release, Pockitly sends technical details of crashes to Sentry so we can fix them. These reports have amounts, notes, names and email addresses removed."
    ]
  },
  {
    "title": "Exports you make",
    "body": [
      "When you export a spreadsheet or share a PDF report, the file is made on your phone and goes only where you choose to send it."
    ]
  },
  {
    "title": "Links to other websites",
    "body": [
      "The Invest tab links to a finance coach's website, where you can book a session. That website is run separately and has its own privacy policy; what you share there is not covered by this policy."
    ]
  },
  {
    "title": "Keeping it safe",
    "body": [
      "Your data travels to and from our servers encrypted, and each account is locked to its owner in the database. No system is perfectly secure, so please use a strong password and keep it to yourself. If a breach affects your data, we will tell you and the authorities as the law requires."
    ]
  },
  {
    "title": "How long we keep it",
    "body": [
      "For as long as you have an account. When you delete your account (Settings, then Delete account), your account and everything in it are deleted from our database straight away, and then from your phone. Our providers' backups are overwritten within [backup period, for example 7 days, to be confirmed]."
    ]
  },
  {
    "title": "Your rights",
    "body": [
      "You can see and change your data in the app, export it at any time, and delete your account and all its data from the app.",
      "You can also ask us what we hold about you, ask us to correct or delete it, object to how we use it, or withdraw a consent you gave. We will reply within [30 days, to be confirmed].",
      "Under Nigeria's Data Protection Act 2023 and similar laws where you live, you can complain to your data protection authority. In Nigeria that is the Nigeria Data Protection Commission (ndpc.gov.ng)."
    ]
  },
  {
    "title": "Age",
    "body": [
      "Pockitly is for people aged 18 and over. We do not knowingly collect data from anyone younger."
    ]
  },
  {
    "title": "Changes",
    "body": [
      "If we change this policy, we will update the date at the top and, for important changes, tell you in the app."
    ]
  }
];

export const TERMS: LegalSection[] = [
  {
    "title": "Who we are",
    "body": [
      "Pockitly is a free app made by Tito Finance, run by Koret Consult (registration no. 8417121), 20A Oremeji Street, Ikeja, Lagos State, Nigeria. By creating an account you agree to these terms and to the Privacy Policy."
    ]
  },
  {
    "title": "Using Pockitly",
    "body": [
      "Pockitly is a free tool for recording and understanding your own spending and budgets, and for learning about the stock market. Use it for your own records, give true details when you sign up, and keep your password to yourself. You are responsible for what happens under your account.",
      "You must be 18 or over to use Pockitly."
    ]
  },
  {
    "title": "Not financial advice",
    "body": [
      "Pockitly shows your own numbers back to you. It does not give financial, investment, tax or legal advice, and nothing in Pockitly is a recommendation that suits your personal situation."
    ]
  },
  {
    "title": "The Invest tab",
    "body": [
      "The Invest tab is for information and learning only. Pockitly is not a broker or an investment adviser: you cannot buy, sell or hold investments in Pockitly, and we do not manage money.",
      "Prices are end-of-day market data from a third party (EODHD). They may be delayed, incomplete or wrong, and they are not a live quote. Check prices with your broker before you trade.",
      "The watchlist and its notes are the general views of a finance coach, given for education. They are not a recommendation to buy or sell, and they do not take your circumstances into account. The biggest gainers, fallers and most traded lists are worked out automatically from the stocks Pockitly follows; they are not picks.",
      "Investing carries risk. Prices go down as well as up, past performance is no guide to the future, and you could lose some or all of the money you invest. Any decision to invest is yours alone. Before you invest, consider speaking to a qualified, licensed adviser."
    ]
  },
  {
    "title": "Finance coach sessions",
    "body": [
      "The \"Speak to a finance coach\" link opens a separate website where you can book a session. Sessions, and any fees for them, are arranged between you and the coach on the coach's own terms. [Relationship between Tito Finance and the coach to be confirmed by the reviewer.]"
    ]
  },
  {
    "title": "Fair use",
    "body": [
      "Don't misuse Pockitly: don't try to get into other people's accounts or data, interfere with the service, copy or resell the market data, or use Pockitly for anything unlawful. We may suspend or close accounts that do."
    ]
  },
  {
    "title": "Your data",
    "body": [
      "Your data is yours. How we handle it is explained in the Privacy Policy. You can export it or delete your account at any time."
    ]
  },
  {
    "title": "Availability and changes",
    "body": [
      "Pockitly is free. We work to keep it running and your data safe, but it is provided as it is, without a promise that it will always be available or free of mistakes. Keep your own copy of anything important (Settings, then Export). We may change, add or remove features, and we will tell you in the app before making a change that affects you significantly."
    ]
  },
  {
    "title": "Our responsibility to you",
    "body": [
      "As far as the law allows, we are not responsible for losses that come from decisions you make using Pockitly, including investment decisions, or from market data being late or wrong. Nothing in these terms limits any right you have that the law says cannot be limited. [Limitation of liability wording to be reviewed.]"
    ]
  },
  {
    "title": "Ending your account",
    "body": [
      "You can delete your account at any time from the app. We may suspend accounts used to abuse the service."
    ]
  },
  {
    "title": "Changes to these terms",
    "body": [
      "If we change these terms, we will update the date at the top and, for important changes, tell you in the app. If you keep using Pockitly after a change, the new terms apply."
    ]
  },
  {
    "title": "Law and contact",
    "body": [
      "These terms are governed by the laws of [the Federal Republic of Nigeria, to be confirmed], and the courts of [state, to be confirmed] can hear any dispute.",
      "Questions about these terms: Koret@koretconsult.com."
    ]
  }
];
