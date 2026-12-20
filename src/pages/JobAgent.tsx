import { useMemo, useState } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  Check,
  Clock3,
  ExternalLink,
  FileText,
  Globe2,
  MapPin,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Upload,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";

const sampleJobs = [
  {
    id: 1,
    role: "Senior Product Manager",
    company: "Razorpay",
    location: "Bengaluru / Hybrid",
    source: "Greenhouse",
    match: 94,
    posted: "Today",
    url: "https://boards.greenhouse.io/razorpay/jobs",
  },
  {
    id: 2,
    role: "Staff Product Manager",
    company: "CRED",
    location: "Bengaluru",
    source: "Workday",
    match: 91,
    posted: "Today",
    url: "https://www.workday.com/",
  },
  {
    id: 3,
    role: "AI Product Lead",
    company: "Groww",
    location: "Remote India",
    source: "Naukri",
    match: 88,
    posted: "Yesterday",
    url: "https://www.naukri.com/",
  },
];

const JobAgent = () => {
  const [active, setActive] = useState(true);
  const [resumeName, setResumeName] = useState("");
  const [role, setRole] = useState("Product Manager");
  const [location, setLocation] = useState("Bengaluru, India");
  const [liveJobs, setLiveJobs] = useState<typeof sampleJobs>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [providers, setProviders] = useState({
    Workday: true,
    Greenhouse: true,
    Naukri: true,
  });

  const enabledProviders = useMemo(
    () => Object.entries(providers).filter(([, enabled]) => enabled).length,
    [providers],
  );

  const savePreferences = () => {
    window.localStorage.setItem(
      "briqlabs-job-agent",
      JSON.stringify({ role, location, resumeName, providers, active }),
    );
    toast.success("Job agent preferences saved");
  };

  const searchLiveJobs = async () => {
    setSearching(true);
    setSearchError("");

    try {
      const enabledSources = Object.entries(providers)
        .filter(([, enabled]) => enabled)
        .map(([provider]) => provider);

      const { data, error } = await supabase.functions.invoke("job-search", {
        body: { role, location, sources: enabledSources, limit: 24 },
      });

      if (error) throw error;

      const jobs = Array.isArray(data?.jobs) ? data.jobs : [];
      setLiveJobs(
        jobs.map((job: {
          id?: string;
          role?: string;
          company?: string;
          location?: string;
          source?: string;
          matchScore?: number;
          posted?: string;
          url?: string;
        }, index: number) => ({
          id: index + 1,
          role: job.role || "Open role",
          company: job.company || "Unknown company",
          location: job.location || location,
          source: job.source || "Job board",
          match: job.matchScore || 75,
          posted: job.posted || "Recently",
          url: job.url || "/login",
        })),
      );

      if (jobs.length === 0) {
        setSearchError(data?.message || "No live matches found. Try a broader role or location.");
      }
    } catch (error) {
      setSearchError(error instanceof Error ? error.message : "Could not reach live job sources.");
    } finally {
      setSearching(false);
    }
  };

  const displayedJobs = liveJobs.length > 0 ? liveJobs : sampleJobs;

  return (
    <div className="min-h-screen bg-background">
      <Navbar openForm={() => undefined} />

      <main className="pt-24 pb-16">
        <section className="container mx-auto px-6">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                Agentic job search
              </div>
              <h1 className="max-w-3xl text-4xl font-black leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-[64px]">
                Find the right job.
                <span className="block bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
                  Apply before breakfast.
                </span>
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
                Briqlabs Job AI scans approved job boards every morning, ranks roles against your resume, and prepares truthful applications with your explicit authorization.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Button variant="hero" size="lg" asChild>
                  <a href="#setup">
                    Set up my agent
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </a>
                </Button>
                <Button variant="outline" size="lg" asChild>
                  <a href="#jobs">View sample matches</a>
                </Button>
              </div>

              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted-foreground">
                {["Runs at 9:00 AM", "Resume-matched", "You stay in control"].map((item) => (
                  <span key={item} className="flex items-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Check className="h-3 w-3" />
                    </span>
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <Card className="overflow-hidden border-primary/20 bg-card/80 shadow-2xl shadow-primary/10">
              <CardContent className="p-0">
                <div className="flex items-center justify-between border-b border-border/70 px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                      <BriefcaseBusiness className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">Morning run</p>
                      <p className="text-xs text-muted-foreground">Today, 9:00 AM</p>
                    </div>
                  </div>
                  <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Active
                  </span>
                </div>

                <div className="grid grid-cols-3 border-b border-border/70">
                  {[
                    ["24", "Found"],
                    ["8", "Matched"],
                    ["5", "Applied"],
                  ].map(([value, label]) => (
                    <div key={label} className="border-r border-border/70 px-4 py-5 text-center last:border-r-0">
                      <p className="text-2xl font-black text-foreground">{value}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{label}</p>
                    </div>
                  ))}
                </div>

                <div className="space-y-3 p-5">
                  {displayedJobs.slice(0, 3).map((job) => (
                    <div key={job.id} className="rounded-2xl border border-border/70 bg-background/70 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">{job.role}</p>
                          <p className="mt-1 text-xs text-muted-foreground">{job.company} · {job.location}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-primary/10 px-2 py-1 text-xs font-bold text-primary">{job.match}%</span>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                        <span className="flex items-center gap-1"><Globe2 className="h-3 w-3" /> {job.source}</span>
                        <span className="flex items-center gap-1"><Clock3 className="h-3 w-3" /> {job.posted}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        <section id="setup" className="container mx-auto mt-20 px-6">
          <div className="grid gap-6 lg:grid-cols-[0.72fr_1.28fr]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-primary">Agent setup</p>
              <h2 className="mt-3 text-3xl font-black text-foreground">Tell the agent what you want.</h2>
              <p className="mt-4 leading-7 text-muted-foreground">
                Configure search criteria once. The agent uses your approved resume and profile for every application.
              </p>
            </div>

            <Card className="border-border/70">
              <CardContent className="p-6 sm:p-8">
                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="role">Target role</Label>
                    <div className="relative">
                      <BriefcaseBusiness className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input id="role" value={role} onChange={(event) => setRole(event.target.value)} className="pl-9" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="location">Preferred location</Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input id="location" value={location} onChange={(event) => setLocation(event.target.value)} className="pl-9" />
                    </div>
                  </div>
                </div>

                <div className="mt-6">
                  <Label>Resume</Label>
                  <label className="mt-2 flex cursor-pointer items-center justify-between rounded-2xl border border-dashed border-primary/30 bg-primary/5 px-5 py-4">
                    <span className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        {resumeName ? <FileText className="h-5 w-5" /> : <Upload className="h-5 w-5" />}
                      </span>
                      <span>
                        <span className="block text-sm font-semibold text-foreground">{resumeName || "Upload your resume"}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">PDF or DOCX · used only for matching and applications</span>
                      </span>
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      className="hidden"
                      onChange={(event) => setResumeName(event.target.files?.[0]?.name || "")}
                    />
                  </label>
                </div>

                <div className="mt-6">
                  <Label>Approved job sources</Label>
                  <div className="mt-2 grid gap-3 sm:grid-cols-3">
                    {Object.keys(providers).map((provider) => (
                      <label key={provider} className="flex items-center justify-between rounded-xl border border-border/70 bg-background px-4 py-3">
                        <span className="flex items-center gap-2 text-sm font-medium text-foreground">
                          <Building2 className="h-4 w-4 text-muted-foreground" />
                          {provider}
                        </span>
                        <Switch
                          checked={providers[provider as keyof typeof providers]}
                          onCheckedChange={(checked) => setProviders((current) => ({ ...current, [provider]: checked }))}
                        />
                      </label>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between rounded-2xl border border-border/70 bg-muted/30 p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Zap className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-foreground">Daily auto-pilot</p>
                      <p className="text-xs text-muted-foreground">9:00 AM · {enabledProviders} sources enabled</p>
                    </div>
                  </div>
                  <Switch checked={active} onCheckedChange={setActive} />
                </div>

                <div className="mt-5 flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-xs leading-5 text-muted-foreground">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  Submissions require accurate profile data and explicit consent. CAPTCHA, identity verification, or employer restrictions will stop the agent for manual review.
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <Button variant="outline" size="lg" onClick={searchLiveJobs} disabled={searching}>
                    <Search className={`mr-2 h-4 w-4 ${searching ? "animate-pulse" : ""}`} />
                    {searching ? "Searching live jobs…" : "Search live jobs now"}
                  </Button>
                  <Button variant="hero" size="lg" onClick={savePreferences}>
                    <Check className="mr-2 h-4 w-4" />
                    Save agent preferences
                  </Button>
                </div>
                {searchError && (
                  <p className="mt-3 rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-xs text-muted-foreground">
                    {searchError}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </section>

        <section id="jobs" className="container mx-auto mt-20 px-6">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-primary">Latest matches</p>
              <h2 className="mt-3 text-3xl font-black text-foreground">Today’s opportunities</h2>
            </div>
            <Button variant="outline" size="sm">
              <Settings2 className="mr-2 h-4 w-4" />
              Adjust filters
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {displayedJobs.slice(0, 6).map((job) => (
              <Card key={job.id} className="border-border/70 transition-transform hover:-translate-y-1 hover:border-primary/30">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-muted/40 text-sm font-black text-foreground">
                      {job.company.slice(0, 1)}
                    </div>
                    <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">{job.match}% match</span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-foreground">{job.role}</h3>
                  <p className="mt-1 text-sm font-medium text-muted-foreground">{job.company}</p>
                  <div className="mt-4 space-y-2 text-xs text-muted-foreground">
                    <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5" /> {job.location}</p>
                    <p className="flex items-center gap-2"><Globe2 className="h-3.5 w-3.5" /> {job.source}</p>
                  </div>
                  <Button variant="outline" className="mt-5 w-full" size="sm" asChild>
                    <a href={job.url || "/login"} target="_blank" rel="noreferrer">
                      Review match
                      <ExternalLink className="ml-2 h-3.5 w-3.5" />
                    </a>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default JobAgent;
