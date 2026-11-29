# Trainer outreach

Written 2026-11-29. Trainers are the cheapest route to many users: one trainer who likes the app brings several clients.

## What the app gives a trainer today (checked in the code)

- **Check-in forms (free).** The trainer builds one form (ten standard questions plus up to 10 of their own), makes a
  one-time invite code per client, and reads check-ins in an inbox. The **client does not pay**. Clients link with a code
  they type themselves, can stop sharing at any time, and the trainer never sees their account details.
- **Trainer profile in the Trainers tab.** Any signed-in user can become a trainer in the app.
- **Selling sessions and session packages.** Needs Stripe payout setup in the Trainer Dashboard.
- **What is not there:** a trainer subscription (nothing to pay for as a trainer), push notifications (the trainer sees
  new check-ins when they open the inbox), and photos in check-ins.

**I checked the live database (2026-11-29): the check-in functions exist**, so the SQL has been applied. I have not
checked it on two real phones. **Do the two-phone test in client-checkin-forms.md before you send the first message**
(trainer makes a code, client types it, sends a check-in, trainer reads it and replies, client stops sharing). If it
fails in front of a trainer, you lose that trainer.

## The percentage for trainers

**15%.** When a client pays a trainer for a session or a session package through the app, FitNFree keeps a 15% platform
fee and the rest goes to the trainer through Stripe Connect (`PLATFORM_FEE_RATE = 0.15` in the payment functions;
`stripe-go-live.md` says the same).

- The check-in forms and invite codes are **free**, with no fee.
- The code uses a destination charge, which normally means Stripe's own card fee comes out of your side, not the
  trainer's. Confirm that in your Stripe dashboard before you quote "the trainer gets exactly 85%".
- Trainers are not sold a subscription, and there is no referral percentage in the code. If you want to offer one, that
  is new work and a new decision.
- Tell trainers the 15% plainly, in the first conversation. It is the first question they will ask.

## Build the list (the part only you can do)

I do not know who you know, so the tracker is empty. Fill in [trainer-tracker.csv](trainer-tracker.csv). Aim for 20 names.

1. Trainers at gyms where you train, and any you have worked with.
2. Friends of friends who are PTs, yoga or Pilates teachers, running coaches, nutritionists.
3. UK-based personal trainers on Instagram with 500 to 20,000 followers (small enough to reply). Note their handle.
4. Local studios and small gyms. Ask for the owner, not the front desk.

Ask a first-name contact before you message a stranger. Do not scrape emails or buy lists.

## The message

**Warm contact (they know you):**

> Hi [name], I've launched a fitness app called FitNFree and I'd love your view as a trainer. It has a free feature
> where you send your clients a short code, they link their account to you, and they send you a weekly check-in (weight,
> energy, sleep, whatever questions you choose). They don't pay anything. Would you try it with one or two clients and
> tell me honestly what's missing? Link: https://apps.apple.com/gb/app/fitnfree/id6809598004

**Cold contact (they do not know you):**

> Hi [name], I'm [your name], I built FitNFree. I saw you coach [specific thing about them]. The app has a free
> check-in form for trainers: you make a code, your client enters it, and they send you a weekly check-in you can reply
> to. Clients keep control and can stop sharing any time. I'd value 10 minutes of your honest feedback, and I'll give you
> and your clients the founding-member deal on Premium if you like it. Is that something you'd try?

**Reply with the details (when they say yes):**

> Great. Download the app, open the Trainers tab and set up your trainer profile, then open Trainer Tools, then Forms. Build
> your check-in form and make a code for each client. If you sell sessions through the app, I keep a 15% platform fee and
> the check-in forms are free. Tell me what is confusing and I'll fix it.

**Do not say:** that clients will lose weight or get results, that you have "thousands of users", or that it replaces a
doctor or a nutritionist.

## Follow-up

- Day 3: one short reminder. Day 10: ask how the first check-in went. Then leave them alone.
- Every trainer who tries it: ask what they wanted that was missing. That list is your trainer roadmap.
- Offer the founding-member deal to the trainer's clients only if the client already uses the app.

## Safety and fairness

- Trainers cannot see who their clients are in the app, only the name the trainer typed. Do not promise otherwise.
- If a trainer asks for health diagnoses or photos in check-ins, say it is not supported (the editor tells them not to ask).
- Do not pay trainers to post about the app unless you disclose it as a partnership.
