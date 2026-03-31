# TODO: Fix server-combined.js Errors

## Steps to Complete:
- [ ] Step 1: Create TODO-server.md with plan breakdown (current)
- [x] Step 2: Plan approved by user
- [x] Step 3: Update server-combined.js with fixes:\n  | Fix | Description\n  |-----|-------------\n  | DB Connect | Make startup async, await db.connectDB()\n  | Listen Order | Move app.listen() after DB connect\n  | Puppeteer | Add Windows-compatible args\n  | Error Handling | Add global middleware
- [x] Step 4: Test server startup: Run `node edu-frontend-main/server-combined.js` manually in terminal (Windows cmd uses & not &&). Server should log DB connect success if MongoDB running on localhost:27017/smartstation.
- [ ] Step 5: Verify endpoints/DB ops
- [ ] Step 6: Update TODO with completion, attempt_completion

Progress: 4/6
