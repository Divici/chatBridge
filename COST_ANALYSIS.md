# ChatBridge — AI Cost Analysis

## Development & Testing Costs

### Actual Spend

| Category | Cost |
|----------|------|
| LLM API (OpenRouter) | $1.08 |
| Supabase | $0.00 (free tier) |
| Railway | $5.00 (trial/hobby) |
| OpenWeatherMap | $0.00 (free tier) |
| **Total Dev Cost** | **$6.08** |

### Token Usage During Development

- Total API calls: ~200 (estimated from $1.08 spend)
- Avg cost per call: ~$0.005
- Model: `anthropic/claude-sonnet-4` via OpenRouter
- Use case: AI chat with tool calling (chess, weather, flashcards, whiteboard, gcal)
- Each message includes: system prompt (~1,500 tokens) + conversation history + tool definitions (~2,000 tokens for 5 plugins / ~12 tools) + user message + streaming response
- Tool calls add extra round-trips (maxSteps: 5 allows up to 5 LLM calls per user message)

---

## Production Cost Projections

### Assumptions

| Parameter | Value |
|-----------|-------|
| Average sessions per user per month | 20 |
| Average messages per session | 8 |
| Average input tokens per message | 4,000 (system prompt + tools + history + live plugin state) |
| Average output tokens per message | 300 |
| Tool invocations per session | 2 (some sessions use tools, some don't) |
| Extra input tokens per tool round-trip | 1,500 |
| Extra output tokens per tool round-trip | 200 |
| OpenRouter input pricing (Claude Sonnet 4) | $3.00 / 1M tokens |
| OpenRouter output pricing (Claude Sonnet 4) | $15.00 / 1M tokens |
| Supabase free tier limit | ~50,000 users |
| Railway base cost | $5/month per service (6 services) |
| OpenWeatherMap free tier | 1,000 calls/day |

### Per-Message Cost Breakdown

**Base message (no tool call):**

```
Input cost:  4,000 tokens x ($3.00 / 1,000,000) = $0.01200
Output cost:   300 tokens x ($15.00 / 1,000,000) = $0.00450
                                                    --------
Per-message cost:                                   $0.01650
```

**Tool invocation round-trip (additional cost per tool call):**

```
Input cost:  1,500 tokens x ($3.00 / 1,000,000)  = $0.00450
Output cost:   200 tokens x ($15.00 / 1,000,000)  = $0.00300
                                                     --------
Per-tool-call cost:                                  $0.00750
```

**Per-session cost:**

```
8 messages x $0.01650           = $0.13200
2 tool invocations x $0.00750  = $0.01500
                                  --------
Per-session total:                $0.14700
```

**Per-user per month:**

```
20 sessions x $0.147 = $2.94
```

### Monthly Cost by Scale

| Component | 100 Users | 1,000 Users | 10,000 Users | 100,000 Users |
|-----------|-----------|-------------|--------------|----------------|
| LLM API (OpenRouter) | $294 | $2,940 | $29,400 | $294,000 |
| Supabase | $0 (free) | $0 (free) | $0 (free) | $25 (Pro x1) |
| Railway (6 services) | $30 | $30 | $30 | $30 |
| Weather API | $0 (free) | $0 (free) | $40 (Pro) | $40+ (Pro) |
| **Total** | **$324** | **$2,970** | **$29,470** | **$294,095** |

#### Weather API Usage Estimate

Weather is one of five tool-calling plugins. Assuming tool calls are roughly evenly distributed:

| Scale | Tool calls/month | Weather calls/month | Weather calls/day | Tier needed |
|-------|-----------------|--------------------|--------------------|-------------|
| 100 users | 4,000 | ~800 | ~27 | Free |
| 1,000 users | 40,000 | ~8,000 | ~267 | Free |
| 10,000 users | 400,000 | ~80,000 | ~2,667 | Pro ($40/mo) |
| 100,000 users | 4,000,000 | ~800,000 | ~26,667 | Pro ($40+/mo) |

### Per-User Economics

| Metric | Value |
|--------|-------|
| Monthly LLM cost per user | $2.94 |
| Cost per session | $0.147 |
| Cost per message | $0.0165 |
| Cost per tool call (additional) | $0.0075 |

At 100,000 users, LLM costs alone reach ~$294K/month. To be viable at scale, the product would need to charge at least **$5-10/user/month** to cover AI costs with margin, or aggressively apply the optimization strategies below.

---

### Cost Optimization Strategies

1. **Response caching and deduplication** — Cache identical or near-identical queries (e.g., "what's the weather in NYC" asked by many users). A semantic cache using embeddings could reduce redundant LLM calls by 15-30%, saving proportionally on the largest cost line item.

2. **Model routing / tiered models** — Use a smaller, cheaper model (e.g., Claude Haiku at ~10x lower cost) for simple queries that don't require tool calling or complex reasoning. Route only tool-heavy or nuanced conversations to Claude Sonnet 4. This could cut LLM costs by 40-60% depending on traffic mix.

3. **Prompt compression and context management** — Summarize older conversation history instead of sending full transcripts. The system prompt + tool definitions alone consume ~3,500 tokens per call. Lazy-loading tool definitions (only include tools the user has activated) could save ~500-1,000 input tokens per message.

4. **Tool call batching and result caching** — Cache tool results with a short TTL (e.g., weather data for 10 minutes, calendar data for 1 minute). This avoids redundant API calls and the extra LLM round-trips needed to process tool results. At scale, this reduces both LLM and third-party API costs.

5. **Rate limiting and usage tiers** — Implement per-user rate limits (e.g., 50 messages/day on free tier) to prevent runaway costs from power users. Offer a premium tier with higher limits. The top 10% of users typically generate 50%+ of costs — tiered pricing aligns revenue with expense.
