import { test } from "node:test";
import assert from "node:assert/strict";
import axios from "axios";

for (const name of [
  "REDIS_HOST", "GEMINI_API_KEY", "LLAMA_API_KEY", "MONGO_URI", "RPC_URL",
  "WSS_URL", "MORALIS_API", "OPENAI_API_KEY", "COINGECKO_API_KEY", "ALCHEMY_API_KEY",
  "PRIVY_APP_SECRET", "PRIVY_APP_ID", "PRIVY_VERIFICATION_KEY",
]) process.env[name] = "unused";
Object.assign(process.env, {
  PORT: "3000", REDIS_PORT: "6379", BLIPBIRD_API_KEY: "new", TWITTER_API_KEY: "old",
});
const selected = process.env.X_SEARCH_PROVIDER === "blipbird";

for (const kind of ["Latest", "Top"] as const) {
  test(`${kind} passes the topic as a single parameter`, async (t) => {
    const { getLatestTwitterTweets, getTopTwitterTweets } = await import("./src/tools/twitter/services");
    const get = t.mock.method(axios, "get", async () => ({ data: { tweets: [{ id: "1" }] } }));
    const search = kind === "Latest" ? getLatestTwitterTweets : getTopTwitterTweets;
    assert.deepEqual(await search("AI & #news"), { type: "TWEETS", tweets: [{ id: "1" }] });
    assert.equal(get.mock.calls.length, 1);
    const [url, config] = get.mock.calls[0].arguments;
    assert.equal(new URL(url).hostname, selected ? "api.blipbird.com" : "api.twitterapi.io");
    assert.deepEqual(config.params, { queryType: kind, query: "AI & #news" });
    assert.equal(config.maxRedirects, 0);
    assert.equal(config.headers["X-API-Key"], selected ? "new" : "old");
  });
}

test("does not leak transport details or retry a failed read", async (t) => {
  const { getTopTwitterTweets } = await import("./src/tools/twitter/services");
  const get = t.mock.method(axios, "get", async () => {
    throw { response: { status: 410 }, config: { headers: { "X-API-Key": "private" } } };
  });
  await assert.rejects(getTopTwitterTweets("news"), selected ? /HTTP 410/ : /shut down/);
  assert.equal(get.mock.calls.length, 1);
});
