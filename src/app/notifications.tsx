import { Redirect, router } from 'expo-router';
import { useEffect } from 'react';
import { useGame } from '@/services/GameProvider';
import { Button, Panel, Screen, Txt } from '@/ui/components';
import { colors as c } from '@/ui/theme';

export default function Notifications() {
  return __DEV__ ? <DemoNotifications /> : <Redirect href="/events" />;
}
function DemoNotifications() {
  const { update } = useGame();
  useEffect(() => {
    update((d) => (d.seenEvents ? d : { ...d, seenEvents: true }));
  }, [update]);
  return (
    <Screen back title="Notifications" subtitle="Course updates" demo>
      <Panel>
        <Txt variant="label" color={c.gold}>
          EVENTS
        </Txt>
        <Txt variant="heading">Spring series at Eagle Hills</Txt>
        <Txt>
          Try a scramble, a twilight round or a best ball event. Your choices stay on this device.
        </Txt>
        <Button label="View events" onPress={() => router.replace('/events')} />
      </Panel>
    </Screen>
  );
}
