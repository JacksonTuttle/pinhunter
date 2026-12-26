import { useState } from 'react';
import { router } from 'expo-router';
import { Button } from '@/ui/components';
import type { Card } from '../play/yardages';
import { CoursePicker } from './CoursePicker';

export function openScout(choice: Card, hole = 0) {
  router.push({
    pathname: '/scout',
    params: {
      hole: String(hole),
      version: choice.version,
      tee: choice.tee,
      routing: choice.routing,
      backNine: choice.backNine,
      short11: choice.short11 ? '1' : '0',
    },
  });
}

export function ScoutCourses({
  secondary = false,
  disabled = false,
}: {
  secondary?: boolean;
  disabled?: boolean;
}) {
  const [open, show] = useState(false);
  return (
    <>
      <Button
        label="Scout a course"
        secondary={secondary}
        disabled={disabled}
        onPress={() => show(true)}
      />
      {open && (
        <CoursePicker
          scoutOnly
          close={() => show(false)}
          select={(card) => {
            show(false);
            openScout(card);
          }}
        />
      )}
    </>
  );
}
