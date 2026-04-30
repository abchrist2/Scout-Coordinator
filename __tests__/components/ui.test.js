import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import {
  Button, Input, Badge, Card, NavyTile,
  EmptyState, ScreenHeader, Divider, SectionHeading,
} from '../../src/components/ui';

describe('Button', () => {
  it('renders with title', () => {
    const { getByText } = render(<Button title="Press Me" onPress={jest.fn()} />);
    expect(getByText('Press Me')).toBeTruthy();
  });

  it('calls onPress when tapped', () => {
    const onPress = jest.fn();
    const { getByText } = render(<Button title="Tap" onPress={onPress} />);
    fireEvent.press(getByText('Tap'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress when disabled', () => {
    const onPress = jest.fn();
    const { getByText } = render(<Button title="Tap" onPress={onPress} disabled />);
    fireEvent.press(getByText('Tap'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('shows ActivityIndicator and ignores press when loading', () => {
    const onPress = jest.fn();
    const { queryByText, UNSAFE_getByType } = render(
      <Button title="Save" onPress={onPress} loading />
    );
    const { ActivityIndicator } = require('react-native');
    expect(UNSAFE_getByType(ActivityIndicator)).toBeTruthy();
    fireEvent.press(queryByText('Save') ?? { type: 'View' });
    expect(onPress).not.toHaveBeenCalled();
  });

  it('renders danger variant without crashing', () => {
    const { getByText } = render(<Button title="Delete" onPress={jest.fn()} variant="danger" />);
    expect(getByText('Delete')).toBeTruthy();
  });

  it('renders outline variant without crashing', () => {
    const { getByText } = render(<Button title="Outline" onPress={jest.fn()} variant="outline" />);
    expect(getByText('Outline')).toBeTruthy();
  });

  it('renders gold variant without crashing', () => {
    const { getByText } = render(<Button title="Gold" onPress={jest.fn()} variant="gold" />);
    expect(getByText('Gold')).toBeTruthy();
  });
});

describe('Input', () => {
  it('renders with a label', () => {
    const { getByText } = render(<Input label="Username" value="" onChangeText={jest.fn()} />);
    expect(getByText('Username')).toBeTruthy();
  });

  it('displays an error message', () => {
    const { getByText } = render(
      <Input label="Email" value="" onChangeText={jest.fn()} error="Invalid email" />
    );
    expect(getByText('Invalid email')).toBeTruthy();
  });

  it('passes props through to TextInput', () => {
    const onChangeText = jest.fn();
    const { getByPlaceholderText } = render(
      <Input label="Search" value="" onChangeText={onChangeText} placeholder="Type here…" />
    );
    const input = getByPlaceholderText('Type here…');
    fireEvent.changeText(input, 'hello');
    expect(onChangeText).toHaveBeenCalledWith('hello');
  });
});

describe('Badge', () => {
  it('renders with a label', () => {
    const { getByText } = render(<Badge label="leader" />);
    expect(getByText('leader')).toBeTruthy();
  });

  it('renders with a custom color prop without crashing', () => {
    const { getByText } = render(<Badge label="member" color="#FF0000" />);
    expect(getByText('member')).toBeTruthy();
  });
});

describe('Card', () => {
  it('renders children', () => {
    const { getByText } = render(<Card><Button title="Inside" onPress={jest.fn()} /></Card>);
    expect(getByText('Inside')).toBeTruthy();
  });
});

describe('NavyTile', () => {
  it('renders icon and label', () => {
    const { getByText } = render(<NavyTile icon="📋" label="New Project" onPress={jest.fn()} />);
    expect(getByText('📋')).toBeTruthy();
    expect(getByText('New Project')).toBeTruthy();
  });

  it('calls onPress when tapped', () => {
    const onPress = jest.fn();
    const { getByText } = render(<NavyTile icon="📋" label="Tap Me" onPress={onPress} />);
    fireEvent.press(getByText('Tap Me'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('EmptyState', () => {
  it('renders icon and title', () => {
    const { getByText } = render(<EmptyState icon="📭" title="Nothing here" />);
    expect(getByText('📭')).toBeTruthy();
    expect(getByText('Nothing here')).toBeTruthy();
  });

  it('renders optional subtitle', () => {
    const { getByText } = render(
      <EmptyState icon="📭" title="Nothing here" subtitle="Add something to get started." />
    );
    expect(getByText('Add something to get started.')).toBeTruthy();
  });
});

describe('ScreenHeader', () => {
  it('renders the title', () => {
    const { getByText } = render(<ScreenHeader title="My Screen" />);
    expect(getByText('My Screen')).toBeTruthy();
  });

  it('renders optional right element', () => {
    const { getByText } = render(
      <ScreenHeader title="Screen" right={<Button title="Save" onPress={jest.fn()} />} />
    );
    expect(getByText('Save')).toBeTruthy();
  });
});

describe('SectionHeading', () => {
  it('renders the title', () => {
    const { getByText } = render(<SectionHeading title="Section" />);
    expect(getByText('Section')).toBeTruthy();
  });
});

describe('Divider', () => {
  it('renders without crashing', () => {
    const { toJSON } = render(<Divider />);
    expect(toJSON()).toBeTruthy();
  });
});
