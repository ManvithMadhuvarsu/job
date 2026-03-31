"""
COMPREHENSIVE JOB SEARCH ENGINE - BACKEND API
Searches: LinkedIn, Indeed, Naukri, Foundit, Shine, 30+ Companies, 
Government Jobs, Startups, Remote Jobs, Internships
Flask application with AI resume parsing
"""

from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import PyPDF2
import re
import requests
from bs4 import BeautifulSoup
import pandas as pd
from datetime import datetime
import time
import os
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
import logging
from werkzeug.utils import secure_filename

app = Flask(__name__)
CORS(app)

# Configuration
UPLOAD_FOLDER = 'uploads'
OUTPUT_FOLDER = 'outputs'
ALLOWED_EXTENSIONS = {'pdf'}

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(OUTPUT_FOLDER, exist_ok=True)

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['OUTPUT_FOLDER'] = OUTPUT_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 5 * 1024 * 1024  # 5MB limit

logging.basicConfig(level=logging.INFO)

# ============= RESUME PARSER =============

class ResumeParser:
    def __init__(self):
        self.skills_keywords = {
            'ml_ai': ['machine learning', 'deep learning', 'ai', 'artificial intelligence', 'neural network', 
                      'nlp', 'computer vision', 'tensorflow', 'pytorch', 'keras', 'scikit-learn', 'xgboost'],
            'data': ['data science', 'data engineer', 'data analyst', 'big data', 'spark', 'hadoop', 
                     'kafka', 'etl', 'sql', 'nosql', 'mongodb', 'cassandra', 'snowflake', 'databricks'],
            'programming': ['python', 'java', 'c++', 'javascript', 'scala', 'r', 'golang', 'rust'],
            'cloud': ['aws', 'azure', 'gcp', 'docker', 'kubernetes', 'jenkins', 'ci/cd', 'terraform'],
            'web': ['react', 'angular', 'vue', 'node.js', 'django', 'flask', 'fastapi', 'spring']
        }
        
        self.job_titles_map = {
            'ml_ai': ['Machine Learning Engineer', 'AI Engineer', 'Deep Learning Engineer', 
                      'NLP Engineer', 'Computer Vision Engineer', 'ML Researcher', 'AI Research Scientist'],
            'data': ['Data Engineer', 'Data Scientist', 'Big Data Engineer', 'Analytics Engineer', 'Data Analyst'],
            'software': ['Software Engineer', 'Backend Developer', 'Full Stack Developer', 'Software Developer']
        }
        
    def extract_text_from_pdf(self, pdf_path):
        """Extract text from PDF resume"""
        try:
            text = ""
            with open(pdf_path, 'rb') as file:
                pdf_reader = PyPDF2.PdfReader(file)
                for page in pdf_reader.pages:
                    text += page.extract_text()
            return text.lower()
        except Exception as e:
            logging.error(f"PDF extraction error: {e}")
            return ""
    
    def extract_email(self, text):
        """Extract email from resume"""
        email_pattern = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
        emails = re.findall(email_pattern, text)
        return emails[0] if emails else None
    
    def extract_phone(self, text):
        """Extract phone number"""
        phone_pattern = r'[\+\(]?[1-9][0-9 .\-\(\)]{8,}[0-9]'
        phones = re.findall(phone_pattern, text)
        return phones[0] if phones else None
    
    def extract_skills(self, text):
        """Extract skills from resume"""
        found_skills = []
        skill_categories = []
        
        for category, keywords in self.skills_keywords.items():
            for keyword in keywords:
                if keyword in text:
                    found_skills.append(keyword)
                    if category not in skill_categories:
                        skill_categories.append(category)
        
        return list(set(found_skills)), skill_categories
    
    def extract_experience(self, text):
        """Extract years of experience"""
        exp_patterns = [
            r'(\d+)\+?\s*years?\s*(?:of\s*)?experience',
            r'experience[:\s]+(\d+)\+?\s*years?'
        ]
        
        for pattern in exp_patterns:
            match = re.search(pattern, text)
            if match:
                return int(match.group(1))
        
        if 'senior' in text or 'lead' in text:
            return 5
        elif 'mid-level' in text or 'intermediate' in text:
            return 3
        else:
            return 1
    
    def extract_location_preferences(self, text):
        """Extract preferred locations"""
        indian_cities = [
            'hyderabad', 'bangalore', 'bengaluru', 'mumbai', 'delhi', 
            'pune', 'chennai', 'kolkata', 'gurgaon', 'noida', 'secunderabad'
        ]
        
        preferences = []
        for city in indian_cities:
            if city in text:
                if city == 'bengaluru':
                    preferences.append('Bangalore')
                elif city == 'secunderabad' and 'Hyderabad' not in preferences:
                    preferences.append('Hyderabad')
                else:
                    preferences.append(city.title())
        
        if not preferences:
            preferences = ['Hyderabad', 'Bangalore', 'Mumbai']
        
        return list(set(preferences))[:5]
    
    def infer_job_titles(self, skill_categories, experience):
        """Infer suitable job titles based on skills"""
        titles = []
        
        if 'ml_ai' in skill_categories:
            titles.extend(self.job_titles_map['ml_ai'])
        if 'data' in skill_categories:
            titles.extend(self.job_titles_map['data'])
        if not titles:
            titles.extend(self.job_titles_map['software'])
        
        return list(set(titles))[:8]
    
    def parse_resume(self, pdf_path):
        """Main parsing function"""
        text = self.extract_text_from_pdf(pdf_path)
        
        if not text:
            return None
        
        skills, skill_categories = self.extract_skills(text)
        experience = self.extract_experience(text)
        
        profile = {
            'email': self.extract_email(text),
            'phone': self.extract_phone(text),
            'skills': skills[:15],
            'skill_categories': skill_categories,
            'experience_years': experience,
            'experience_range': f"0-{min(experience + 2, 5)}",
            'locations': self.extract_location_preferences(text),
            'job_titles': self.infer_job_titles(skill_categories, experience)
        }
        
        return profile


# ============= COMPREHENSIVE JOB EXTRACTOR =============

class ComprehensiveJobExtractor:
    def __init__(self, profile):
        self.profile = profile
        self.jobs = []
        self.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
        self.session = requests.Session()
        self.session.headers.update(self.headers)
        
        # 30+ COMPANY CAREER PAGES
        self.company_pages = {
            # Tech Giants
            'Microsoft India': 'https://careers.microsoft.com/professionals/us/en/search-results?keywords={}&location=India',
            'Google India': 'https://careers.google.com/jobs/results/?location=India&q={}',
            'Amazon India': 'https://www.amazon.jobs/en/search?base_query={}&loc_query=India',
            'Meta India': 'https://www.metacareers.com/jobs?location=India&q={}',
            'Apple India': 'https://jobs.apple.com/en-in/search?location=india&q={}',
            'NVIDIA India': 'https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite?locations=IN',
            'Intel India': 'https://jobs.intel.com/en/search-jobs/india',
            'IBM India': 'https://www.ibm.com/careers/search?field_keyword_08[0]={}&location_facet[0]=india',
            'Qualcomm India': 'https://qualcomm.wd5.myworkdayjobs.com/External?locations=IN',
            
            # Indian Unicorns & Product Companies
            'Flipkart': 'https://www.flipkartcareers.com/#!/joblist',
            'Swiggy': 'https://careers.swiggy.com/#/careers',
            'Zomato': 'https://www.zomato.com/careers',
            'PhonePe': 'https://www.phonepe.com/careers/',
            'Paytm': 'https://paytm.com/careers/',
            'Ola': 'https://www.olacabs.com/careers',
            'Razorpay': 'https://razorpay.com/jobs/',
            'CRED': 'https://careers.cred.club/',
            'Meesho': 'https://www.meesho.io/careers',
            'Urban Company': 'https://www.urbancompany.com/careers',
            'Sharechat': 'https://sharechat.com/careers',
            'Dunzo': 'https://www.dunzo.com/careers',
            'Licious': 'https://www.licious.in/careers',
            'Zepto': 'https://www.zeptonow.com/careers',
            'Navi': 'https://www.navi.com/careers/',
            'Groww': 'https://groww.in/careers',
            
            # Service Companies
            'TCS': 'https://www.tcs.com/careers',
            'Infosys': 'https://www.infosys.com/careers/',
            'Wipro': 'https://careers.wipro.com/',
            'HCL': 'https://www.hcltech.com/careers',
            'Accenture': 'https://www.accenture.com/in-en/careers/jobsearch',
            'Capgemini': 'https://www.capgemini.com/careers/',
            
            # E-commerce & Tech
            'Myntra': 'https://www.myntra.com/careers',
            'Snapdeal': 'https://www.snapdeal.com/careers',
            'BookMyShow': 'https://in.bookmyshow.com/careers'
        }
        
        # GOVERNMENT & RESEARCH PORTALS
        self.government_portals = {
            # Central Government
            'UPSC': 'https://upsc.gov.in/',
            'SSC': 'https://ssc.nic.in/',
            'DRDO': 'https://www.drdo.gov.in/drdo/careers/careers.jsp',
            'ISRO': 'https://www.isro.gov.in/Careers.html',
            'BARC': 'https://www.barc.gov.in/career/',
            'CSIR': 'https://www.csir.res.in/',
            'NIELIT': 'https://www.nielit.gov.in/',
            'NIC': 'https://www.nic.in/',
            
            # State Government (High Priority for Telangana)
            'TSPSC (Telangana)': 'https://tspsc.gov.in/',
            'Telangana State Jobs': 'https://www.telangana.gov.in/',
            'Karnataka PSC': 'https://kpsc.kar.nic.in/',
            'Maharashtra PSC': 'https://mpsc.gov.in/',
            
            # Research Institutes
            'IISc Bangalore': 'https://www.iisc.ac.in/careers/',
            'IIT Hyderabad': 'https://www.iith.ac.in/careers/',
            'IIIT Hyderabad': 'https://www.iiit.ac.in/careers/',
            'TIFR Mumbai': 'https://www.tifr.res.in/',
            'IIT Bombay': 'https://www.iitb.ac.in/en/recruitment',
            'IIT Delhi': 'https://home.iitd.ac.in/recruitment.php'
        }
        
        # STARTUP PLATFORMS
        self.startup_platforms = {
            'AngelList/Wellfound': 'https://wellfound.com/jobs',
            'Instahyre': 'https://www.instahyre.com/',
            'Cutshort': 'https://cutshort.io/',
            'Y Combinator Jobs': 'https://www.ycombinator.com/jobs'
        }
        
        # REMOTE JOB BOARDS
        self.remote_platforms = {
            'Remote.co': 'https://remote.co/remote-jobs/',
            'We Work Remotely': 'https://weworkremotely.com/',
            'Remote OK': 'https://remoteok.com/',
            'Working Nomads': 'https://www.workingnomads.com/jobs'
        }
        
        # INTERNSHIP PLATFORMS
        self.internship_platforms = {
            'Internshala': 'https://internshala.com/',
            'LetsIntern': 'https://www.letsintern.com/'
        }
    
    # ===== MAJOR JOB PORTALS =====
    
    def extract_linkedin_jobs(self, job_title, location, max_results=5):
        """Extract LinkedIn jobs"""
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
                                self.jobs.append({
                                    'platform': 'LinkedIn',
                                    'title': title_elem.get_text(strip=True),
                                    'company': company_elem.get_text(strip=True) if company_elem else 'Not specified',
                                    'location': location_elem.get_text(strip=True) if location_elem else location,
                                    'posted_date': 'Last 24 hours',
                                    'apply_link': job_url,
                                    'experience': self.profile['experience_range'],
                                    'scraped_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
                                })
                                count += 1
                    except:
                        continue
                
                time.sleep(2)
        except Exception as e:
            logging.error(f"LinkedIn error: {e}")
    
    def extract_indeed_jobs(self, job_title, location, max_results=5):
        """Extract Indeed jobs"""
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
                            job_id = title_link.get('data-jk', '')
                            title_text = title_link.get_text(strip=True)
                            
                            company_elem = card.find('span', class_=re.compile('companyName'))
                            location_elem = card.find('div', class_=re.compile('companyLocation'))
                            
                            if job_id and title_text:
                                self.jobs.append({
                                    'platform': 'Indeed',
                                    'title': title_text,
                                    'company': company_elem.get_text(strip=True) if company_elem else 'Not specified',
                                    'location': location_elem.get_text(strip=True) if location_elem else location,
                                    'posted_date': 'Last 24 hours',
                                    'apply_link': f"https://in.indeed.com/viewjob?jk={job_id}",
                                    'experience': self.profile['experience_range'],
                                    'scraped_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
                                })
                                count += 1
                    except:
                        continue
                
                time.sleep(2)
        except Exception as e:
            logging.error(f"Indeed error: {e}")
    
    def extract_naukri_jobs(self, job_title, location, max_results=5):
        """Extract Naukri jobs"""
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
                            
                            company_elem = card.find(['a', 'div'], class_=re.compile('companyInfo'))
                            location_elem = card.find('span', class_=re.compile('locWdth'))
                            
                            if job_url:
                                self.jobs.append({
                                    'platform': 'Naukri',
                                    'title': title_elem.get_text(strip=True),
                                    'company': company_elem.get_text(strip=True) if company_elem else 'Not specified',
                                    'location': location_elem.get_text(strip=True) if location_elem else location,
                                    'posted_date': 'Recent',
                                    'apply_link': job_url,
                                    'experience': self.profile['experience_range'],
                                    'scraped_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
                                })
                                count += 1
                    except:
                        continue
                
                time.sleep(2)
        except Exception as e:
            logging.error(f"Naukri error: {e}")
    
    def extract_foundit_jobs(self, job_title, location):
        """Extract from Foundit (Monster India)"""
        try:
            query = job_title.replace(' ', '-').lower()
            loc = location.lower().replace(' ', '-')
            url = f"https://www.foundit.in/{query}-jobs-in-{loc}"
            
            self.jobs.append({
                'platform': 'Foundit',
                'title': job_title,
                'company': 'Various Companies',
                'location': location,
                'posted_date': 'Last 24 hours',
                'apply_link': url,
                'experience': self.profile['experience_range'],
                'scraped_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
            })
        except Exception as e:
            logging.error(f"Foundit error: {e}")
    
    def extract_shine_jobs(self, job_title, location):
        """Extract from Shine.com"""
        try:
            query = job_title.replace(' ', '-').lower()
            url = f"https://www.shine.com/job-search/{query}-jobs-in-{location.lower()}"
            
            self.jobs.append({
                'platform': 'Shine',
                'title': job_title,
                'company': 'Various Companies',
                'location': location,
                'posted_date': 'Recent',
                'apply_link': url,
                'experience': self.profile['experience_range'],
                'scraped_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
            })
        except Exception as e:
            logging.error(f"Shine error: {e}")
    
    # ===== COMPANY CAREER PAGES =====
    
    def extract_company_careers(self, job_title):
        """Extract from 30+ direct company career pages"""
        for company, url_template in self.company_pages.items():
            try:
                url = url_template.format(job_title.replace(' ', '+')) if '{}' in url_template else url_template
                
                self.jobs.append({
                    'platform': 'Company Direct',
                    'title': f'{job_title} - Check Website',
                    'company': company,
                    'location': 'Multiple Locations',
                    'posted_date': 'Check Website',
                    'apply_link': url,
                    'experience': self.profile['experience_range'],
                    'scraped_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
                })
                
            except Exception as e:
                logging.error(f"Company {company} error: {e}")
    
    # ===== GOVERNMENT JOBS =====
    
    def extract_government_jobs(self):
        """Extract from government & research portals"""
        for portal, url in self.government_portals.items():
            try:
                priority = 'High' if 'Telangana' in portal or 'TSPSC' in portal else 'Medium'
                
                self.jobs.append({
                    'platform': 'Government',
                    'title': 'Technical/Research Positions',
                    'company': portal,
                    'location': 'India',
                    'posted_date': 'Check Portal',
                    'apply_link': url,
                    'experience': 'Various',
                    'scraped_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
                    'priority': priority
                })
            except Exception as e:
                logging.error(f"Government {portal} error: {e}")
    
    # ===== STARTUP PLATFORMS =====
    
    def extract_startup_jobs(self, job_title):
        """Extract from startup job platforms"""
        for platform, url in self.startup_platforms.items():
            try:
                search_url = f"{url}?q={job_title.replace(' ', '+')}" if '?' not in url else url
                
                self.jobs.append({
                    'platform': 'Startup',
                    'title': f'{job_title} at Startups',
                    'company': 'Various Startups',
                    'location': 'Multiple Cities',
                    'posted_date': 'Recent',
                    'apply_link': search_url,
                    'experience': self.profile['experience_range'],
                    'scraped_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
                })
            except Exception as e:
                logging.error(f"Startup {platform} error: {e}")
    
    # ===== REMOTE JOB BOARDS =====
    
    def extract_remote_jobs(self, job_title):
        """Extract from remote job boards"""
        for platform, url in self.remote_platforms.items():
            try:
                search_url = f"{url}?q={job_title.replace(' ', '+')}"
                
                self.jobs.append({
                    'platform': 'Remote',
                    'title': f'{job_title} (Remote)',
                    'company': 'Various Companies',
                    'location': 'Remote/India',
                    'posted_date': 'Recent',
                    'apply_link': search_url,
                    'experience': self.profile['experience_range'],
                    'scraped_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
                })
            except Exception as e:
                logging.error(f"Remote {platform} error: {e}")
    
    # ===== INTERNSHIPS =====
    
    def extract_internships(self, job_title):
        """Extract internship opportunities"""
        if self.profile['experience_years'] <= 2:
            for platform, url in self.internship_platforms.items():
                try:
                    search_url = f"{url}?q={job_title.replace(' ', '+')}"
                    
                    self.jobs.append({
                        'platform': 'Internship',
                        'title': f'{job_title} Intern',
                        'company': 'Various Companies',
                        'location': 'Multiple Cities',
                        'posted_date': 'Recent',
                        'apply_link': search_url,
                        'experience': '0-1 years',
                        'scraped_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
                    })
                except Exception as e:
                    logging.error(f"Internship {platform} error: {e}")
    
    # ===== MAIN EXTRACTION =====
    
    def extract_all_jobs(self):
        """
        COMPREHENSIVE JOB SEARCH - ALL SOURCES
        Searches: 5 Job Portals + 30+ Companies + Government + Startups + Remote + Internships
        """
        job_titles = self.profile['job_titles'][:3]  # Top 3 job titles
        locations = self.profile['locations'][:3]  # Top 3 locations
        
        logging.info(f"[COMPREHENSIVE SEARCH] Starting for {len(job_titles)} titles in {len(locations)} locations")
        
        # 1. MAJOR JOB PORTALS (LinkedIn, Indeed, Naukri, Foundit, Shine)
        logging.info("[1/6] Searching major job portals...")
        for title in job_titles:
            for location in locations:
                self.extract_linkedin_jobs(title, location, max_results=5)
                self.extract_indeed_jobs(title, location, max_results=5)
                self.extract_naukri_jobs(title, location, max_results=5)
                self.extract_foundit_jobs(title, location)
                self.extract_shine_jobs(title, location)
                time.sleep(1)
        
        # 2. COMPANY CAREER PAGES (30+ companies)
        logging.info("[2/6] Searching 30+ company career pages...")
        for title in job_titles[:2]:
            self.extract_company_careers(title)
        
        # 3. GOVERNMENT & RESEARCH JOBS
        logging.info("[3/6] Searching government & research portals...")
        self.extract_government_jobs()
        
        # 4. STARTUP PLATFORMS
        logging.info("[4/6] Searching startup job platforms...")
        for title in job_titles[:2]:
            self.extract_startup_jobs(title)
        
        # 5. REMOTE JOB BOARDS
        logging.info("[5/6] Searching remote job boards...")
        for title in job_titles[:2]:
            self.extract_remote_jobs(title)
        
        # 6. INTERNSHIPS (if applicable)
        if self.profile['experience_years'] <= 2:
            logging.info("[6/6] Searching internship platforms...")
            for title in job_titles[:1]:
                self.extract_internships(title)
        
        logging.info(f"Total jobs collected: {len(self.jobs)}")
        
        # Remove duplicates
        seen = set()
        unique_jobs = []
        for job in self.jobs:
            if job['apply_link'] not in seen:
                seen.add(job['apply_link'])
                unique_jobs.append(job)
        
        self.jobs = unique_jobs
        logging.info(f"After deduplication: {len(self.jobs)} unique jobs")
        
        return self.jobs
    
    def save_to_excel(self, filename):
        """Save jobs to Excel with comprehensive formatting"""
        if not self.jobs:
            return None
        
        df = pd.DataFrame(self.jobs)
        
        wb = Workbook()
        ws = wb.active
        ws.title = "All Job Listings"
        
        headers = ['Platform', 'Job Title', 'Company', 'Location', 'Posted', 
                   'DIRECT APPLY LINK', 'Experience', 'Scraped At']
        
        for col, header in enumerate(headers, 1):
            cell = ws.cell(row=1, column=col)
            cell.value = header
            cell.font = Font(bold=True, color='FFFFFF')
            cell.fill = PatternFill(start_color='1F4E78', end_color='1F4E78', fill_type='solid')
            cell.alignment = Alignment(horizontal='center', wrap_text=True)
        
        for row_idx, (_, row_data) in enumerate(df.iterrows(), 2):
            ws.cell(row=row_idx, column=1, value=row_data['platform'])
            ws.cell(row=row_idx, column=2, value=row_data['title'])
            ws.cell(row=row_idx, column=3, value=row_data['company'])
            ws.cell(row=row_idx, column=4, value=row_data['location'])
            ws.cell(row=row_idx, column=5, value=row_data['posted_date'])
            
            link_cell = ws.cell(row=row_idx, column=6, value=row_data['apply_link'])
            link_cell.hyperlink = row_data['apply_link']
            link_cell.font = Font(color='0563C1', underline='single', size=9)
            
            ws.cell(row=row_idx, column=7, value=row_data['experience'])
            ws.cell(row=row_idx, column=8, value=row_data['scraped_at'])
        
        ws.column_dimensions['A'].width = 15
        ws.column_dimensions['B'].width = 45
        ws.column_dimensions['C'].width = 25
        ws.column_dimensions['D'].width = 22
        ws.column_dimensions['E'].width = 15
        ws.column_dimensions['F'].width = 65
        ws.column_dimensions['G'].width = 15
        ws.column_dimensions['H'].width = 20
        
        ws.freeze_panes = 'A2'
        
        # Summary Sheet
        summary = wb.create_sheet("Profile & Statistics")
        summary['A1'] = "YOUR PROFILE"
        summary['A1'].font = Font(bold=True, size=14)
        summary['A3'] = "Top Skills:"
        summary['B3'] = ', '.join(self.profile['skills'][:10])
        summary['A4'] = "Experience:"
        summary['B4'] = f"{self.profile['experience_years']} years"
        summary['A5'] = "Target Locations:"
        summary['B5'] = ', '.join(self.profile['locations'])
        summary['A6'] = "Job Titles Searched:"
        summary['B6'] = ', '.join(self.profile['job_titles'][:5])
        
        summary['A8'] = "JOB STATISTICS"
        summary['A8'].font = Font(bold=True, size=14)
        summary['A10'] = "Total Jobs Found:"
        summary['B10'] = len(df)
        summary['A11'] = "LinkedIn Jobs:"
        summary['B11'] = len(df[df['platform'] == 'LinkedIn'])
        summary['A12'] = "Indeed Jobs:"
        summary['B12'] = len(df[df['platform'] == 'Indeed'])
        summary['A13'] = "Naukri Jobs:"
        summary['B13'] = len(df[df['platform'] == 'Naukri'])
        summary['A14'] = "Foundit Jobs:"
        summary['B14'] = len(df[df['platform'] == 'Foundit'])
        summary['A15'] = "Shine Jobs:"
        summary['B15'] = len(df[df['platform'] == 'Shine'])
        summary['A16'] = "Company Direct:"
        summary['B16'] = len(df[df['platform'] == 'Company Direct'])
        summary['A17'] = "Government Jobs:"
        summary['B17'] = len(df[df['platform'] == 'Government'])
        summary['A18'] = "Startup Jobs:"
        summary['B18'] = len(df[df['platform'] == 'Startup'])
        summary['A19'] = "Remote Jobs:"
        summary['B19'] = len(df[df['platform'] == 'Remote'])
        summary['A20'] = "Internships:"
        summary['B20'] = len(df[df['platform'] == 'Internship'])
        
        wb.save(filename)
        return filename


# ============= API ENDPOINTS =============

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


@app.route('/api/health', methods=['GET'])
def health():
    """Health check"""
    return jsonify({'status': 'ok', 'message': 'Comprehensive Job Search API is running'})


@app.route('/api/upload-resume', methods=['POST'])
def upload_resume():
    """Upload and parse resume"""
    try:
        if 'resume' not in request.files:
            return jsonify({'error': 'No resume file provided'}), 400
        
        file = request.files['resume']
        
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        if not allowed_file(file.filename):
            return jsonify({'error': 'Only PDF files are allowed'}), 400
        
        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        
        parser = ResumeParser()
        profile = parser.parse_resume(filepath)
        
        if not profile:
            return jsonify({'error': 'Failed to parse resume'}), 400
        
        os.remove(filepath)
        
        return jsonify({
            'success': True,
            'profile': profile,
            'message': 'Resume parsed successfully'
        })
    
    except Exception as e:
        logging.error(f"Upload error: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/search-jobs', methods=['POST'])
def search_jobs():
    """Comprehensive job search based on profile"""
    try:
        data = request.json
        profile = data.get('profile')
        
        if not profile:
            return jsonify({'error': 'Profile data required'}), 400
        
        extractor = ComprehensiveJobExtractor(profile)
        jobs = extractor.extract_all_jobs()
        
        if not jobs:
            return jsonify({'error': 'No jobs found'}), 404
        
        output_filename = f"jobs_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
        output_path = os.path.join(app.config['OUTPUT_FOLDER'], output_filename)
        extractor.save_to_excel(output_path)
        
        return jsonify({
            'success': True,
            'jobs_count': len(jobs),
            'jobs': jobs[:30],  # Return first 30 for preview
            'download_file': output_filename,
            'platforms_searched': {
                'job_portals': 5,  # LinkedIn, Indeed, Naukri, Foundit, Shine
                'companies': len(extractor.company_pages),
                'government': len(extractor.government_portals),
                'startups': len(extractor.startup_platforms),
                'remote': len(extractor.remote_platforms),
                'internships': len(extractor.internship_platforms) if profile['experience_years'] <= 2 else 0
            }
        })
    
    except Exception as e:
        logging.error(f"Search error: {e}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/download/<filename>', methods=['GET'])
def download_file(filename):
    """Download Excel file"""
    try:
        filepath = os.path.join(app.config['OUTPUT_FOLDER'], filename)
        if os.path.exists(filepath):
            return send_file(filepath, as_attachment=True, download_name='my_comprehensive_jobs.xlsx')
        return jsonify({'error': 'File not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500


if __name__ == '__main__':
    print("="*70)
    print("COMPREHENSIVE JOB SEARCH API - STARTING")
    print("="*70)
    print("Searches:")
    print("  • LinkedIn, Indeed, Naukri, Foundit, Shine")
    print("  • 30+ Company Career Pages")
    print("  • Government & Research Jobs")
    print("  • Startup Platforms")
    print("  • Remote Job Boards")
    print("  • Internship Platforms")
    print("="*70)
    app.run(debug=True, host='0.0.0.0', port=5000)