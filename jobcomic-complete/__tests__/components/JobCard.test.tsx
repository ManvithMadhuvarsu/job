// __tests__/components/JobCard.test.tsx
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { JobCard } from '../../src/components/cards/JobCard';
import { Job } from '../../src/types';

const mockJob: Job = {
  id: 'job-123',
  title: 'Senior TypeScript Engineer',
  company: 'Acme Corp',
  location: 'Remote — Worldwide',
  workType: 'remote',
  employmentType: 'fulltime',
  salary: { min: 120000, max: 160000, currency: 'USD', period: 'yearly' },
  description: 'Build scalable systems',
  requirements: ['5+ years experience'],
  skills: ['TypeScript', 'React', 'Node.js'],
  applyUrl: 'https://acme.com/apply',
  source: 'linkedin',
  postedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  matchScore: 88,
  isEasyApply: true,
  sector: 'private',
};

describe('JobCard', () => {
  it('renders job title and company', () => {
    const { getByText } = render(
      <JobCard job={mockJob} onPress={jest.fn()} />
    );
    expect(getByText('Senior TypeScript Engineer')).toBeTruthy();
    expect(getByText('Acme Corp')).toBeTruthy();
  });

  it('renders location', () => {
    const { getByText } = render(
      <JobCard job={mockJob} onPress={jest.fn()} />
    );
    expect(getByText(/Remote — Worldwide/)).toBeTruthy();
  });

  it('renders match score chip', () => {
    const { getByText } = render(
      <JobCard job={mockJob} onPress={jest.fn()} />
    );
    expect(getByText('88% Match')).toBeTruthy();
  });

  it('renders salary formatted correctly', () => {
    const { getByText } = render(
      <JobCard job={mockJob} onPress={jest.fn()} />
    );
    expect(getByText('$120k–$160k')).toBeTruthy();
  });

  it('renders hourly salary format', () => {
    const hourlyJob: Job = {
      ...mockJob,
      salary: { min: 60, max: 90, currency: 'USD', period: 'hourly' },
    };
    const { getByText } = render(
      <JobCard job={hourlyJob} onPress={jest.fn()} />
    );
    expect(getByText('$60–$90/hr')).toBeTruthy();
  });

  it('renders Easy Apply badge when isEasyApply', () => {
    const { getByText } = render(
      <JobCard job={mockJob} onPress={jest.fn()} />
    );
    expect(getByText(/Easy Apply/)).toBeTruthy();
  });

  it('does not render Easy Apply badge when not easy apply', () => {
    const { queryByText } = render(
      <JobCard job={{ ...mockJob, isEasyApply: false }} onPress={jest.fn()} />
    );
    expect(queryByText(/Easy Apply/)).toBeNull();
  });

  it('renders work type badge', () => {
    const { getByText } = render(
      <JobCard job={mockJob} onPress={jest.fn()} />
    );
    expect(getByText(/Remote/)).toBeTruthy();
  });

  it('renders source label', () => {
    const { getByText } = render(
      <JobCard job={mockJob} onPress={jest.fn()} />
    );
    expect(getByText('LinkedIn')).toBeTruthy();
  });

  it('calls onPress when card is tapped', () => {
    const onPress = jest.fn();
    const { getByLabelText } = render(
      <JobCard job={mockJob} onPress={onPress} />
    );
    fireEvent.press(getByLabelText('Senior TypeScript Engineer at Acme Corp'));
    expect(onPress).toHaveBeenCalledWith(mockJob);
  });

  it('calls onSave when save button tapped', () => {
    const onSave = jest.fn();
    const { getByLabelText } = render(
      <JobCard job={mockJob} onPress={jest.fn()} onSave={onSave} />
    );
    fireEvent.press(getByLabelText('Save job'));
    expect(onSave).toHaveBeenCalledWith(mockJob);
  });

  it('shows "Unsave" accessibility label when saved', () => {
    const { getByLabelText } = render(
      <JobCard job={mockJob} onPress={jest.fn()} onSave={jest.fn()} isSaved />
    );
    expect(getByLabelText('Unsave job')).toBeTruthy();
  });

  it('renders without salary gracefully', () => {
    const { queryByText } = render(
      <JobCard job={{ ...mockJob, salary: undefined }} onPress={jest.fn()} />
    );
    // No salary text should appear
    expect(queryByText(/\$\d+k/)).toBeNull();
  });

  it('renders without matchScore gracefully', () => {
    const { queryByText } = render(
      <JobCard job={{ ...mockJob, matchScore: undefined }} onPress={jest.fn()} />
    );
    expect(queryByText(/Match/)).toBeNull();
  });

  it('renders government sector badge', () => {
    const { getByText } = render(
      <JobCard job={{ ...mockJob, sector: 'government' }} onPress={jest.fn()} />
    );
    expect(getByText(/Gov/)).toBeTruthy();
  });

  it('renders startup sector badge', () => {
    const { getByText } = render(
      <JobCard job={{ ...mockJob, sector: 'startup' }} onPress={jest.fn()} />
    );
    expect(getByText(/Startup/)).toBeTruthy();
  });
});
