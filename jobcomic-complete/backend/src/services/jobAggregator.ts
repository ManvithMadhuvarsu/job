// src/services/jobAggregator.ts
import axios from 'axios';
import { Job, JobSearchParams, JobSource } from '../types';
import { logger } from '../utils/logger';
import pLimit from 'p-limit';
import crypto from 'crypto';

const limit = pLimit(5); // max 5 concurrent requests

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeId(source: string, externalId: string): string {
  return crypto.createHash('md5').update(`${source}:${externalId}`).digest('hex').slice(0, 16);
}

function datePostedToHours(datePosted: string): number {
  switch (datePosted) {
    case '24h': return 24;
    case '3d': return 72;
    case '7d': return 168;
    case '30d': return 720;
    default: return 72;
  }
}

function isWithinWindow(postedAt: string, hours: number): boolean {
  const diff = Date.now() - new Date(postedAt).getTime();
  return diff <= hours * 60 * 60 * 1000;
}

function detectWorkType(text: string): 'remote' | 'hybrid' | 'onsite' {
  const t = text.toLowerCase();
  if (t.includes('fully remote') || t.includes('100% remote') || t.includes('work from home') || t.includes('wfh')) return 'remote';
  if (t.includes('hybrid')) return 'hybrid';
  if (t.includes('remote')) return 'remote';
  return 'onsite';
}

function detectSector(company: string, title: string, description: string): Job['sector'] {
  const text = `${company} ${title} ${description}`.toLowerCase();
  if (text.includes('government') || text.includes('federal') || text.includes('dept of') || text.includes('department of')) return 'government';
  if (text.includes('startup') || text.includes('seed') || text.includes('series a') || text.includes('series b')) return 'startup';
  return 'private';
}

function parseSalary(salaryText: string): Job['salary'] | undefined {
  if (!salaryText) return undefined;
  const nums = salaryText.match(/[\d,]+/g)?.map((n) => parseInt(n.replace(/,/g, ''), 10)).filter((n) => n > 0) ?? [];
  if (nums.length === 0) return undefined;
  const isHourly = salaryText.toLowerCase().includes('hour') || salaryText.toLowerCase().includes('/hr');
  const isMonthly = salaryText.toLowerCase().includes('month');
  return {
    min: nums[0],
    max: nums[1] ?? nums[0],
    currency: 'USD',
    period: isHourly ? 'hourly' : isMonthly ? 'monthly' : 'yearly',
  };
}

// ─── SerpAPI (Google Jobs) ───────────────────────────────────────────────────

async function searchGoogleJobs(params: JobSearchParams): Promise<Job[]> {
  if (!process.env.SERPAPI_KEY) {
    logger.warn('SERPAPI_KEY not set, skipping Google Jobs');
    return [];
  }

  const query = params.keywords.join(' ');
  const chips: string[] = [];

  if (params.workType?.includes('remote')) chips.push('work_from_home:1');
  if (params.datePosted) {
    const map: Record<string, string> = { '24h': 'date_posted:today', '3d': 'date_posted:3days', '7d': 'date_posted:week' };
    if (map[params.datePosted]) chips.push(map[params.datePosted]);
  }

  try {
    const response = await axios.get('https://serpapi.com/search', {
      params: {
        engine: 'google_jobs',
        q: query,
        location: params.location || 'United States',
        hl: 'en',
        chips: chips.join(',') || undefined,
        api_key: process.env.SERPAPI_KEY,
        num: 20,
      },
      timeout: 15000,
    });

    const results: any[] = response.data.jobs_results ?? [];

    return results.map((job: any): Job => ({
      id: makeId('google_jobs', job.job_id ?? job.title + job.company_name),
      title: job.title ?? 'Unknown Title',
      company: job.company_name ?? 'Unknown Company',
      location: job.location ?? 'N/A',
      workType: detectWorkType(`${job.title} ${job.description ?? ''} ${job.location ?? ''}`),
      employmentType: job.detected_extensions?.schedule_type === 'Part-time' ? 'parttime' : 'fulltime',
      salary: parseSalary(job.detected_extensions?.salary ?? ''),
      description: job.description ?? '',
      requirements: [],
      skills: job.job_highlights?.find((h: any) => h.title === 'Qualifications')?.items ?? [],
      applyUrl: job.related_links?.[0]?.link ?? job.share_link ?? '',
      source: 'google_jobs',
      postedAt: job.detected_extensions?.posted_at
        ? new Date(Date.now() - parseDaysAgo(job.detected_extensions.posted_at) * 86400000).toISOString()
        : new Date().toISOString(),
      sector: detectSector(job.company_name ?? '', job.title ?? '', job.description ?? ''),
    }));
  } catch (err: any) {
    logger.error('Google Jobs search failed', { error: err.message });
    return [];
  }
}

function parseDaysAgo(text: string): number {
  if (!text) return 0;
  const match = text.match(/(\d+)\s*(day|hour|week|month)/i);
  if (!match) return 0;
  const [, num, unit] = match;
  const n = parseInt(num, 10);
  switch (unit.toLowerCase()) {
    case 'hour': return 0;
    case 'day': return n;
    case 'week': return n * 7;
    case 'month': return n * 30;
    default: return 0;
  }
}

// ─── USAJobs API (Free Government Jobs) ─────────────────────────────────────

async function searchUSAJobs(params: JobSearchParams): Promise<Job[]> {
  if (!process.env.USAJOBS_API_KEY || !process.env.USAJOBS_USER_AGENT) {
    logger.warn('USAJOBS credentials not set, skipping');
    return [];
  }

  if (params.sector && !params.sector.includes('government')) return [];

  try {
    const response = await axios.get('https://data.usajobs.gov/api/search', {
      headers: {
        'Authorization-Key': process.env.USAJOBS_API_KEY,
        'User-Agent': process.env.USAJOBS_USER_AGENT,
        Host: 'data.usajobs.gov',
      },
      params: {
        Keyword: params.keywords.join(' '),
        LocationName: params.location || '',
        WhoMayApply: 'public',
        ResultsPerPage: 25,
        SortField: 'OpenDate',
        SortDirection: 'Desc',
      },
      timeout: 15000,
    });

    const items: any[] = response.data.SearchResult?.SearchResultItems ?? [];
    const hours = datePostedToHours(params.datePosted ?? '3d');

    return items
      .map((item: any): Job => {
        const pos = item.MatchedObjectDescriptor;
        const postedAt = new Date(pos.PublicationStartDate ?? Date.now()).toISOString();
        return {
          id: makeId('usajobs', pos.PositionID ?? pos.PositionTitle),
          title: pos.PositionTitle ?? 'Government Position',
          company: pos.OrganizationName ?? 'US Government',
          location: pos.PositionLocationDisplay ?? 'Washington, DC',
          workType: pos.PositionOfferingType?.some((t: any) => t.Name?.toLowerCase().includes('remote'))
            ? 'remote' : 'onsite',
          employmentType: 'fulltime',
          salary: {
            min: Math.round(parseFloat(pos.PositionRemuneration?.[0]?.MinimumRange ?? '0')),
            max: Math.round(parseFloat(pos.PositionRemuneration?.[0]?.MaximumRange ?? '0')),
            currency: 'USD',
            period: 'yearly',
          },
          description: pos.UserArea?.Details?.JobSummary ?? pos.QualificationSummary ?? '',
          requirements: [],
          skills: [],
          applyUrl: pos.PositionURI ?? pos.ApplyURI?.[0] ?? 'https://usajobs.gov',
          source: 'usajobs',
          postedAt,
          sector: 'government',
          companySize: 'enterprise',
        };
      })
      .filter((j) => isWithinWindow(j.postedAt, hours));
  } catch (err: any) {
    logger.error('USAJobs search failed', { error: err.message });
    return [];
  }
}

// ─── RemoteOK API (Free) ─────────────────────────────────────────────────────

async function searchRemoteOK(params: JobSearchParams): Promise<Job[]> {
  // Only run for remote jobs
  if (params.workType && !params.workType.includes('remote')) return [];

  try {
    const tags = params.keywords.slice(0, 3).join(',').replace(/\s+/g, '-').toLowerCase();
    const response = await axios.get(`https://remoteok.com/api?tag=${tags}`, {
      headers: { 'User-Agent': 'JobComic/1.0 (job aggregator app)' },
      timeout: 10000,
    });

    const jobs: any[] = Array.isArray(response.data) ? response.data.slice(1) : []; // first item is metadata
    const hours = datePostedToHours(params.datePosted ?? '3d');

    return jobs
      .filter((j: any) => j.date)
      .map((job: any): Job => ({
        id: makeId('remoteok', String(job.id ?? job.slug)),
        title: job.position ?? 'Remote Position',
        company: job.company ?? 'Unknown Company',
        location: 'Remote',
        workType: 'remote',
        employmentType: 'fulltime',
        salary: parseSalary(job.salary ?? ''),
        description: job.description ? job.description.replace(/<[^>]*>/g, '') : '',
        requirements: [],
        skills: job.tags ?? [],
        applyUrl: job.apply_url ?? job.url ?? `https://remoteok.com/l/${job.slug}`,
        source: 'remoteok',
        postedAt: new Date(job.date * 1000).toISOString(),
        isEasyApply: false,
        sector: 'private',
      }))
      .filter((j) => isWithinWindow(j.postedAt, hours));
  } catch (err: any) {
    logger.error('RemoteOK search failed', { error: err.message });
    return [];
  }
}

// ─── Wellfound (AngelList) via SerpAPI ───────────────────────────────────────

async function searchWellfound(params: JobSearchParams): Promise<Job[]> {
  if (!process.env.SERPAPI_KEY) return [];

  try {
    const query = `site:wellfound.com ${params.keywords.join(' ')} jobs`;
    const response = await axios.get('https://serpapi.com/search', {
      params: {
        engine: 'google',
        q: query,
        num: 10,
        api_key: process.env.SERPAPI_KEY,
        tbs: params.datePosted === '24h' ? 'qdr:d' : params.datePosted === '3d' ? 'qdr:3d' : 'qdr:w',
      },
      timeout: 10000,
    });

    const results: any[] = response.data.organic_results ?? [];
    return results
      .filter((r: any) => r.link?.includes('wellfound.com'))
      .map((r: any): Job => ({
        id: makeId('wellfound', r.link),
        title: r.title?.replace(' - Wellfound', '').replace(' | Wellfound', '') ?? 'Startup Role',
        company: r.displayed_link ?? 'Startup',
        location: r.snippet?.match(/([A-Z][a-z]+ ?, [A-Z]{2})/)?.[1] ?? 'Remote',
        workType: detectWorkType(r.snippet ?? r.title ?? ''),
        employmentType: 'fulltime',
        description: r.snippet ?? '',
        requirements: [],
        skills: params.keywords,
        applyUrl: r.link,
        source: 'wellfound',
        postedAt: new Date().toISOString(),
        sector: 'startup',
        companySize: 'startup',
      }));
  } catch (err: any) {
    logger.error('Wellfound search failed', { error: err.message });
    return [];
  }
}

// ─── Company Career Pages via SerpAPI ────────────────────────────────────────

async function searchCompanyCareerPages(params: JobSearchParams): Promise<Job[]> {
  if (!process.env.SERPAPI_KEY) return [];

  try {
    // Search for career pages at known companies
    const query = `${params.keywords.join(' ')} jobs site:careers.* OR site:jobs.* OR "we're hiring"`;
    const response = await axios.get('https://serpapi.com/search', {
      params: {
        engine: 'google',
        q: query,
        num: 15,
        api_key: process.env.SERPAPI_KEY,
        tbs: params.datePosted === '24h' ? 'qdr:d' : 'qdr:3d',
      },
      timeout: 15000,
    });

    const results: any[] = response.data.organic_results ?? [];

    // Filter out known aggregators to get actual company pages
    const aggregatorDomains = ['linkedin.com', 'indeed.com', 'glassdoor.com', 'monster.com', 'ziprecruiter.com'];
    return results
      .filter((r: any) => !aggregatorDomains.some((d) => r.link?.includes(d)))
      .slice(0, 8)
      .map((r: any): Job => {
        const company = extractCompanyFromUrl(r.link ?? '');
        return {
          id: makeId('company_career', r.link),
          title: r.title ?? params.keywords[0] ?? 'Position',
          company,
          location: r.snippet?.match(/([A-Z][a-z]+ ?, [A-Z]{2})/)?.[1] ?? 'See listing',
          workType: detectWorkType(r.snippet ?? ''),
          employmentType: 'fulltime',
          description: r.snippet ?? '',
          requirements: [],
          skills: params.keywords,
          applyUrl: r.link,
          source: 'company_career',
          postedAt: new Date().toISOString(),
          sector: 'private',
        };
      });
  } catch (err: any) {
    logger.error('Company career page search failed', { error: err.message });
    return [];
  }
}

function extractCompanyFromUrl(url: string): string {
  try {
    const host = new URL(url).hostname;
    // Remove www., jobs., careers., etc.
    return host
      .replace(/^(www|jobs|careers|boards|apply|hiring)\./i, '')
      .split('.')[0]
      .replace(/-/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  } catch {
    return 'Company';
  }
}

// ─── LinkedIn via SerpAPI ────────────────────────────────────────────────────

async function searchLinkedIn(params: JobSearchParams): Promise<Job[]> {
  if (!process.env.SERPAPI_KEY) return [];

  try {
    const response = await axios.get('https://serpapi.com/search', {
      params: {
        engine: 'google',
        q: `site:linkedin.com/jobs ${params.keywords.join(' ')} ${params.location ?? ''}`,
        num: 15,
        api_key: process.env.SERPAPI_KEY,
        tbs: params.datePosted === '24h' ? 'qdr:d' : params.datePosted === '3d' ? 'qdr:3d' : 'qdr:w',
      },
      timeout: 10000,
    });

    return (response.data.organic_results ?? [])
      .filter((r: any) => r.link?.includes('linkedin.com/jobs'))
      .map((r: any): Job => ({
        id: makeId('linkedin', r.link),
        title: r.title?.replace(/\s*[-|]\s*LinkedIn.*$/i, '') ?? 'Position',
        company: r.displayed_link?.replace('linkedin.com › ', '') ?? 'Company',
        location: r.snippet?.match(/([A-Z][a-zA-Z ]+, [A-Z]{2})/)?.[1] ?? params.location ?? 'See listing',
        workType: detectWorkType(r.snippet ?? r.title ?? ''),
        employmentType: 'fulltime',
        description: r.snippet ?? '',
        requirements: [],
        skills: params.keywords,
        applyUrl: r.link,
        source: 'linkedin',
        postedAt: new Date().toISOString(),
        isEasyApply: r.snippet?.toLowerCase().includes('easy apply') ?? false,
        sector: 'private',
      }));
  } catch (err: any) {
    logger.error('LinkedIn search failed', { error: err.message });
    return [];
  }
}

// ─── We Work Remotely (scrape public RSS) ────────────────────────────────────

async function searchWeWorkRemotely(params: JobSearchParams): Promise<Job[]> {
  if (params.workType && !params.workType.includes('remote')) return [];

  try {
    const response = await axios.get('https://weworkremotely.com/remote-jobs.rss', {
      timeout: 10000,
      headers: { 'User-Agent': 'JobComic/1.0' },
    });

    const xml: string = response.data;
    const items = xml.match(/<item>([\s\S]*?)<\/item>/g) ?? [];
    const keywords = params.keywords.map((k) => k.toLowerCase());

    return items
      .slice(0, 40)
      .map((item): Job | null => {
        const title = item.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>/)?.[1] ?? '';
        const link = item.match(/<link>(.*?)<\/link>/)?.[1] ?? '';
        const desc = item.match(/<description><!\[CDATA\[(.*?)\]\]><\/description>/)?.[1] ?? '';
        const pubDate = item.match(/<pubDate>(.*?)<\/pubDate>/)?.[1] ?? '';

        const matches = keywords.some(
          (kw) => title.toLowerCase().includes(kw) || desc.toLowerCase().includes(kw)
        );
        if (!matches) return null;

        // Parse "Company | Title" format
        const [company, ...titleParts] = title.split(':');

        return {
          id: makeId('weworkremotely', link),
          title: titleParts.join(':').trim() || title,
          company: company.trim(),
          location: 'Remote',
          workType: 'remote',
          employmentType: 'fulltime',
          description: desc.replace(/<[^>]*>/g, '').trim(),
          requirements: [],
          skills: params.keywords,
          applyUrl: link,
          source: 'weworkremotely',
          postedAt: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(),
          sector: 'private',
        };
      })
      .filter((j): j is Job => j !== null)
      .slice(0, 10);
  } catch (err: any) {
    logger.error('WeWorkRemotely search failed', { error: err.message });
    return [];
  }
}

// ─── Deduplication ───────────────────────────────────────────────────────────

function deduplicateJobs(jobs: Job[]): Job[] {
  const seen = new Set<string>();
  return jobs.filter((job) => {
    // Deduplicate by title + company combo
    const key = `${job.title.toLowerCase().trim()}|${job.company.toLowerCase().trim()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ─── Main Aggregator ─────────────────────────────────────────────────────────

export const jobAggregator = {
  async search(params: JobSearchParams): Promise<{
    jobs: Job[];
    sources: { name: string; count: number }[];
  }> {
    logger.info('Starting multi-portal job search', {
      keywords: params.keywords,
      datePosted: params.datePosted,
      workType: params.workType,
    });

    // Run all searches in parallel (with concurrency limit)
    const searches = [
      limit(() => searchGoogleJobs(params).then((j) => ({ source: 'Google Jobs', jobs: j }))),
      limit(() => searchLinkedIn(params).then((j) => ({ source: 'LinkedIn', jobs: j }))),
      limit(() => searchUSAJobs(params).then((j) => ({ source: 'USAJobs', jobs: j }))),
      limit(() => searchRemoteOK(params).then((j) => ({ source: 'RemoteOK', jobs: j }))),
      limit(() => searchWeWorkRemotely(params).then((j) => ({ source: 'We Work Remotely', jobs: j }))),
      limit(() => searchWellfound(params).then((j) => ({ source: 'Wellfound', jobs: j }))),
      limit(() => searchCompanyCareerPages(params).then((j) => ({ source: 'Company Pages', jobs: j }))),
    ];

    const results = await Promise.allSettled(searches);

    const allJobs: Job[] = [];
    const sources: { name: string; count: number }[] = [];

    for (const result of results) {
      if (result.status === 'fulfilled') {
        const { source, jobs } = result.value;
        allJobs.push(...jobs);
        if (jobs.length > 0) sources.push({ name: source, count: jobs.length });
        logger.debug(`${source}: ${jobs.length} jobs`);
      }
    }

    const deduped = deduplicateJobs(allJobs);

    logger.info('Job search complete', {
      total: deduped.length,
      sources: sources.map((s) => `${s.name}(${s.count})`).join(', '),
    });

    return { jobs: deduped, sources };
  },
};
