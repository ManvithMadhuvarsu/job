# 🚀 REAL JOB EXTRACTOR - SETUP GUIDE

## 📦 WHAT YOU GOT

**2 Files Only (Clean & Simple):**
1. `real_job_extractor_complete.py` - Main extraction script
2. `auto_scheduler.py` - 4-hour automation

## ⚡ QUICK START

### Step 1: Close Excel File
**IMPORTANT:** Close `AI_ML_Jobs_Real.xlsx` if it's open!

### Step 2: One-Time Test
```bash
python real_job_extractor_complete.py
```

**Expected:**
- Takes 2-5 minutes
- Shows progress in terminal
- Creates `AI_ML_Jobs_Real.xlsx`
- 30-60 real jobs with direct links

### Step 3: Start Auto-Extraction (Every 4 Hours)
```bash
python auto_scheduler.py
```

**This will:**
- Run extraction immediately
- Run again every 4 hours
- Keep Excel file updated
- Log everything to `auto_extraction.log`

**Keep the terminal window open!**

---

## 📊 WHAT YOU GET

### Excel File: `AI_ML_Jobs_Real.xlsx`

**Columns:**
- Platform (LinkedIn/Indeed/Naukri)
- Job Title (actual position)
- Company (real company name)
- Location (specific city)
- Posted (when posted)
- **DIRECT APPLY LINK** (clickable!)
- Experience (from job posting)
- Priority (HIGH = Hyderabad)
- Scraped At (timestamp)

**Tab 2: Summary Stats**

---

## 🎯 FILTERS APPLIED

✅ **Experience:** 0-3 years only
✅ **Posted:** Last 24 hours only
✅ **Location Priority:** Hyderabad first
✅ **Job Types:** ML Engineer, AI Engineer, Data Engineer, etc.

---

## 📋 EXAMPLE OUTPUT

| Platform | Title | Company | Location | Apply Link |
|----------|-------|---------|----------|------------|
| LinkedIn | ML Engineer | Amazon | Hyderabad | linkedin.com/jobs/view/123... ✓ CLICK |
| Indeed | AI Engineer | Flipkart | Hyderabad | indeed.com/viewjob?jk=abc... ✓ CLICK |
| Naukri | Data Engineer | Swiggy | Hyderabad | naukri.com/job/xyz... ✓ CLICK |

---

## ⏰ SCHEDULE

- **First run:** Immediate
- **Then:** Every 4 hours (automatic)
- **Times:** 12 AM, 4 AM, 8 AM, 12 PM, 4 PM, 8 PM

---

## 🔧 TROUBLESHOOTING

### "Permission denied" on Excel
❌ **Problem:** Excel file is open
✅ **Fix:** Close Excel, run again

### No jobs found
- Check internet connection
- Try again later (job sites update constantly)
- Check `job_extraction.log` for details

### Scheduler not running
- Keep terminal window open
- Don't close the program
- Check `auto_extraction.log`

---

## 💡 DAILY WORKFLOW

### Morning (5 min):
1. Open `AI_ML_Jobs_Real.xlsx`
2. Sort by "Scraped At" (newest first)
3. Filter "Priority" = "HIGH"
4. Click apply links
5. Apply to 5-10 jobs

### Evening (2 min):
1. Check for new jobs
2. Apply to 3-5 more

---

## 📁 FILES GENERATED

```
Your Folder/
├── real_job_extractor_complete.py  ← Main script
├── auto_scheduler.py               ← 4-hour automation
├── AI_ML_Jobs_Real.xlsx            ← Your job listings
├── job_extraction.log              ← Extraction details
└── auto_extraction.log             ← Scheduler activity
```

---

## 🎯 QUICK COMMANDS

```bash
# One-time extraction
python real_job_extractor_complete.py

# Auto every 4 hours (recommended)
python auto_scheduler.py

# Stop scheduler
Press Ctrl+C
```

---

## ✅ SUCCESS CHECKLIST

- [ ] Excel file is CLOSED
- [ ] Ran `python real_job_extractor_complete.py`
- [ ] `AI_ML_Jobs_Real.xlsx` was created
- [ ] Opened Excel and saw real jobs
- [ ] Links are clickable
- [ ] Started `python auto_scheduler.py`
- [ ] Scheduler is running

---

## 🎉 YOU'RE DONE!

**Now:**
1. Let scheduler run (keep window open)
2. Check Excel file daily
3. Apply to jobs
4. Get hired!

**Target:** 5-10 applications per day
**Expected:** 30-60 new jobs every 4 hours

---

**Good luck with your job search! 🚀**
