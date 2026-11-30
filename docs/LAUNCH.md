# Launch checklist (before the domain goes public)

- [ ] Mentor name, title, photo and bio set in the `mentors` table (photo URL on R2/CDN)
- [ ] "500+ students" and "3 years teaching" confirmed as real, or edited in `messages/*.json`
- [ ] WhatsApp channel, Telegram, YouTube and Instagram URLs set in `.env`
- [ ] Market cards still say "Sample analysis" until real daily posts exist (Phase 2)
- [ ] Championship tiers in `src/lib/championship.ts` approved (current: $300 / $200 / $100 / $50×2 / $20×15 = $1,000)
- [ ] `FEATURE_BROKERS` and `FEATURE_CHAMPIONSHIP_JOIN` stay `false` until the legal opinion is in
- [ ] Native Malayalam review of `messages/ml.json`
- [ ] Privacy and Terms text reviewed
- [ ] Admin user can sign in and edit announcements
- [ ] Checked on a real phone in both languages
