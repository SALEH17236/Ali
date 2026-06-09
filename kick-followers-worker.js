export default {
  async fetch(request) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Cache-Control": "public, max-age=600",
      "Content-Type": "application/json; charset=utf-8",
    };
 
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }
 
    const url = new URL(request.url);
    const slug = (url.searchParams.get("slug") || "").trim().toLowerCase();
    if (!slug) {
      return new Response(JSON.stringify({ error: "missing slug" }), { status: 400, headers: cors });
    }
 
    const reqHeaders = {
      "User-Agent": "Mozilla/5.0 (compatible; StatsWidget/1.0)",
      "Accept": "application/json",
    };
 
    try {
      // 1) بيانات القناة (المتابعون + حالة البث)
      const chRes = await fetch("https://kick.com/api/v2/channels/" + encodeURIComponent(slug), {
        headers: reqHeaders,
        cf: { cacheTtl: 600, cacheEverything: true },
      });
      if (!chRes.ok) {
        return new Response(JSON.stringify({ error: "kick responded " + chRes.status }), { status: 502, headers: cors });
      }
      const ch = await chRes.json();
      const followers =
        typeof ch.followers_count === "number" ? ch.followers_count :
        typeof ch.followersCount === "number" ? ch.followersCount : null;
      const live = ch && ch.livestream ? true : false;
 
      // 2) التسجيلات (VODs) -> نجمع مددها لإجمالي ساعات البث
      let hours = null;
      try {
        const vodRes = await fetch("https://kick.com/api/v2/channels/" + encodeURIComponent(slug) + "/videos", {
          headers: reqHeaders,
          cf: { cacheTtl: 600, cacheEverything: true },
        });
        if (vodRes.ok) {
          const vods = await vodRes.json();
          if (Array.isArray(vods)) {
            let totalMs = 0;
            for (const v of vods) {
              const d =
                (v && typeof v.duration === "number") ? v.duration :
                (v && v.livestream && typeof v.livestream.duration === "number") ? v.livestream.duration : 0;
              totalMs += d;
            }
            hours = Math.round(totalMs / 3600000);
          }
        }
      } catch (e) { /* لو فشلت التسجيلات، hours = null */ }
 
      return new Response(JSON.stringify({ slug, followers, hours, live }), { headers: cors });
    } catch (err) {
      return new Response(JSON.stringify({ error: String(err) }), { status: 502, headers: cors });
    }
  },
};
