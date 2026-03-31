import React, { useState } from 'react';
import './App.css';

function App() {
  const [file, setFile] = useState(null);
  const [profile, setProfile] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [downloadFile, setDownloadFile] = useState(null);
  const [error, setError] = useState(null);

  const API_URL = 'http://localhost:5000/api';

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.type === 'application/pdf') {
      setFile(selectedFile);
      setError(null);
    } else {
      setError('Please select a PDF file');
    }
  };

  const uploadResume = async () => {
    if (!file) {
      setError('Please select a resume file');
      return;
    }

    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append('resume', file);

    try {
      const response = await fetch(`${API_URL}/upload-resume`, {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (data.success) {
        setProfile(data.profile);
        setStep(2);
      } else {
        setError(data.error || 'Failed to parse resume');
      }
    } catch (err) {
      setError('Error uploading resume: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const searchJobs = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_URL}/search-jobs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile })
      });

      const data = await response.json();

      if (data.success) {
        setJobs(data.jobs);
        setDownloadFile(data.download_file);
        setStep(3);
      } else {
        setError(data.error || 'No jobs found');
      }
    } catch (err) {
      setError('Error searching jobs: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const downloadExcel = () => {
    window.open(`${API_URL}/download/${downloadFile}`, '_blank');
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>🎯 AI Job Search Engine</h1>
        <p>Upload your resume and find personalized job matches</p>
      </header>

      <div className="container">
        {error && (
          <div className="error-box">
            ⚠️ {error}
          </div>
        )}

        {/* Step 1: Upload Resume */}
        {step === 1 && (
          <div className="step-card">
            <h2>Step 1: Upload Your Resume</h2>
            <div className="upload-area">
              <input
                type="file"
                accept=".pdf"
                onChange={handleFileChange}
                id="file-upload"
                className="file-input"
              />
              <label htmlFor="file-upload" className="file-label">
                📄 {file ? file.name : 'Choose Resume (PDF)'}
              </label>
            </div>
            <button
              onClick={uploadResume}
              disabled={!file || loading}
              className="btn-primary"
            >
              {loading ? '⏳ Parsing Resume...' : '🚀 Parse Resume'}
            </button>
          </div>
        )}

        {/* Step 2: Review Profile & Search */}
        {step === 2 && profile && (
          <div className="step-card">
            <h2>Step 2: Your Profile</h2>
            <div className="profile-section">
              <div className="profile-item">
                <strong>📧 Email:</strong> {profile.email || 'Not found'}
              </div>
              <div className="profile-item">
                <strong>📞 Phone:</strong> {profile.phone || 'Not found'}
              </div>
              <div className="profile-item">
                <strong>💼 Experience:</strong> {profile.experience_years} years
              </div>
              <div className="profile-item">
                <strong>🎯 Target Range:</strong> {profile.experience_range} years
              </div>
              <div className="profile-item">
                <strong>📍 Locations:</strong> {profile.locations.join(', ')}
              </div>
              <div className="profile-item">
                <strong>💡 Skills:</strong>
                <div className="skills-container">
                  {profile.skills.map((skill, idx) => (
                    <span key={idx} className="skill-badge">{skill}</span>
                  ))}
                </div>
              </div>
              <div className="profile-item">
                <strong>🎯 Searching For:</strong>
                <div className="job-titles">
                  {profile.job_titles.map((title, idx) => (
                    <span key={idx} className="job-badge">{title}</span>
                  ))}
                </div>
              </div>
            </div>
            <button
              onClick={searchJobs}
              disabled={loading}
              className="btn-primary"
            >
              {loading ? '🔍 Searching Jobs...' : '🔍 Search Jobs Now'}
            </button>
          </div>
        )}

        {/* Step 3: Job Results */}
        {step === 3 && jobs.length > 0 && (
          <div className="step-card">
            <h2>Step 3: Your Job Matches</h2>
            <div className="stats-bar">
              <div className="stat">
                <strong>{jobs.length}+</strong>
                <span>Jobs Found</span>
              </div>
              <div className="stat">
                <strong>3</strong>
                <span>Platforms</span>
              </div>
              <div className="stat">
                <strong>24h</strong>
                <span>Fresh Jobs</span>
              </div>
            </div>

            <div className="jobs-preview">
              <h3>Preview (First 20 jobs)</h3>
              {jobs.map((job, idx) => (
                <div key={idx} className="job-card">
                  <div className="job-header">
                    <h4>{job.title}</h4>
                    <span className="platform-badge">{job.platform}</span>
                  </div>
                  <p className="company">🏢 {job.company}</p>
                  <p className="location">📍 {job.location}</p>
                  <p className="posted">🕒 {job.posted_date}</p>
                  <a
                    href={job.apply_link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="apply-link"
                  >
                    🔗 Apply Now
                  </a>
                </div>
              ))}
            </div>

            <button onClick={downloadExcel} className="btn-download">
              📥 Download Full Results (Excel)
            </button>

            <button
              onClick={() => {
                setStep(1);
                setFile(null);
                setProfile(null);
                setJobs([]);
                setDownloadFile(null);
              }}
              className="btn-secondary"
            >
              🔄 Search Again
            </button>
          </div>
        )}
      </div>

      <footer>
        <p>Powered by AI • Searches LinkedIn, Indeed, Naukri</p>
        <p>Made with ❤️ for Job Seekers</p>
      </footer>
    </div>
  );
}

export default App;
