// __tests__/components/ComicCard.test.tsx
import React from 'react';
import { render } from '@testing-library/react-native';
import { Text } from 'react-native';
import { ComicCard } from '../../src/components/common/ComicCard';
import { ATSRing } from '../../src/components/common/ATSRing';
import { COLORS } from '../../src/constants/theme';

describe('ComicCard', () => {
  it('renders children', () => {
    const { getByText } = render(
      <ComicCard><Text>Card Content</Text></ComicCard>
    );
    expect(getByText('Card Content')).toBeTruthy();
  });

  it('renders with custom background color', () => {
    const { getByTestId } = render(
      <ComicCard backgroundColor={COLORS.tealLight}>
        <Text testID="child">Content</Text>
      </ComicCard>
    );
    expect(getByTestId('child')).toBeTruthy();
  });

  it('renders with custom shadow offset', () => {
    const { getByText } = render(
      <ComicCard shadowOffset={6}><Text>Shadow</Text></ComicCard>
    );
    expect(getByText('Shadow')).toBeTruthy();
  });
});

describe('ATSRing', () => {
  it('renders without crashing for high score', () => {
    const { getByText } = render(<ATSRing score={85} />);
    expect(getByText('85')).toBeTruthy();
    expect(getByText('Excellent')).toBeTruthy();
  });

  it('renders correct label for mid score', () => {
    const { getByText } = render(<ATSRing score={65} />);
    expect(getByText('65')).toBeTruthy();
    expect(getByText('Good')).toBeTruthy();
  });

  it('renders correct label for low score', () => {
    const { getByText } = render(<ATSRing score={35} />);
    expect(getByText('35')).toBeTruthy();
    expect(getByText('Needs Work')).toBeTruthy();
  });

  it('renders correct label for fair score', () => {
    const { getByText } = render(<ATSRing score={50} />);
    expect(getByText('50')).toBeTruthy();
    expect(getByText('Fair')).toBeTruthy();
  });

  it('shows /100 denominator', () => {
    const { getByText } = render(<ATSRing score={74} />);
    expect(getByText('/100')).toBeTruthy();
  });

  it('renders with custom size', () => {
    const { getByText } = render(<ATSRing score={74} size={200} />);
    expect(getByText('74')).toBeTruthy();
  });

  it('boundary: score 0 shows Needs Work', () => {
    const { getByText } = render(<ATSRing score={0} />);
    expect(getByText('Needs Work')).toBeTruthy();
  });

  it('boundary: score 100 shows Excellent', () => {
    const { getByText } = render(<ATSRing score={100} />);
    expect(getByText('Excellent')).toBeTruthy();
  });

  it('boundary: score 80 shows Excellent', () => {
    const { getByText } = render(<ATSRing score={80} />);
    expect(getByText('Excellent')).toBeTruthy();
  });

  it('boundary: score 60 shows Good', () => {
    const { getByText } = render(<ATSRing score={60} />);
    expect(getByText('Good')).toBeTruthy();
  });
});
