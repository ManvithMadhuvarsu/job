"""
AUTO JOB EXTRACTOR SCHEDULER
Runs real job extraction every 4 hours automatically
"""

import schedule
import time
import subprocess
import logging
from datetime import datetime
import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
log_file = os.path.join(SCRIPT_DIR, 'auto_extraction.log')

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(message)s',
    handlers=[
        logging.FileHandler(log_file),
        logging.StreamHandler()
    ]
)

def run_extraction():
    """Run the job extraction"""
    try:
        print("\n" + "="*70)
        print(f"⏰ SCHEDULED RUN: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print("="*70)
        
        python_cmd = sys.executable
        script_path = os.path.join(SCRIPT_DIR, 'real_job_extractor_complete.py')
        
        result = subprocess.run(
            [python_cmd, script_path],
            capture_output=True,
            text=True,
            timeout=600  # 10 min timeout
        )
        
        if result.returncode == 0:
            print(result.stdout)
            logging.info("✅ Extraction completed successfully")
        else:
            print(result.stderr)
            logging.error(f"❌ Extraction failed: {result.stderr}")
            
    except Exception as e:
        logging.error(f"❌ Error: {e}")
    
    print("="*70)
    print(f"✅ Run completed. Next run in 4 hours.")
    print("="*70 + "\n")

def main():
    print("\n" + "="*70)
    print("🤖 AUTO JOB EXTRACTOR - SCHEDULER")
    print("="*70)
    print(f"📅 Started: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"📁 Location: {SCRIPT_DIR}")
    print(f"⏰ Frequency: Every 4 hours")
    print(f"📊 Output: AI_ML_Jobs_Real.xlsx")
    print(f"📝 Logs: auto_extraction.log")
    print("")
    print("🎯 Features:")
    print("   ✓ Real job postings with direct apply links")
    print("   ✓ 0-3 years experience filter")
    print("   ✓ Last 24 hours filter")
    print("   ✓ Hyderabad priority")
    print("   ✓ LinkedIn + Indeed + Naukri")
    print("")
    print("💡 Keep this window open for continuous automation")
    print("🛑 Press Ctrl+C to stop")
    print("="*70 + "\n")
    
    # Schedule
    schedule.every(4).hours.do(run_extraction)
    
    # Run immediately
    print("🚀 Running first extraction now...\n")
    run_extraction()
    
    # Keep running
    print("⏳ Scheduler active. Waiting for next run...")
    logging.info("Scheduler started successfully")
    
    try:
        while True:
            schedule.run_pending()
            time.sleep(60)
    except KeyboardInterrupt:
        print("\n\n🛑 Scheduler stopped by user")
        logging.info("Scheduler stopped by user")

if __name__ == "__main__":
    main()
