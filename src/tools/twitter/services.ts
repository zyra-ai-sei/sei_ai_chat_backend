import axios from "axios";
import env from "../../envConfig";

async function search(topic: string, queryType: "Latest" | "Top") {
  const selected = env.X_SEARCH_PROVIDER === "blipbird";
  const key = (selected ? env.BLIPBIRD_API_KEY : env.TWITTER_API_KEY).trim();
  if (!key) throw new Error("Missing API key for the configured X search provider");
  const host = selected ? "api.blipbird.com" : "api.twitterapi.io";
  const res = await axios.get(`https://${host}/twitter/tweet/advanced_search`, {
    params: { queryType, query: topic },
    headers: { "X-API-Key": key },
    timeout: 30000,
    maxRedirects: 0,
  }).catch((error) => {
    // Don't send Axios request headers to the async tool error handler.
    const status = error.response?.status;
    if (!selected && status === 410) throw new Error("TwitterAPI.io has shut down (410)");
    throw new Error(status ? `X search returned HTTP ${status}` : "X search failed");
  });

  if (res.data?.status === "error" || !Array.isArray(res.data?.tweets)) {
    throw new Error("Invalid X search response");
  }
  return { type: "TWEETS", tweets: res.data.tweets };
}

export function getLatestTwitterTweets(topic: string) {
  return search(topic, "Latest");
}

export function getTopTwitterTweets(topic: string) {
  return search(topic, "Top");
}
