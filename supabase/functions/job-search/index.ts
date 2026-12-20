import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type JobResult = {
  id: string;
  role: string;
  company: string;
  location: string;
  source: string;
  url: string;
  matchScore: number;
  posted: string;
};

const safeText = (value: unknown) => typeof value === "string" ? value : "";

const scoreMatch = (role: string, location: string, title: string, jobLocation: string) => {
  const roleWords = role.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 2);
  const titleLower = title.toLowerCase();
  const locationLower = jobLocation.toLowerCase();
  const roleHits = roleWords.filter((word) => titleLower.includes(word)).length;
  const roleScore = roleWords.length === 0 ? 70 : Math.round((roleHits / roleWords.length) * 70);
  const locationHit = !location || locationLower.includes(location.toLowerCase().split(",")[0]) ? 20 : 5;
  return Math.min(99, Math.max(55, roleScore + locationHit));
};

async function searchGreenhouse(role: string, location: string, limit: number): Promise<JobResult[]> {
  const configured = Deno.env.get("GREENHOUSE_BOARD_TOKENS");
  const boards = configured
    ? configured.split(",").map((value) => value.trim()).filter(Boolean).slice(0, 12)
    : ["stripe", "github", "databricks", "cloudflare", "canva", "discord", "airbnb", "shopify", "coinbase", "notion", "linear", "figma"];

  const searches = await Promise.allSettled(boards.map(async (board) => {
    const response = await fetch(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(board)}/jobs?content=true`, {
      headers: { "Accept": "application/json" },
    });
    if (!response.ok) return [];

    const payload = await response.json();
    return (Array.isArray(payload.jobs) ? payload.jobs : []).map((job: {
      id?: number;
      title?: string;
      absolute_url?: string;
      location?: { name?: string };
      company_name?: string;
    }) => ({
      id: `greenhouse-${job.id || board}`,
      role: safeText(job.title),
      company: safeText(job.company_name) || board,
      location: safeText(job.location?.name),
      source: "Greenhouse",
      url: safeText(job.absolute_url),
      matchScore: scoreMatch(role, location, safeText(job.title), safeText(job.location?.name)),
      posted: "Recently",
    })).filter((job: JobResult) => {
      const title = job.role.toLowerCase();
      const roleWords = role.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 2);
      return roleWords.some((word) => title.includes(word));
    });
  }));

  return searches
    .flatMap((result) => result.status === "fulfilled" ? result.value : [])
    .filter((job) => job.url)
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, limit);
}

async function searchWorkday(role: string, location: string, limit: number): Promise<JobResult[]> {
  const configured = Deno.env.get("WORKDAY_SEARCH_SITES");
  if (!configured) return [];

  let sites: Array<{ name: string; url: string }> = [];
  try {
    sites = JSON.parse(configured);
  } catch {
    sites = configured.split(",").map((entry) => {
      const [name, url] = entry.split("|");
      return { name: name.trim(), url: url?.trim() || "" };
    });
  }

  const searches = await Promise.allSettled(sites.slice(0, 8).filter((site) => site.url).map(async (site) => {
    const response = await fetch(site.url, {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        appliedFacets: {},
        limit: 20,
        offset: 0,
        searchText: role,
      }),
    });
    if (!response.ok) return [];

    const payload = await response.json();
    return (Array.isArray(payload.jobPostings) ? payload.jobPostings : []).map((job: {
      bulletFields?: string[];
      externalPath?: string;
      locationsText?: string;
      title?: string;
    }) => {
      const title = safeText(job.title);
      const jobLocation = safeText(job.locationsText);
      const origin = new URL(site.url).origin;
      return {
        id: `workday-${job.externalPath || title}`,
        role: title,
        company: site.name,
        location: jobLocation,
        source: "Workday",
        url: `${origin}${job.externalPath ? job.externalPath : ""}`,
        matchScore: scoreMatch(role, location, title, jobLocation),
        posted: "Recently",
      } satisfies JobResult;
    });
  }));

  return searches
    .flatMap((result) => result.status === "fulfilled" ? result.value : [])
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, limit);
}

async function searchNaukri(role: string, location: string, limit: number): Promise<JobResult[]> {
  const params = new URLSearchParams({
    keyword: role,
    experience: "0",
    pageNo: "1",
    appName: "desktop",
  });
  if (location) params.set("location", location);

  const response = await fetch(`https://www.naukri.com/jobapi/v4/search?${params.toString()}`, {
    headers: {
      "Accept": "application/json",
      "AppId": "206",
      "ClientId": "dps",
      "Referer": "https://www.naukri.com/",
      "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124 Safari/537.36",
    },
  });
  if (!response.ok) return [];

  const payload = await response.json();
  return (Array.isArray(payload.jobDetails) ? payload.jobDetails : []).map((job: {
    jobId?: string;
    title?: string;
    companyName?: string;
    placeholders?: Array<{ label: string; type: string }>;
    jdURL?: string;
  }) => {
    const jobLocation = (job.placeholders || [])
      .filter((item) => item.type === "location")
      .map((item) => item.label)
      .join(", ");
    const title = safeText(job.title);
    return {
      id: `naukri-${job.jobId || title}`,
      role: title,
      company: safeText(job.companyName),
      location: jobLocation,
      source: "Naukri",
      url: safeText(job.jdURL),
      matchScore: scoreMatch(role, location, title, jobLocation),
      posted: "Recently",
    } satisfies JobResult;
  }).filter((job: JobResult) => job.role && job.url).slice(0, limit);
}

serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const body = await request.json();
    const role = safeText(body.role).trim();
    const location = safeText(body.location).trim();
    const sources = Array.isArray(body.sources) ? body.sources.map(safeText) : ["Workday", "Greenhouse", "Naukri"];
    const limit = Math.min(30, Math.max(1, Number(body.limit) || 24));

    if (!role) {
      return new Response(JSON.stringify({ error: "Target role is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const batches = await Promise.all([
      sources.includes("Greenhouse") ? searchGreenhouse(role, location, limit) : Promise.resolve([]),
      sources.includes("Workday") ? searchWorkday(role, location, limit) : Promise.resolve([]),
      sources.includes("Naukri") ? searchNaukri(role, location, limit) : Promise.resolve([]),
    ]);

    const jobs = batches
      .flat()
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, limit);

    return new Response(JSON.stringify({
      jobs,
      count: jobs.length,
      message: jobs.length === 0
        ? "No live matches were returned. Configure Workday sites or try a broader role."
        : undefined,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({
      error: error instanceof Error ? error.message : "Live job search failed",
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
