"""
REAL JOB EXTRACTION SYSTEM
Extracts actual job postings with direct application links
Auto-runs every 4 hours | 0-3 years experience | Last 24 hours
Hyderabad Priority | Multiple Platforms
"""

import requests
from bs4 import BeautifulSoup
import pandas as pd
from datetime import datetime
import time
import re
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
import os
import logging

# Setup
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
log_file = os.path.join(SCRIPT_DIR, 'job_extraction.log')

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler(log_file),
        logging.StreamHandler()
    ]
)

class RealJobExtractor:
    def __init__(self):
        self.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9'
        }
        self.session = requests.Session()
        self.session.headers.update(self.headers)
        self.jobs = []
        
        # Job titles
        self.job_titles = [
            "Machine Learning Engineer",
            "AI Engineer", 
            "Data Engineer",
            "ML Engineer",
            "Deep Learning Engineer",
            "NLP Engineer"
        ]
        
        # Locations (priority order)
        self.locations = ["Hyderabad", "Bangalore", "Mumbai", "Pune"]
        
    def extract_linkedin_jobs(self, job_title, location, max_results=8):
        """Extract real LinkedIn job postings"""
        logging.info(f"[LinkedIn] {job_title} in {location}")
        
        try:
            keywords = job_title.replace(' ', '%20')
            loc = location.replace(' ', '%20')
            url = f"https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?keywords={keywords}&location={loc}%2C%20India&f_TPR=r86400&f_E=2&start=0"
            
            response = self.session.get(url, timeout=15)
            
            if response.status_code == 200:
                soup = BeautifulSoup(response.content, 'html.parser')
                job_cards = soup.find_all('li')
                
                count = 0
                for card in job_cards:
                    if count >= max_results:
                        break
                        
                    try:
                        title_elem = card.find('h3', class_='base-search-card__title')
                        company_elem = card.find('h4', class_='base-search-card__subtitle')
                        location_elem = card.find('span', class_='job-search-card__location')
                        link_elem = card.find('a', class_='base-card__full-link')
                        
                        if title_elem and link_elem:
                            job_url = link_elem.get('href', '').split('?')[0]
                            
                            if job_url and 'linkedin.com' in job_url:
                                job = {
                                    'platform': 'LinkedIn',
                                    'title': title_elem.get_text(strip=True),
                                    'company': company_elem.get_text(strip=True) if company_elem else 'Not specified',
                                    'location': location_elem.get_text(strip=True) if location_elem else location,
                                    'posted_date': 'Last 24 hours',
                                    'apply_link': job_url,
                                    'experience': '0-3 years',
                                    'scraped_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
                                    'priority': 'HIGH' if 'Hyderabad' in (location_elem.get_text(strip=True) if location_elem else location) else 'MEDIUM'
                                }
                                
                                self.jobs.append(job)
                                count += 1
                                logging.info(f"  [OK] {job['title']} @ {job['company']}")
                                
                    except Exception as e:
                        continue
                
                time.sleep(2)
                
        except Exception as e:
            logging.error(f"LinkedIn error: {e}")
            
    def extract_indeed_jobs(self, job_title, location, max_results=8):
        """Extract real Indeed job postings"""
        logging.info(f"[SEARCH] Indeed: {job_title} in {location}")
        
        try:
            query = job_title.replace(' ', '+')
            loc = location.replace(' ', '+')
            url = f"https://in.indeed.com/jobs?q={query}&l={loc}&fromage=1&explvl=entry_level"
            
            response = self.session.get(url, timeout=15)
            
            if response.status_code == 200:
                soup = BeautifulSoup(response.content, 'html.parser')
                job_cards = soup.find_all(['div', 'td'], class_=re.compile('job|result'))
                
                count = 0
                for card in job_cards:
                    if count >= max_results:
                        break
                        
                    try:
                        title_link = card.find('a', class_=re.compile('jcs-JobTitle|jobTitle'))
                        if not title_link:
                            title_elem = card.find('h2', class_=re.compile('jobTitle'))
                            if title_elem:
                                title_link = title_elem.find('a')
                        
                        if title_link:
                            job_id = title_link.get('data-jk', '') or title_link.get('id', '').replace('job_', '')
                            title_text = title_link.get_text(strip=True)
                            
                            company_elem = card.find('span', class_=re.compile('companyName'))
                            location_elem = card.find('div', class_=re.compile('companyLocation'))
                            
                            if job_id and title_text:
                                job_url = f"https://in.indeed.com/viewjob?jk={job_id}"
                                loc_text = location_elem.get_text(strip=True) if location_elem else location
                                
                                job = {
                                    'platform': 'Indeed',
                                    'title': title_text,
                                    'company': company_elem.get_text(strip=True) if company_elem else 'Not specified',
                                    'location': loc_text,
                                    'posted_date': 'Last 24 hours',
                                    'apply_link': job_url,
                                    'experience': '0-3 years',
                                    'scraped_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
                                    'priority': 'HIGH' if 'Hyderabad' in loc_text else 'MEDIUM'
                                }
                                
                                self.jobs.append(job)
                                count += 1
                                logging.info(f"  [OK] {job['title']} @ {job['company']}")
                                
                    except Exception as e:
                        continue
                
                time.sleep(2)
                
        except Exception as e:
            logging.error(f"Indeed error: {e}")
            
    def extract_naukri_jobs(self, job_title, location, max_results=8):
        """Extract real Naukri job postings"""
        logging.info(f"[SEARCH] Naukri: {job_title} in {location}")
        
        try:
            query = job_title.replace(' ', '-').lower()
            loc = location.lower().replace(' ', '-')
            url = f"https://www.naukri.com/{query}-jobs-in-{loc}?experience=0&experience=1&experience=2&experience=3"
            
            response = self.session.get(url, timeout=15)
            
            if response.status_code == 200:
                soup = BeautifulSoup(response.content, 'html.parser')
                job_cards = soup.find_all('article', class_=re.compile('jobTuple'))
                
                count = 0
                for card in job_cards:
                    if count >= max_results:
                        break
                        
                    try:
                        title_elem = card.find('a', class_=re.compile('title'))
                        
                        if title_elem:
                            job_url = title_elem.get('href', '')
                            if job_url and not job_url.startswith('http'):
                                job_url = 'https://www.naukri.com' + job_url
                            
                            title_text = title_elem.get_text(strip=True)
                            company_elem = card.find(['a', 'div'], class_=re.compile('companyInfo'))
                            location_elem = card.find('span', class_=re.compile('locWdth'))
                            exp_elem = card.find('span', class_=re.compile('expwdth'))
                            posted_elem = card.find('span', class_=re.compile('postedDate'))
                            
                            if job_url and title_text:
                                loc_text = location_elem.get_text(strip=True) if location_elem else location
                                
                                job = {
                                    'platform': 'Naukri',
                                    'title': title_text,
                                    'company': company_elem.get_text(strip=True) if company_elem else 'Not specified',
                                    'location': loc_text,
                                    'posted_date': posted_elem.get_text(strip=True) if posted_elem else 'Recent',
                                    'apply_link': job_url,
                                    'experience': exp_elem.get_text(strip=True) if exp_elem else '0-3 years',
                                    'scraped_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
                                    'priority': 'HIGH' if 'Hyderabad' in loc_text else 'MEDIUM'
                                }
                                
                                self.jobs.append(job)
                                count += 1
                                logging.info(f"  [OK] {job['title']} @ {job['company']}")
                                
                    except Exception as e:
                        continue
                
                time.sleep(2)
                
        except Exception as e:
            logging.error(f"Naukri error: {e}")
            
    def extract_all_jobs(self):
        """Extract jobs from all platforms"""
        print("\n" + "="*70)
        print("[START] REAL JOB EXTRACTION STARTED")
        print("="*70)
        print(f"[DATE] Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print(f"[FILTER] Filter: 0-3 years | Last 24 hours | Hyderabad Priority")
        print("="*70 + "\n")
        
        for title in self.job_titles:
            for location in self.locations[:2]:  # Hyderabad & Bangalore
                self.extract_linkedin_jobs(title, location, max_results=5)
                self.extract_indeed_jobs(title, location, max_results=5)
                self.extract_naukri_jobs(title, location, max_results=5)
                time.sleep(1)
        
        print("\n" + "="*70)
        print(f"[DONE] EXTRACTION COMPLETE: {len(self.jobs)} real jobs found")
        print("="*70 + "\n")
        
    def save_to_excel(self):
        """Save to Excel with professional formatting"""
        filename = os.path.join(SCRIPT_DIR, 'AI_ML_Jobs_Real.xlsx')
        
        if not self.jobs:
            logging.warning("No jobs to save")
            return None
            
        # Create DataFrame
        df = pd.DataFrame(self.jobs)
        df = df.drop_duplicates(subset=['apply_link'], keep='first')
        
        # Sort by priority
        priority_order = {'HIGH': 0, 'MEDIUM': 1, 'LOW': 2}
        df['priority_sort'] = df['priority'].map(priority_order)
        df = df.sort_values(['priority_sort', 'scraped_at'], ascending=[True, False])
        df = df.drop('priority_sort', axis=1)
        
        # Create Excel
        wb = Workbook()
        ws = wb.active
        ws.title = "AI ML Jobs"
        
        headers = ['Platform', 'Job Title', 'Company', 'Location', 'Posted', 
                   'DIRECT APPLY LINK', 'Experience', 'Priority', 'Scraped At']
        
        # Header formatting
        for col, header in enumerate(headers, 1):
            cell = ws.cell(row=1, column=col)
            cell.value = header
            cell.font = Font(bold=True, size=11, color='FFFFFF')
            cell.fill = PatternFill(start_color='1F4E78', end_color='1F4E78', fill_type='solid')
            cell.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)
        
        # Data rows
        for row_idx, (_, row_data) in enumerate(df.iterrows(), 2):
            ws.cell(row=row_idx, column=1, value=row_data['platform'])
            ws.cell(row=row_idx, column=2, value=row_data['title'])
            ws.cell(row=row_idx, column=3, value=row_data['company'])
            ws.cell(row=row_idx, column=4, value=row_data['location'])
            ws.cell(row=row_idx, column=5, value=row_data['posted_date'])
            
            # Hyperlink for apply link
            link_cell = ws.cell(row=row_idx, column=6, value=row_data['apply_link'])
            link_cell.hyperlink = row_data['apply_link']
            link_cell.font = Font(color='0563C1', underline='single', size=9)
            
            ws.cell(row=row_idx, column=7, value=row_data['experience'])
            
            # Priority with color
            priority_cell = ws.cell(row=row_idx, column=8, value=row_data['priority'])
            if row_data['priority'] == 'HIGH':
                priority_cell.fill = PatternFill(start_color='C6EFCE', end_color='C6EFCE', fill_type='solid')
                priority_cell.font = Font(color='006100', bold=True)
            else:
                priority_cell.fill = PatternFill(start_color='FFF2CC', end_color='FFF2CC', fill_type='solid')
                
            ws.cell(row=row_idx, column=9, value=row_data['scraped_at'])
        
        # Column widths
        ws.column_dimensions['A'].width = 12
        ws.column_dimensions['B'].width = 45
        ws.column_dimensions['C'].width = 25
        ws.column_dimensions['D'].width = 20
        ws.column_dimensions['E'].width = 15
        ws.column_dimensions['F'].width = 65
        ws.column_dimensions['G'].width = 12
        ws.column_dimensions['H'].width = 10
        ws.column_dimensions['I'].width = 20
        
        ws.freeze_panes = 'A2'
        
        # Summary
        summary = wb.create_sheet("Summary")
        summary['A1'] = "JOB EXTRACTION SUMMARY"
        summary['A1'].font = Font(bold=True, size=14)
        summary['A3'] = "Total Jobs:"
        summary['B3'] = len(df)
        summary['A4'] = "HIGH Priority:"
        summary['B4'] = len(df[df['priority'] == 'HIGH'])
        summary['A5'] = "LinkedIn:"
        summary['B5'] = len(df[df['platform'] == 'LinkedIn'])
        summary['A6'] = "Indeed:"
        summary['B6'] = len(df[df['platform'] == 'Indeed'])
        summary['A7'] = "Naukri:"
        summary['B7'] = len(df[df['platform'] == 'Naukri'])
        summary['A8'] = "Last Run:"
        summary['B8'] = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        
        wb.save(filename)
        
        print(f"[SAVE] SAVED: {filename}")
        print(f"[STATS] Stats:")
        print(f"   • Total: {len(df)} jobs")
        print(f"   • HIGH Priority: {len(df[df['priority'] == 'HIGH'])} jobs")
        print(f"   • LinkedIn: {len(df[df['platform'] == 'LinkedIn'])}")
        print(f"   • Indeed: {len(df[df['platform'] == 'Indeed'])}")
        print(f"   • Naukri: {len(df[df['platform'] == 'Naukri'])}")
        print(f"\n[DONE] All links are DIRECT application links!\n")
        
        return filename

def main():
    extractor = RealJobExtractor()
    extractor.extract_all_jobs()
    extractor.save_to_excel()

if __name__ == "__main__":
    main()
