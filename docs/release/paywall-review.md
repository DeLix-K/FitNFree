# Paywall review (copy and flow)

Written 2026-11-29 from reading `components/SubscriptionPaywall.tsx` and `lib/iap.ts`. **Nothing was changed.** I have not
run the screen on a phone and I have not reviewed *where* the paywall is opened from (the upgrade buttons and the "you used
your 5 free actions" prompt). Any change here needs a new app build, so it belongs in 1.0.2.

## What already works

- **Price is shown before the purchase sheet,** read live from the store (so it is correct per country and currency),
  with a retry if it cannot load. The Subscribe button repeats it: "Subscribe for {price} per month".
- **Length and renewal terms** are stated ("Length: 1 month, renews automatically until you cancel", plus the full
  Apple wording), and Privacy Policy and Terms of Use links are on the screen. This is what Apple guideline 3.1.2(c) asks for.
- **Restore Purchases** is on the paywall and in Profile. After a successful restore the app refreshes Premium.
- **A person who already holds the subscription** is linked to the account instead of hitting a store error.

## Problems to fix, in order of importance

1. **"Unlimited AI coaching and scans" is not true.** The server stops Premium users at 400 AI calls a day and 20 a minute.
   Apple can reject a claim that is not accurate, and a user who hits the cap will feel misled. Say what is true, for
   example "Up to 400 AI actions a day (free: 5)".
2. **No free-trial wording, and the trial is not purely a store setting.** Earlier I said an introductory trial needs no app
   update. That was too simple. The store's own purchase sheet will show the trial, but this screen still says
   "Subscribe for {price} per month" and shows no trial or price-after-trial. Apple expects the app's screen to make the
   trial and the later price clear. I have **not** checked whether `loadPremiumProductInfo` returns the trial details
   (the screen only uses the display price). Add the trial text and read the offer from the store in 1.0.2, together with the App Store Connect offer.
3. **Restore is silent when it works.** On success the sheet just closes (`finish(false)`). Someone who restored may think
   nothing happened. Show "Premium restored" for a moment before closing.
4. **No reason to buy on the screen.** The title is only "FitNFree Premium". Add one line that says why, such as
   "Your coach plans each day around your sleep, mood and streak." Keep it to what the app does.
5. **No comparison with free.** A person on the paywall does not see what they already have. Add one short line:
   "Free includes workouts, meal logging, streaks and 5 AI actions a day."
6. **Monthly only.** An annual plan next to monthly, with the saving shown, is the usual next step. Not for 1.0.1.
7. **Small, dim legal text.** The renewal terms use 11 px in the faintest text colour. They are required to be legible.
   Raise the size a little and the contrast.
8. **Founding-member codes** are redeemed in the App Store, so the paywall needs no change for them. If you want an in-app
   "Redeem code" row, StoreKit has a built-in sheet for it. That is a 1.0.2 item.

## Suggested copy (draft, check it matches the app on the day)

- Eyebrow: Auto-renewing subscription
- Title: FitNFree Premium
- Sub-line: A coach that plans around your sleep, mood and streak.
- Free vs Premium line: Free includes workouts, meal logging, streaks and 5 AI actions a day.
- Included:
  - Up to 400 AI coaching and scan actions a day
  - Daily briefing and post-workout insights
  - Unlimited programs, Smart Swap All and every card theme
  - Premium-only challenges
  - Live map view for outdoor activities
- With a trial: "7 days free, then {price} per month. Cancel any time in Settings." (only when a trial offer exists)
- Button: Start free trial / Subscribe for {price} per month

## Before 10 paying users

None of the above is needed to take the founding-member codes. Items 1 and 3 are quick, items 2 and 6 are the ones that
move conversion. Do not change the paywall in the same release as other big changes, so you can tell what moved the
numbers (the same advice as `premium-vs-free-review.md`).
