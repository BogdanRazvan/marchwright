/** `npm run steam:achievements` (spec 0165): the achievements as the Steamworks form asks for them. */
import { achievementText } from '../core';
import { createGameCtx } from '../content';

const ctx = createGameCtx();
for (const a of ctx.config.achievements) console.log(`${a.id}\n  ${a.name}\n  ${achievementText(ctx, a)}\n`);
console.log(`${ctx.config.achievements.length} achievements`);
