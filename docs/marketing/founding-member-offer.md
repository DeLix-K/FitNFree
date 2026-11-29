# Founding-member offer: plan for the first 10 paying users

Written 2026-11-29. Goal: 10 people who pay for FitNFree Premium. Nothing here is set up yet.

## The offer

**Founding member: half price for your first 3 months.**
- Months 1 to 3: 50% off (for example $4.99 or the UK equivalent instead of $9.99), then the normal price.
- Limited to the **first 20 people**, and the code expires on a date you choose (suggest 3 weeks from sending).
- It is a real subscription with a real payment, so each redemption counts as a paying user.

Why this and not "free": free months do not tell you whether anyone will pay. A discount does, and it gives people a
reason to act this week.

**What you may say:** "founding member", "first 20 people", "half price for 3 months". **Do not say** "lifetime price",
"forever" or "free for life". You have no way to promise those, and the subscription renews at the normal price.

**Check first:** the price. I could not confirm $9.99 a month against your live App Store Connect listing. Read the real
price (and the UK price) there before you write any number to anyone.

## How to set it up in App Store Connect (about 15 minutes)

I have not opened your App Store Connect, so the menu names may differ slightly.

1. App Store Connect, FitNFree, **Subscriptions**, open the Premium subscription.
2. Find **Offer Codes** (sometimes under Subscription Offers) and create a new offer.
   - Name: Founding member
   - Eligibility: **new subscribers** only
   - Type: **Pay as you go**, 3 months, at about half the normal price in each country you sell in
3. Create the codes. Choose a **custom code** (a word you pick, for example `FOUNDING20`) with **20 redemptions** and
   an expiry date. A custom code is easy to put in a message. One-time codes are better if you want to hand each person
   a different code.
4. Apple gives a link in this shape. Check it opens the redeem screen on your own phone before you send it to anyone:

   `https://apps.apple.com/redeem?ctx=offercodes&id=6809598004&code=FOUNDING20`

**After someone redeems:** tell them to open FitNFree and tap **Profile, then Restore Purchases**. The app links an Apple
purchase to the account when it verifies it, and a purchase made in the App Store needs that one tap. The app has no
"enter a code" box today, so the link is the way in.

**Test it yourself first** with your own code on a phone that has not subscribed before (or ask a friend to be the
guinea pig), and confirm Premium turns on after Restore. Do not send the link to a real person until that works.

## Who gets it, and who does not

| Who | Gets the code? |
|---|---|
| Friends, family, gym contacts who say they will try the app | Yes, after they have used it for a few days and said it is useful |
| Trainers who have tried the check-in forms | Yes, for themselves and for their clients |
| Followers on social media | Only people who message you back and ask |
| Strangers in comments | No. Do not spam codes publicly |

Keep a note of who you gave a code to, and nothing more. Do not ask for a review in exchange, and do not ask for 5 stars.
Ask for honest feedback.

## What counts as success

| By | Target |
|---|---|
| Day 3 | You have messaged 30 to 40 people and heard back from at least 10 |
| Day 7 | 5 people have the app and have used it twice |
| Day 14 | 10 people have paid (a code or the normal price) |

If you have messaged 40 people and fewer than 3 install, the problem is the message or the people, not the offer. Change
the message before adding more people.

## Measuring it

In Supabase (SQL editor, read only):

```sql
select count(*) filter (where premium_source = 'apple' and is_premium) as paying_via_apple,
       count(*) filter (where premium_source = 'stripe' and is_premium) as paying_via_web,
       count(*) filter (where premium_source is null and is_premium and premium_expires_at is not null) as free_grants
from profiles;
```

`paying_via_apple` plus `paying_via_web` is your real number of paying users. Free grants (from `grant_premium` or the
welcome promo) are **not** paying users, so do not count them. In App Store Connect, Sales and Trends shows offer-code
redemptions and Subscriptions shows active ones.

## After 10

Do not extend the code. Look at the people who stayed after month 3 (this is your first real retention number), and ask 3
of them what made them pay. Then decide on the annual plan and the free trial for 1.0.2 (see
[paywall-review.md](../release/paywall-review.md)).
